"use client";

import * as React from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ChevronDown, ChevronRight, Layers } from "lucide-react";
import type { BoardProjectDto } from "@/lib/types";
import type { FlatWbsRow } from "@/lib/plan06-ui-logic";
import { computeBaselineDeltaDays } from "@/lib/plan06-ui-logic";
import { cn } from "@/lib/utils";

export interface GanttWbsTreeProps {
  rows: FlatWbsRow[];
  projectById: Map<string, BoardProjectDto>;
  rowHeight: number;
  width: number;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  onScrollSync: (scrollTop: number) => void;
  collapsedIds: ReadonlySet<string>;
  onToggleCollapse: (taskId: string) => void;
  criticalTaskIds: ReadonlySet<string>;
  showBaseline: boolean;
  onOpenTask: (taskId: string) => void;
}

const DEPTH_BADGE: Record<number, { label: string; cls: string }> = {
  0: { label: "E", cls: "bg-purple-500/15 text-purple-700 dark:text-purple-300" },
  1: { label: "S", cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  2: { label: "T", cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  3: { label: "Sub", cls: "bg-slate-500/15 text-slate-600 dark:text-slate-300" },
};

export function GanttWbsTree({
  rows,
  projectById,
  rowHeight,
  width,
  scrollRef,
  onScrollSync,
  collapsedIds,
  onToggleCollapse,
  criticalTaskIds,
  showBaseline,
  onOpenTask,
}: GanttWbsTreeProps) {
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 8,
  });

  return (
    <div
      style={{ width }}
      className="flex shrink-0 flex-col border-r border-line bg-surface select-none"
    >
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-line bg-surface-2/60 px-3 text-[11px] font-bold uppercase tracking-wide text-muted">
        <span className="inline-flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5 text-accent" />
          <span>Cây WBS ({rows.length})</span>
        </span>
        <span className="font-mono tabular-nums">Tiến độ</span>
      </div>

      <div
        ref={scrollRef}
        onScroll={(e) => onScrollSync(e.currentTarget.scrollTop)}
        className="flex-1 overflow-y-auto overflow-x-hidden"
      >
        <div
          style={{ height: virtualizer.getTotalSize(), position: "relative", width: "100%" }}
        >
          {virtualizer.getVirtualItems().map((vRow) => {
            const row = rows[vRow.index];
            const { task, depth, hasChildren } = row;
            const proj = projectById.get(task.projectId);
            const code = `${proj?.key ?? "KZ"}-${task.number}`;
            const isCollapsed = collapsedIds.has(task.id);
            const isCritical = criticalTaskIds.has(task.id);
            const delta = showBaseline
              ? computeBaselineDeltaDays(task.dueDate, task.baselineDueAt)
              : null;
            const badge = DEPTH_BADGE[depth] ?? DEPTH_BADGE[2];

            return (
              <div
                key={task.id}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: rowHeight,
                  transform: `translateY(${vRow.start}px)`,
                  paddingLeft: 8 + depth * 14,
                }}
                className={cn(
                  "flex items-center gap-1.5 border-b border-line/60 pr-2.5 text-xs hover:bg-surface-2/60 transition-colors",
                  isCritical && "bg-red-500/5"
                )}
              >
                {hasChildren ? (
                  <button
                    type="button"
                    onClick={() => onToggleCollapse(task.id)}
                    aria-label={isCollapsed ? "Mở nhánh" : "Thu gọn nhánh"}
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded hover:bg-surface-3 text-muted cursor-pointer"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                ) : (
                  <span className="h-5 w-5 shrink-0" />
                )}

                <span
                  className={cn(
                    "inline-flex h-4.5 min-w-[20px] shrink-0 items-center justify-center rounded px-1 text-[9px] font-bold",
                    badge.cls
                  )}
                >
                  {badge.label}
                </span>

                <button
                  type="button"
                  onClick={() => onOpenTask(task.id)}
                  className="flex min-w-0 flex-1 items-center gap-1.5 text-left cursor-pointer"
                  title={`${code}: ${task.title}`}
                >
                  <span className="font-mono text-[10px] font-bold text-accent shrink-0">
                    {code}
                  </span>
                  <span className="truncate font-medium text-foreground">{task.title}</span>
                </button>

                {delta !== null && delta !== 0 && (
                  <span
                    title={`Trượt tiến độ Baseline: ${delta > 0 ? `+${delta}` : delta} ngày`}
                    className={cn(
                      "inline-flex shrink-0 items-center rounded px-1 py-0.5 text-[9px] font-mono font-bold tabular-nums",
                      delta > 0
                        ? "bg-red-500/15 text-[#DC2626] dark:text-red-300"
                        : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    )}
                  >
                    {delta > 0 ? `+${delta}d` : `${delta}d`}
                  </span>
                )}

                <span className="w-8 shrink-0 text-right font-mono text-[10px] tabular-nums text-muted">
                  {Math.round(task.progressPercent ?? (task.status === "DONE" ? 100 : 0))}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
