"use client";

import * as React from "react";
import { AlertOctagon, ChevronDown, ChevronRight, Plus } from "lucide-react";
import { BOARD_COLUMN_STATUSES, PRIORITIES } from "@/lib/constants";
import type { BoardProjectDto, MemberDto, TaskDto, TaskProjectTag } from "@/lib/types";
import { cn } from "@/lib/utils";
import { KzBadge } from "@/components/ui/kz-badge";
import { TaskCard } from "@/components/board/task-card";
import type { SwimlaneGroupBy } from "./unified-view-switcher";
import { isTaskBlocked } from "./wbs-tree-utils";

interface SwimlaneBucket {
  id: string;
  title: string;
  accentColor?: string;
  tasks: TaskDto[];
}

export interface KanbanSwimlanesProps {
  tasks: TaskDto[];
  groupBy: Exclude<SwimlaneGroupBy, "NONE">;
  projectById: Map<string, BoardProjectDto>;
  membersByProject: Record<string, MemberDto[]>;
  projectTags?: Record<string, TaskProjectTag>;
  blockedTaskIds?: Set<string>;
  onOpenTask: (taskId: string) => void;
  onAddTask: (statusId: string) => void;
  onAssign: (taskId: string, userId: string | null) => void;
}

function buildSwimlanes(
  tasks: TaskDto[],
  groupBy: Exclude<SwimlaneGroupBy, "NONE">
): SwimlaneBucket[] {
  const buckets = new Map<string, SwimlaneBucket>();
  const epicMap = new Map<string, TaskDto>();
  for (const t of tasks) {
    if (t.type === "EPIC") epicMap.set(t.id, t);
  }

  for (const task of tasks) {
    let key = "UNGROUPED";
    let title = "Chưa phân nhóm";
    let accentColor: string | undefined;

    if (groupBy === "ASSIGNEE") {
      key = task.assignee?.id ?? "UNASSIGNED";
      title = task.assignee?.name ?? "Chưa giao việc";
      accentColor = task.assignee?.avatarColor;
    } else if (groupBy === "PRIORITY") {
      const pMeta = PRIORITIES.find((p) => p.id === task.priority) ?? PRIORITIES[2];
      key = pMeta.id;
      title = `Độ ưu tiên: ${pMeta.label}`;
      accentColor = pMeta.color;
    } else if (groupBy === "EPIC") {
      const parentEpic = task.parentId ? epicMap.get(task.parentId) : task.type === "EPIC" ? task : null;
      key = parentEpic ? parentEpic.id : "NO_EPIC";
      title = parentEpic ? `Epic #${parentEpic.number}: ${parentEpic.title}` : "Không thuộc Epic";
      accentColor = parentEpic ? "#a855f7" : "#64748b";
    }

    const existing = buckets.get(key);
    if (existing) {
      existing.tasks.push(task);
    } else {
      buckets.set(key, { id: key, title, accentColor, tasks: [task] });
    }
  }

  const list = Array.from(buckets.values());
  if (groupBy === "PRIORITY") {
    const order = ["URGENT", "HIGH", "MEDIUM", "LOW"];
    list.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  } else {
    list.sort((a, b) => b.tasks.length - a.tasks.length);
  }
  return list;
}

export function KanbanSwimlanes({
  tasks,
  groupBy,
  membersByProject,
  projectTags,
  blockedTaskIds,
  onOpenTask,
  onAddTask,
  onAssign,
}: KanbanSwimlanesProps) {
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => new Set());
  const lanes = React.useMemo(() => buildSwimlanes(tasks, groupBy), [tasks, groupBy]);

  const toggleLane = (laneId: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(laneId)) next.delete(laneId);
      else next.add(laneId);
      return next;
    });
  };

  if (lanes.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center text-xs text-muted">
        Không có công việc nào để hiển thị theo làn ngang.
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 space-y-3">
      {lanes.map((lane) => {
        const isCollapsed = collapsed.has(lane.id);
        return (
          <section
            key={lane.id}
            className="rounded-2xl border border-line bg-surface/50 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => toggleLane(lane.id)}
              className="flex w-full items-center justify-between gap-2 bg-surface-2/60 px-3.5 py-2.5 text-left hover:bg-surface-2 transition-colors cursor-pointer"
            >
              <div className="inline-flex items-center gap-2 min-w-0">
                {isCollapsed ? (
                  <ChevronRight className="h-4 w-4 text-muted shrink-0" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted shrink-0" />
                )}
                {lane.accentColor && (
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: lane.accentColor }}
                  />
                )}
                <span className="truncate text-xs font-bold text-foreground">{lane.title}</span>
              </div>
              <span className="inline-flex items-center rounded-full border border-line bg-surface px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-muted">
                {lane.tasks.length} việc
              </span>
            </button>

            {!isCollapsed && (
              <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-2.5 p-2.5 bg-background/40">
                {BOARD_COLUMN_STATUSES.map((col) => {
                  const colTasks = lane.tasks.filter((t) => t.status === col.id);
                  return (
                    <div
                      key={col.id}
                      className="flex flex-col rounded-xl border border-line/70 bg-surface/40 p-2 min-h-[110px]"
                    >
                      <div className="mb-2 flex items-center justify-between px-1">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: col.color }} />
                          <span className="truncate">{col.label}</span>
                        </div>
                        <div className="inline-flex items-center gap-1">
                          <span className="font-mono text-[10px] tabular-nums text-muted">
                            {colTasks.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAddTask(col.id)}
                            title={`Thêm việc vào ${col.label}`}
                            className="inline-flex h-5 w-5 items-center justify-center rounded hover:bg-surface-2 text-muted hover:text-foreground cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {colTasks.map((task) => {
                          const blocked = isTaskBlocked(task, blockedTaskIds);
                          return (
                            <div
                              key={task.id}
                              onClick={() => onOpenTask(task.id)}
                              className={cn("relative cursor-pointer rounded-xl", blocked && "ring-1 ring-[#E11D48]/60")}
                            >
                              {blocked && (
                                <div className="mb-1 flex items-center justify-end px-1 pt-1">
                                  <KzBadge
                                    variant="blocked"
                                    size="xs"
                                    className="bg-[#E11D48] border-[#BE123C]"
                                    icon={<AlertOctagon className="h-2.5 w-2.5" />}
                                  >
                                    Đang bị chặn
                                  </KzBadge>
                                </div>
                              )}
                              <TaskCard
                                task={task}
                                members={membersByProject[task.projectId]}
                                onAssign={onAssign}
                                projectTag={projectTags?.[task.projectId]}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
