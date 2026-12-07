import { describe, expect, it } from "vitest";
import {
  buildMergedConflictPatch,
  classifyWorkloadPercent,
  computeBaselineDeltaDays,
  computeGanttBarGeometry,
  detectSlashCommand,
  findBridgeCandidates,
  flattenWbsTree,
  groupTasksForAgenda,
  isVnHolidayOrWeekend,
  parseTaskMentions,
  type GanttTaskLike,
} from "@/lib/plan06-ui-logic";
import type { TaskDto } from "@/lib/types";

function makeTask(overrides: Partial<GanttTaskLike> = {}): GanttTaskLike {
  return {
    id: overrides.id ?? "t1",
    projectId: "p1",
    sprintId: null,
    number: overrides.number ?? 1,
    title: overrides.title ?? "Task mẫu",
    description: null,
    type: overrides.type ?? "TASK",
    status: overrides.status ?? "TODO",
    priority: overrides.priority ?? "MEDIUM",
    storyPoints: null,
    position: 0,
    assigneeId: null,
    creatorId: "u1",
    dueDate: overrides.dueDate ?? "2026-12-10T10:00:00.000Z",
    startedAt: overrides.startedAt ?? "2026-12-08T10:00:00.000Z",
    completedAt: null,
    createdAt: "2026-12-07T08:00:00.000Z",
    updatedAt: "2026-12-07T08:00:00.000Z",
    assignee: null,
    labels: [],
    subtasks: [],
    _count: { comments: 0 },
    ...overrides,
  };
}

describe("PLAN-06 UI Logic — Gantt, Workload, Docs Slash, Agenda & 409 Merge", () => {
  it("1. Gantt geometry, baseline delta days & VN holiday/weekend shading", () => {
    expect(isVnHolidayOrWeekend(new Date("2026-09-02T09:00:00"))).toBe(true);
    expect(isVnHolidayOrWeekend(new Date("2026-04-30T09:00:00"))).toBe(true);
    expect(isVnHolidayOrWeekend(new Date("2026-12-05T09:00:00"))).toBe(true); // Sat
    expect(isVnHolidayOrWeekend(new Date("2026-12-08T09:00:00"))).toBe(false); // Tue

    expect(computeBaselineDeltaDays("2026-12-15T00:00:00Z", "2026-12-10T00:00:00Z")).toBe(5);
    expect(computeBaselineDeltaDays("2026-12-08T00:00:00Z", "2026-12-10T00:00:00Z")).toBe(-2);
    expect(computeBaselineDeltaDays(null, "2026-12-10T00:00:00Z")).toBeNull();

    const task = makeTask({
      startedAt: "2026-12-08T00:00:00Z",
      dueDate: "2026-12-12T00:00:00Z",
      baselineStartAt: "2026-12-07T00:00:00Z",
      baselineDueAt: "2026-12-10T00:00:00Z",
    });
    const rangeStart = new Date("2026-12-01T00:00:00Z").getTime();
    const geom = computeGanttBarGeometry(task, rangeStart, 20, 2, 40);
    expect(geom.x).toBe(140);
    expect(geom.width).toBe(80);
    expect(geom.y).toBe(88);
    expect(geom.baselineX).toBe(120);
    expect(geom.baselineWidth).toBe(60);
    expect(geom.deltaDays).toBe(2);
  });

  it("2. WBS 4-tier tree flatten & EC-06 cancelled mid-task DAG bridge candidates", () => {
    const tEpic = makeTask({ id: "e1", number: 1, type: "EPIC", parentId: null });
    const tStory = makeTask({ id: "s1", number: 2, type: "STORY", parentId: "e1" });
    const tTask = makeTask({ id: "t1", number: 3, type: "TASK", parentId: "s1" });

    const expanded = flattenWbsTree([tEpic, tStory, tTask], new Set());
    expect(expanded.map((r) => [r.task.id, r.depth])).toEqual([
      ["e1", 0],
      ["s1", 1],
      ["t1", 2],
    ]);

    const collapsed = flattenWbsTree([tEpic, tStory, tTask], new Set(["e1"]));
    expect(collapsed.map((r) => r.task.id)).toEqual(["e1"]);

    const pairs = findBridgeCandidates("B", [
      { blockerTaskId: "A", blockedTaskId: "B" },
      { blockerTaskId: "B", blockedTaskId: "C" },
      { blockerTaskId: "B", blockedTaskId: "D" },
    ]);
    expect(pairs).toEqual([
      { blockerTaskId: "A", blockedTaskId: "C" },
      { blockerTaskId: "A", blockedTaskId: "D" },
    ]);
  });

  it("3. Workload Heatmap 4 color thresholds (<50%, 50–95%, 96–110%, >110%)", () => {
    expect(classifyWorkloadPercent(35).bucket).toBe("UNDER");
    expect(classifyWorkloadPercent(50).bucket).toBe("OPTIMAL");
    expect(classifyWorkloadPercent(95).bucket).toBe("OPTIMAL");
    expect(classifyWorkloadPercent(96).bucket).toBe("HIGH");
    expect(classifyWorkloadPercent(110).bucket).toBe("HIGH");
    expect(classifyWorkloadPercent(111).bucket).toBe("OVERLOADED");
  });

  it("4. Project Docs Slash /task detector & live @Task mention parser", () => {
    expect(detectSlashCommand("Xin chào /tas")).toEqual({
      active: true,
      query: "tas",
      startIndex: 9,
    });
    expect(detectSlashCommand("Không có lệnh")).toEqual({
      active: false,
      query: "",
      startIndex: -1,
    });

    const mentions = parseTaskMentions("Kiểm tra @[KZ-101] và @DEV-42 trước khi triển khai.");
    expect(mentions.map((m) => m.code)).toEqual(["KZ-101", "DEV-42"]);
  });

  it("5. Mobile Vertical Agenda grouping excludes CANCELLED and groups chronologically", () => {
    const now = new Date("2026-12-07T10:00:00");
    const tasks: TaskDto[] = [
      makeTask({ id: "overdue", dueDate: "2026-12-05T10:00:00", status: "IN_PROGRESS" }),
      makeTask({ id: "today", dueDate: "2026-12-07T15:00:00", status: "TODO" }),
      makeTask({ id: "tomorrow", dueDate: "2026-12-08T11:00:00", status: "TODO" }),
      makeTask({ id: "week", dueDate: "2026-12-11T11:00:00", status: "TODO" }),
      makeTask({ id: "cancelled", dueDate: "2026-12-07T12:00:00", status: "CANCELLED" }),
    ];

    const groups = groupTasksForAgenda(tasks, now);
    expect(groups.map((g) => g.key)).toEqual(["OVERDUE", "TODAY", "TOMORROW", "THIS_WEEK"]);
    expect(groups.flatMap((g) => g.tasks.map((t) => t.id))).not.toContain("cancelled");
  });

  it("6. HTTP 409 Field Conflict merge builds patch with chosen fields and serverVersion", () => {
    const merged = buildMergedConflictPatch(
      {
        serverVersion: 7,
        conflictingFields: ["title", "priority"],
        clientPatch: { title: "Tiêu đề mới của tôi", priority: "HIGH", description: "Mô tả thêm" },
        serverState: { title: "Tiêu đề trên server", priority: "URGENT" },
      },
      { title: "client", priority: "server" }
    );

    expect(merged.baseVersion).toBe(7);
    expect(merged.patch).toEqual({
      title: "Tiêu đề mới của tôi",
      priority: "URGENT",
      description: "Mô tả thêm",
    });
  });
});
