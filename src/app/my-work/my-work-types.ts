import { addDays, endOfDay, isBefore, isToday, startOfDay } from "date-fns";
import type { ProjectDto, TaskDto } from "@/lib/types";

export type MyWorkTask = TaskDto & { project: ProjectDto };

export interface MyWorkProjectMember {
  projectId: string;
  role?: string;
  user: {
    id: string;
    name: string;
    email?: string;
    avatarColor: string;
    title: string | null;
    team?: { id: string; name: string; color: string } | null;
  };
}

export interface MyWorkStats {
  total: number;
  cancelled?: number;
  todo: number;
  inProgress: number;
  inReview: number;
  done: number;
  overdue: number;
  dueToday: number;
  unassigned?: number;
}

export interface MyWorkData {
  tasks: MyWorkTask[];
  unassignedTasks?: MyWorkTask[];
  projectMembers?: MyWorkProjectMember[];
  isAdmin?: boolean;
  projects: ProjectDto[];
  stats: MyWorkStats;
}

export type ReschedulePreset = "TODAY" | "TOMORROW" | "NEXT_3_DAYS" | "NEXT_WEEK" | "CLEAR";

export function resolveRescheduleDueDate(preset: ReschedulePreset, now = new Date()): string | null {
  if (preset === "CLEAR") return null;
  const base = startOfDay(now);
  if (preset === "TODAY") return endOfDay(base).toISOString();
  if (preset === "TOMORROW") return endOfDay(addDays(base, 1)).toISOString();
  if (preset === "NEXT_3_DAYS") return endOfDay(addDays(base, 3)).toISOString();
  return endOfDay(addDays(base, 7)).toISOString();
}

export function computeUnassignedStats(list: MyWorkTask[]): MyWorkStats {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  let todo = 0;
  let inProgress = 0;
  let inReview = 0;
  let done = 0;
  let cancelled = 0;
  let overdue = 0;
  let dueToday = 0;

  for (const t of list) {
    if (t.status === "DONE") done += 1;
    else if (t.status === "CANCELLED") cancelled += 1;
    else {
      if (t.status === "IN_PROGRESS") inProgress += 1;
      else if (t.status === "IN_REVIEW") inReview += 1;
      else todo += 1;

      if (t.dueDate) {
        const d = new Date(t.dueDate);
        if (d < todayStart) overdue += 1;
        else if (d >= todayStart && d <= todayEnd) dueToday += 1;
      }
    }
  }

  return {
    total: list.length - cancelled,
    cancelled,
    todo,
    inProgress,
    inReview,
    done,
    overdue,
    dueToday,
  };
}

export function filterMyWorkTasks(
  tasks: MyWorkTask[],
  filters: {
    search: string;
    projectId: string;
    status: string;
    priority: string;
  }
): MyWorkTask[] {
  const q = filters.search.trim().toLowerCase();
  const todayStart = startOfDay(new Date());

  return tasks.filter((task) => {
    if (q) {
      const matchesTitle = task.title.toLowerCase().includes(q);
      const matchesKey = `${task.project.key}-${task.number}`.toLowerCase().includes(q);
      const matchesProject = task.project.name.toLowerCase().includes(q);
      const matchesContact = (task.contactName || "").toLowerCase().includes(q);
      if (!matchesTitle && !matchesKey && !matchesProject && !matchesContact) return false;
    }

    if (filters.projectId !== "ALL" && task.projectId !== filters.projectId) return false;
    if (filters.priority !== "ALL" && task.priority !== filters.priority) return false;

    const st = filters.status;
    if (st === "ALL") return task.status !== "CANCELLED";
    if (st === "CANCELLED") return task.status === "CANCELLED";
    if (st === "TODO") return task.status === "TODO" || task.status === "BACKLOG";
    if (st === "IN_PROGRESS") return task.status === "IN_PROGRESS";
    if (st === "IN_REVIEW") return task.status === "IN_REVIEW";
    if (st === "DONE") return task.status === "DONE";
    if (st === "OVERDUE") {
      return Boolean(
        task.dueDate &&
          task.status !== "DONE" &&
          task.status !== "CANCELLED" &&
          isBefore(new Date(task.dueDate), todayStart)
      );
    }
    if (st === "DUE_TODAY") {
      return Boolean(
        task.dueDate &&
          task.status !== "DONE" &&
          task.status !== "CANCELLED" &&
          isToday(new Date(task.dueDate))
      );
    }
    return true;
  });
}
