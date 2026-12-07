"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { createPortal } from "react-dom";
import { DndContext, DragOverlay, defaultDropAnimationSideEffects, type DropAnimation } from "@dnd-kit/core";
import { CheckCircle2 } from "lucide-react";
import { BOARD_COLUMN_STATUSES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { BoardColumn } from "@/components/board/board-column";
import { TaskCard } from "@/components/board/task-card";
import { BoardProjectPicker, type BoardProjectOption, type BoardProjectSelection } from "@/components/board/board-project-picker";
import { useIsClient, useLocalStorageRaw, writeLocalStorage } from "@/lib/client-store";
import { countActiveBoardFilters, filterAndSortBoardTasks, parseSelection, selectionToParam, type BoardFilterState } from "@/components/board/view/board-filters";
import { BoardHeader, BoardLoadingSkeleton } from "@/components/board/view/board-header";
import { BoardToolbar } from "@/components/board/view/board-toolbar";
import { CancelledArchiveTable } from "@/components/board/view/cancelled-archive-table";
import { BoardProjectChooser } from "@/components/board/view/board-project-chooser";
import { BoardWorkspace } from "@/components/board/view/board-workspace";
import { useBoardDnd } from "@/components/board/view/use-board-dnd";
import { useBoardData } from "@/components/board/view/use-board-data";

const TaskDialog = dynamic(() => import("@/components/board/task-dialog").then((m) => m.TaskDialog), { ssr: false });
const NewTaskDialog = dynamic(() => import("@/components/board/new-task-dialog").then((m) => m.NewTaskDialog), { ssr: false });
const NotionDialog = dynamic(() => import("@/components/notion/notion-dialog").then((m) => m.NotionDialog), { ssr: false });
const MemberDialog = dynamic(() => import("@/components/project/member-dialog").then((m) => m.MemberDialog), { ssr: false });
const ImportDialog = dynamic(() => import("@/components/import/import-dialog").then((m) => m.ImportDialog), { ssr: false });

const dropAnimationConfig: DropAnimation = {
  sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: "0.35" } } }),
  duration: 220,
  easing: "cubic-bezier(0.18, 0.67, 0.6, 1.22)",
};

