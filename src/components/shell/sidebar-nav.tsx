"use client";

import Link from "next/link";
import { ChevronDown, Pin, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/lib/permissions-context";
import { Avatar, AvatarFallback, initials } from "@/components/ui/avatar";
import { ProjectSwitcher } from "./project-switcher";
import { pinKeyOf, prefetchNavHref, type NavItemDef, type ProjectInfo, type ProjectLite } from "./shell-types";

export function SidebarNav({
  project, projects, pathname, isMobile, isAdmin, canViewAllProjects, canCreateProject, canEditProject,
  workspaceNav, mainNav, systemNav, pinnedNavItems, pinnedHrefs, collapsedSections,
  hasActiveInWork, hasActiveInProject, hasActiveInSystem,
  onToggleSection, onTogglePinnedNav, onCloseMobileDrawer, onOpenCreateProject,
}: {
  project: ProjectInfo;
  projects: ProjectLite[];
  pathname: string;
  isMobile: boolean;
  isAdmin: boolean;
  canViewAllProjects: boolean;
  canCreateProject: boolean;
  canEditProject: boolean;
  workspaceNav: NavItemDef[];
  mainNav: NavItemDef[];
  systemNav: NavItemDef[];
  pinnedNavItems: NavItemDef[];
  pinnedHrefs: string[];
  collapsedSections: Record<string, boolean>;
  hasActiveInWork: boolean;
  hasActiveInProject: boolean;
  hasActiveInSystem: boolean;
  onToggleSection: (key: string) => void;
  onTogglePinnedNav: (href: string) => void;
  onCloseMobileDrawer: () => void;
  onOpenCreateProject: () => void;
}) {
  const { can, canAny } = usePermissions();
  const canSeeNavItem = (item: NavItemDef): boolean => {
    if (item.visible === false) return false;
    if (isAdmin) return true;
    const path = item.href.split("?")[0];
    if (path === "/portfolio") return can("portfolio.view");
    if (path === "/automations") return canAny("automations.view", "automations.manage");
    if (path === "/timesheet") return canAny("timesheet.log", "timesheet.approve");
    if (path.endsWith("/docs")) return can("docs.view");
    return true;
  };
  const renderNavItem = (item: NavItemDef, keyPrefix = "") => {
    const active =
      pathname === item.href ||
      (item.href.endsWith("/dashboard") && pathname === `/projects/${project.id}`) ||
      (pathname.startsWith("/board") && item.href.startsWith("/board")) ||
      (pathname.startsWith("/my-work") && item.href.startsWith("/my-work"));
    const pinned = pinnedHrefs.includes(pinKeyOf(item.href));
    const handlePrefetch = () => prefetchNavHref(item.href, project.id);

    return (
      <div key={`${keyPrefix}${item.href}`} className="group relative flex items-center">
        <Link
          href={item.href}
          onMouseEnter={handlePrefetch}
          onFocus={handlePrefetch}
          onClick={() => {
            if (isMobile) onCloseMobileDrawer();
          }}
          className={cn(
            "flex flex-1 min-w-0 items-center gap-2.5 rounded-xl px-3 py-2 pr-8 text-xs font-semibold transition-all duration-150 active:scale-[0.97] group/link",
            active
              ? "bg-accent text-white shadow-md shadow-accent/25 font-bold"
              : "text-muted hover:bg-surface-2 hover:text-foreground"
          )}
        >
          <item.icon
            className={cn(
              "h-4 w-4 shrink-0 transition-transform group-hover/link:scale-110",
              active ? "text-white" : "text-muted group-hover/link:text-foreground"
            )}
          />
          <span className="truncate">{item.label}</span>
        </Link>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onTogglePinnedNav(item.href);
          }}
          className={cn(
            "absolute right-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-all cursor-pointer",
            pinned
              ? active
                ? "opacity-100 text-white hover:bg-white/15"
                : "opacity-100 text-accent hover:bg-accent/15"
              : active
              ? "opacity-0 group-hover:opacity-100 text-white/70 hover:bg-white/15 hover:text-white"
              : "opacity-0 group-hover:opacity-100 text-muted hover:bg-surface-3 hover:text-foreground"
          )}
          title={pinned ? "Bỏ ghim mục này" : "Ghim mục này lên đầu Sidebar"}
        >
          <Pin className={cn("h-3.5 w-3.5", pinned && "fill-current")} />
        </button>
      </div>
    );
  };

  const renderSection = (
    sectionKey: string,
    title: string,
    items: NavItemDef[],
    hasActive: boolean
  ) => (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => onToggleSection(sectionKey)}
        className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted hover:text-foreground transition-colors group cursor-pointer select-none rounded-md hover:bg-surface-2/40"
      >
        <div className="flex items-center gap-1.5">
          <span>{title}</span>
          {collapsedSections[sectionKey] && hasActive && (
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
          )}
        </div>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-muted transition-transform duration-200 group-hover:text-foreground",
            collapsedSections[sectionKey] && "-rotate-90 text-muted/60"
          )}
        />
      </button>
      {!collapsedSections[sectionKey] && (
        <div className="space-y-0.5 animate-in fade-in-50 duration-150">
          {items.map((item) => renderNavItem(item))}
        </div>
      )}
    </div>
  );

  const visibleWorkspaceNav = workspaceNav.filter(canSeeNavItem);
  const visibleMainNav = mainNav.filter(canSeeNavItem);
  const visibleSystemNav = systemNav.filter((item) => Boolean(item.visible) && canSeeNavItem(item));
  const visiblePinnedNav = pinnedNavItems.filter(canSeeNavItem);

  return (
    <>
      <div className="flex h-16 items-center justify-between border-b border-line px-4 bg-surface/40 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F05922] via-[#FF6B35] to-[#FFA500] font-black text-white text-sm shadow-lg shadow-[#F05922]/30 ring-1 ring-white/20">
            KZ
          </div>
          <div className="min-w-0">
            <span className="text-sm font-bold tracking-tight block leading-tight text-foreground">
              KZTEK Work
            </span>
            <span className="text-[10px] text-muted block font-medium">Enterprise Management</span>
          </div>
        </div>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobileDrawer}
            className="h-8 w-8 rounded-lg flex items-center justify-center border border-line bg-surface-2 hover:bg-surface-3 text-muted hover:text-foreground cursor-pointer transition-colors"
            title="Đóng menu"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <div
            className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-md shadow-emerald-500/60 ring-2 ring-emerald-500/20 animate-pulse"
            title="Máy chủ trực tuyến"
          />
        )}
      </div>

      <ProjectSwitcher
        project={project}
        projects={projects}
        isAdmin={isAdmin}
        canViewAllProjects={canViewAllProjects}
        canCreateProject={canCreateProject}
        canEditProject={canEditProject}
        isMobile={isMobile}
        onCloseMobileDrawer={onCloseMobileDrawer}
        onOpenCreateProject={onOpenCreateProject}
      />

      <div className="flex-1 overflow-y-auto p-3 space-y-4 relative z-0">
        {visiblePinnedNav.length > 0 && (
          <div className="space-y-1">
            <div className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-accent flex items-center gap-1">
              <Pin className="h-3 w-3 fill-current" />
              Đã ghim
            </div>
            {visiblePinnedNav.map((item) => renderNavItem(item, "pinned-"))}
          </div>
        )}

        {renderSection("work", "Công việc", visibleWorkspaceNav, hasActiveInWork)}
        {renderSection("project", "Quản lý dự án", visibleMainNav, hasActiveInProject)}
        {visibleSystemNav.length > 0 &&
          renderSection("system", "Hệ thống & Tích hợp", visibleSystemNav, hasActiveInSystem)}

        <div className="pt-2 border-t border-line/60">
          <button
            type="button"
            onClick={() => onToggleSection("members")}
            className="w-full flex items-center justify-between px-2.5 mb-2 text-[10px] font-bold uppercase tracking-wider text-muted hover:text-foreground transition-colors group cursor-pointer select-none rounded-md hover:bg-surface-2/40"
          >
            <span>Thành viên ({project.members.length})</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-accent font-mono font-bold">{project.key}</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-muted transition-transform duration-200 group-hover:text-foreground",
                  collapsedSections["members"] && "-rotate-90 text-muted/60"
                )}
              />
            </div>
          </button>
          {!collapsedSections["members"] && (
            <div className="space-y-1 animate-in fade-in-50 duration-150">
              {project.members.slice(0, 5).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-surface-2/60 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar className="h-6 w-6 shrink-0 border border-white/10">
                      <AvatarFallback color={m.user.avatarColor} className="text-[9px] font-bold">
                        {initials(m.user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-foreground">{m.user.name}</div>
                      <div className="truncate text-[9px] text-muted">
                        {m.user.team ? m.user.team.name : m.user.title || m.role}
                      </div>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border",
                      m.role === "OWNER"
                        ? "bg-accent/15 border-accent/30 text-accent"
                        : "bg-surface-3 border-line-strong text-foreground"
                    )}
                  >
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-line/60 p-3 bg-surface/40 flex items-center justify-between text-[11px] text-muted shrink-0">
        <div className="flex items-center gap-2 font-medium">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500/50" />
          <span className="text-foreground/80 font-semibold">KZTEK Work</span>
        </div>
        <span className="font-mono text-[10px] text-muted/70 bg-surface-2 px-1.5 py-0.5 rounded border border-line">
          v2.4
        </span>
      </div>
    </>
  );
}
