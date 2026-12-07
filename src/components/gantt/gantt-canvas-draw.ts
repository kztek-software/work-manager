import type { TaskDependencyDto } from "@/lib/types";
import {
  isVnHolidayOrWeekend,
  type FlatWbsRow,
  type GanttBarGeometry,
} from "@/lib/plan06-ui-logic";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface GanttDrawParams {
  ctx: CanvasRenderingContext2D;
  vw: number;
  vh: number;
  sx: number;
  sy: number;
  isDark: boolean;
  rows: FlatWbsRow[];
  edges: TaskDependencyDto[];
  barMap: Map<string, GanttBarGeometry>;
  criticalTaskIds: ReadonlySet<string>;
  showCriticalPath: boolean;
  showBaseline: boolean;
  rangeStartMs: number;
  totalDays: number;
  pxPerDay: number;
  rowHeight: number;
  cycleFlashEdge: { fromId: string; toId: string } | null;
  dragLink: { x0: number; y0: number; x1: number; y1: number } | null;
}

export function drawGanttCanvasFrame(p: GanttDrawParams): void {
  const { ctx, vw, vh, sx, sy, isDark, rows, edges, barMap, criticalTaskIds, showCriticalPath, showBaseline, rangeStartMs, totalDays, pxPerDay, rowHeight, cycleFlashEdge, dragLink } = p;
  ctx.clearRect(0, 0, vw, vh);

  const startDay = Math.max(0, Math.floor(sx / pxPerDay) - 1);
  const endDay = Math.min(totalDays, Math.ceil((sx + vw) / pxPerDay) + 1);
  for (let d = startDay; d < endDay; d += 1) {
    const dt = new Date(rangeStartMs + d * DAY_MS);
    const x = d * pxPerDay - sx;
    if (isVnHolidayOrWeekend(dt)) {
      ctx.fillStyle = isDark ? "rgba(148,163,184,0.08)" : "rgba(15,23,42,0.045)";
      ctx.fillRect(x, 0, pxPerDay, vh);
    }
    ctx.strokeStyle = isDark ? "rgba(148,163,184,0.10)" : "rgba(15,23,42,0.07)";
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, vh);
    ctx.stroke();
  }

  const todayX = ((Date.now() - rangeStartMs) / DAY_MS) * pxPerDay - sx;
  if (todayX >= 0 && todayX <= vw) {
    ctx.strokeStyle = "#D94814";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(todayX, 0);
    ctx.lineTo(todayX, vh);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const firstRow = Math.max(0, Math.floor(sy / rowHeight) - 1);
  const lastRow = Math.min(rows.length - 1, Math.ceil((sy + vh) / rowHeight) + 1);
  for (let i = firstRow; i <= lastRow; i += 1) {
    const row = rows[i];
    const g = barMap.get(row.task.id);
    if (!g) continue;
    const bx = g.x - sx;
    const by = g.y - sy;

    ctx.strokeStyle = isDark ? "rgba(148,163,184,0.08)" : "rgba(15,23,42,0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, (i + 1) * rowHeight - sy);
    ctx.lineTo(vw, (i + 1) * rowHeight - sy);
    ctx.stroke();

    if (showBaseline && g.baselineX !== null && g.baselineWidth !== null) {
      ctx.fillStyle = isDark ? "rgba(148,163,184,0.32)" : "rgba(100,116,139,0.28)";
      ctx.fillRect(g.baselineX - sx, by + g.height + 2, g.baselineWidth, 5);
    }

    const isCrit = showCriticalPath && criticalTaskIds.has(row.task.id);
    const pct = Math.min(100, Math.max(0, row.task.progressPercent ?? (row.task.status === "DONE" ? 100 : 0)));
    ctx.fillStyle = isCrit ? "rgba(220,38,38,0.20)" : isDark ? "rgba(56,189,248,0.22)" : "rgba(37,99,235,0.16)";
    ctx.beginPath();
    ctx.roundRect(bx, by, g.width, g.height, 6);
    ctx.fill();

    ctx.fillStyle = isCrit ? "#DC2626" : row.task.status === "DONE" ? "#059669" : "#D94814";
    ctx.beginPath();
    ctx.roundRect(bx, by, Math.max(4, (g.width * pct) / 100), g.height, 6);
    ctx.fill();

    if (isCrit) {
      ctx.strokeStyle = "#DC2626";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, g.width, g.height, 6);
      ctx.stroke();
    }

    ctx.fillStyle = "#D94814";
    ctx.beginPath();
    ctx.arc(bx + g.width + 4, by + g.height / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const edge of edges) {
    const a = barMap.get(edge.blockerTaskId);
    const b = barMap.get(edge.blockedTaskId);
    if (!a || !b) continue;
    const x1 = a.x + a.width - sx;
    const y1 = a.y + a.height / 2 - sy;
    const x2 = b.x - sx;
    const y2 = b.y + b.height / 2 - sy;
    if (Math.max(y1, y2) < -40 || Math.min(y1, y2) > vh + 40) continue;

    const isCritEdge = showCriticalPath && criticalTaskIds.has(edge.blockerTaskId) && criticalTaskIds.has(edge.blockedTaskId);
    ctx.strokeStyle = isCritEdge ? "#DC2626" : isDark ? "#94A3B8" : "#64748B";
    ctx.lineWidth = isCritEdge ? 2 : 1.25;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(x1 + 24, y1, x2 - 24, y2, x2, y2);
    ctx.stroke();
  }

  if (cycleFlashEdge) {
    const a = barMap.get(cycleFlashEdge.fromId);
    const b = barMap.get(cycleFlashEdge.toId);
    if (a && b) {
      ctx.strokeStyle = "#DC2626";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(a.x + a.width - sx, a.y + a.height / 2 - sy);
      ctx.lineTo(b.x - sx, b.y + b.height / 2 - sy);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  if (dragLink) {
    ctx.strokeStyle = "#D94814";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(dragLink.x0 - sx, dragLink.y0 - sy);
    ctx.lineTo(dragLink.x1 - sx, dragLink.y1 - sy);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
