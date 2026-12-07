"use client";

import React from "react";
import { format, isBefore, isToday, startOfDay } from "date-fns";
import { AlertTriangle, Ban, CheckSquare, Clock, Phone, Square } from "lucide-react";
import { STATUSES } from "@/lib/constants";
import { PriorityIcon } from "@/components/board/priority-icon";
import { TypeIcon } from "@/components/board/type-icon";
import { SwipeableTaskCard } from "@/components/mobile/swipeable-task-card";
import { cn } from "@/lib/utils";
import type { MyWorkTask } from "./my-work-types";

export interface MyWorkTaskRowProps {
  task: MyWorkTask;
  showProjectBadge?: boolean;
  onToggleDone: (e: React.MouseEvent) => void;
  onSwipeComplete: () => void;
  onOpenReschedule: () => void;
  onOpenReassign: () => void;
  onOpenDetail: () => void;
  isUnassignedMode?: boolean;
  assignableMembers?: { id: string; name: string; avatarColor: string; title: string | null }[];
  onQuickAssign?: (memberId: string) => void;
}

export function MyWorkTaskRow({
  task,
  showProjectBadge = false,
  onToggleDone,
  onSwipeComplete,
  onOpenReschedule,
  onOpenReassign,
  onOpenDetail,
  isUnassignedMode = false,
  assignableMembers = [],
  onQuickAssign,
}: MyWorkTaskRowProps) {
  const isDone = task.status === "DONE";
  const isCancelled = task.status === "CANCELLED";
  const isOverdue =
    task.dueDate && !isDone && !isCancelled && isBefore(new Date(task.dueDate), startOfDay(new Date()));
  const isDueToday = task.dueDate && !isDone && !isCancelled && isToday(new Date(task.dueDate));
  const doneSubtasks = task.subtasks?.filter((s) => s.done).length || 0;
  const totalSubtasks = task.subtasks?.length || 0;
  const currentStatusObj = STATUSES.find((s) => s.id === task.status) || STATUSES[0];

  return (
    <SwipeableTaskCard
      disabled={isCancelled}
      allowComplete={!isDone && !isCancelled}
      onSwipeComplete={onSwipeComplete}
      onReschedule={onOpenReschedule}
      onReassign={assignableMembers.length > 0 ? onOpenReassign : undefined}
    >
      <div
        onClick={onOpenDetail}
        className={cn(
          "flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-3 hover:bg-surface-2/80 transition-colors cursor-pointer group",
          isDone && "bg-surface-2/30 opacity-75"
        )}
      >
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          {isCancelled ? (
            <span
              onClick={(e) => e.stopPropagation()}
              className="h-5 w-5 rounded-lg inline-flex items-center justify-center shrink-0 border border-slate-500/30 bg-slate-500/10 text-slate-400 cursor-not-allowed"
              title="Công việc đã hủy"
            >
              <Ban className="h-3.5 w-3.5" />
            </span>
          ) : (
            <button
              type="button"
              onClick={onToggleDone}
              className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 h-11 w-11 sm:h-5 sm:w-5 rounded-lg inline-flex items-center justify-center shrink-0 border border-line-strong hover:border-accent hover:bg-accent/15 transition-all text-muted cursor-pointer"
              title={isDone ? "Đánh dấu chưa xong" : "Đánh dấu hoàn thành"}
            >
              {isDone ? (
                <CheckSquare className="h-4 w-4 text-emerald-500 fill-emerald-500/20" />
              ) : (
                <Square className="h-4 w-4 group-hover:text-accent" />
              )}
            </button>
          )}

          <div className="inline-flex items-center gap-1 shrink-0">
            <PriorityIcon priority={task.priority} />
            <TypeIcon type={task.type} />
          </div>

          <span className="font-mono text-xs font-black text-accent shrink-0">
            {task.project.key}-{task.number}
          </span>

          {showProjectBadge && (
            <span className="text-[10px] font-bold text-muted bg-surface-3 px-1.5 py-0.5 rounded border border-line shrink-0 truncate max-w-[110px]">
              {task.project.name}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <span
              className={cn(
                "text-xs font-bold block truncate transition-colors group-hover:text-accent",
                isDone ? "text-muted line-through" : "text-foreground"
              )}
              title={task.title}
            >
              {task.title}
            </span>
            {isCancelled && task.cancelReason && (
              <span className="text-[11px] text-slate-500 block truncate">
                Lý do: {task.cancelReason}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-2.5 sm:shrink-0 self-end sm:self-auto text-xs">
          {isUnassignedMode && onQuickAssign && assignableMembers.length > 0 && (
            <div onClick={(e) => e.stopPropagation()} className="w-[140px] shrink-0 flex justify-end">
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) onQuickAssign(e.target.value);
                }}
                className="w-full h-[26px] px-2 text-[10.5px] font-bold bg-accent/15 border border-accent/40 text-accent rounded-lg cursor-pointer hover:bg-accent/25 focus:outline-none truncate"
                title="Phân công ngay"
              >
                <option value="" disabled>
                  Phân công...
                </option>
                {assignableMembers.map((m) => (
                  <option key={m.id} value={m.id} className="bg-surface text-foreground">
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {totalSubtasks > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-surface-2 border border-line px-2 py-0.5 text-[10.5px] font-semibold text-muted">
              <CheckSquare className="h-3 w-3" />
              <span>
                {doneSubtasks}/{totalSubtasks}
              </span>
            </span>
          )}

          {task.dueDate && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10.5px] font-semibold border",
                isOverdue
                  ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30 font-bold"
                  : isDueToday
                  ? "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30 font-bold"
                  : "bg-surface-2 text-muted border-line"
              )}
            >
              {isOverdue ? <AlertTriangle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
              <span>
                {isOverdue ? "Quá hạn: " : isDueToday ? "Hôm nay: " : ""}
                {format(new Date(task.dueDate), "dd/MM")}
              </span>
            </span>
          )}

          <div
            className={cn(
              "sm:w-[145px] shrink-0 items-center justify-end",
              task.contactName || task.contactPhone ? "flex max-w-[145px]" : "hidden sm:flex"
            )}
          >
            {task.contactName || task.contactPhone ? (
              <span
                className="w-full inline-flex items-center gap-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 px-2 py-0.5 text-[10.5px] font-semibold"
                title={`Người liên hệ: ${task.contactName || ""} ${task.contactPhone || ""}`}
              >
                <Phone className="h-3 w-3 shrink-0" />
                <span className="truncate flex-1 text-left">{task.contactName || task.contactPhone}</span>
              </span>
            ) : (
              <span className="text-[10px] text-muted/30 italic hidden sm:inline-block pr-2 select-none">—</span>
            )}
          </div>

          <div className="w-[96px] sm:w-[105px] shrink-0 flex justify-end">
            <span
              className="w-full h-[22px] px-1.5 inline-flex items-center justify-center rounded-lg text-[10.5px] font-bold border truncate text-center"
              style={{
                backgroundColor: `${currentStatusObj.color}18`,
                color: currentStatusObj.color,
                borderColor: `${currentStatusObj.color}35`,
              }}
              title={currentStatusObj.label}
            >
              {currentStatusObj.label}
            </span>
          </div>
        </div>
      </div>
    </SwipeableTaskCard>
  );
}
