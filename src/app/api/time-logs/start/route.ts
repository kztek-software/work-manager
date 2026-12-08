import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { requireProjectMember } from "@/lib/project-guard";
import { startTimerTransaction, TimesheetLockedError } from "@/lib/timelog-engine";

const startTimerSchema = z.object({
  projectId: z.string().trim().min(1),
  taskId: z.string().trim().min(1),
  note: z.string().max(1000).nullable().optional(),
  source: z.enum(["WEB", "DESKTOP_PILL", "MOBILE_OFFLINE", "MANUAL"]).optional().default("WEB"),
  isBillable: z.boolean().optional().default(true),
  costRateSnapshot: z.number().min(0).max(100_000_000).nullable().optional(),
});

export const POST = withApiAuth(async (req: NextRequest, _ctx, user) => {
  const body = await req.json().catch(() => null);
  const parsed = startTimerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dữ liệu bật đồng hồ không hợp lệ", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const access = await requireProjectMember(user, data.projectId, { requireEdit: true });
  if (!access.ok) return access.response;

  const task = await prisma.task.findFirst({
    where: { id: data.taskId, projectId: data.projectId },
    select: { id: true },
  });
  if (!task) {
    return NextResponse.json({ error: "Không tìm thấy công việc trong dự án" }, { status: 404 });
  }

  try {
    const result = await startTimerTransaction(prisma, {
      userId: user.id,
      projectId: data.projectId,
      taskId: data.taskId,
      note: data.note,
      source: data.source,
      isBillable: data.isBillable,
      costRateSnapshot: data.costRateSnapshot,
    });
    return NextResponse.json(
      { timeLog: result.created, stoppedIds: result.stoppedIds },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof TimesheetLockedError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 423 });
    }
    throw err;
  }
});
