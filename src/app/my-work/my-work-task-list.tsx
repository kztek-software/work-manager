"use client";

import React from "react";
import { AlertTriangle, ChevronDown, ExternalLink, Sparkles } from "lucide-react";
import { projectStatusMeta } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ProjectDto } from "@/lib/types";
import type { MyWorkTask } from "./my-work-types";
import { MyWorkTaskRow } from "./my-work-task-row";

interface MyWorkTaskListProps {
  isFirstLoad: boolean;
  workMode: "MY_TASKS" | "UNASSIGNED";
  isAdmin: boolean;
  unassignedCount: number;
  groupBy: "project" | "status" | "none";
  filteredTasks: MyWorkTask[];
  tasksByProject: Map<string, { project: ProjectDto; tasks: MyWorkTask[] }>;
  collapsedProjects: Record<string, boolean>;
  onToggleProjectCollapse: (projectId: string) => void;
  onSwitchToUnassigned: () => void;
  onToggleDone: (task: MyWorkTask, e: React.MouseEvent) => void;
  onSwipeComplete: (task: MyWorkTask) => void;
  onOpenReschedule: (task: MyWorkTask) => void;
  onOpenReassign: (task: MyWorkTask) => void;
  onOpenDetail: (taskId: string) => void;
  getMembersForProject: (
    projectId: string
  ) => { id: string; name: string; avatarColor: string; title: string | null }[];
  onQuickAssign: (task: MyWorkTask, memberId: string) => void;
}

export function MyWorkTaskList({
  isFirstLoad,
  workMode,
  isAdmin,
  unassignedCount,
  groupBy,
  filteredTasks,
  tasksByProject,
  collapsedProjects,
  onToggleProjectCollapse,
  onSwitchToUnassigned,
  onToggleDone,
  onSwipeComplete,
  onOpenReschedule,
  onOpenReassign,
  onOpenDetail,
  getMembersForProject,
  onQuickAssign,
}: MyWorkTaskListProps) {
  if (isFirstLoad) {
    return (
      <div className="space-y-4 animate-pulse">
        {[1, 2].map((idx) => (
          <div key={idx} className="h-36 rounded-2xl border border-line bg-surface" />
        ))}
      </div>
    );
  }

  if (filteredTasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-10 text-center bg-surface rounded-2xl border border-line border-dashed min-h-[240px]">
        <Sparkles className="h-7 w-7 text-emerald-500 mb-3" />
        <h3 className="text-base font-bold text-foreground">
          {workMode === "UNASSIGNED" ? "Không có việc chưa phân công!" : "Không có công việc nào cần làm!"}
        </h3>
        {workMode === "MY_TASKS" && isAdmin && unassignedCount > 0 && (
          <button
            type="button"
            onClick={onSwitchToUnassigned}
            className="mt-4 px-3.5 py-2 rounded-xl bg-accent text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Xem {unassignedCount} việc chưa phân công</span>
          </button>
        )}
      </div>
    );
  }

  if (groupBy === "project") {
    return (
      <div className="space-y-4">
        {Array.from(tasksByProject.values()).map(({ project, tasks }) => {
          const effective = tasks.filter((t) => t.status !== "CANCELLED");
          const doneCount = effective.filter((t) => t.status === "DONE").length;
          const progress = effective.length > 0 ? Math.round((doneCount / effective.length) * 100) : 0;
          const pStatusMeta = projectStatusMeta(project.status);
          const isCollapsed = !!collapsedProjects[project.id];

          return (
            <div key={project.id} className="rounded-2xl border border-line bg-surface overflow-hidden shadow-xs">
              <div
                onClick={() => onToggleProjectCollapse(project.id)}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-3 p-3.5 sm:px-4 bg-surface-2/60 cursor-pointer select-none hover:bg-surface-2",
                  !isCollapsed && "border-b border-line"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <ChevronDown className={cn("h-4 w-4 text-muted shrink-0 transition-transform", isCollapsed && "-rotate-90")} />
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#251C53] to-[#F05922] font-mono font-black text-xs text-white">
                    {project.key.slice(0, 3)}
                  </div>
                  <span className="text-sm font-bold text-foreground truncate">{project.name}</span>
                  <a
                    href={`/board?projects=${project.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-surface border border-line text-[10.5px] font-semibold text-muted hover:text-accent"
                  >
                    <ExternalLink className="h-3 w-3" />
                    <span className="hidden sm:inline">Board</span>
                  </a>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 sm:ml-auto text-xs">
                  <span
                    className="px-2 py-0.5 rounded text-[10px] font-bold"
                    style={{
                      backgroundColor: pStatusMeta.bg,
                      color: pStatusMeta.color,
                      border: `1px solid ${pStatusMeta.border}`,
                    }}
                  >
                    {pStatusMeta.label}
                  </span>
                  <span className="text-muted font-semibold">
                    {doneCount}/{tasks.length} ({progress}%)
                  </span>
                </div>
              </div>
              {!isCollapsed && (
                <div className="divide-y divide-line/60">
                  {tasks.map((task) => (
                    <MyWorkTaskRow
                      key={task.id}
                      task={task}
                      onToggleDone={(e) => onToggleDone(task, e)}
                      onSwipeComplete={() => onSwipeComplete(task)}
                      onOpenReschedule={() => onOpenReschedule(task)}
                      onOpenReassign={() => onOpenReassign(task)}
                      onOpenDetail={() => onOpenDetail(task.id)}
                      isUnassignedMode={workMode === "UNASSIGNED"}
                      assignableMembers={getMembersForProject(task.projectId)}
                      onQuickAssign={(memberId) => onQuickAssign(task, memberId)}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-surface overflow-hidden shadow-xs divide-y divide-line/60">
      {filteredTasks.map((task) => (
        <MyWorkTaskRow
          key={task.id}
          task={task}
          showProjectBadge
          onToggleDone={(e) => onToggleDone(task, e)}
          onSwipeComplete={() => onSwipeComplete(task)}
          onOpenReschedule={() => onOpenReschedule(task)}
          onOpenReassign={() => onOpenReassign(task)}
          onOpenDetail={() => onOpenDetail(task.id)}
          isUnassignedMode={workMode === "UNASSIGNED"}
          assignableMembers={getMembersForProject(task.projectId)}
          onQuickAssign={(memberId) => onQuickAssign(task, memberId)}
        />
      ))}
    </div>
  );
}
