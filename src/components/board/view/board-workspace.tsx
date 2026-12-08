"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import type { BoardProjectDto, MemberDto, TaskDto, TaskProjectTag } from "@/lib/types";
import { normalizedStore, useNormalizedStore } from "@/lib/store/normalized-store";
import { KzToastProvider } from "@/components/ui/kz-toast";
import type { BoardFilterState } from "./board-filters";
import {
  UnifiedViewSwitcher,
  type ProjectViewMode,
  type SavedViewPreset,
  type SwimlaneGroupBy,
} from "@/components/views/unified-view-switcher";
import { KzVirtualTaskGrid } from "@/components/views/kz-virtual-task-grid";
import { KanbanSwimlanes } from "@/components/views/kanban-swimlanes";
import { ExcelIoModal } from "@/components/views/excel-io-modal";
import { TaskInspectorDrawer } from "@/components/tasks/task-inspector-drawer";
import { FloatingBulkActionBar } from "@/components/tasks/floating-bulk-action-bar";

const GanttView = dynamic(() => import("@/components/gantt/gantt-view").then((m) => m.GanttView), { ssr: false });
const CalendarView = dynamic(() => import("@/components/calendar/calendar-view").then((m) => m.CalendarView), { ssr: false });
const WorkloadHeatmap = dynamic(() => import("@/components/workload/workload-heatmap").then((m) => m.WorkloadHeatmap), { ssr: false });
const ConflictMergeDialog = dynamic(() => import("@/components/board/conflict-merge-dialog").then((m) => m.ConflictMergeDialog), { ssr: false });

export interface BoardWorkspaceProps {
  projectScopeKey: string;
  singleProject: BoardProjectDto | null;
  tasks: TaskDto[];
  projectById: Map<string, BoardProjectDto>;
  membersByProject: Record<string, MemberDto[]>;
  projectTags?: Record<string, TaskProjectTag>;
  filters: BoardFilterState;
  onApplyFilters: (patch: Partial<BoardFilterState>) => void;
  canEditProject: boolean;
  isReadOnlyTask: (task: TaskDto | null | undefined) => boolean;
  onAddTask: (statusId: string) => void;
  onAssign: (taskId: string, userId: string | null) => void;
  onOpenFullTaskDialog: (taskId: string) => void;
  onReload: () => void;
  renderDefaultKanban: (onInspectTask: (taskId: string) => void) => React.ReactNode;
}

export function BoardWorkspace(props: BoardWorkspaceProps) {
  return (
    <KzToastProvider>
      <BoardWorkspaceInner {...props} />
    </KzToastProvider>
  );
}

