import type { TaskDto } from "@/lib/types";

export type GridDensity = "compact" | "standard" | "touch";

export const DENSITY_ROW_HEIGHT: Record<GridDensity, number> = {
  compact: 32,
  standard: 38,
  touch: 52,
};

export interface VirtualGridRow {
  rowId: string;
  kind: "task" | "subtask";
  depth: number; // 0: EPIC/Root, 1: STORY, 2: TASK, 3: Subtask
  task: TaskDto;
  subtaskId?: string;
  subtaskTitle?: string;
  subtaskDone?: boolean;
  hasChildren: boolean;
  childCount: number;
  isBlocked: boolean;
  progressPercent: number;
}

export function isTaskBlocked(task: TaskDto, blockedTaskIds?: Set<string>): boolean {
  if (blockedTaskIds?.has(task.id)) return true;
  return Boolean((task as TaskDto & { isBlocked?: boolean }).isBlocked);
}

export function computeTaskProgress(task: TaskDto): number {
  if (typeof task.progressPercent === "number" && task.progressPercent > 0) {
    return Math.min(100, Math.max(0, Math.round(task.progressPercent)));
  }
  if (task.status === "DONE") return 100;
  const subs = task.subtasks ?? [];
  if (subs.length === 0) return 0;
  const done = subs.filter((s) => s.done).length;
  return Math.round((done / subs.length) * 100);
}

/**
 * Trải phẳng cây WBS 4 tầng (EPIC -> STORY -> TASK -> Subtask)
 * theo danh sách `expandedIds` để cấp cho `@tanstack/react-virtual`.
 */
export function buildVirtualGridRows(
  tasks: TaskDto[],
  wbsMode: boolean,
  expandedIds: Set<string>,
  blockedTaskIds?: Set<string>
): VirtualGridRow[] {
  if (!wbsMode) {
    return tasks.map((task) => ({
      rowId: task.id,
      kind: "task",
      depth: 0,
      task,
      hasChildren: (task.subtasks?.length ?? 0) > 0,
      childCount: task.subtasks?.length ?? 0,
      isBlocked: isTaskBlocked(task, blockedTaskIds),
      progressPercent: computeTaskProgress(task),
    }));
  }

  const taskMap = new Map<string, TaskDto>();
  const childrenByParent = new Map<string, TaskDto[]>();
  const roots: TaskDto[] = [];

  for (const t of tasks) taskMap.set(t.id, t);

  for (const t of tasks) {
    const pid = t.parentId ?? null;
    if (pid && taskMap.has(pid) && pid !== t.id) {
      const list = childrenByParent.get(pid) ?? [];
      list.push(t);
      childrenByParent.set(pid, list);
    } else {
      roots.push(t);
    }
  }

  const rows: VirtualGridRow[] = [];
  const visited = new Set<string>();

  const visit = (task: TaskDto, depth: number) => {
    if (visited.has(task.id)) return;
    visited.add(task.id);

    const childTasks = childrenByParent.get(task.id) ?? [];
    const subtasks = task.subtasks ?? [];
    const totalChildren = childTasks.length + subtasks.length;
    const clampedDepth = Math.min(2, depth);

    rows.push({
      rowId: task.id,
      kind: "task",
      depth: clampedDepth,
      task,
      hasChildren: totalChildren > 0,
      childCount: totalChildren,
      isBlocked: isTaskBlocked(task, blockedTaskIds),
      progressPercent: computeTaskProgress(task),
    });

    if (!expandedIds.has(task.id)) return;

    for (const child of childTasks) {
      visit(child, clampedDepth + 1);
    }

    for (const sub of subtasks) {
      rows.push({
        rowId: `${task.id}::sub::${sub.id}`,
        kind: "subtask",
        depth: Math.min(3, clampedDepth + 1),
        task,
        subtaskId: sub.id,
        subtaskTitle: sub.title,
        subtaskDone: sub.done,
        hasChildren: false,
        childCount: 0,
        isBlocked: false,
        progressPercent: sub.done ? 100 : 0,
      });
    }
  };

  for (const root of roots) {
    visit(root, 0);
  }

  return rows;
}
