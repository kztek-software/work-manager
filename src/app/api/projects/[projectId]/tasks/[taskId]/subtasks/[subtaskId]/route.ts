import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { publish } from "@/lib/bus";
import { TASK_ACTIVITY_ACTIONS, requireProjectTaskAccess } from "@/lib/task-activity";
import { parseOptionalDateInput } from "@/lib/task-lifecycle";
import { recomputeAncestorsRollup } from "@/lib/task-rollup";

const patchSubtaskSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  done: z.boolean().optional(),
  assigneeId: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  estimatedHours: z.number().min(0).max(10000).nullable().optional(),
  position: z.number().optional(),
});

export const PATCH = withApiAuth<{ projectId: string; taskId: string; subtaskId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, taskId, subtaskId } = await params;

    const access = await requireProjectTaskAccess(user, projectId, taskId, {
      requireEdit: true,
    });
    if (!access.ok) return access.response;

    const body = await req.json().catch(() => null);
    const parsed = patchSubtaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
    }

    const parsedDue = parseOptionalDateInput(parsed.data.dueDate, "Hạn chót việc con");
    if (!parsedDue.ok) {
      return NextResponse.json({ error: parsedDue.error }, { status: 400 });
    }

    const existing = await prisma.subtask.findFirst({
      where: { id: subtaskId, taskId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy việc con" }, { status: 404 });
    }

    const d = parsed.data;
    const onlyDoneToggled =
      d.title === undefined &&
      d.assigneeId === undefined &&
      d.dueDate === undefined &&
      d.estimatedHours === undefined &&
      d.position === undefined &&
      d.done !== undefined;

    if (onlyDoneToggled && existing.done === d.done) {
      return NextResponse.json({ subtask: existing });
    }

    const subtask = await prisma.$transaction(async (tx) => {
      const updated = await tx.subtask.update({
        where: { id: subtaskId },
        data: {
          title: d.title,
          done: d.done,
          assigneeId: d.assigneeId === undefined ? undefined : d.assigneeId || null,
          dueDate: d.dueDate === undefined ? undefined : parsedDue.value ?? null,
          estimatedHours: d.estimatedHours,
          position: d.position,
        },
      });

      if (d.done !== undefined && d.done !== existing.done) {
        await tx.activity.create({
          data: {
            taskId,
            actorId: user.id,
            action: d.done
              ? TASK_ACTIVITY_ACTIONS.SUBTASK_COMPLETED
              : TASK_ACTIVITY_ACTIONS.SUBTASK_REOPENED,
            detail: d.done
              ? `đã hoàn thành việc con "${updated.title}"`
              : `đã bỏ hoàn thành việc con "${updated.title}"`,
          },
        });
      }

      await recomputeAncestorsRollup(tx, projectId, [taskId]);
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
      await tx.syncTombstone.create({
        data: {
          projectId,
          entityType: "SUBTASK",
          entityId: subtaskId,
          deletedById: user.id,
        },
      });
      await tx.activity.create({
        data: {
          taskId,
          actorId: user.id,
          action: TASK_ACTIVITY_ACTIONS.SUBTASK_DELETED,
          detail: `đã xóa việc con "${existing.title}"`,
        },
      });
      await recomputeAncestorsRollup(tx, projectId, [taskId]);
    });

    publish(projectId, { type: "TASK_CHANGED", taskId, actorId: user.id });
    return NextResponse.json({ ok: true });
  }
);
