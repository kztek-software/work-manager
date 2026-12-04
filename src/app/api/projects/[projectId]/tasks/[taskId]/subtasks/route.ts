import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { publish } from "@/lib/bus";
import { TASK_ACTIVITY_ACTIONS, requireProjectTaskAccess } from "@/lib/task-activity";

const createSchema = z.object({ title: z.string().trim().min(1).max(200) });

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

    const subtask = await prisma.$transaction(async (tx) => {
      const created = await tx.subtask.create({
        data: { taskId, title: parsed.data.title },
      });

      await tx.activity.create({
        data: {
          taskId,
          actorId: user.id,
          action: TASK_ACTIVITY_ACTIONS.SUBTASK_ADDED,
          detail: `đã thêm việc con "${created.title}"`,
        },
      });

      return created;
    });

    publish(projectId, { type: "TASK_CHANGED", taskId, actorId: user.id });
    return NextResponse.json({ subtask }, { status: 201 });
  }
);
