"use client";

import * as React from "react";
import { AlertOctagon, Check, ChevronDown, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import type { BoardProjectDto } from "@/lib/types";
import { priorityMeta, statusMeta } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { KzBadge } from "@/components/ui/kz-badge";
import type { VirtualGridRow } from "./wbs-tree-utils";

export interface KzVirtualGridRowProps {
  row: VirtualGridRow;
  index: number;
  size: number;
  start: number;
  project?: BoardProjectDto;
  wbsMode: boolean;
  isExpanded: boolean;
  isSelected: boolean;
  isFocused: boolean;
  onFocus: (index: number) => void;
  onToggleSelect: (taskId: string) => void;
  onToggleExpand: (taskId: string) => void;
  onOpenTask: (taskId: string) => void;
}

export const KzVirtualGridRow = React.memo(function KzVirtualGridRow({
  row,
  index,
  size,
  start,
  project,
  wbsMode,
  isExpanded,
  isSelected,
  isFocused,
  onFocus,
  onToggleSelect,
  onToggleExpand,
  onOpenTask,
}: KzVirtualGridRowProps) {
  const task = row.task;
  const code = project ? `${project.key}-${task.number}` : `#${task.number}`;
  const status = statusMeta(task.status);
  const priority = priorityMeta(task.priority);
  const indentPx = row.depth * 20;

  return (
    <div
      role="row"
      data-index={index}
      onClick={() => onFocus(index)}
      onDoubleClick={() => onOpenTask(task.id)}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: `${size}px`,
        transform: `translateY(${start}px)`,
      }}
      className={cn(
        "flex items-center border-b border-line/70 px-2 text-xs transition-colors",
        isSelected
          ? "bg-[#D94814]/10"
          : isFocused
          ? "bg-surface-2/80 ring-1 ring-inset ring-accent/40"
          : "hover:bg-surface-2/50"
      )}
    >
      <div className="w-8 shrink-0 flex items-center justify-center">
        {row.kind === "task" && (
          <button
            type="button"
            role="checkbox"
            aria-checked={isSelected}
            aria-label={`Chọn ${code}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelect(task.id);
            }}
            className={cn(
              "inline-flex h-4 w-4 items-center justify-center rounded border cursor-pointer",
              isSelected ? "border-[#D94814] bg-[#D94814] text-white" : "border-line-strong bg-surface"
            )}
          >
            {isSelected && <Check className="h-3 w-3" />}
          </button>
        )}
      </div>

      <div className="w-20 shrink-0 px-1.5 font-mono text-[11px] font-semibold text-muted tabular-nums truncate">
        {row.kind === "task" ? code : "↳ Sub"}
      </div>

      {/* Auto-Size * flexible Title column */}
      <div
        className="flex-1 min-w-[140px] px-1.5 flex items-center gap-1.5 overflow-hidden"
        style={{ paddingLeft: `${6 + indentPx}px` }}
      >
        {wbsMode && row.kind === "task" && row.hasChildren ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand(task.id);
            }}
            aria-label="Mở rộng hoặc thu gọn nhánh WBS"
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded hover:bg-surface-2 text-muted cursor-pointer"
          >
            {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        ) : wbsMode ? (
          <span className="w-5 shrink-0" />
        ) : null}

        {row.kind === "task" && (task.type === "EPIC" || task.type === "STORY") && (
          <KzBadge variant={task.type === "EPIC" ? "wbs-epic" : "wbs-story"} size="xs">
            {task.type}
          </KzBadge>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenTask(task.id);
          }}
          className={cn(
            "truncate text-left font-medium hover:text-accent cursor-pointer",
            row.kind === "subtask" && row.subtaskDone ? "line-through text-muted" : "text-foreground"
          )}
        >
          {row.kind === "subtask" ? row.subtaskTitle : task.title}
        </button>

        {row.isBlocked && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#E11D48] px-1.5 py-0.5 text-[10px] font-semibold text-white">
            <AlertOctagon className="h-2.5 w-2.5" />
            <span>Blocked</span>
          </span>
        )}
      </div>

      <div className="w-28 shrink-0 px-1.5 hidden sm:flex items-center">
        <KzBadge size="xs" dot dotColor={status.color}>
          {status.label}
        </KzBadge>
      </div>

      <div className="w-20 shrink-0 px-1.5 hidden md:flex items-center">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium truncate" style={{ color: priority.color }}>
          {priority.label}
        </span>
      </div>

      <div className="w-28 shrink-0 px-1.5 hidden lg:block truncate text-[11px] text-foreground">
        {task.assignee?.name ?? <span className="text-muted">Chưa giao</span>}
      </div>

      <div className="w-24 shrink-0 px-1.5 hidden xl:block font-mono text-[11px] tabular-nums text-muted whitespace-nowrap">
        {task.dueDate ? format(new Date(task.dueDate), "dd/MM/yyyy") : "—"}
      </div>

      <div className="w-20 shrink-0 px-1.5 hidden 2xl:flex items-center justify-end gap-1.5">
        <div className="h-1.5 w-10 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full bg-[#D94814]" style={{ width: `${row.progressPercent}%` }} />
        </div>
        <span className="w-7 text-right font-mono text-[10px] tabular-nums text-muted">
          {row.progressPercent}%
        </span>
      </div>
    </div>
  );
});
