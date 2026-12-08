"use client";

import * as React from "react";
import type { TaskDependencyDto } from "@/lib/types";
import { computeGanttBarGeometry, type FlatWbsRow, type GanttBarGeometry } from "@/lib/plan06-ui-logic";
import { drawGanttCanvasFrame } from "./gantt-canvas-draw";

export interface GanttCanvasLayerProps {
  rows: FlatWbsRow[];
  edges: TaskDependencyDto[];
  criticalTaskIds: ReadonlySet<string>;
  showCriticalPath: boolean;
  showBaseline: boolean;
  rangeStartMs: number;
  totalDays: number;
  pxPerDay: number;
  rowHeight: number;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  onScrollSync: (scrollTop: number) => void;
  cycleFlashEdge: { fromId: string; toId: string } | null;
  onCreateDependency: (blockerId: string, blockedId: string) => void;
  onOpenTask: (taskId: string) => void;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function GanttCanvasLayer(props: GanttCanvasLayerProps) {
  const { rows, edges, criticalTaskIds, showCriticalPath, showBaseline, rangeStartMs, totalDays, pxPerDay, rowHeight, scrollRef, onScrollSync, cycleFlashEdge, onCreateDependency, onOpenTask } = props;
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [scrollState, setScrollState] = React.useState({ top: 0, left: 0 });
  const [dragLink, setDragLink] = React.useState<{ fromId: string; x0: number; y0: number; x1: number; y1: number } | null>(null);

  const totalWidth = Math.max(800, Math.round(totalDays * pxPerDay));
  const totalHeight = Math.max(300, rows.length * rowHeight);

  const barMap = React.useMemo(() => {
    const map = new Map<string, GanttBarGeometry>();
    rows.forEach((row, idx) => {
      map.set(row.task.id, computeGanttBarGeometry(row.task, rangeStartMs, pxPerDay, idx, rowHeight));
    });
    return map;
  }, [rows, rangeStartMs, pxPerDay, rowHeight]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const container = scrollRef.current;
    if (!canvas || !container) return;

    const frame = requestAnimationFrame(() => {
      const vw = container.clientWidth || 800;
      const vh = container.clientHeight || 400;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawGanttCanvasFrame({
        ctx, vw, vh, sx: scrollState.left, sy: scrollState.top,
        isDark: document.documentElement.classList.contains("dark"),
        rows, edges, barMap, criticalTaskIds, showCriticalPath, showBaseline,
        rangeStartMs, totalDays, pxPerDay, rowHeight, cycleFlashEdge, dragLink,
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [rows, edges, barMap, criticalTaskIds, showCriticalPath, showBaseline, rangeStartMs, totalDays, pxPerDay, rowHeight, scrollState, cycleFlashEdge, dragLink, scrollRef]);

  const hitTest = (clientX: number, clientY: number) => {
    const rect = scrollRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = clientX - rect.left + scrollState.left;
    const y = clientY - rect.top + scrollState.top;
    const row = rows[Math.floor(y / rowHeight)];
    if (!row) return null;
    const g = barMap.get(row.task.id);
    if (!g) return null;
    const onHandle = Math.abs(x - (g.x + g.width + 4)) <= 10 && y >= g.y - 4 && y <= g.y + g.height + 4;
    const onBar = x >= g.x && x <= g.x + g.width && y >= g.y && y <= g.y + g.height;
    return { taskId: row.task.id, x, y, onHandle, onBar, g };
  };

  return (
    <div className="flex flex-1 min-w-0 flex-col overflow-hidden">
      <div className="h-10 shrink-0 overflow-hidden border-b border-line bg-surface-2/60">
        <div
          style={{ width: totalWidth, transform: `translateX(${-scrollState.left}px)` }}
          className="flex h-full items-center text-[10px] font-mono tabular-nums text-muted"
        >
          {Array.from({ length: Math.min(totalDays, 120) }).map((_, i) => {
            const dt = new Date(rangeStartMs + i * DAY_MS);
            const showMonth = pxPerDay >= 36 || dt.getDate() === 1 || dt.getDay() === 1;
            const label = pxPerDay >= 20 || i % 5 === 0
              ? (showMonth ? `${dt.getDate()}/${dt.getMonth() + 1}` : `${dt.getDate()}`)
              : "";
            return (
              <div key={i} style={{ width: pxPerDay }} className="flex h-full shrink-0 items-center justify-center border-r border-line/50 px-0.5">
                {label}
              </div>
            );
          })}
        </div>
      </div>

      <div
        ref={scrollRef}
        onScroll={(e) => {
          const t = e.currentTarget.scrollTop;
          const l = e.currentTarget.scrollLeft;
          setScrollState({ top: t, left: l });
          onScrollSync(t);
        }}
        onPointerDown={(e) => {
          const hit = hitTest(e.clientX, e.clientY);
          if (!hit) return;
          if (hit.onHandle) {
            setDragLink({ fromId: hit.taskId, x0: hit.g.x + hit.g.width + 4, y0: hit.g.y + hit.g.height / 2, x1: hit.x, y1: hit.y });
          } else if (hit.onBar) {
            onOpenTask(hit.taskId);
          }
        }}
        onPointerMove={(e) => {
          if (!dragLink) return;
          const rect = scrollRef.current?.getBoundingClientRect();
          if (!rect) return;
          setDragLink((prev) => (prev ? { ...prev, x1: e.clientX - rect.left + scrollState.left, y1: e.clientY - rect.top + scrollState.top } : null));
        }}
        onPointerUp={(e) => {
          if (!dragLink) return;
          const hit = hitTest(e.clientX, e.clientY);
          if (hit && hit.taskId !== dragLink.fromId) onCreateDependency(dragLink.fromId, hit.taskId);
          setDragLink(null);
        }}
        className="relative flex-1 overflow-auto bg-background cursor-crosshair"
      >
        <div style={{ width: totalWidth, height: totalHeight }} />
        <canvas ref={canvasRef} className="pointer-events-none sticky left-0 top-0" style={{ marginTop: -totalHeight }} />
      </div>
    </div>
  );
}
