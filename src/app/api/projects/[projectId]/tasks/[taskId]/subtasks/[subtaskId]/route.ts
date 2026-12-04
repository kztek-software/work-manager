import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { publish } from "@/lib/bus";
import { TASK_ACTIVITY_ACTIONS, requireProjectTaskAccess } from "@/lib/task-activity";

const toggleSchema = z.object({ done: z.boolean() });

export const PATCH = withApiAuth<{ projectId: string; taskId: string; subtaskId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, taskId, subtaskId } = await params;

    const access = await requireProjectTaskAccess(user, projectId, taskId, {
      requireEdit: true,
    });
    if (!access.ok) return access.response;

    const body = await req.json().catch(() => null);
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
    }

    const existing = await prisma.subtask.findFirst({
      where: { id: subtaskId, taskId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy việc con" }, { status: 404 });
    }

    // Không thay đổi trạng thái -> trả về luôn để tránh ghi log giả và publish thừa
    if (existing.done === parsed.data.done) {
      return NextResponse.json({ subtask: existing });
    }

    const subtask = await prisma.$transaction(async (tx) => {
      const updated = await tx.subtask.update({
        where: { id: subtaskId },
        data: { done: parsed.data.done },
      });

      await tx.activity.create({
        data: {
          taskId,
          actorId: user.id,
          action: parsed.data.done
            ? TASK_ACTIVITY_ACTIONS.SUBTASK_COMPLETED
            : TASK_ACTIVITY_ACTIONS.SUBTASK_REOPENED,
          detail: parsed.data.done
            ? `đã hoàn thành việc con "${existing.title}"`
            : `đã bỏ hoàn thành việc con "${existing.title}"`,
        },
      });

      return updated;
    });

    publish(projectId, { type: "TASK_CHANGED", taskId, actorId: user.id });
    return NextResponse.json({ subtask });
  }
);

export const DELETE = withApiAuth<{ projectId: string; taskId: string; subtaskId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId, taskId, subtaskId } = await params;

    const access = await requireProjectTaskAccess(user, projectId, taskId, {
      requireEdit: true,
    });
    if (!access.ok) return access.response;

    const existing = await prisma.subtask.findFirst({
      where: { id: subtaskId, taskId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy việc con" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.subtask.delete({ where: { id: subtaskId } });
      await tx.activity.create({
        data: {
          taskId,
          actorId: user.id,
          action: TASK_ACTIVITY_ACTIONS.SUBTASK_DELETED,
          detail: `đã xóa việc con "${existing.title}"`,
        },
      });
    });

    publish(projectId, { type: "TASK_CHANGED", taskId, actorId: user.id });
    return NextResponse.json({ ok: true });
  }
);
