import { describe, expect, it, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { resolveFieldLevelMerge } from "@/lib/field-merge";
import {
  decodeSyncCursor,
  decodeTaskCursor,
  encodeSyncCursor,
  encodeTaskCursor,
  parseOptionalTaskPagination,
} from "@/lib/cursor-pagination";

const prismaMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  project: { findMany: vi.fn() },
  projectMember: { findMany: vi.fn() },
  task: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    updateMany: vi.fn(),
    update: vi.fn(),
  },
  activity: { createMany: vi.fn() },
  sprint: { findMany: vi.fn() },
  label: { findMany: vi.fn() },
  customerTicket: { findMany: vi.fn().mockResolvedValue([]) },
  roleDefinition: {
    findMany: vi.fn().mockResolvedValue([]),
    findUnique: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockResolvedValue({}),
  },
  taskDependency: { findMany: vi.fn() },
  syncTombstone: { findMany: vi.fn() },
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
import { executeTaskPatch } from "@/lib/task-activity";
import { GET as getBoardHandler } from "@/app/api/board/route";
import { GET as getSyncDeltaHandler } from "@/app/api/sync/delta/route";

describe("Field-Level Merge Optimistic Concurrency Engine (EC-02)", () => {
  const baseServerTask = {
    id: "task-500",
    version: 5,
    fieldUpdatedMap: {
      title: 1,
      description: 4,
      dueDate: 5, // PM vừa đổi dueDate ở phiên bản v5
    },
    title: "Triển khai trạm kiểm soát Barrier làn B1",
    description: "Cấu hình vòng từ & đầu đọc UHF tầm xa",
    type: "TASK",
    status: "TODO",
    priority: "HIGH",
    storyPoints: 5,
    estimatedHours: 16,
    parentId: "story-10",
    hierarchyLevel: 3,
    assigneeId: "u-eng",
    sprintId: "sp-1",
    contactName: "Anh Hùng",
    contactPhone: "0912345678",
    dueDate: new Date("2026-12-20T00:00:00.000Z"),
    startedAt: null,
    cancelReason: null,
    position: 2000,
  };

  it("auto-merges smoothly (200 OK) when clientBaseVersion < serverVersion but edits a disjoint field", () => {
    // Kỹ sư đang mở form ở v4, gửi cập nhật status = "IN_PROGRESS" & estimatedHours = 12
    const res = resolveFieldLevelMerge({
      dbTask: baseServerTask,
      clientPatch: {
        baseVersion: 4,
        status: "IN_PROGRESS",
        estimatedHours: 12,
      },
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.autoMerged).toBe(true);
      expect(res.nextVersion).toBe(6);
      expect(res.changedFields).toEqual(["status", "estimatedHours"]);
      expect(res.nextFieldUpdatedMap).toMatchObject({
        dueDate: 5,
        status: 6,
        estimatedHours: 6,
      });
    }
  });

  it("returns 409 FIELD_CONFLICT when clientBaseVersion < serverVersion and edits the SAME field modified on server", () => {
    // PM vừa sửa dueDate lên 2026-12-20 ở v5; Kỹ sư ở v4 cũng sửa dueDate thành 2026-12-15
    const res = resolveFieldLevelMerge({
      dbTask: baseServerTask,
      clientPatch: {
        baseVersion: 4,
        dueDate: "2026-12-15",
        status: "IN_PROGRESS",
      },
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(409);
      expect(res.code).toBe("FIELD_CONFLICT");
      expect(res.conflictingFields).toEqual(["dueDate"]);
      expect(res.serverVersion).toBe(5);
      expect(res.clientBaseVersion).toBe(4);
      expect(res.serverState.version).toBe(5);
    }
  });

  it("treats identical convergent edits on the same field as non-conflicting", () => {
    const serverDoneTask = {
      ...baseServerTask,
      status: "DONE",
      fieldUpdatedMap: { ...baseServerTask.fieldUpdatedMap, status: 5 },
    };

    const res = resolveFieldLevelMerge({
      dbTask: serverDoneTask,
      clientPatch: {
        baseVersion: 4,
        status: "DONE",
      },
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.changedFields).toEqual([]);
      expect(res.autoMerged).toBe(true);
    }
  });

  it("preserves 100% backward compatibility when legacy UI omits version/baseVersion", () => {
    const res = resolveFieldLevelMerge({
      dbTask: baseServerTask,
      clientPatch: {
        priority: "URGENT",
      },
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.autoMerged).toBe(false);
      expect(res.nextVersion).toBe(6);
      expect(res.nextFieldUpdatedMap.priority).toBe(6);
    }
  });
});

describe("Composite Cursor Pagination, Backward-Compatible Board & Delta Sync API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("encodes and decodes opaque task & sync cursors losslessly and rejects tampered cursors", () => {
    const taskCur = encodeTaskCursor({ p: 3500.5, id: "task-abc" });
    expect(decodeTaskCursor(taskCur)).toEqual({ p: 3500.5, id: "task-abc" });
    expect(decodeTaskCursor("invalid-base64-json!!!")).toBeNull();

    const iso = "2026-12-04T14:30:00.123Z";
    const syncCur = encodeSyncCursor({ t: iso, id: "task-xyz" });
    const decodedSync = decodeSyncCursor(syncCur);
    expect(decodedSync?.iso).toBe(iso);
    expect(decodedSync?.id).toBe("task-xyz");

    const noPag = parseOptionalTaskPagination(new URLSearchParams("projects=all"));
    expect(noPag).toEqual({ ok: true, paginated: false });
  });

  it("keeps GET /api/board 100% backward-compatible without cursor/limit, and returns pageInfo when limit is passed", async () => {
    const token = await createJwtToken("u-1", {
      role: "MEMBER",
      tokenVersion: 1,
      mustChangePassword: false,
    });

    prismaMock.user.findUnique.mockResolvedValue({
      id: "u-1",
      name: "Dev",
      email: "dev@kztek.net",
      avatarColor: "#10b981",
      title: "Dev",
      role: "MEMBER",
      mustChangePassword: false,
      isActive: true,
      tokenVersion: 1,
    });

    prismaMock.project.findMany.mockResolvedValue([
      { id: "p-1", name: "Core", key: "KZ", status: "IN_PROGRESS" },
    ]);
    prismaMock.projectMember.findMany.mockResolvedValue([
      { projectId: "p-1", userId: "u-1", role: "MEMBER", user: { id: "u-1", name: "Dev" } },
    ]);
    prismaMock.sprint.findMany.mockResolvedValue([]);
    prismaMock.label.findMany.mockResolvedValue([]);
    prismaMock.customerTicket.findMany.mockResolvedValue([]);
    prismaMock.roleDefinition.findMany.mockResolvedValue([]);
    prismaMock.task.findMany.mockResolvedValue([
      { id: "t-1", projectId: "p-1", position: 1000, title: "A" },
      { id: "t-2", projectId: "p-1", position: 2000, title: "B" },
      { id: "t-3", projectId: "p-1", position: 3000, title: "C" },
    ]);

    // 1. Không truyền cursor/limit -> JSON gốc 100% (không có pageInfo)
    const legacyReq = new NextRequest("http://localhost:3000/api/board?projects=all", {
      headers: { authorization: `Bearer ${token}` },
    });
    const legacyRes = await getBoardHandler(legacyReq);
    expect(legacyRes.status).toBe(200);
    const legacyBody = await legacyRes.json();
    expect(Object.keys(legacyBody).sort()).toEqual([
      "labels",
      "members",
      "projects",
      "sprints",
      "tasks",
      "ticketTaskIds",
    ]);
    expect(legacyBody.tasks).toHaveLength(3);

    // 2. Có truyền limit=2 -> trả về 2 dòng kèm nextCursor & pageInfo
    const pagedReq = new NextRequest("http://localhost:3000/api/board?projects=all&limit=2", {
      headers: { authorization: `Bearer ${token}` },
    });
    const pagedRes = await getBoardHandler(pagedReq);
    expect(pagedRes.status).toBe(200);
    const pagedBody = await pagedRes.json();
    expect(pagedBody.tasks).toHaveLength(2);
    expect(pagedBody.pageInfo.hasMore).toBe(true);
    expect(typeof pagedBody.nextCursor).toBe("string");
  });

  it("serves GET /api/sync/delta with upsertedTasks, upsertedDependencies, tombstones, and blocks unauthorized projectId with 403", async () => {
    const token = await createJwtToken("u-1", {
      role: "MEMBER",
      tokenVersion: 1,
      mustChangePassword: false,
    });

    prismaMock.user.findUnique.mockResolvedValue({
      id: "u-1",
      name: "Dev",
      email: "dev@kztek.net",
      avatarColor: "#10b981",
      title: "Dev",
      role: "MEMBER",
      mustChangePassword: false,
      isActive: true,
      tokenVersion: 1,
    });

    // 1. Dự án không có quyền -> 403 FORBIDDEN_PROJECT
    prismaMock.project.findMany.mockResolvedValueOnce([]);
    const forbiddenReq = new NextRequest(
      "http://localhost:3000/api/sync/delta?projectId=proj-secret&since=2026-12-04T00:00:00.000Z",
      { headers: { authorization: `Bearer ${token}` } }
    );
    const forbiddenRes = await getSyncDeltaHandler(forbiddenReq);
    expect(forbiddenRes.status).toBe(403);

    // 2. Dự án hợp lệ -> trả đầy đủ delta + tombstones
    prismaMock.project.findMany.mockResolvedValueOnce([{ id: "p-1" }]);
    prismaMock.projectMember.findMany.mockResolvedValueOnce([
      { projectId: "p-1", role: "MEMBER" },
    ]);
    prismaMock.task.findMany.mockResolvedValueOnce([
      {
        id: "t-10",
        projectId: "p-1",
        title: "Updated task",
        updatedAt: new Date("2026-12-04T12:00:00.000Z"),
      },
    ]);
    prismaMock.taskDependency.findMany.mockResolvedValueOnce([
      { id: "dep-1", projectId: "p-1", blockerTaskId: "t-10", blockedTaskId: "t-11" },
    ]);
    prismaMock.syncTombstone.findMany.mockResolvedValueOnce([
      { id: "tb-1", entityType: "TASK", entityId: "t-deleted-1" },
      { id: "tb-2", entityType: "DEPENDENCY", entityId: "dep-deleted-2" },
    ]);

    const okReq = new NextRequest(
      "http://localhost:3000/api/sync/delta?projectId=p-1&since=2026-12-04T00:00:00.000Z&limit=50",
      { headers: { authorization: `Bearer ${token}` } }
    );
    const okRes = await getSyncDeltaHandler(okReq);
    expect(okRes.status).toBe(200);
    const body = await okRes.json();
    expect(body.upsertedTasks).toHaveLength(1);
    expect(body.upsertedDependencies).toHaveLength(1);
    expect(body.deletedTaskIds).toEqual(["t-deleted-1"]);
    expect(body.deletedDependencyIds).toEqual(["dep-deleted-2"]);
    expect(body.nextCursor).toBeNull();
    expect(typeof body.serverTime).toBe("string");
  });

  it("enforces BR-03 422 TASK_BLOCKED for MEMBER in executeTaskPatch and allows ADMIN overrideBlocked", async () => {
    const blockedDbTask = {
      id: "t-blocked",
      projectId: "p-1",
      number: 25,
      title: "Lắp camera LPR",
      description: null,
      type: "TASK",
      status: "IN_PROGRESS",
      priority: "HIGH",
      storyPoints: 3,
      estimatedHours: 8,
      parentId: null,
      hierarchyLevel: 3,
      hierarchyPath: "t-blocked",
      progressPercent: 0,
      version: 2,
      fieldUpdatedMap: { status: 2 },
      assigneeId: "u-member",
      sprintId: null,
      contactName: null,
      contactPhone: null,
      dueDate: null,
      startedAt: new Date("2026-12-04T08:00:00.000Z"),
      completedAt: null,
      cancelledAt: null,
      cancelReason: null,
      position: 1000,
      project: { key: "KZ" },
      labels: [],
      blockedByEdges: [
        {
          blockerTaskId: "t-blocker",
          blockedTaskId: "t-blocked",
          type: "FINISH_TO_START",
          lagDays: 0,
          blockerTask: { id: "t-blocker", number: 24, status: "IN_PROGRESS" },
        },
      ],
    };

    prismaMock.task.findFirst.mockResolvedValueOnce(blockedDbTask);

    const memberAttempt = await executeTaskPatch({
      user: {
        id: "u-member",
        name: "Member",
        email: "m@kztek.net",
        avatarColor: "#6366f1",
        title: "Engineer",
        role: "MEMBER",
        mustChangePassword: false,
        isActive: true,
        tokenVersion: 1,
      },
      projectId: "p-1",
      taskId: "t-blocked",
      memberRole: "MEMBER",
      data: { status: "DONE" },
    });

    expect(memberAttempt.ok).toBe(false);
    if (!memberAttempt.ok) {
      expect(memberAttempt.response.status).toBe(422);
      const errBody = await memberAttempt.response.json();
      expect(errBody.code).toBe("TASK_BLOCKED");
      expect(errBody.activeBlockerCodes).toEqual(["KZ-24"]);
    }

    // ADMIN truyền overrideBlocked: true -> cho phép đóng việc & ghi Activity kiểm toán
    prismaMock.task.findFirst
      .mockResolvedValueOnce(blockedDbTask)
      .mockResolvedValueOnce({ parentId: null });
    prismaMock.$transaction.mockImplementationOnce(async (fn: any) => fn(prismaMock));
    prismaMock.task.updateMany.mockResolvedValueOnce({ count: 1 });
    prismaMock.activity.createMany.mockResolvedValueOnce({ count: 2 });
    prismaMock.task.findMany
      .mockResolvedValueOnce([
        {
          id: "t-blocked",
          status: "DONE",
          hierarchyLevel: 3,
          hierarchyPath: "t-blocked",
          storyPoints: 3,
          estimatedHours: 8,
          progressPercent: 0,
          subtasks: [],
        },
      ])
      .mockResolvedValueOnce([]);
    prismaMock.task.update.mockResolvedValueOnce({});
    prismaMock.task.findUnique.mockResolvedValueOnce({
      ...blockedDbTask,
      status: "DONE",
      progressPercent: 100,
      version: 3,
    });

    const adminOverride = await executeTaskPatch({
      user: {
        id: "u-admin",
        name: "Admin",
        email: "admin@kztek.net",
        avatarColor: "#D94814",
        title: "Admin",
        role: "ADMIN",
        mustChangePassword: false,
        isActive: true,
        tokenVersion: 1,
      },
      projectId: "p-1",
      taskId: "t-blocked",
      memberRole: "OWNER",
      data: { status: "DONE", overrideBlocked: true, baseVersion: 2 },
    });

    expect(adminOverride.ok).toBe(true);
    if (adminOverride.ok) {
      expect(adminOverride.version).toBe(3);
      expect(adminOverride.task.status).toBe("DONE");
    }
  });
});
