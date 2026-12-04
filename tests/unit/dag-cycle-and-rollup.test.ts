import { describe, expect, it, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import {
  computeBlockedState,
  computeCriticalPath,
  detectDependencyCycle,
  type DagEdge,
  type DagTaskNode,
} from "@/lib/dag-cycle-checker";
import {
  buildChildHierarchyPath,
  computeNodeRollup,
  extractAncestorIdsFromPath,
  recomputeAncestorsRollup,
  sanitizeLtreeLabel,
  validateHierarchyPlacement,
  type RollupPersistenceClient,
} from "@/lib/task-rollup";

const prismaMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  project: { findUnique: vi.fn() },
  projectMember: { findUnique: vi.fn() },
  task: {
    findFirst: vi.fn(),
    findMany: vi.fn(),
  },
  taskDependency: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
  syncTombstone: {
    create: vi.fn(),
  },
  activity: {
    create: vi.fn(),
  },
  sprint: {
    findFirst: vi.fn(),
  },
  label: {
    findMany: vi.fn(),
  },
  roleDefinition: {
    findUnique: vi.fn().mockResolvedValue(null),
  },
  systemSetting: {
    findUnique: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockResolvedValue({}),
  },
  $transaction: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

import { createJwtToken } from "@/lib/auth";
import { POST as postDependencyHandler } from "@/app/api/projects/[projectId]/tasks/[taskId]/dependencies/route";
import { DELETE as deleteDependencyByIdHandler } from "@/app/api/projects/[projectId]/tasks/[taskId]/dependencies/[depId]/route";
import { POST as postProjectTaskHandler } from "@/app/api/projects/[projectId]/tasks/route";

describe("DAG Cycle Checker, Critical Path & Blocked State (A1-FEAT-03)", () => {
  it("detects self-loop, 2-node loop, and transitive cycle returning exact cycleCodes", () => {
    const nodes: DagTaskNode[] = [
      { id: "t10", code: "KZ-10", status: "TODO" },
      { id: "t12", code: "KZ-12", status: "IN_PROGRESS" },
      { id: "t15", code: "KZ-15", status: "TODO" },
      { id: "t20", code: "KZ-20", status: "TODO" },
    ];

    // 1. Tự phụ thuộc chính mình
    const selfRes = detectDependencyCycle(nodes, [], {
      blockerTaskId: "t10",
      blockedTaskId: "t10",
      type: "FINISH_TO_START",
    });
    expect(selfRes).toEqual({
      hasCycle: true,
      cycleTaskIds: ["t10", "t10"],
      cycleCodes: ["KZ-10", "KZ-10"],
    });

    // 2. Chu trình trực tiếp 2 đỉnh
    const twoNodeRes = detectDependencyCycle(
      nodes,
      [{ blockerTaskId: "t10", blockedTaskId: "t12", type: "FINISH_TO_START" }],
      { blockerTaskId: "t12", blockedTaskId: "t10", type: "FINISH_TO_START" }
    );
    expect(twoNodeRes).toEqual({
      hasCycle: true,
      cycleTaskIds: ["t10", "t12", "t10"],
      cycleCodes: ["KZ-10", "KZ-12", "KZ-10"],
    });

    // 3. Chu trình bắc cầu 3 đỉnh: KZ-10 -> KZ-12 -> KZ-15 -> KZ-10
    const existingEdges: DagEdge[] = [
      { blockerTaskId: "t10", blockedTaskId: "t12", type: "FINISH_TO_START" },
      { blockerTaskId: "t12", blockedTaskId: "t15", type: "START_TO_START" },
    ];
    const transitiveRes = detectDependencyCycle(nodes, existingEdges, {
      blockerTaskId: "t15",
      blockedTaskId: "t10",
      type: "FINISH_TO_START",
    });
    expect(transitiveRes).toEqual({
      hasCycle: true,
      cycleTaskIds: ["t10", "t12", "t15", "t10"],
      cycleCodes: ["KZ-10", "KZ-12", "KZ-15", "KZ-10"],
    });

    // 4. Cạnh hợp lệ không tạo chu trình & cạnh RELATES_TO
    const validRes = detectDependencyCycle(nodes, existingEdges, {
      blockerTaskId: "t15",
      blockedTaskId: "t20",
      type: "FINISH_TO_START",
    });
    expect(validRes).toEqual({ hasCycle: false });

    const relatesRes = detectDependencyCycle(nodes, existingEdges, {
      blockerTaskId: "t15",
      blockedTaskId: "t10",
      type: "RELATES_TO",
    });
    expect(relatesRes).toEqual({ hasCycle: false });
  });

  it("benchmarks detectDependencyCycle on 1,000 nodes / 2,500 edges in < 15ms", () => {
    const nodeCount = 1000;
    const nodes: DagTaskNode[] = [];
    const edges: DagEdge[] = [];

    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        id: `task-${i}`,
        code: `KZ-${i + 1}`,
        status: "TODO",
      });
    }

    // Dựng DAG mật độ 2.500 cạnh tiến về phía trước (i < j)
    for (let i = 0; i < nodeCount - 1; i++) {
      edges.push({
        blockerTaskId: `task-${i}`,
        blockedTaskId: `task-${i + 1}`,
        type: "FINISH_TO_START",
      });
    }
    let idx = 0;
    while (edges.length < 2500) {
      const u = idx % (nodeCount - 5);
      const step = ((idx * 7) % 4) + 2;
      const v = Math.min(nodeCount - 1, u + step);
      edges.push({
        blockerTaskId: `task-${u}`,
        blockedTaskId: `task-${v}`,
        type: "FINISH_TO_START",
      });
      idx += 1;
    }

    // Warmup JIT 1 lần rồi đo thời gian thực thi chính xác
    detectDependencyCycle(nodes, edges, {
      blockerTaskId: "task-0",
      blockedTaskId: "task-999",
      type: "FINISH_TO_START",
    });

    const t0 = performance.now();
    const cycleDetection = detectDependencyCycle(nodes, edges, {
      blockerTaskId: `task-${nodeCount - 1}`,
      blockedTaskId: "task-0",
      type: "FINISH_TO_START",
    });
    const elapsedMs = performance.now() - t0;

    expect(cycleDetection.hasCycle).toBe(true);
    if (cycleDetection.hasCycle) {
      expect(cycleDetection.cycleCodes[0]).toBe("KZ-1");
      expect(cycleDetection.cycleCodes[cycleDetection.cycleCodes.length - 1]).toBe("KZ-1");
    }
    expect(elapsedMs).toBeLessThan(15);
  });

  it("computes Critical Path (ES, EF, LS, LF, totalFloat, isCritical) and excludes CANCELLED tasks", () => {
    const nodes: DagTaskNode[] = [
      { id: "a", code: "KZ-1", status: "DONE", estimatedHours: 24 }, // 3 ngày
      { id: "b", code: "KZ-2", status: "IN_PROGRESS", estimatedHours: 32 }, // 4 ngày (nhánh dài)
      { id: "c", code: "KZ-3", status: "TODO", estimatedHours: 8 }, // 1 ngày (nhánh ngắn -> float = 3)
      { id: "d", code: "KZ-4", status: "TODO", estimatedHours: 16 }, // 2 ngày
      { id: "x", code: "KZ-99", status: "CANCELLED", estimatedHours: 80 }, // 10 ngày nhưng đã hủy -> loại trừ
    ];

    const edges: DagEdge[] = [
      { blockerTaskId: "a", blockedTaskId: "b", type: "FINISH_TO_START", lagDays: 0 },
      { blockerTaskId: "a", blockedTaskId: "c", type: "FINISH_TO_START", lagDays: 0 },
      { blockerTaskId: "b", blockedTaskId: "d", type: "FINISH_TO_START", lagDays: 0 },
      { blockerTaskId: "c", blockedTaskId: "d", type: "FINISH_TO_START", lagDays: 0 },
      { blockerTaskId: "a", blockedTaskId: "x", type: "FINISH_TO_START", lagDays: 0 },
    ];

    const res = computeCriticalPath(nodes, edges);
    expect(res.projectDurationDays).toBe(9); // 3 + 4 + 2 = 9 ngày
    expect(res.criticalCodes).toEqual(["KZ-1", "KZ-2", "KZ-4"]);
    expect(res.metricsByTaskId["x"]).toBeUndefined();

    expect(res.metricsByTaskId["c"]).toMatchObject({
      earliestStart: 3,
      earliestFinish: 4,
      latestStart: 6,
      latestFinish: 7,
      totalFloat: 3,
      isCritical: false,
    });
    expect(res.metricsByTaskId["b"]).toMatchObject({
      earliestStart: 3,
      earliestFinish: 7,
      latestStart: 3,
      latestFinish: 7,
      totalFloat: 0,
      isCritical: true,
    });
  });

  it("computes blocked state accurately and unblocks when blocker is DONE or CANCELLED (BR-03)", () => {
    const edges: DagEdge[] = [
      { blockerTaskId: "t1", blockedTaskId: "t3", type: "FINISH_TO_START" },
      { blockerTaskId: "t2", blockedTaskId: "t3", type: "FINISH_TO_START" },
    ];

    const mapBlocked = {
      t1: { id: "t1", code: "KZ-1", status: "IN_PROGRESS" },
      t2: { id: "t2", code: "KZ-2", status: "CANCELLED" },
      t3: { id: "t3", code: "KZ-3", status: "TODO" },
    };
    const r1 = computeBlockedState("t3", edges, mapBlocked);
    expect(r1).toEqual({
      isBlocked: true,
      activeBlockerIds: ["t1"],
      activeBlockerCodes: ["KZ-1"],
    });

    const mapUnblocked = {
      ...mapBlocked,
      t1: { id: "t1", code: "KZ-1", status: "DONE" },
    };
    const r2 = computeBlockedState("t3", edges, mapUnblocked);
    expect(r2.isBlocked).toBe(false);
    expect(r2.activeBlockerCodes).toEqual([]);
  });
});