export function BoardView({
  userId,
  userName,
  projects,
  memberProjectIds,
  defaultProjectId,
}: {
  userId: string;
  userName?: string;
  projects: BoardProjectOption[];
  memberProjectIds: string[];
  defaultProjectId: string;
}) {
  const isClient = useIsClient();
  const searchParams = useSearchParams();
  const urlTaskId = searchParams.get("taskId");
  const urlSprintId = searchParams.get("sprintId");
  const urlProjects = searchParams.get("projects");

  const selectionStorageKey = `kztek_board_projects_${userId}`;
  const storedSelection = useLocalStorageRaw(selectionStorageKey);
  const selection = useMemo<BoardProjectSelection>(
    () => parseSelection(urlProjects, projects) ?? parseSelection(storedSelection, projects) ?? [defaultProjectId],
    [urlProjects, storedSelection, projects, defaultProjectId]
  );
  const projectsParam = selectionToParam(selection);

  useEffect(() => {
    if (!isClient || urlProjects) return;
    const url = new URL(window.location.href);
    url.searchParams.set("projects", projectsParam);
    window.history.replaceState(null, "", url.toString());
  }, [isClient, urlProjects, projectsParam]);

  const [filters, setFilters] = useState<BoardFilterState>({
    search: "",
    sprintFilter: urlSprintId || "ALL",
    assigneeFilter: "ALL",
    statusFilter: "ALL",
    priorityFilter: "ALL",
    timeFilter: "ALL",
    typeFilter: "ALL",
    sortBy: "MANUAL",
    sortOrder: "desc",
  });
  const updateFilter = useCallback(<K extends keyof BoardFilterState>(key: K, value: BoardFilterState[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);
  const resetFilters = () =>
    setFilters({ search: "", sprintFilter: "ALL", assigneeFilter: "ALL", statusFilter: "ALL", priorityFilter: "ALL", timeFilter: "ALL", typeFilter: "ALL", sortBy: "MANUAL", sortOrder: "desc" });

  const [openTaskId, setOpenTaskId] = useState<string | null>(urlTaskId);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [newTaskStatus, setNewTaskStatus] = useState("TODO");
  const [newTaskProjectId, setNewTaskProjectId] = useState<string | null>(null);
  const [projectChooserOpen, setProjectChooserOpen] = useState(false);
  const [notionOpen, setNotionOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importProjectId, setImportProjectId] = useState<string | null>(null);
  const [chooserMode, setChooserMode] = useState<"NEW_TASK" | "IMPORT">("NEW_TASK");
  const [activeMobileColumn, setActiveMobileColumn] = useState("TODO");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [autoFillToast, setAutoFillToast] = useState<string | null>(null);

  const boardContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [prevUrlTaskId, setPrevUrlTaskId] = useState(urlTaskId);
  if (urlTaskId !== prevUrlTaskId) { setPrevUrlTaskId(urlTaskId); if (urlTaskId) setOpenTaskId(urlTaskId); }
  const [prevUrlSprintId, setPrevUrlSprintId] = useState(urlSprintId);
  if (urlSprintId !== prevUrlSprintId) { setPrevUrlSprintId(urlSprintId); if (urlSprintId) setFilters((f) => ({ ...f, sprintFilter: urlSprintId })); }

  useEffect(() => () => { if (toastTimerRef.current) clearTimeout(toastTimerRef.current); }, []);
  useEffect(() => {
    const el = boardContainerRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      const vertical = (e.target as HTMLElement).closest(".overflow-y-auto");
      if (vertical) {
        const canUp = vertical.scrollTop > 0 && e.deltaY < 0;
        const canDown = vertical.scrollTop + vertical.clientHeight < vertical.scrollHeight - 2 && e.deltaY > 0;
        if (canUp || canDown) return;
      }
      if (e.deltaY !== 0) { e.preventDefault(); el.scrollLeft += e.deltaY * 0.8; }
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  const board = useBoardData(isClient, projectsParam);
  const { data, loading, connected, boardApiUrl, setData, loadBoard, isMulti, singleProject, projectById, projectTags, membersByProject, readOnlyProjectIds, creatableProjects, isReadOnlyTask, quickAssign } = board;

  const openNewTask = useCallback((status: string) => {
    if (creatableProjects.length === 0) return;
    setNewTaskStatus(status);
    if (creatableProjects.length === 1) { setNewTaskProjectId(creatableProjects[0].id); setNewTaskOpen(true); }
    else { setChooserMode("NEW_TASK"); setProjectChooserOpen(true); }
  }, [creatableProjects]);

  const openImport = useCallback(() => {
    if (creatableProjects.length === 0) return;
    if (creatableProjects.length === 1) { setImportProjectId(creatableProjects[0].id); setImportOpen(true); }
    else { setChooserMode("IMPORT"); setProjectChooserOpen(true); }
  }, [creatableProjects]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (e.key === "c" || e.key === "C") { e.preventDefault(); openNewTask("TODO"); }
      else if (e.key === "/") { e.preventDefault(); searchInputRef.current?.focus(); }
      else if ((e.key === "n" || e.key === "N") && singleProject) { e.preventDefault(); setNotionOpen(true); }
      else if (e.altKey && (e.key === "h" || e.key === "H")) { e.preventDefault(); setFilters((f) => ({ ...f, statusFilter: f.statusFilter === "CANCELLED" ? "ALL" : "CANCELLED" })); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openNewTask, singleProject]);

  const dnd = useBoardDnd({
    data, boardApiUrl, isReadOnlyTask, setData, loadBoard,
    onAutoFillStartedAt: (num) => {
      setAutoFillToast(`Đã tự động ghi nhận Ngày bắt đầu thực hiện cho #${num}`);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setAutoFillToast(null), 3000);
    },
  });

  const deferredSearch = useDeferredValue(filters.search);
  const { tasksByStatus, cancelledTasks, totalCancelledCount } = useMemo(
    () => filterAndSortBoardTasks(data, projectById, { ...filters, search: deferredSearch }),
    [data, projectById, filters, deferredSearch]
  );
  const activeFilterCount = useMemo(() => countActiveBoardFilters(filters), [filters]);

  const sprintOptions = useMemo(() => [
    { label: "Tất cả Sprint", value: "ALL" },
    { label: "Chưa gán Sprint (Backlog)", value: "NONE" },
    ...(data?.sprints ?? []).map((s) => ({
      label: `${isMulti ? `${projectById.get(s.projectId)?.key ?? ""} · ` : ""}${s.name} (${s.status === "ACTIVE" ? "Đang chạy" : s.status === "COMPLETED" ? "Đã xong" : "Kế hoạch"})`,
      value: s.id,
    })),
  ], [data?.sprints, isMulti, projectById]);

  const assigneeOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const m of data?.members ?? []) if (!seen.has(m.user.id)) seen.set(m.user.id, m.user.name);
    return [{ label: "Tất cả nhân sự", value: "ALL" }, { label: "Chưa giao", value: "UNASSIGNED" }, ...Array.from(seen, ([id, name]) => ({ label: name, value: id })).sort((a, b) => a.label.localeCompare(b.label))];
  }, [data?.members]);

  const activeSprint = useMemo(() => (singleProject ? data?.sprints.find((s) => s.projectId === singleProject.id && s.status === "ACTIVE") ?? null : null), [data?.sprints, singleProject]);

  const changeSelection = (next: BoardProjectSelection) => {
    const param = selectionToParam(next);
    const url = new URL(window.location.href);
    url.searchParams.set("projects", param);
    url.searchParams.delete("sprintId");
    window.history.replaceState(null, "", url.toString());
    writeLocalStorage(selectionStorageKey, param);
    setFilters((f) => ({ ...f, sprintFilter: "ALL", assigneeFilter: "ALL" }));
  };

  const projectPicker = <BoardProjectPicker projects={projects} memberProjectIds={memberProjectIds} selection={selection} onChange={changeSelection} />;

  if (loading || !isClient) return <BoardLoadingSkeleton projectPicker={projectPicker} />;
  if (!data || data.projects.length === 0) {
    return (
      <div className="flex flex-1 flex-col overflow-hidden bg-background">
        <div className="flex h-10 sm:h-12 shrink-0 items-center border-b border-line px-2.5 sm:px-4 bg-surface/40">{projectPicker}</div>
        <div className="flex flex-1 items-center justify-center text-xs text-muted">{data ? "Không có dự án nào để hiển thị." : "Không thể tải thông tin dự án."}</div>
      </div>
    );
  }

  const readOnlyProjects = data.projects.filter((p) => readOnlyProjectIds.has(p.id));
  const newTaskProject = newTaskProjectId ? projectById.get(newTaskProjectId) ?? null : null;
  const importProject = importProjectId ? projectById.get(importProjectId) ?? null : singleProject;
  const openTask = openTaskId ? data.tasks.find((t) => t.id === openTaskId) ?? null : null;
  const openTaskProject = openTask ? projectById.get(openTask.projectId) ?? null : null;

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-background">
      <BoardHeader projectPicker={projectPicker} singleProject={singleProject} readOnlyProjects={readOnlyProjects} activeSprint={activeSprint} connected={connected} membersCount={data.members.length} canCreateAny={creatableProjects.length > 0} onOpenMembers={() => setMemberOpen(true)} onOpenNotion={() => setNotionOpen(true)} onOpenImport={openImport} onNewTask={() => openNewTask("TODO")} />
      <BoardToolbar filters={filters} onChange={updateFilter} onReset={resetFilters} activeFilterCount={activeFilterCount} totalCancelledCount={totalCancelledCount} sprintOptions={sprintOptions} assigneeOptions={assigneeOptions} isMulti={isMulti} searchInputRef={searchInputRef} mobileFilterOpen={mobileFilterOpen} onSetMobileFilterOpen={setMobileFilterOpen} />

      {filters.statusFilter === "CANCELLED" ? (
        <CancelledArchiveTable tasks={cancelledTasks} projectById={projectById} onOpenTask={setOpenTaskId} onBackToBoard={() => updateFilter("statusFilter", "ALL")} />
      ) : (
        <BoardWorkspace
          projectScopeKey={projectsParam}
          singleProject={singleProject}
          tasks={BOARD_COLUMN_STATUSES.flatMap((s) => tasksByStatus[s.id] ?? [])}
          projectById={projectById}
          membersByProject={membersByProject}
          projectTags={projectTags}
          filters={filters}
          onApplyFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
          canEditProject={Boolean(singleProject && !readOnlyProjectIds.has(singleProject.id))}
          isReadOnlyTask={isReadOnlyTask}
          onAddTask={openNewTask}
          onAssign={quickAssign}
          onOpenFullTaskDialog={setOpenTaskId}
          onReload={loadBoard}
          renderDefaultKanban={(onInspectTask) => (
            <>
              <div className="lg:hidden flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 border-b border-line bg-surface/70 backdrop-blur-md overflow-x-auto no-scrollbar shrink-0">
                {BOARD_COLUMN_STATUSES.map((status) => (
                  <button key={status.id} type="button" onClick={() => { setActiveMobileColumn(status.id); const c = boardContainerRef.current; const el = document.getElementById(`board-col-${status.id}`); if (c && el) c.scrollTo({ left: el.offsetLeft - c.offsetLeft - 12, behavior: "smooth" }); }} className={cn("inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer", activeMobileColumn === status.id ? "bg-surface-3 border-accent text-accent shadow-sm ring-1 ring-accent/40" : "bg-surface-2/60 border-line text-muted hover:text-foreground")}>
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: status.color }} />
                    <span>{status.label}</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-surface text-muted border border-line/60">{(tasksByStatus[status.id] ?? []).length}</span>
                  </button>
                ))}
              </div>
              <DndContext sensors={dnd.sensors} collisionDetection={dnd.collisionDetectionStrategy} onDragStart={dnd.handleDragStart} onDragOver={dnd.handleDragOver} onDragEnd={dnd.handleDragEnd}>
                <div ref={boardContainerRef} className="flex flex-1 min-h-0 w-full gap-3 sm:gap-3.5 md:gap-4 overflow-x-auto p-2.5 sm:p-3 md:p-3.5 px-3 sm:px-4 snap-x snap-mandatory touch-pan-x no-scrollbar overflow-y-hidden select-none pb-3">
                  {BOARD_COLUMN_STATUSES.map((status) => (
                    <BoardColumn key={status.id} status={status} tasks={tasksByStatus[status.id] ?? []} onAddTask={() => openNewTask(status.id)} onTaskClick={onInspectTask} membersByProject={membersByProject} onAssign={quickAssign} projectTags={projectTags} readOnlyProjectIds={readOnlyProjectIds} />
                  ))}
                </div>
                {isClient && createPortal(<DragOverlay dropAnimation={dropAnimationConfig}>{dnd.activeTask ? <TaskCard task={dnd.activeTask} overlay projectTag={projectTags?.[dnd.activeTask.projectId]} /> : null}</DragOverlay>, document.body)}
              </DndContext>
            </>
          )}
        />
      )}

      <BoardProjectChooser open={projectChooserOpen} projects={creatableProjects} onSelect={(pid) => { setProjectChooserOpen(false); if (chooserMode === "IMPORT") { setImportProjectId(pid); setImportOpen(true); } else { setNewTaskProjectId(pid); setNewTaskOpen(true); } }} onClose={() => setProjectChooserOpen(false)} />
      {importProject && (
        <ImportDialog
          open={importOpen}
          project={{ id: importProject.id, key: importProject.key, name: importProject.name }}
          userName={userName}
          canChangeProject={creatableProjects.length > 1}
          onChangeProject={() => { setImportOpen(false); setChooserMode("IMPORT"); setProjectChooserOpen(true); }}
          onOpenChange={setImportOpen}
          onImported={() => { void loadBoard(); }}
          onOpenTask={(taskId) => { setImportOpen(false); setOpenTaskId(taskId); }}
        />
      )}
      {openTask && openTaskProject && (
        <TaskDialog projectId={openTaskProject.id} projectName={openTaskProject.name} taskId={openTask.id} tasks={data.tasks} members={membersByProject[openTaskProject.id] ?? []} labels={data.labels.filter((l) => l.projectId === openTaskProject.id)} sprints={data.sprints.filter((s) => s.projectId === openTaskProject.id)} canEdit={!isReadOnlyTask(openTask)} onClose={() => { setOpenTaskId(null); if (urlTaskId) { const u = new URL(window.location.href); u.searchParams.delete("taskId"); window.history.replaceState({}, "", u.toString()); } }} onChanged={loadBoard} />
      )}
      {newTaskProject && (
        <NewTaskDialog projectId={newTaskProject.id} open={newTaskOpen} defaultStatus={newTaskStatus} members={membersByProject[newTaskProject.id] ?? []} labels={data.labels.filter((l) => l.projectId === newTaskProject.id)} sprints={data.sprints.filter((s) => s.projectId === newTaskProject.id)} onOpenChange={setNewTaskOpen} onCreated={loadBoard} />
      )}
      {singleProject && (
        <>
          <NotionDialog projectId={singleProject.id} open={notionOpen} onOpenChange={setNotionOpen} onImportSuccess={loadBoard} />
          <MemberDialog projectId={singleProject.id} open={memberOpen} onOpenChange={setMemberOpen} onMembersChanged={loadBoard} />
        </>
      )}
      {autoFillToast && (
        <div className="fixed bottom-4 right-4 z-50 rounded-xl border border-emerald-500/35 bg-surface px-3.5 py-2.5 shadow-xl flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 animate-fade-in-up">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
          <span>{autoFillToast}</span>
        </div>
      )}
    </div>
  );
}
