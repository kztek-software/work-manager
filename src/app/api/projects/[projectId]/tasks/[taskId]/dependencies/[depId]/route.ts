import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { publish } from "@/lib/bus";
import { TASK_ACTIVITY_ACTIONS, requireProjectTaskAccess } from "@/lib/task-activity";

export const DELETE = withApiAuth<{ projectId: string; taskId: string; depId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId, taskId, depId } = await params;

    if ((user.role || "").toUpperCase() === "VIEWER") {
      return NextResponse.json(
        {
          error: "Tài khoản Người xem (VIEWER) không có quyền xóa quan hệ phụ thuộc",
          code: "FORBIDDEN_VIEWER",
        },
        { status: 403 }
      );
    }

    const access = await requireProjectTaskAccess(user, projectId, taskId, {
      requireEdit: true,
    });
    if (!access.ok) return access.response;

    const existing = await prisma.taskDependency.findFirst({
      where: {
        id: depId,
        projectId,
        OR: [{ blockerTaskId: taskId }, { blockedTaskId: taskId }],
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy quan hệ phụ thuộc", code: "DEPENDENCY_NOT_FOUND" },
        { status: 404 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.taskDependency.delete({ where: { id: existing.id } });
      await tx.syncTombstone.create({
        data: {
          projectId,
          entityType: "DEPENDENCY",
          entityId: existing.id,
          deletedById: user.id,
        },
      });
      await tx.activity.create({
        data: {
          taskId,
          actorId: user.id,
          action: TASK_ACTIVITY_ACTIONS.DEPENDENCY_REMOVED,
          detail: "đã gỡ quan hệ phụ thuộc công việc",
        },
      });
    });

    publish(projectId, { type: "TASK_CHANGED", taskId, actorId: user.id });
    return NextResponse.json({ ok: true, deletedId: existing.id });
  }
);