describe("WBS 4-Tier ltree Hierarchy & Bottom-Up Rollup Excluding CANCELLED (BR-01..02)", () => {
  it("sanitizes ltree labels, validates 3-level Task depth, and blocks hierarchy cycles", () => {
    expect(sanitizeLtreeLabel("task:101/alpha")).toBe("task_101_alpha");
    expect(buildChildHierarchyPath("epic_1.story_2", "task-3")).toBe("epic_1.story_2.task-3");
    expect(extractAncestorIdsFromPath("epic_1.story_2.task-3", "task-3")).toEqual([
      "story_2",
      "epic_1",
    ]);

    const cycleAttempt = validateHierarchyPlacement({
      taskId: "epic_1",
      parentTask: {
        id: "story_2",
        hierarchyLevel: 2,
        hierarchyPath: "epic_1.story_2",
      },
    });
    expect(cycleAttempt.ok).toBe(false);
    if (!cycleAttempt.ok) {
      expect(cycleAttempt.status).toBe(422);
      expect(cycleAttempt.code).toBe("HIERARCHY_CYCLE_DETECTED");
    }

    const tooDeepAttempt = validateHierarchyPlacement({
      taskId: "sub_task_4",
      parentTask: {
        id: "task_3",
        hierarchyLevel: 3,
        hierarchyPath: "epic_1.story_2.task_3",
      },
    });
    expect(tooDeepAttempt.ok).toBe(false);
    if (!tooDeepAttempt.ok) {
      expect(tooDeepAttempt.status).toBe(422);
      expect(tooDeepAttempt.code).toBe("MAX_HIERARCHY_DEPTH_EXCEEDED");
    }
  });

  it("rolls up progressPercent, storyPoints & estimatedHours across 4 tiers while strictly excluding CANCELLED", async () => {
    // Cây WBS 4 tầng:
    // Epic E1 (Level 1)
    //  ├── Story S1 (Level 2)
    //  │    ├── Task T1 (DONE, 5 pts, 10h)
    //  │    ├── Task T2 (IN_PROGRESS, 5 pts, 10h, có 2 Subtasks tầng 4: 1 done 4h, 1 chưa xong 4h => 50%)
    //  │    └── Task T3 (CANCELLED, 13 pts, 40h => BỊ LOẠI TRỪ HOÀN TOÀN theo BR-01/BR-02!)
    //  └── Story S2 (CANCELLED, 20 pts, 50h => BỊ LOẠI TRỪ HOÀN TOÀN!)
    const inMemoryTasks = new Map<string, any>([
      [
        "e1",
        {
          id: "e1",
          projectId: "p1",
          parentId: null,
          hierarchyLevel: 1,
          hierarchyPath: "e1",
          status: "IN_PROGRESS",
          storyPoints: 0,
          estimatedHours: 0,
          progressPercent: 0,
          subtasks: [],
        },
      ],
      [
        "s1",
        {
          id: "s1",
          projectId: "p1",
          parentId: "e1",
          hierarchyLevel: 2,
          hierarchyPath: "e1.s1",
          status: "IN_PROGRESS",
          storyPoints: 0,
          estimatedHours: 0,
          progressPercent: 0,
          subtasks: [],
        },
      ],
      [
        "s2",
        {
          id: "s2",
          projectId: "p1",
          parentId: "e1",
          hierarchyLevel: 2,
          hierarchyPath: "e1.s2",
          status: "CANCELLED",
          storyPoints: 20,
          estimatedHours: 50,
          progressPercent: 0,
          subtasks: [],
        },
      ],
      [
        "t1",
        {
          id: "t1",
          projectId: "p1",
          parentId: "s1",
          hierarchyLevel: 3,
          hierarchyPath: "e1.s1.t1",
          status: "DONE",
          storyPoints: 5,
          estimatedHours: 10,
          progressPercent: 100,
          subtasks: [],
        },
      ],
      [
        "t2",
        {
          id: "t2",
          projectId: "p1",
          parentId: "s1",
          hierarchyLevel: 3,
          hierarchyPath: "e1.s1.t2",
          status: "IN_PROGRESS",
          storyPoints: 5,
          estimatedHours: 10,
          progressPercent: 0,
          subtasks: [
            { id: "sub1", done: true, estimatedHours: 4 },
            { id: "sub2", done: false, estimatedHours: 4 },
          ],
        },
      ],
      [
        "t3",
        {
          id: "t3",
          projectId: "p1",
          parentId: "s1",
          hierarchyLevel: 3,
          hierarchyPath: "e1.s1.t3",
          status: "CANCELLED",
          storyPoints: 13,
          estimatedHours: 40,
          progressPercent: 0,
          subtasks: [],
        },
      ],
    ]);

    const fakeTx: RollupPersistenceClient = {
      task: {
        async findFirst({ where }) {
          const item = inMemoryTasks.get(String(where.id));
          if (!item || item.projectId !== where.projectId) return null;
          return item;
        },
        async findMany({ where }) {
          const all = Array.from(inMemoryTasks.values()).filter(
            (r) => r.projectId === where.projectId
          );
          if (where.id && typeof where.id === "object" && "in" in (where.id as any)) {
            const ids = new Set((where.id as { in: string[] }).in);
            return all.filter((r) => ids.has(r.id));
          }
          if ("parentId" in where) {
            return all.filter((r) => r.parentId === where.parentId);
          }
          return all;
        },
        async update({ where, data }) {
          const cur = inMemoryTasks.get(where.id);
          const merged = { ...cur, ...data };
          inMemoryTasks.set(where.id, merged);
          return merged;
        },
      },
    };

    const metrics = await recomputeAncestorsRollup(fakeTx, "p1", ["t2"]);

    // T2: 1/2 subtask 4h hoàn thành => 50%
    expect(metrics["t2"].progressPercent).toBe(50);

    // S1: T1 (100% * 5pt) + T2 (50% * 5pt), loại trừ T3 (CANCELLED) => (5 + 2.5)/10 = 75%, tổng 10pt, 20h
    expect(inMemoryTasks.get("s1")).toMatchObject({
      progressPercent: 75,
      storyPoints: 10,
      estimatedHours: 20,
    });

    // E1: Chỉ còn S1 active (loại trừ S2 CANCELLED) => kế thừa 75%, 10pt, 20h!
    expect(inMemoryTasks.get("e1")).toMatchObject({
      progressPercent: 75,
      storyPoints: 10,
      estimatedHours: 20,
    });

    // Kiểm chứng trường hợp mọi con đều CANCELLED => progressPercent cha về 0 (không chia cho 0)
    const allCancelledRollup = computeNodeRollup(
      { id: "s-empty", status: "IN_PROGRESS", storyPoints: 5, estimatedHours: 8 },
      [{ id: "c1", status: "CANCELLED", storyPoints: 5, progressPercent: 0 }]
    );
    expect(allCancelledRollup.progressPercent).toBe(0);
  });
});

