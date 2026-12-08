import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { canDeleteTask } from "@/lib/permissions";
import {
  TASK_INCLUDE,
  TASK_UPDATE_SCHEMA,
  executeTaskDelete,
  executeTaskPatch,
  requireProjectTaskAccess,
} from "@/lib/task-activity";

/**
 * GET /api/projects/[projectId]/tasks/[taskId]
 * Phục vụ màn hình TaskDetailViewModel trên ứng dụng Mobile C# Avalonia (DomainServices.cs:74-82)
 * và tra cứu chi tiết Task theo dự án.
 */
export const GET = withApiAuth<{ projectId: string; taskId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId, taskId } = await params;
    const access = await requireProjectTaskAccess(user, projectId, taskId);
    if (!access.ok) return access.response;

    const task = await prisma.task.findFirst({
      where: { id: taskId, projectId },
      include: {
        ...TASK_INCLUDE,
        creator: { select: { id: true, name: true, avatarColor: true } },
        comments: {
          include: {
            author: { select: { id: true, name: true, email: true, avatarColor: true } },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!task) {
      return NextResponse.json({ error: "Không tìm thấy task" }, { status: 404 });
    }

    return NextResponse.json({ task }, { status: 200 });
  }
);

export const PATCH = withApiAuth<{ projectId: string; taskId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, taskId } = await params;

    const access = await requireProjectTaskAccess(user, projectId, taskId, {
      requireEdit: true,
    });
    if (!access.ok) return access.response;

    const body = await req.json().catch(() => null);
    const parsed = TASK_UPDATE_SCHEMA.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const result = await executeTaskPatch({
      user,
      projectId,
      taskId,
      memberRole: access.member?.role ?? null,
      data: parsed.data,
    });
    if (!result.ok) return result.response;

    return NextResponse.json({
      task: result.task,
      autoMerged: result.autoMerged,
    });
  }
);

export const DELETE = withApiAuth<{ projectId: string; taskId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId, taskId } = await params;

    if ((user.role || "").toUpperCase() === "VIEWER") {
      return NextResponse.json(
        { error: "Người xem (Viewer) không có quyền xóa task", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      );
    }

    const access = await requireProjectTaskAccess(user, projectId, taskId);
    if (!access.ok) return access.response;

    const { member, task } = access;
    if (
      member &&
      !canDeleteTask(member.role) &&
      user.role !== "ADMIN" &&
      task.creatorId !== user.id
    ) {
      return NextResponse.json(
        { error: "Bạn không có quyền xóa task này (chỉ Admin/Owner hoặc Người tạo)" },
        { status: 403 }
      );
    }

    await executeTaskDelete({ user, projectId, task });
    return NextResponse.json({ ok: true });
  }
);
