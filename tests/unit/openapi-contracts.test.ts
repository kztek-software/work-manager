import { describe, expect, it, vi, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

import { createJwtToken } from "@/lib/auth";
import { GET as getOpenApiHandler } from "@/app/api/openapi/route";
import {
  buildOpenApi31Document,
  FieldConflictResponseSchema,
  FieldMergePatchSchema,
  OutboxJobSchema,
  SearchQuerySchema,
  SearchResponseSchema,
  SubtaskTier4Schema,
  SyncDeltaResponseSchema,
  TaskDependencySchema,
  TaskWbsSchema,
} from "@/contracts";

describe("OpenAPI 3.1.0 Contract Generator & Zod v4 Schemas (DEC-02)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("generates a valid OpenAPI 3.1.0 document matching public/openapi.json 100%", () => {
    const generated = buildOpenApi31Document();
    expect(generated.openapi).toBe("3.1.0");
    expect(generated.jsonSchemaDialect).toBe(
      "https://json-schema.org/draft/2020-12/schema"
    );

    const requiredSchemas = [
      "TaskWbs",
      "SubtaskTier4",
      "TaskDependency",
      "FieldMergePatch",
      "FieldConflictResponse",
      "SyncDeltaResponse",
      "SearchQuery",
      "SearchResponse",
      "OutboxJob",
    ];
    for (const name of requiredSchemas) {
      expect(generated.components.schemas[name]).toBeDefined();
      expect(generated.components.schemas[name].$schema).toBeUndefined();
    }

    const savedPath = path.resolve(process.cwd(), "public", "openapi.json");
    expect(fs.existsSync(savedPath)).toBe(true);
    const savedSpec = JSON.parse(fs.readFileSync(savedPath, "utf8"));
    expect(generated).toEqual(savedSpec);
  });

  it("validates core WBS, DAG, FieldMerge, SyncDelta, Search, and Outbox Zod contracts", () => {
    const validSubtask = SubtaskTier4Schema.parse({
      id: "st-1",
      taskId: "t-1",
      title: "Kiểm tra cáp mạng cổng B2",
      done: false,
      assigneeId: "u-1",
      estimatedHours: 2.5,
      position: 1,
    });
    expect(validSubtask.estimatedHours).toBe(2.5);

    const validTask = TaskWbsSchema.parse({
      id: "t-1",
      projectId: "proj-1",
      hierarchyLevel: 2,
      hierarchyPath: "epic_1.t_1",
      number: 101,
      title: "Triển khai Story WBS",
      type: "STORY",
      status: "IN_PROGRESS",
      priority: "HIGH",
      progressPercent: 50,
      version: 3,
      fieldUpdatedMap: { status: 3, dueDate: 2 },
      creatorId: "u-admin",
      subtasks: [validSubtask],
      createdAt: "2026-12-04T10:00:00.000Z",
      updatedAt: "2026-12-04T10:05:00.000Z",
    });
    expect(validTask.hierarchyLevel).toBe(2);

    const validDep = TaskDependencySchema.parse({
      id: "dep-1",
      projectId: "proj-1",
      blockerTaskId: "t-1",
      blockedTaskId: "t-2",
      type: "FINISH_TO_START",
      lagDays: 1,
      createdById: "u-admin",
      createdAt: "2026-12-04T10:00:00.000Z",
    });
    expect(validDep.type).toBe("FINISH_TO_START");

    const patchParsed = FieldMergePatchSchema.parse({
      status: "DONE",
      baseVersion: 3,
    });
    expect(patchParsed.baseVersion).toBe(3);

    const conflictParsed = FieldConflictResponseSchema.parse({
      error: "Xung đột chỉnh sửa đồng thời",
      code: "FIELD_CONFLICT",
      conflictingFields: ["description"],
      serverVersion: 5,
      clientBaseVersion: 4,
      serverState: { id: "t-1", version: 5 },
      clientPatch: { description: "Bản sửa mới" },
    });
    expect(conflictParsed.code).toBe("FIELD_CONFLICT");

    const deltaParsed = SyncDeltaResponseSchema.parse({
      tasks: [validTask],
      dependencies: [validDep],
      deletedTaskIds: ["t-del-1"],
      deletedDependencyIds: [],
      nextCursor: null,
      hasMore: false,
      serverTimestamp: "2026-12-04T10:10:00.000Z",
    });
    expect(deltaParsed.tasks).toHaveLength(1);

    const searchQuery = SearchQuerySchema.parse({
      q: "  lap dat barrier  ",
      types: "TASK",
      includeCancelled: "true",
      limit: "15",
    });
    expect(searchQuery.q).toBe("lap dat barrier");
    expect(searchQuery.includeCancelled).toBe(true);
    expect(searchQuery.limit).toBe(15);

    const searchRes = SearchResponseSchema.parse({
      query: "lap dat barrier",
      hits: [],
      taskHits: [],
      ticketHits: [],
      total: 0,
      tookMs: 3.4,
    });
    expect(searchRes.tookMs).toBe(3.4);

    const outboxJob = OutboxJobSchema.parse({
      id: "ob-1",
      topic: "NOTIFICATION_DISPATCH",
      aggregateType: "TASK",
      aggregateId: "t-1",
      payload: { eventCount: 3 },
      status: "PENDING",
      attempts: 0,
      maxAttempts: 5,
      nextRunAt: "2026-12-04T10:00:00.000Z",
      coalesceKey: "task-burst:proj-1:t-1:TASK_COMMENT",
      createdAt: "2026-12-04T10:00:00.000Z",
    });
    expect(outboxJob.topic).toBe("NOTIFICATION_DISPATCH");
  });

  it("protects GET /api/openapi with withApiAuth (401 unauthenticated, 200 OK authenticated)", async () => {
    const unauthRes = await getOpenApiHandler(
      new NextRequest("http://localhost:3000/api/openapi")
    );
    expect(unauthRes.status).toBe(401);

    const token = await createJwtToken("u-dev-1", {
      role: "MEMBER",
      tokenVersion: 1,
      mustChangePassword: false,
    });
    prismaMock.user.findUnique.mockResolvedValue({
      id: "u-dev-1",
      name: "Senior Dev",
      email: "sd@kztek.net",
      avatarColor: "#0ea5e9",
      title: "Senior Developer",
      role: "MEMBER",
      mustChangePassword: false,
      isActive: true,
      tokenVersion: 1,
    });

    const authRes = await getOpenApiHandler(
      new NextRequest("http://localhost:3000/api/openapi", {
        headers: { authorization: `Bearer ${token}` },
      })
    );
    expect(authRes.status).toBe(200);
    expect(authRes.headers.get("Cache-Control")).toBe("private, max-age=60");
    const body = await authRes.json();
    expect(body.openapi).toBe("3.1.0");
  });
});