describe("Dependencies REST API Security, Cycle Guard (422) & Tombstone", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns HTTP 422 CYCLE_DETECTED on POST /dependencies when creating a loop, and records SyncTombstone on DELETE", async () => {
    const memberToken = await createJwtToken("dev-1", {
      role: "MEMBER",
      tokenVersion: 1,
      mustChangePassword: false,
    });

    prismaMock.user.findUnique.mockResolvedValue({
      id: "dev-1",
      name: "Senior Dev",
      email: "dev@kztek.net",
      avatarColor: "#10b981",
      title: "Engineer",
      role: "MEMBER",
      mustChangePassword: false,
      isActive: true,
      tokenVersion: 1,
    });

    prismaMock.projectMember.findUnique.mockResolvedValue({
      id: "pm-1",
      projectId: "proj-1",
      userId: "dev-1",
      role: "MEMBER",
    });

    prismaMock.task.findFirst.mockResolvedValue({
      id: "t10",
      projectId: "proj-1",
      number: 10,
      title: "Task 10",
      status: "TODO",
    });

    prismaMock.$transaction.mockImplementation(async (fn: any) => fn(prismaMock));
    prismaMock.project.findUnique.mockResolvedValue({ id: "proj-1", key: "KZ" });
    prismaMock.taskDependency.findUnique.mockResolvedValue(null);
    prismaMock.task.findMany.mockResolvedValue([
      { id: "t10", number: 10, status: "TODO" },
      { id: "t12", number: 12, status: "IN_PROGRESS" },
      { id: "t15", number: 15, status: "TODO" },
    ]);
    prismaMock.taskDependency.findMany.mockResolvedValue([
      { blockerTaskId: "t10", blockedTaskId: "t12", type: "FINISH_TO_START", lagDays: 0 },
      { blockerTaskId: "t12", blockedTaskId: "t15", type: "FINISH_TO_START", lagDays: 0 },
    ]);

    const postReq = new NextRequest(
      "http://localhost:3000/api/projects/proj-1/tasks/t10/dependencies",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${memberToken}`,
        },
        body: JSON.stringify({
          blockerTaskId: "t15",
          blockedTaskId: "t10",
          type: "FINISH_TO_START",
        }),
      }
    );

    const postRes = await postDependencyHandler(postReq, {
      params: Promise.resolve({ projectId: "proj-1", taskId: "t10" }),
    });
    expect(postRes.status).toBe(422);
    const postBody = await postRes.json();
    expect(postBody.code).toBe("CYCLE_DETECTED");
    expect(postBody.cycleCodes).toEqual(["KZ-10", "KZ-12", "KZ-15", "KZ-10"]);

    // Kiểm tra DELETE /dependencies/[depId] ghi SyncTombstone(entityType="DEPENDENCY")
    prismaMock.taskDependency.findFirst.mockResolvedValue({
      id: "dep-99",
      projectId: "proj-1",
      blockerTaskId: "t10",
      blockedTaskId: "t12",
    });
    prismaMock.taskDependency.delete.mockResolvedValue({ id: "dep-99" });
    prismaMock.syncTombstone.create.mockResolvedValue({ id: "tomb-1" });
    prismaMock.activity.create.mockResolvedValue({ id: "act-1" });

    const delReq = new NextRequest(
      "http://localhost:3000/api/projects/proj-1/tasks/t10/dependencies/dep-99",
      {
        method: "DELETE",
        headers: { authorization: `Bearer ${memberToken}` },
      }
    );

    const delRes = await deleteDependencyByIdHandler(delReq, {
      params: Promise.resolve({ projectId: "proj-1", taskId: "t10", depId: "dep-99" }),
    });
    expect(delRes.status).toBe(200);
    expect(prismaMock.syncTombstone.create).toHaveBeenCalledWith({
      data: {
        projectId: "proj-1",
        entityType: "DEPENDENCY",
        entityId: "dep-99",
        deletedById: "dev-1",
      },
    });
  });

  it("blocks Cross-Project IDOR on parentId, sprintId, and labelIds in POST /api/projects/[projectId]/tasks (OWASP A01)", async () => {
    const adminToken = await createJwtToken("u-admin-1", {
      role: "ADMIN",
      tokenVersion: 1,
      mustChangePassword: false,
    });

    prismaMock.user.findUnique.mockResolvedValue({
      id: "u-admin-1",
      name: "Admin",
      email: "admin@kztek.net",
      avatarColor: "#D94814",
      title: "Admin",
      role: "ADMIN",
      mustChangePassword: false,
      isActive: true,
      tokenVersion: 1,
    });

    // 1. parentId thuộc dự án khác -> 400 INVALID_PARENT_TASK
    prismaMock.task.findFirst.mockResolvedValueOnce(null);
    const badParentRes = await postProjectTaskHandler(
      new NextRequest("http://localhost:3000/api/projects/proj-1/tasks", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: "Task con giả mạo parent",
          parentId: "task-from-project-2",
        }),
      }),
      { params: Promise.resolve({ projectId: "proj-1" }) }
    );
    expect(badParentRes.status).toBe(400);
    expect((await badParentRes.json()).code).toBe("INVALID_PARENT_TASK");

    // 2. sprintId thuộc dự án khác -> 400 INVALID_SPRINT
    prismaMock.sprint.findFirst.mockResolvedValueOnce(null);
    const badSprintRes = await postProjectTaskHandler(
      new NextRequest("http://localhost:3000/api/projects/proj-1/tasks", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: "Task gắn sprint dự án khác",
          sprintId: "sprint-from-project-2",
        }),
      }),
      { params: Promise.resolve({ projectId: "proj-1" }) }
    );
    expect(badSprintRes.status).toBe(400);
    expect((await badSprintRes.json()).code).toBe("INVALID_SPRINT");

    // 3. labelIds thuộc dự án khác -> 400 INVALID_LABELS
    prismaMock.label.findMany.mockResolvedValueOnce([]);
    const badLabelRes = await postProjectTaskHandler(
      new NextRequest("http://localhost:3000/api/projects/proj-1/tasks", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: "Task gắn nhãn dự án khác",
          labelIds: ["label-from-project-2"],
        }),
      }),
      { params: Promise.resolve({ projectId: "proj-1" }) }
    );
    expect(badLabelRes.status).toBe(400);
    expect((await badLabelRes.json()).code).toBe("INVALID_LABELS");
  });
});
