"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronsUpDown, Check, FolderKanban, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { projectStatusMeta } from "@/lib/constants";
import { SearchInput } from "@/components/ui/search-input";
import { useNotify } from "@/components/ui/kz-confirm-dialog";
import { getProjectGradient, type ProjectInfo, type ProjectLite } from "./shell-types";
import { ProjectStatusPortal } from "./project-status-portal";

export function ProjectSwitcher({
  project,
  projects,
  isAdmin,
  canViewAllProjects,
  canCreateProject,
  canEditProject,
  isMobile,
  onCloseMobileDrawer,
  onOpenCreateProject,
}: {
  project: ProjectInfo;
  projects: ProjectLite[];
  isAdmin: boolean;
  canViewAllProjects: boolean;
  canCreateProject: boolean;
  canEditProject: boolean;
  isMobile: boolean;
  onCloseMobileDrawer: () => void;
  onOpenCreateProject: () => void;
}) {
  const router = useRouter();
  const notifyToast = useNotify();
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [searchProject, setSearchProject] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [currentProjectStatus, setCurrentProjectStatus] = useState(project.status || "PLANNING");
  const [statusPickerOpen, setStatusPickerOpen] = useState(false);
  const [statusPickerPos, setStatusPickerPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [mounted, setMounted] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const statusTriggerRef = useRef<HTMLElement | null>(null);
  const statusPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => { setCurrentProjectStatus(project.status || "PLANNING"); }, [project.status]);

  useLayoutEffect(() => {
    if (!statusPickerOpen) return;
    const updatePosition = () => {
      const el = statusTriggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setStatusPickerPos({ top: rect.bottom + 6, left: rect.left, width: Math.max(rect.width, 240) });
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => { window.removeEventListener("resize", updatePosition); window.removeEventListener("scroll", updatePosition, true); };
  }, [statusPickerOpen]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) setProjectMenuOpen(false);
      if (statusPickerRef.current && !statusPickerRef.current.contains(target) && statusTriggerRef.current && !statusTriggerRef.current.contains(target)) {
        setStatusPickerOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setStatusPickerOpen(false); setProjectMenuOpen(false); } };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onOutside); document.removeEventListener("keydown", onKey); };
  }, []);

  const handleUpdateStatus = async (newStatus: string) => {
    if (newStatus === currentProjectStatus) { setStatusPickerOpen(false); return; }
    const prev = currentProjectStatus;
    setCurrentProjectStatus(newStatus);
    setStatusPickerOpen(false);
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/projects/${project.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: newStatus }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Không thể cập nhật trạng thái");
      router.refresh();
    } catch (err: unknown) {
      setCurrentProjectStatus(prev);
      notifyToast(err instanceof Error ? err.message : "Lỗi cập nhật trạng thái dự án");
    } finally { setUpdatingStatus(false); }
  };

  const filteredProjects = useMemo(
    () => projects.filter((p) => p.name.toLowerCase().includes(searchProject.toLowerCase()) || p.key.toLowerCase().includes(searchProject.toLowerCase())),
    [projects, searchProject]
  );

  const groupedProjects = useMemo(() => {
    const active = filteredProjects.filter((p) => p.status === "IN_PROGRESS" || p.status === "ACTIVE");
    const planning = filteredProjects.filter((p) => p.status === "PLANNING" || !p.status);
    const completed = filteredProjects.filter((p) => ["COMPLETED", "ON_HOLD", "CANCELLED", "PAUSED", "ARCHIVED"].includes(p.status || ""));
    const groups: { key: string; label: string; color: string; items: ProjectLite[] }[] = [];
    if (active.length) groups.push({ key: "ACTIVE", label: "Đang thực hiện", color: "#10b981", items: active });
    if (planning.length) groups.push({ key: "PLANNING", label: "Lên kế hoạch", color: "#3b82f6", items: planning });
    if (completed.length) groups.push({ key: "COMPLETED", label: "Tạm dừng & Hoàn thành", color: "#8b5cf6", items: completed });
    if (!groups.length && filteredProjects.length) groups.push({ key: "ALL", label: "Tất cả dự án", color: "#64748b", items: filteredProjects });
    return groups;
  }, [filteredProjects]);

  const activeMeta = projectStatusMeta(currentProjectStatus);

  return (
    <div className={cn("relative p-3 border-b border-line/70 bg-surface/50 shrink-0 transition-all", projectMenuOpen || statusPickerOpen ? "z-50" : "z-10")} ref={isMobile ? undefined : dropdownRef}>
      <div className="text-[10px] font-bold uppercase tracking-wider text-muted/80 mb-1.5 px-1 flex items-center justify-between">
        <span>Dự án hiện tại</span>
        <span className="text-[9px] font-mono text-accent font-semibold">{project.key}</span>
      </div>

      <div data-project-card className={cn("relative", projectMenuOpen ? "z-50" : "z-10")}>
        <button
          onClick={() => { setStatusPickerOpen(false); setProjectMenuOpen((v) => !v); }}
          className={cn("flex w-full items-center justify-between rounded-xl border p-2.5 text-left transition-all cursor-pointer shadow-sm group", projectMenuOpen ? "bg-surface-3 border-accent ring-2 ring-accent/30 shadow-md" : "bg-surface-2/80 border-line hover:border-line-strong hover:bg-surface-3")}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono font-bold text-xs text-white shadow-md bg-gradient-to-br", getProjectGradient(project.key))}>
              {project.key.slice(0, 3)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-foreground group-hover:text-accent transition-colors leading-snug line-clamp-2" title={project.name}>{project.name}</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  onClick={(e) => {
                    if (!canEditProject) return;
                    e.stopPropagation();
                    setProjectMenuOpen(false);
                    const cardEl = (e.currentTarget.closest("[data-project-card]") as HTMLElement) || e.currentTarget;
                    statusTriggerRef.current = cardEl;
                    const rect = cardEl.getBoundingClientRect();
                    setStatusPickerPos({ top: rect.bottom + 6, left: rect.left, width: Math.max(rect.width, 240) });
                    setStatusPickerOpen((v) => !v);
                  }}
                  className={cn("inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold transition-all select-none shadow-2xs", canEditProject && "cursor-pointer hover:brightness-110 hover:ring-1 hover:ring-accent/50")}
                  style={{ backgroundColor: activeMeta.bg, color: activeMeta.color, border: `1px solid ${activeMeta.border}` }}
                >
                  <span>{activeMeta.label}</span>
                  {canEditProject && <ChevronDown className="h-2.5 w-2.5 opacity-75" />}
                </span>
              </div>
            </div>
          </div>
          <div className="h-6 w-6 rounded-lg bg-surface flex items-center justify-center border border-line/60 group-hover:border-line-strong transition-colors shrink-0 ml-1.5">
            <ChevronsUpDown className={cn("h-3.5 w-3.5 text-muted group-hover:text-foreground", projectMenuOpen && "text-accent")} />
          </div>
        </button>
      </div>

      {projectMenuOpen && (
        <div className="absolute left-2 right-2 sm:left-2 sm:right-auto sm:w-[460px] top-[calc(100%+6px)] z-50 rounded-2xl border border-line bg-surface p-2.5 shadow-2xl backdrop-blur-2xl animate-fade-in-up ring-1 ring-line/50">
          <div className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted flex items-center justify-between border-b border-line/50 pb-2">
            <span>{isAdmin ? `Toàn bộ dự án (${projects.length})` : `Dự án của bạn (${projects.length})`}</span>
            <span className="rounded bg-surface-2 px-1.5 py-0.2 text-[9px] font-mono text-muted-light">ESC</span>
          </div>
          {projects.length > 2 && (
            <div className="my-2.5 px-0.5">
              <SearchInput value={searchProject} onChange={setSearchProject} placeholder="Tìm tên hoặc mã dự án..." size="md" autoFocus />
            </div>
          )}
          <div className="space-y-1.5 max-h-[380px] overflow-y-auto py-1 pr-0.5">
            {groupedProjects.map((group) => {
              const isCollapsed = collapsedGroups[group.key] ?? false;
              return (
                <div key={group.key} className="space-y-0.5">
                  <button type="button" onClick={() => setCollapsedGroups((prev) => ({ ...prev, [group.key]: !prev[group.key] }))} className="flex w-full items-center justify-between px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted hover:text-foreground rounded-lg hover:bg-surface-2/60 cursor-pointer">
                    <div className="flex items-center gap-1.5">
                      <ChevronDown className={cn("h-3 w-3 text-muted/80 transition-transform", isCollapsed && "-rotate-90")} />
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: group.color }} />
                      <span>{group.label}</span>
                    </div>
                    <span className="text-[9px] font-mono text-muted/70 bg-surface-2 px-1.5 py-0.2 rounded border border-line">{group.items.length}</span>
                  </button>
                  {!isCollapsed && (
                    <div className="space-y-0.5 pl-0.5">
                      {group.items.map((p) => {
                        const isActive = p.id === project.id;
                        return (
                          <Link
                            key={p.id}
                            href={`/projects/${p.id}/dashboard`}
                            onClick={() => {
                              setProjectMenuOpen(false);
                              if (isMobile) onCloseMobileDrawer();
                              if (typeof document !== "undefined") document.cookie = `flowboard_active_project=${p.id}; path=/; max-age=2592000; SameSite=Lax`;
                            }}
                            className={cn("flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition-all group/item text-xs", isActive ? "bg-accent/15 border border-accent/40 font-semibold text-accent border-l-[3px] border-l-accent pl-1.5" : "hover:bg-surface-2/90 border border-transparent text-foreground")}
                          >
                            <div className="flex items-start gap-2 min-w-0 flex-1 pr-1">
                              <div className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono font-bold text-[9px] text-white bg-gradient-to-br mt-0.5", getProjectGradient(p.key))}>{p.key.slice(0, 2)}</div>
                              <span className={cn("text-xs leading-snug line-clamp-2", isActive ? "font-bold text-accent" : "text-foreground group-hover/item:text-accent")}>{p.name}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={cn("font-mono text-[10.5px] text-right", isActive ? "text-accent font-bold" : "text-muted/80")}>{p.key}</span>
                              <div className="w-4 h-4 shrink-0 flex items-center justify-center">
                                {isActive && <div className="flex items-center justify-center h-4 w-4 rounded-full bg-accent text-white"><Check className="h-2.5 w-2.5 stroke-[3]" /></div>}
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            {filteredProjects.length === 0 && <div className="p-3 text-center text-xs text-muted">Không tìm thấy dự án phù hợp</div>}
          </div>
          <div className="border-t border-line/60 pt-1.5 mt-1 space-y-1">
            {canViewAllProjects && (
              <Link href={`/projects/${project.id}/all-projects`} onClick={() => { setProjectMenuOpen(false); if (isMobile) onCloseMobileDrawer(); }} className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-bold text-foreground hover:bg-surface-2 hover:text-accent border border-line/60 bg-surface/50">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-accent/15 text-accent"><FolderKanban className="h-3.5 w-3.5" /></div>
                <span>Quản lý tất cả dự án</span>
                <span className="ml-auto text-[9px] font-bold text-accent bg-accent/15 px-1.5 py-0.2 rounded">ADMIN</span>
              </Link>
            )}
            {canCreateProject && (
              <button type="button" onClick={() => { setProjectMenuOpen(false); if (isMobile) onCloseMobileDrawer(); onOpenCreateProject(); }} className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-bold text-accent hover:bg-accent/15 cursor-pointer">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-accent/20 text-accent"><Plus className="h-3.5 w-3.5 stroke-[2.5]" /></div>
                <span>Tạo dự án mới</span>
              </button>
            )}
          </div>
        </div>
      )}

      {mounted && (
        <ProjectStatusPortal
          open={statusPickerOpen}
          pos={statusPickerPos}
          projectKey={project.key}
          currentStatus={currentProjectStatus}
          updating={updatingStatus}
          pickerRef={statusPickerRef}
          onSelect={handleUpdateStatus}
        />
      )}
    </div>
  );
}
