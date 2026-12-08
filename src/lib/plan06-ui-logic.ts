import type { TaskDependencyDto, TaskDto } from "@/lib/types";
import type { FieldConflictState } from "@/lib/store/normalized-store";

export type GanttZoom = "day" | "week" | "month" | "quarter";

export const GANTT_PX_PER_DAY: Record<GanttZoom, number> = {
  day: 44,
  week: 28,
  month: 10,
  quarter: 4,
};

export const DEFAULT_VN_HOLIDAYS = ["01-01", "04-30", "05-01", "09-02", "09-03"];

export function isVnHolidayOrWeekend(date: Date, extraMmDd: string[] = []): boolean {
  const dow = date.getDay();
  if (dow === 0 || dow === 6) return true;
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const mmdd = `${mm}-${dd}`;
  return DEFAULT_VN_HOLIDAYS.includes(mmdd) || extraMmDd.includes(mmdd);
}

export function computeBaselineDeltaDays(
  dueDate?: string | null,
  baselineDueAt?: string | null
): number | null {
  if (!dueDate || !baselineDueAt) return null;
  const actualMs = new Date(dueDate).getTime();
  const baseMs = new Date(baselineDueAt).getTime();
  if (Number.isNaN(actualMs) || Number.isNaN(baseMs)) return null;
  return Math.round((actualMs - baseMs) / (24 * 60 * 60 * 1000));
}

export interface GanttBarGeometry {
  x: number;
  width: number;
  y: number;
  height: number;
  baselineX: number | null;
  baselineWidth: number | null;
  deltaDays: number | null;
}

export interface GanttTaskLike extends TaskDto {
  baselineStartAt?: string | null;
  baselineDueAt?: string | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function computeGanttBarGeometry(
  task: GanttTaskLike,
  rangeStartMs: number,
  pxPerDay: number,
  rowIndex: number,
  rowHeight = 40
): GanttBarGeometry {
  const startRaw = task.startedAt ?? task.createdAt;
  const startMs = new Date(startRaw).getTime();
  const dueMs = task.dueDate ? new Date(task.dueDate).getTime() : startMs + 2 * DAY_MS;
  const safeEndMs = dueMs > startMs ? dueMs : startMs + DAY_MS;

  const x = ((startMs - rangeStartMs) / DAY_MS) * pxPerDay;
  const width = Math.max(18, ((safeEndMs - startMs) / DAY_MS) * pxPerDay);
  const y = rowIndex * rowHeight + 8;
  const height = Math.max(16, rowHeight - 18);

  let baselineX: number | null = null;
  let baselineWidth: number | null = null;
  if (task.baselineStartAt && task.baselineDueAt) {
    const bStart = new Date(task.baselineStartAt).getTime();
    const bEnd = new Date(task.baselineDueAt).getTime();
    if (!Number.isNaN(bStart) && !Number.isNaN(bEnd) && bEnd >= bStart) {
      baselineX = ((bStart - rangeStartMs) / DAY_MS) * pxPerDay;
      baselineWidth = Math.max(12, ((bEnd - bStart) / DAY_MS) * pxPerDay);
    }
  }

  return {
    x,
    width,
    y,
    height,
    baselineX,
    baselineWidth,
    deltaDays: computeBaselineDeltaDays(task.dueDate, task.baselineDueAt),
  };
}

export interface FlatWbsRow {
  task: GanttTaskLike;
  depth: number;
  hasChildren: boolean;
  childCount: number;
}

export function flattenWbsTree(
  tasks: GanttTaskLike[],
  collapsedIds: ReadonlySet<string>
): FlatWbsRow[] {
  const byParent = new Map<string, GanttTaskLike[]>();
  const idSet = new Set(tasks.map((t) => t.id));
  const roots: GanttTaskLike[] = [];

  for (const t of tasks) {
    if (t.parentId && idSet.has(t.parentId)) {
      const list = byParent.get(t.parentId) ?? [];
      list.push(t);
      byParent.set(t.parentId, list);
    } else {
      roots.push(t);
    }
  }

  const rows: FlatWbsRow[] = [];
  const visit = (node: GanttTaskLike, depth: number) => {
    const children = byParent.get(node.id) ?? [];
    rows.push({
      task: node,
      depth: Math.min(3, depth),
      hasChildren: children.length > 0,
      childCount: children.length,
    });
    if (children.length > 0 && !collapsedIds.has(node.id)) {
      for (const child of children) visit(child, depth + 1);
    }
  };

  for (const root of roots) visit(root, 0);
  return rows;
}

export function findBridgeCandidates(
  cancelledTaskId: string,
  edges: ReadonlyArray<Pick<TaskDependencyDto, "blockerTaskId" | "blockedTaskId">>
): Array<{ blockerTaskId: string; blockedTaskId: string }> {
  const incoming = edges.filter((e) => e.blockedTaskId === cancelledTaskId).map((e) => e.blockerTaskId);
  const outgoing = edges.filter((e) => e.blockerTaskId === cancelledTaskId).map((e) => e.blockedTaskId);
  const existingSet = new Set(edges.map((e) => `${e.blockerTaskId}->${e.blockedTaskId}`));
  const pairs: Array<{ blockerTaskId: string; blockedTaskId: string }> = [];

  for (const a of incoming) {
    for (const c of outgoing) {
      if (a !== c && !existingSet.has(`${a}->${c}`)) {
        pairs.push({ blockerTaskId: a, blockedTaskId: c });
      }
    }
  }
  return pairs;
}

export type WorkloadBucket = "UNDER" | "OPTIMAL" | "HIGH" | "OVERLOADED";

export function classifyWorkloadPercent(percent: number): { bucket: WorkloadBucket; label: string; cellClass: string; badgeClass: string } {
  if (percent > 110) return { bucket: "OVERLOADED", label: "Quá tải (>110%)", cellClass: "bg-red-500/15 border-red-500/40 text-red-700 dark:text-red-300", badgeClass: "bg-[#DC2626] text-white" };
  if (percent >= 96) return { bucket: "HIGH", label: "Căng tải (96–110%)", cellClass: "bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-300", badgeClass: "bg-amber-600 text-white" };
  if (percent >= 50) return { bucket: "OPTIMAL", label: "Cân bằng (50–95%)", cellClass: "bg-emerald-500/15 border-emerald-500/40 text-emerald-800 dark:text-emerald-300", badgeClass: "bg-emerald-600 text-white" };
  return { bucket: "UNDER", label: "Còn trống (<50%)", cellClass: "bg-slate-500/10 border-slate-400/30 text-slate-600 dark:text-slate-300", badgeClass: "bg-slate-500 text-white" };
}

export interface ParsedTaskMention {
  raw: string;
  code: string;
  start: number;
  end: number;
}

export function parseTaskMentions(markdown: string): ParsedTaskMention[] {
  const regex = /@(?:\[([A-Z][A-Z0-9]+-\d+)\]|([A-Z][A-Z0-9]+-\d+))/g;
  const results: ParsedTaskMention[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(markdown)) !== null) {
    const code = match[1] ?? match[2];
    results.push({
      raw: match[0],
      code,
      start: match.index,
      end: match.index + match[0].length,
    });
  }
  return results;
}

