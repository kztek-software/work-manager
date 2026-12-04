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

export const GET = withApiAuth<{ taskId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { taskId } = await params;

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: TASK_INCLUDE,
    });

    if (!task) {
      return NextResponse.json({ error: "Không tìm thấy task" }, { status: 404 });
    }

    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: task.projectId, userId: user.id } },
    });

    if (!member && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
    }

    return NextResponse.json({ task });
  }
);

export const PATCH = withApiAuth<{ taskId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { taskId } = await params;

    const existing = await prisma.task.findUnique({
      where: { id: taskId },
      select: { id: true, projectId: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy task" }, { status: 404 });
    }

    const access = await requireProjectTaskAccess(user, existing.projectId, taskId, {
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
      projectId: existing.projectId,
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

export const DELETE = withApiAuth<{ taskId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { taskId } = await params;

    if ((user.role || "").toUpperCase() === "VIEWER") {
      return NextResponse.json(
        { error: "Người xem (Viewer) không có quyền xóa task", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      );
    }

    const existing = await prisma.task.findUnique({
      where: { id: taskId },
      select: { id: true, projectId: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy task" }, { status: 404 });
    }

    const access = await requireProjectTaskAccess(user, existing.projectId, taskId);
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

    await executeTaskDelete({ user, projectId: existing.projectId, task });
    return NextResponse.json({ ok: true });
  }
);
