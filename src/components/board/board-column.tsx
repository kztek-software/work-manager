"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Check, Plus } from "lucide-react";
import type { TaskDto, MemberDto, TaskProjectTag } from "@/lib/types";
import { SortableTaskCard } from "./sortable-task-card";

type Status = { id: string; label: string; color: string };

export function BoardColumn({
  status,
  tasks,
  onAddTask,
  onTaskClick,
  members,
  onAssign,
  membersByProject,
  projectTags,
  readOnlyProjectIds,
}: {
  status: Status;
  tasks: TaskDto[];
  onAddTask: () => void;
  onTaskClick: (id: string) => void;
  members?: MemberDto[];
  onAssign?: (taskId: string, userId: string | null) => void;
  // Board đa dự án: thành viên / nhãn dự án / quyền chỉ xem tra theo projectId của từng task
  membersByProject?: Record<string, MemberDto[]>;
  projectTags?: Record<string, TaskProjectTag>;
  readOnlyProjectIds?: Set<string>;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status.id });
  const points = tasks.reduce((sum, t) => sum + (t.storyPoints ?? 0), 0);

  const isDoneCol = status.id === "DONE";

  return (
    <div
      id={`board-col-${status.id}`}
      // Kéo thẻ vào cột: tô viền cả cột (ring-inset). Dùng kz-orange (hex) vì accent là var() -> /60 không sinh CSS
      className={`group/col flex w-[84vw] sm:w-auto sm:flex-1 sm:min-w-[240px] md:min-w-[260px] shrink-0 sm:shrink-0 lg:shrink flex-col h-full max-h-full rounded-lg px-1.5 pt-1 pb-1.5 transition-colors overflow-hidden ${
        isOver ? "ring-2 ring-inset ring-kz-orange/50 bg-kz-orange/5" : "bg-board-col"
      }`}
    >
      {/* Tiêu đề cột kiểu Jira: chữ hoa nhỏ + số lượng */}
      <div className="flex items-center gap-2 px-2 pt-2.5 pb-2 shrink-0">
        <span
          className="truncate text-[11.5px] font-semibold uppercase tracking-wide text-muted"
          title={status.label}
        >
          {status.label}
        </span>
        <span className="text-[11.5px] font-semibold text-muted">{tasks.length}</span>
        {isDoneCol && <Check className="h-3.5 w-3.5 text-emerald-500" strokeWidth={3} />}
        {points > 0 && (
          <span
            className="ml-auto inline-flex h-4 items-center rounded-full bg-surface-3 px-1.5 text-[10.5px] font-bold text-muted-light"
            title="Tổng story points"
          >
            {points}
          </span>
        )}
      </div>

      {/* Task List / Drop Zone */}
      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div
          ref={setNodeRef}
          // Giữ overflow-y-auto: handler wheel trong board-view.tsx tìm cột qua closest(".overflow-y-auto")
          className="board-column-scroll flex-1 min-h-0 space-y-1 overflow-y-auto overflow-x-hidden px-0.5 pb-0.5"
        >
          {tasks.map((task) => {
            const readOnly = readOnlyProjectIds?.has(task.projectId) ?? false;
            return (
              <SortableTaskCard
                key={task.id}
                task={task}
                onClick={() => onTaskClick(task.id)}
                members={membersByProject?.[task.projectId] ?? members}
                onAssign={readOnly ? undefined : onAssign}
                projectTag={projectTags?.[task.projectId]}
                dragDisabled={readOnly}
              />
            );
          })}

          {tasks.length === 0 && (
            <div className="flex h-24 items-center justify-center rounded-md border border-dashed border-line-strong px-3 text-center text-[11.5px] text-muted">
              Kéo thả thẻ vào đây
            </div>
          )}

          {/* Nút tạo nhanh cuối cột — hiện khi rê chuột vào cột (luôn hiện trên màn hình cảm ứng) */}
          <button
            onClick={onAddTask}
            className="flex w-full items-center gap-1.5 rounded-md px-2 py-2 text-[13px] font-medium text-muted hover:bg-board-card-hover hover:text-foreground cursor-pointer transition-opacity sm:opacity-0 sm:group-hover/col:opacity-100 focus-visible:opacity-100"
            title="Thêm task mới vào cột này"
          >
            <Plus className="h-4 w-4" /> Tạo công việc
          </button>
        </div>
      </SortableContext>
    </div>
  );
}