export function detectSlashCommand(textBeforeCursor: string): {
  active: boolean;
  query: string;
  startIndex: number;
} {
  const match = textBeforeCursor.match(/(?:^|\s)\/([a-zA-Z0-9_-]*)$/);
  if (!match) return { active: false, query: "", startIndex: -1 };
  const slashPos = textBeforeCursor.lastIndexOf("/");
  return { active: true, query: (match[1] ?? "").toLowerCase(), startIndex: slashPos };
}

export type AgendaGroupKey = "OVERDUE" | "TODAY" | "TOMORROW" | "THIS_WEEK" | "UPCOMING";

export interface AgendaGroup {
  key: AgendaGroupKey;
  label: string;
  tasks: TaskDto[];
}

export function groupTasksForAgenda(tasks: TaskDto[], now: Date = new Date()): AgendaGroup[] {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTomorrow = startOfToday + DAY_MS;
  const startOfDayAfter = startOfTomorrow + DAY_MS;
  const endOfWeek = startOfToday + 7 * DAY_MS;

  const buckets: Record<AgendaGroupKey, TaskDto[]> = {
    OVERDUE: [],
    TODAY: [],
    TOMORROW: [],
    THIS_WEEK: [],
    UPCOMING: [],
  };

  for (const task of tasks) {
    if (task.status === "CANCELLED") continue;
    const anchor = task.dueDate ?? task.startedAt;
    if (!anchor) {
      buckets.UPCOMING.push(task);
      continue;
    }
    const ts = new Date(anchor).getTime();
    if (ts < startOfToday && task.status !== "DONE") buckets.OVERDUE.push(task);
    else if (ts >= startOfToday && ts < startOfTomorrow) buckets.TODAY.push(task);
    else if (ts >= startOfTomorrow && ts < startOfDayAfter) buckets.TOMORROW.push(task);
    else if (ts >= startOfDayAfter && ts < endOfWeek) buckets.THIS_WEEK.push(task);
    else buckets.UPCOMING.push(task);
  }

  const defs: Array<{ key: AgendaGroupKey; label: string }> = [
    { key: "OVERDUE", label: "Quá hạn" },
    { key: "TODAY", label: "Hôm nay" },
    { key: "TOMORROW", label: "Ngày mai" },
    { key: "THIS_WEEK", label: "Tuần này" },
    { key: "UPCOMING", label: "Sắp tới" },
  ];

  return defs
    .map((d) => ({ ...d, tasks: buckets[d.key] }))
    .filter((g) => g.tasks.length > 0);
}

export function buildMergedConflictPatch(
  conflict: Pick<FieldConflictState, "conflictingFields" | "clientPatch" | "serverState" | "serverVersion">,
  choices: Record<string, "client" | "server">
): { patch: Record<string, unknown>; baseVersion: number } {
  const patch: Record<string, unknown> = { ...conflict.clientPatch };
  for (const field of conflict.conflictingFields) {
    const pick = choices[field] ?? "server";
    patch[field] = pick === "server"
      ? (conflict.serverState as Record<string, unknown>)[field]
      : (conflict.clientPatch as Record<string, unknown>)[field];
  }
  return { patch, baseVersion: conflict.serverVersion };
}