function BoardWorkspaceInner({
  projectScopeKey,
  singleProject,
  tasks,
  projectById,
  membersByProject,
  projectTags,
  filters,
  onApplyFilters,
  canEditProject,
  isReadOnlyTask,
  onAddTask,
  onAssign,
  onOpenFullTaskDialog,
  onReload,
  renderDefaultKanban,
}: BoardWorkspaceProps) {
  const [viewMode, setViewMode] = React.useState<ProjectViewMode>("kanban");
  const [swimlaneBy, setSwimlaneBy] = React.useState<SwimlaneGroupBy>("NONE");
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(() => new Set());
  const [inspectTaskId, setInspectTaskId] = React.useState<string | null>(null);
  const [excelModalOpen, setExcelModalOpen] = React.useState(false);
  const activeConflict = useNormalizedStore((s) => s.activeConflict);

  // Sync tasks into normalizedStore for < 50ms warm view switching
  React.useEffect(() => {
    if (tasks.length > 0) {
      normalizedStore.upsertTasks(tasks, false);
    }
  }, [tasks]);

  const orderedTaskIds = React.useMemo(() => tasks.map((t) => t.id), [tasks]);
  const inspectTask = React.useMemo(
    () => (inspectTaskId ? tasks.find((t) => t.id === inspectTaskId) ?? null : null),
    [inspectTaskId, tasks]
  );
  const inspectProject = inspectTask ? projectById.get(inspectTask.projectId) ?? null : null;

  const toggleSelect = React.useCallback((taskId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  }, []);

  const toggleSelectAll = React.useCallback((allIds: string[]) => {
    setSelectedIds((prev) => {
      const allSelected = allIds.length > 0 && allIds.every((id) => prev.has(id));
      return allSelected ? new Set() : new Set(allIds);
    });
  }, []);

  const handleApplySavedView = (preset: SavedViewPreset) => {
    setViewMode(preset.viewMode);
    setSwimlaneBy(preset.swimlaneBy);
    if (preset.filters) onApplyFilters(preset.filters);
  };

  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
      <UnifiedViewSwitcher
        projectScopeKey={projectScopeKey}
        viewMode={viewMode}
        onChangeView={setViewMode}
        swimlaneBy={swimlaneBy}
        onChangeSwimlane={setSwimlaneBy}
        currentFilters={filters}
        onApplySavedView={handleApplySavedView}
        canExcelIo={Boolean(singleProject)}
        onOpenExcelModal={() => setExcelModalOpen(true)}
      />

      {viewMode === "kanban" && swimlaneBy === "NONE" && renderDefaultKanban(setInspectTaskId)}

      {viewMode === "kanban" && swimlaneBy !== "NONE" && (
        <KanbanSwimlanes
          tasks={tasks}
          groupBy={swimlaneBy}
          projectById={projectById}
          membersByProject={membersByProject}
          projectTags={projectTags}
          onOpenTask={setInspectTaskId}
          onAddTask={onAddTask}
          onAssign={onAssign}
        />
      )}

      {(viewMode === "grid" || viewMode === "wbs") && (
        <KzVirtualTaskGrid
          tasks={tasks}
          projectById={projectById}
          wbsMode={viewMode === "wbs"}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          onOpenTask={setInspectTaskId}
        />
      )}

      {viewMode === "gantt" && (
        <GanttView
          projectId={singleProject?.id ?? null}
          tasks={tasks}
          projectById={projectById}
          onOpenTask={setInspectTaskId}
          onReload={onReload}
        />
      )}

      {viewMode === "calendar" && (
        <CalendarView
          tasks={tasks}
          projectById={projectById}
          onOpenTask={setInspectTaskId}
          onReload={onReload}
        />
      )}

      {viewMode === "workload" && (
        <WorkloadHeatmap
          projectId={singleProject?.id ?? null}
          tasks={tasks}
          projectById={projectById}
          onOpenTask={setInspectTaskId}
          onReload={onReload}
        />
      )}

      {activeConflict && (
        <ConflictMergeDialog
          conflict={activeConflict}
          projectId={singleProject?.id ?? tasks.find((t) => t.id === activeConflict.taskId)?.projectId ?? null}
          onClose={() => normalizedStore.clearConflict()}
          onResolved={onReload}
        />
      )}

      <TaskInspectorDrawer
        open={Boolean(inspectTask)}
        task={inspectTask}
        orderedTaskIds={orderedTaskIds}
        project={inspectProject}
        members={inspectProject ? membersByProject[inspectProject.id] ?? [] : []}
        canEdit={Boolean(inspectTask && !isReadOnlyTask(inspectTask))}
        onSelectTaskId={setInspectTaskId}
        onExpandFullDialog={(id) => {
          setInspectTaskId(null);
          onOpenFullTaskDialog(id);
        }}
        onChanged={onReload}
      />

      <FloatingBulkActionBar
        projectId={singleProject?.id ?? null}
        selectedIds={selectedIds}
        members={singleProject ? membersByProject[singleProject.id] ?? [] : []}
        canEdit={canEditProject}
        onClearSelection={() => setSelectedIds(new Set())}
        onMutated={onReload}
      />

      {singleProject && (
        <ExcelIoModal
          open={excelModalOpen}
          onClose={() => setExcelModalOpen(false)}
          projectId={singleProject.id}
          projectKey={singleProject.key}
          canImport={canEditProject}
          onImported={onReload}
        />
      )}
    </div>
  );
}
