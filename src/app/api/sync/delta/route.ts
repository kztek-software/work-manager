import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { parseBoardProjectsParam, resolveBoardProjects } from "@/lib/board-access";
import { decodeSyncCursor, encodeSyncCursor } from "@/lib/cursor-pagination";
import { TASK_INCLUDE } from "@/lib/task-activity";

/**
 * GET /api/sync/delta?projectId=<id>&since=<ISO-8601>&cursor=<opaque>&limit=<1..500>
 * Đồng bộ vi sai (Delta Sync — KS-01) cho Web Grid 60fps, Desktop Workstation & Mobile Avalonia.
 * Đối chiếu quyền thành viên qua `resolveBoardProjects` chống tuyệt đối rò rỉ chéo dự án (OWASP A01).
 */
export const GET = withApiAuth(async (req: NextRequest, _ctx, user) => {
  const searchParams = req.nextUrl.searchParams;

  const rawSince = searchParams.get("since")?.trim();
  if (!rawSince) {
    return NextResponse.json(
      { error: "Thiếu tham số bắt buộc since (ISO-8601)", code: "MISSING_SINCE" },
      { status: 400 }
    );
  }

  const sinceDate = new Date(rawSince);
  if (Number.isNaN(sinceDate.getTime())) {
    return NextResponse.json(
      { error: "Tham số since không đúng định dạng ngày giờ ISO-8601", code: "INVALID_SINCE" },
      { status: 400 }
    );
  }

  const rawLimit = searchParams.get("limit")?.trim();
  let limit = 200;
  if (rawLimit) {
    const parsedLimit = Number(rawLimit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 500) {
      return NextResponse.json(
        { error: "Tham số limit phải nằm trong khoảng 1..500", code: "INVALID_LIMIT" },
        { status: 400 }
      );
    }
    limit = parsedLimit;
  }

  const rawCursor = searchParams.get("cursor")?.trim();
  const decodedCursor = rawCursor ? decodeSyncCursor(rawCursor) : null;
  if (rawCursor && !decodedCursor) {
    return NextResponse.json(
      { error: "Tham số cursor đồng bộ không hợp lệ", code: "INVALID_CURSOR" },
      { status: 400 }
    );
  }

  const singleProjectId = searchParams.get("projectId")?.trim();
  const multiProjectsRaw = searchParams.get("projects");

  const requestedProjects = singleProjectId
    ? [singleProjectId]
    : parseBoardProjectsParam(multiProjectsRaw);

  const accessibleProjects = await resolveBoardProjects(user, requestedProjects);
  const accessibleProjectIds = accessibleProjects.map((p) => p.id);

  // Nếu người dùng truyền tường minh 1 projectId mà không có quyền truy cập -> chặn cứng 403
  if (singleProjectId && accessibleProjectIds.length === 0) {
    return NextResponse.json(
      { error: "Không có quyền truy cập dự án này", code: "FORBIDDEN_PROJECT" },
      { status: 403 }
    );
  }

  const serverTime = new Date().toISOString();

  if (accessibleProjectIds.length === 0) {
    return NextResponse.json({
      upsertedTasks: [],
      tasks: [],
      upsertedDependencies: [],
      dependencies: [],
      deletedTaskIds: [],
      deletedDependencyIds: [],
      nextCursor: null,
      hasMore: false,
      serverTime,
      serverTimestamp: serverTime,
    });
  }

  const [rawTasks, upsertedDependencies, tombstones] = await Promise.all([
    prisma.task.findMany({
      where: {
        projectId: { in: accessibleProjectIds },
        ...(decodedCursor
          ? {
              AND: [
                { updatedAt: { gte: sinceDate } },
                {
                  OR: [
                    { updatedAt: { gt: decodedCursor.updatedAt } },
                    {
                      updatedAt: decodedCursor.updatedAt,
                      id: { gt: decodedCursor.id },
                    },
                  ],
                },
              ],
            }
          : {
              updatedAt: { gte: sinceDate },
            }),
      },
      include: TASK_INCLUDE,
      orderBy: [{ updatedAt: "asc" }, { id: "asc" }],
      take: limit + 1,
    }),
    prisma.taskDependency.findMany({
      where: {
        projectId: { in: accessibleProjectIds },
        createdAt: { gte: sinceDate },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    prisma.syncTombstone.findMany({
      where: {
        projectId: { in: accessibleProjectIds },
        deletedAt: { gte: sinceDate },
      },
      orderBy: [{ deletedAt: "asc" }, { id: "asc" }],
    }),
  ]);

  const hasMore = rawTasks.length > limit;
  const upsertedTasks = hasMore ? rawTasks.slice(0, limit) : rawTasks;
  const lastTask = upsertedTasks[upsertedTasks.length - 1];
  const nextCursor =
    hasMore && lastTask
      ? encodeSyncCursor({
          t: lastTask.updatedAt.toISOString(),
          id: lastTask.id,
        })
      : null;

  const deletedTaskIds = Array.from(
    new Set(
      tombstones
        .filter((row) => row.entityType === "TASK")
        .map((row) => row.entityId)
    )
  );

  const deletedDependencyIds = Array.from(
    new Set(
      tombstones
        .filter((row) => row.entityType === "DEPENDENCY")
        .map((row) => row.entityId)
    )
  );

  return NextResponse.json({
    upsertedTasks,
    tasks: upsertedTasks,
    upsertedDependencies,
    dependencies: upsertedDependencies,
    deletedTaskIds,
    deletedDependencyIds,
    nextCursor,
    hasMore,
    serverTime,
    serverTimestamp: serverTime,
  });
});
