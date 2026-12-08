import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { publish } from "@/lib/bus";
import { TASK_ACTIVITY_ACTIONS, requireProjectTaskAccess } from "@/lib/task-activity";
import { parseOptionalDateInput } from "@/lib/task-lifecycle";
import { recomputeAncestorsRollup } from "@/lib/task-rollup";

const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  done: z.boolean().optional().default(false),
  assigneeId: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  estimatedHours: z.number().min(0).max(10000).nullable().optional(),
  position: z.number().optional(),
});

export const POST = withApiAuth<{ projectId: string; taskId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, taskId } = await params;

    const access = await requireProjectTaskAccess(user, projectId, taskId, {
      requireEdit: true,
    });
    if (!access.ok) return access.response;

    const body = await req.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Tiêu đề subtask không được để trống" },
        { status: 400 }
      );
    }

    const parsedDue = parseOptionalDateInput(parsed.data.dueDate, "Hạn chót việc con");
    if (!parsedDue.ok) {
      return NextResponse.json({ error: parsedDue.error }, { status: 400 });
    }

    const subtask = await prisma.$transaction(async (tx) => {
      const maxPos = await tx.subtask.aggregate({
        where: { taskId },
        _max: { position: true },
      });

      const created = await tx.subtask.create({
        data: {
          taskId,
          title: parsed.data.title,
          done: parsed.data.done ?? false,
          assigneeId: parsed.data.assigneeId ?? null,
          dueDate: parsedDue.value ?? null,
          estimatedHours: parsed.data.estimatedHours ?? null,
          position: parsed.data.position ?? (maxPos._max.position ?? 0) + 1000,
        },
      });

      await tx.activity.create({
        data: {
          taskId,
          actorId: user.id,
          action: TASK_ACTIVITY_ACTIONS.SUBTASK_ADDED,
          detail: `đã thêm việc con "${created.title}"`,
        },
      });

      await recomputeAncestorsRollup(tx, projectId, [taskId]);

      return created;
    });

    publish(projectId, { type: "TASK_CHANGED", taskId, actorId: user.id });
    return NextResponse.json({ subtask }, { status: 201 });
  }
);
