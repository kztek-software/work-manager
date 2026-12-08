"use client";

import * as React from "react";
import { CalendarDays, Clock, Flag, Phone } from "lucide-react";
import type { BoardProjectDto, TaskDto } from "@/lib/types";
import { groupTasksForAgenda } from "@/lib/plan06-ui-logic";
import { KzBadge } from "@/components/ui/kz-badge";
import { QuickMobileWorklogSheet } from "./quick-mobile-worklog-sheet";
import { FieldContactActionSheet } from "./field-contact-action-sheet";

export interface VerticalAgendaTimelineProps {
  tasks: TaskDto[];
  projectById: Map<string, BoardProjectDto>;
  onOpenTask: (taskId: string) => void;
  onMutated?: () => void;
}

const STATUS_BADGE: Record<string, "neutral" | "info" | "warning" | "success" | "danger"> = {
  BACKLOG: "neutral",
  TODO: "info",
  IN_PROGRESS: "brand" as "warning",
  IN_REVIEW: "warning",
  DONE: "success",
  CANCELLED: "danger",
};

export function VerticalAgendaTimeline({
  tasks,
  projectById,
  onOpenTask,
  onMutated,
}: VerticalAgendaTimelineProps) {
  const groups = React.useMemo(() => groupTasksForAgenda(tasks), [tasks]);
  const [worklogTask, setWorklogTask] = React.useState<TaskDto | null>(null);
  const [contactTask, setContactTask] = React.useState<TaskDto | null>(null);

  if (groups.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-xs text-muted">
        <CalendarDays className="h-8 w-8 opacity-40" />
        <p>Chưa có đầu việc hoặc mốc thời gian nào trong phạm vi này.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
      {groups.map((group) => (
        <section key={group.key} className="space-y-2">
          <div className="sticky top-0 z-10 flex items-center justify-between rounded-lg bg-surface/95 px-2.5 py-1.5 backdrop-blur-sm border border-line">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
              {group.key === "OVERDUE" && <Flag className="h-3.5 w-3.5 text-[#DC2626]" />}
              <span>{group.label}</span>
            </span>
            <KzBadge variant={group.key === "OVERDUE" ? "danger" : "neutral"} size="xs">
              {group.tasks.length}
            </KzBadge>
          </div>

          <div className="space-y-2">
            {group.tasks.map((task) => {
              const proj = projectById.get(task.projectId);
              const code = `${proj?.key ?? "KZ"}-${task.number}`;
              const isMilestone = task.type === "EPIC" || task.priority === "URGENT";
              return (
                <div
                  key={task.id}
                  className="flex min-h-[52px] items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => onOpenTask(task.id)}
                    className="flex min-w-0 flex-1 flex-col items-start text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-[11px] font-bold text-accent">{code}</span>
                      {isMilestone && (
                        <KzBadge variant="purple" size="xs">
                          Milestone
                        </KzBadge>
                      )}
                      <KzBadge variant={STATUS_BADGE[task.status] ?? "neutral"} size="xs">
                        {task.status}
                      </KzBadge>
                    </div>
                    <span className="mt-1 line-clamp-1 text-xs font-semibold text-foreground">
                      {task.title}
                    </span>
                    {task.dueDate && (
                      <span className="mt-0.5 text-[11px] tabular-nums text-muted">
                        Hạn: {new Date(task.dueDate).toLocaleDateString("vi-VN")}
                      </span>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {task.contactPhone && (
                      <button
                        type="button"
                        onClick={() => setContactTask(task)}
                        title="Liên hệ 1 chạm Tel / Zalo"
                        aria-label={`Liên hệ ${task.contactName || code}`}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                      >
                        <Phone className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setWorklogTask(task)}
                      title="Ghi giờ nhanh (< 10s)"
                      aria-label={`Ghi giờ cho ${code}`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface-2 text-accent hover:bg-surface-3 cursor-pointer"
                    >
                      <Clock className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {worklogTask && (
        <QuickMobileWorklogSheet
          open
          onClose={() => setWorklogTask(null)}
          projectId={worklogTask.projectId}
          taskId={worklogTask.id}
          taskCode={`${projectById.get(worklogTask.projectId)?.key ?? "KZ"}-${worklogTask.number}`}
          taskTitle={worklogTask.title}
          onLogged={onMutated}
        />
      )}

      {contactTask && (
        <FieldContactActionSheet
          open
          onClose={() => setContactTask(null)}
          contactName={contactTask.contactName}
          contactPhone={contactTask.contactPhone}
          taskCode={`${projectById.get(contactTask.projectId)?.key ?? "KZ"}-${contactTask.number}`}
        />
      )}
    </div>
  );
}
