"use client";

import * as React from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Check, Minus } from "lucide-react";
import type { BoardProjectDto, TaskDto } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  DENSITY_ROW_HEIGHT,
  buildVirtualGridRows,
  type GridDensity,
} from "./wbs-tree-utils";
import { KzVirtualGridRow } from "./kz-virtual-grid-row";

export interface KzVirtualTaskGridProps {
  tasks: TaskDto[];
  projectById: Map<string, BoardProjectDto>;
  wbsMode?: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (taskId: string) => void;
  onToggleSelectAll: (allIds: string[]) => void;
  onOpenTask: (taskId: string) => void;
  blockedTaskIds?: Set<string>;
}

const DENSITY_OPTIONS: Array<{ id: GridDensity; label: string }> = [
  { id: "compact", label: "Compact 32px" },
  { id: "standard", label: "Standard 38px" },
  { id: "touch", label: "Touch 52px" },
];

export function KzVirtualTaskGrid({
  tasks,
  projectById,
  wbsMode = false,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onOpenTask,
  blockedTaskIds,
}: KzVirtualTaskGridProps) {
  const [density, setDensity] = React.useState<GridDensity>("standard");
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(() => new Set());
  const [focusedIndex, setFocusedIndex] = React.useState<number>(0);
  const parentRef = React.useRef<HTMLDivElement | null>(null);

  const rows = React.useMemo(
    () => buildVirtualGridRows(tasks, wbsMode, expandedIds, blockedTaskIds),
    [tasks, wbsMode, expandedIds, blockedTaskIds]
  );

  const rowHeight = DENSITY_ROW_HEIGHT[density];
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    overscan: 10,
  });

  React.useEffect(() => {
    virtualizer.measure();
  }, [rowHeight, virtualizer]);

  const toggleExpand = React.useCallback((taskId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  }, []);

  const allTaskIds = React.useMemo(() => tasks.map((t) => t.id), [tasks]);
  const allSelected = allTaskIds.length > 0 && allTaskIds.every((id) => selectedIds.has(id));
  const someSelected = !allSelected && allTaskIds.some((id) => selectedIds.has(id));

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (rows.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = Math.min(rows.length - 1, focusedIndex + 1);
      setFocusedIndex(next);
      virtualizer.scrollToIndex(next, { align: "auto" });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = Math.max(0, focusedIndex - 1);
      setFocusedIndex(prev);
      virtualizer.scrollToIndex(prev, { align: "auto" });
    } else if (e.key === "ArrowRight") {
      const row = rows[focusedIndex];
      if (row && row.kind === "task" && row.hasChildren && !expandedIds.has(row.task.id)) {
        e.preventDefault();
        toggleExpand(row.task.id);
      }
    } else if (e.key === "ArrowLeft") {
      const row = rows[focusedIndex];
      if (row && row.kind === "task" && expandedIds.has(row.task.id)) {
        e.preventDefault();
        toggleExpand(row.task.id);
      }
    } else if (e.key === "Enter") {
      const row = rows[focusedIndex];
      if (row) {
        e.preventDefault();
        onOpenTask(row.task.id);
      }
    }
  };

  const virtualItems = virtualizer.getVirtualItems();

  return (
    <div className="flex flex-1 min-h-0 flex-col bg-background">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-surface/40 px-3 sm:px-4 py-1.5 text-xs shrink-0">
        <div className="flex items-center gap-2 text-muted">
          <span className="font-semibold text-foreground tabular-nums">{rows.length.toLocaleString("vi-VN")}</span>
          <span>dòng hiển thị</span>
          {wbsMode && (
            <button
              type="button"
              onClick={() => setExpandedIds((prev) => (prev.size > 0 ? new Set() : new Set(tasks.map((t) => t.id))))}
              className="inline-flex h-6 items-center rounded-md border border-line bg-surface px-2 text-[11px] font-medium text-foreground hover:bg-surface-2 cursor-pointer"
            >
              {expandedIds.size > 0 ? "Thu gọn tất cả" : "Mở rộng cây WBS"}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5">
          {DENSITY_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDensity(opt.id)}
              className={cn(
                "inline-flex h-6 items-center justify-center rounded-md px-2 text-[11px] font-medium transition-colors cursor-pointer",
                density === opt.id ? "bg-[#D94814] text-white" : "text-muted hover:text-foreground hover:bg-surface-2"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Header row — Rule R14.3 Auto-Size * flex column filling 100% width */}
      <div className="flex w-full items-center border-b border-line bg-surface-2/70 px-2 text-[11px] font-semibold uppercase tracking-wide text-muted h-9 shrink-0 select-none overflow-hidden">
        <div className="w-8 shrink-0 flex items-center justify-center">
          <button
            type="button"
            role="checkbox"
            aria-checked={allSelected ? "true" : someSelected ? "mixed" : "false"}
            aria-label="Chọn tất cả công việc"
            onClick={() => onToggleSelectAll(allTaskIds)}
            className={cn(
              "inline-flex h-4 w-4 items-center justify-center rounded border transition-colors cursor-pointer",
              allSelected || someSelected ? "border-[#D94814] bg-[#D94814] text-white" : "border-line-strong bg-surface"
            )}
          >
            {allSelected ? <Check className="h-3 w-3" /> : someSelected ? <Minus className="h-3 w-3" /> : null}
          </button>
        </div>
        <div className="w-20 shrink-0 px-1.5 whitespace-nowrap">Mã việc</div>
        <div className="flex-1 min-w-[140px] px-1.5 truncate whitespace-nowrap">Tiêu đề công việc (Auto-Size *)</div>
        <div className="w-28 shrink-0 px-1.5 hidden sm:block whitespace-nowrap">Trạng thái</div>
        <div className="w-20 shrink-0 px-1.5 hidden md:block whitespace-nowrap">Ưu tiên</div>
        <div className="w-28 shrink-0 px-1.5 hidden lg:block whitespace-nowrap">Phụ trách</div>
        <div className="w-24 shrink-0 px-1.5 hidden xl:block whitespace-nowrap">Hạn chót</div>
        <div className="w-20 shrink-0 px-1.5 text-right hidden 2xl:block whitespace-nowrap">Tiến độ</div>
      </div>

      <div
        ref={parentRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        role="grid"
        aria-label="Bảng lưới công việc ảo hóa"
        className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden focus:outline-none"
      >
        {rows.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-xs text-muted">
            Không có công việc nào khớp bộ lọc hiện tại.
          </div>
        ) : (
          <div style={{ height: `${virtualizer.getTotalSize()}px`, position: "relative", width: "100%" }}>
            {virtualItems.map((vItem) => {
              const row = rows[vItem.index];
              return (
                <KzVirtualGridRow
                  key={row.rowId}
                  row={row}
                  index={vItem.index}
                  size={vItem.size}
                  start={vItem.start}
                  project={projectById.get(row.task.projectId)}
                  wbsMode={wbsMode}
                  isExpanded={expandedIds.has(row.task.id)}
                  isSelected={row.kind === "task" && selectedIds.has(row.task.id)}
                  isFocused={focusedIndex === vItem.index}
                  onFocus={setFocusedIndex}
                  onToggleSelect={onToggleSelect}
                  onToggleExpand={toggleExpand}
                  onOpenTask={onOpenTask}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
