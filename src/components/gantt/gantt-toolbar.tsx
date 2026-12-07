"use client";

import * as React from "react";
import { Flame, GitBranch, Milestone } from "lucide-react";
import type { GanttZoom } from "@/lib/plan06-ui-logic";
import { cn } from "@/lib/utils";

const ZOOM_OPTIONS: Array<{ id: GanttZoom; label: string; keyHint: string }> = [
  { id: "day", label: "Ngày", keyHint: "D" },
  { id: "week", label: "Tuần", keyHint: "W" },
  { id: "month", label: "Tháng", keyHint: "M" },
  { id: "quarter", label: "Quý", keyHint: "Q" },
];

export interface GanttToolbarProps {
  zoom: GanttZoom;
  onChangeZoom: (z: GanttZoom) => void;
  showCriticalPath: boolean;
  onToggleCriticalPath: () => void;
  criticalCount: number;
  showBaseline: boolean;
  onToggleBaseline: () => void;
  onOpenBridgeCheck: () => void;
}

export function GanttToolbar({
  zoom,
  onChangeZoom,
  showCriticalPath,
  onToggleCriticalPath,
  criticalCount,
  showBaseline,
  onToggleBaseline,
  onOpenBridgeCheck,
}: GanttToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/60 px-3 py-1.5 shrink-0">
      <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface-2/60 p-0.5">
        {ZOOM_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChangeZoom(opt.id)}
            title={`Thu phóng theo ${opt.label} (${opt.keyHint})`}
            className={cn(
              "inline-flex h-7 items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer",
              zoom === opt.id
                ? "bg-[#D94814] text-white"
                : "text-muted hover:text-foreground hover:bg-surface"
            )}
          >
            <span>{opt.label}</span>
            <kbd className="hidden lg:inline-flex rounded px-1 text-[9px] font-mono opacity-80">
              {opt.keyHint}
            </kbd>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={onToggleCriticalPath}
          className={cn(
            "inline-flex h-7.5 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer",
            showCriticalPath
              ? "border-red-500/40 bg-red-500/10 text-[#DC2626] dark:text-red-300"
              : "border-line bg-surface text-muted hover:text-foreground"
          )}
        >
          <Flame className="h-3.5 w-3.5" />
          <span>Critical Path ({criticalCount})</span>
        </button>

        <button
          type="button"
          onClick={onToggleBaseline}
          className={cn(
            "inline-flex h-7.5 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer",
            showBaseline
              ? "border-accent/40 bg-accent/10 text-accent"
              : "border-line bg-surface text-muted hover:text-foreground"
          )}
        >
          <Milestone className="h-3.5 w-3.5" />
          <span>Baseline Δ</span>
        </button>

        <button
          type="button"
          onClick={onOpenBridgeCheck}
          className="inline-flex h-7.5 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-foreground hover:bg-surface-2 cursor-pointer"
          title="Kiểm tra nối cầu DAG cho đầu việc trung gian đã hủy (EC-06)"
        >
          <GitBranch className="h-3.5 w-3.5 text-accent" />
          <span>Cầu nối EC-06</span>
        </button>
      </div>
    </div>
  );
}
