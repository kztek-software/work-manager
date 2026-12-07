import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { publish } from "@/lib/bus";
import { BulkTaskRequestSchema, type BulkRestoreSnapshot } from "@/contracts/bulk-and-io";

async function checkProjectWriteAccess(projectId: string, userId: string, userRole: string) {
  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
  });
  if (!member && userRole !== "ADMIN") {
    return { allowed: false as const, status: 403, code: "FORBIDDEN", error: "Không có quyền truy cập dự án" };
  }
  const effectiveRole = member?.role ?? (userRole === "ADMIN" ? "OWNER" : "MEMBER");
  if (effectiveRole === "VIEWER") {
    return { allowed: false as const, status: 403, code: "FORBIDDEN_VIEWER", error: "Người xem (Viewer) không được chỉnh sửa hàng loạt" };
  }
  return { allowed: true as const, role: effectiveRole };
}

export const POST = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const access = await checkProjectWriteAccess(projectId, user.id, user.role);
    if (!access.allowed) {
      return NextResponse.json({ error: access.error, code: access.code }, { status: access.status });
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ", code: "INVALID_JSON" }, { status: 400 });
    }

    const parsed = BulkTaskRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const body = parsed.data;

    if (body.action === "RESTORE") {
      const ids = body.snapshots.map((s) => s.id);
      const existing = await prisma.task.findMany({
        where: { projectId, id: { in: ids } },
        select: { id: true, status: true, priority: true, assigneeId: true, sprintId: true, startedAt: true, completedAt: true, cancelledAt: true, cancelReason: true },
      });
      const existingSet = new Set(existing.map((e) => e.id));
      const validSnapshots = body.snapshots.filter((s) => existingSet.has(s.id));

      // TL-FIX-G1-01: Chống Cross-Project IDOR cho sprintId trong nhánh RESTORE
      const restoreSprintIds = Array.from(
        new Set(
          validSnapshots
            .map((s) => s.sprintId)
            .filter((sid): sid is string => typeof sid === "string" && sid.length > 0)
        )
      );
      if (restoreSprintIds.length > 0) {
        const ownedSprints = await prisma.sprint.findMany({
          where: { id: { in: restoreSprintIds }, projectId },
          select: { id: true },
        });
        if (ownedSprints.length !== restoreSprintIds.length) {
          return NextResponse.json(
            { error: "Một hoặc nhiều Sprint trong bản khôi phục không thuộc dự án này", code: "INVALID_SPRINT" },
            { status: 400 }
          );
        }
      }

      await prisma.$transaction(
        validSnapshots.map((snap) =>
          prisma.task.update({
            where: { id: snap.id },
            data: {
              ...(snap.status !== undefined ? { status: snap.status } : {}),
              ...(snap.priority !== undefined ? { priority: snap.priority } : {}),
              ...(snap.assigneeId !== undefined ? { assigneeId: snap.assigneeId } : {}),
              ...(snap.sprintId !== undefined ? { sprintId: snap.sprintId } : {}),
              ...(snap.startedAt !== undefined ? { startedAt: snap.startedAt ? new Date(snap.startedAt) : null } : {}),
              ...(snap.completedAt !== undefined ? { completedAt: snap.completedAt ? new Date(snap.completedAt) : null } : {}),
              ...(snap.cancelledAt !== undefined ? { cancelledAt: snap.cancelledAt ? new Date(snap.cancelledAt) : null } : {}),
              ...(snap.cancelReason !== undefined ? { cancelReason: snap.cancelReason } : {}),
              version: { increment: 1 },
            },
          })
        )
      );

      publish(projectId, { type: "TASK_CHANGED", actorId: user.id });
      return NextResponse.json({
        ok: true,
        action: "RESTORE",
        affectedCount: validSnapshots.length,
        previousSnapshots: [],
        updatedIds: validSnapshots.map((s) => s.id),
      });
    }

    const existingTasks = await prisma.task.findMany({
      where: { projectId, id: { in: body.taskIds } },
      select: {
        id: true,
        status: true,
        priority: true,
        assigneeId: true,
        sprintId: true,
        startedAt: true,
        completedAt: true,
        cancelledAt: true,
        cancelReason: true,
      },
    });

    if (existingTasks.length === 0) {
      return NextResponse.json({ error: "Không tìm thấy công việc nào hợp lệ trong dự án", code: "NOT_FOUND" }, { status: 404 });
    }

    const previousSnapshots: BulkRestoreSnapshot[] = existingTasks.map((t) => ({
      id: t.id,
      status: t.status as BulkRestoreSnapshot["status"],
      priority: t.priority as BulkRestoreSnapshot["priority"],
      assigneeId: t.assigneeId,
      sprintId: t.sprintId,
      startedAt: t.startedAt ? t.startedAt.toISOString() : null,
      completedAt: t.completedAt ? t.completedAt.toISOString() : null,
      cancelledAt: t.cancelledAt ? t.cancelledAt.toISOString() : null,
      cancelReason: t.cancelReason,
    }));

    const validIds = existingTasks.map((t) => t.id);

    if (body.action === "DELETE") {
      await prisma.$transaction(async (tx) => {
        await tx.syncTombstone.createMany({
          data: validIds.map((entityId) => ({
            projectId,
            entityType: "TASK",
            entityId,
            deletedById: user.id,
          })),
        });
        await tx.task.deleteMany({
          where: { projectId, id: { in: validIds } },
        });
      });

      publish(projectId, { type: "TASK_DELETED", actorId: user.id });
      return NextResponse.json({
        ok: true,
        action: "DELETE",
        affectedCount: validIds.length,
        previousSnapshots,
        updatedIds: validIds,
      });
    }

    const { patch } = body;
    if (patch.status === "CANCELLED" && (!patch.cancelReason || patch.cancelReason.trim().length < 3)) {
      return NextResponse.json(
        { error: "Chuyển sang trạng thái Đã hủy yêu cầu lý do hủy (3–1000 ký tự)", code: "CANCEL_REASON_REQUIRED" },
        { status: 400 }
      );
    }

    // Kiểm tra chống Cross-Project IDOR cho sprintId
    if (patch.sprintId) {
      const sprint = await prisma.sprint.findFirst({
        where: { id: patch.sprintId, projectId },
        select: { id: true },
      });
      if (!sprint) {
        return NextResponse.json({ error: "Sprint không thuộc dự án này", code: "INVALID_SPRINT" }, { status: 400 });
      }
    }

    const now = new Date();
    await prisma.$transaction(
      existingTasks.map((task) => {
        const nextData: Record<string, unknown> = { version: { increment: 1 } };
        if (patch.priority !== undefined) nextData.priority = patch.priority;
        if (patch.assigneeId !== undefined) nextData.assigneeId = patch.assigneeId;
        if (patch.sprintId !== undefined) nextData.sprintId = patch.sprintId;
        if (patch.status !== undefined) {
          nextData.status = patch.status;
          if (patch.status === "IN_PROGRESS" && !task.startedAt) {
            nextData.startedAt = now;
          }
          if (patch.status === "DONE") {
            nextData.completedAt = now;
            nextData.cancelledAt = null;
          } else if (patch.status === "CANCELLED") {
            nextData.cancelledAt = now;
            nextData.completedAt = null;
            nextData.cancelReason = patch.cancelReason?.trim() ?? null;
          } else {
            nextData.completedAt = null;
            nextData.cancelledAt = null;
          }
        }
        return prisma.task.update({ where: { id: task.id }, data: nextData });
      })
    );

    publish(projectId, { type: "TASK_CHANGED", actorId: user.id });

    return NextResponse.json({
      ok: true,
      action: "UPDATE",
      affectedCount: validIds.length,
      previousSnapshots,
      updatedIds: validIds,
    });
  }
);
