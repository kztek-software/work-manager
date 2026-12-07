import { BOARD_COLUMN_STATUSES } from "@/lib/constants";
import type { MultiBoardData, TaskDto } from "@/lib/types";
import type { BoardProjectOption, BoardProjectSelection } from "@/components/board/board-project-picker";

const PRIORITY_ORDER: Record<string, number> = {
  URGENT: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

export interface BoardFilterState {
  search: string;
  sprintFilter: string;
  assigneeFilter: string;
  statusFilter: string;
  priorityFilter: string;
  timeFilter: string;
  typeFilter: string;
  sortBy: string;
  sortOrder: "asc" | "desc";
}

export function parseSelection(
  raw: string | null,
  projects: BoardProjectOption[]
): BoardProjectSelection | null {
  const value = raw?.trim();
  if (!value) return null;
  if (value.toLowerCase() === "all") return "ALL";
  const tokens = new Set(value.split(",").map((s) => s.trim()).filter(Boolean));
  const ids = projects.filter((p) => tokens.has(p.id) || tokens.has(p.key)).map((p) => p.id);
  return ids.length ? ids : null;
}

export function selectionToParam(selection: BoardProjectSelection): string {
  return selection === "ALL" ? "all" : [...selection].sort().join(",");
}

export function countActiveBoardFilters(filters: BoardFilterState): number {
  let count = 0;
  if (filters.search.trim()) count++;
  if (filters.sprintFilter !== "ALL") count++;
  if (filters.statusFilter !== "ALL") count++;
  if (filters.assigneeFilter !== "ALL") count++;
  if (filters.priorityFilter !== "ALL") count++;
  if (filters.timeFilter !== "ALL") count++;
  if (filters.typeFilter !== "ALL") count++;
  if (filters.sortBy !== "MANUAL") count++;
  return count;
}

export function filterAndSortBoardTasks(
  data: MultiBoardData | null,
  projectById: Map<string, MultiBoardData["projects"][number]>,
  filters: BoardFilterState
): {
  tasksByStatus: Record<string, TaskDto[]>;
  cancelledTasks: TaskDto[];
  totalCancelledCount: number;
} {
  const map: Record<string, TaskDto[]> = {};
  for (const s of BOARD_COLUMN_STATUSES) map[s.id] = [];
  const cancelled: TaskDto[] = [];
  if (!data) return { tasksByStatus: map, cancelledTasks: cancelled, totalCancelledCount: 0 };

  const totalCancelled = data.tasks.filter((t) => t.status === "CANCELLED").length;
  const q = filters.search.trim().toLowerCase();
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(startOfToday.getTime() + 86400000 - 1);
  const endOfWeek = new Date(startOfToday.getTime() + 7 * 86400000);

  const filtered = data.tasks.filter((t) => {
    if (q) {
      const projectKey = projectById.get(t.projectId)?.key ?? "";
      const matchKey = `${projectKey}-${t.number}`.toLowerCase().includes(q);
      const matchTitle = t.title.toLowerCase().includes(q);
      const matchDesc = t.description?.toLowerCase().includes(q);
      const matchReason = t.cancelReason?.toLowerCase().includes(q);
      if (!matchKey && !matchTitle && !matchDesc && !matchReason) return false;
    }

    if (filters.sprintFilter !== "ALL") {
      if (filters.sprintFilter === "NONE" && t.sprintId) return false;
      if (filters.sprintFilter !== "NONE" && t.sprintId !== filters.sprintFilter) return false;
    }

    if (filters.statusFilter === "ALL") {
      if (t.status === "CANCELLED") return false;
    } else if (t.status !== filters.statusFilter) {
      return false;
    }

    if (filters.assigneeFilter !== "ALL") {
      if (filters.assigneeFilter === "UNASSIGNED" && t.assigneeId) return false;
      if (filters.assigneeFilter !== "UNASSIGNED" && t.assigneeId !== filters.assigneeFilter) return false;
    }

    if (filters.priorityFilter !== "ALL" && t.priority !== filters.priorityFilter) return false;
    if (filters.typeFilter !== "ALL" && t.type !== filters.typeFilter) return false;

    if (filters.timeFilter !== "ALL") {
      if (filters.timeFilter === "NO_DUE_DATE" && t.dueDate) return false;
      if (filters.timeFilter === "TODAY") {
        if (!t.dueDate) return false;
        const d = new Date(t.dueDate);
        if (d < startOfToday || d > endOfToday) return false;
      }
      if (filters.timeFilter === "THIS_WEEK") {
        if (!t.dueDate) return false;
        const d = new Date(t.dueDate);
        if (d < startOfToday || d > endOfWeek) return false;
      }
      if (filters.timeFilter === "OVERDUE") {
        if (!t.dueDate || t.status === "DONE" || t.status === "CANCELLED") return false;
        const d = new Date(t.dueDate);
        if (d >= startOfToday) return false;
      }
    }
    return true;
  });

  for (const t of filtered) {
    if (t.status === "CANCELLED") cancelled.push(t);
    else (map[t.status] ??= []).push(t);
  }

  for (const s of BOARD_COLUMN_STATUSES) {
    map[s.id]?.sort((a, b) => {
      let cmp = 0;
      if (filters.sortBy === "PRIORITY") {
        cmp = (PRIORITY_ORDER[b.priority] ?? 0) - (PRIORITY_ORDER[a.priority] ?? 0);
      } else if (filters.sortBy === "DUE_DATE") {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        cmp = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      } else if (filters.sortBy === "CREATED_AT") {
        cmp = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      } else if (filters.sortBy === "STORY_POINTS") {
        cmp = (b.storyPoints ?? 0) - (a.storyPoints ?? 0);
      } else if (filters.sortBy === "TITLE") {
        cmp = a.title.localeCompare(b.title);
      } else {
        cmp = a.position - b.position;
      }
      return filters.sortOrder === "asc" ? -cmp : cmp;
    });
  }

  cancelled.sort((a, b) => {
    const ta = new Date(a.cancelledAt || a.updatedAt).getTime();
    const tb = new Date(b.cancelledAt || b.updatedAt).getTime();
    return tb - ta;
  });

  return { tasksByStatus: map, cancelledTasks: cancelled, totalCancelledCount: totalCancelled };
}
