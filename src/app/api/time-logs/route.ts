import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { requireProjectMember } from "@/lib/project-guard";
import {
  assertWeekNotLocked,
  computeTimesheetSummary,
  TimesheetLockedError,
} from "@/lib/timelog-engine";

const createManualTimeLogSchema = z.object({
  projectId: z.string().trim().min(1),
  taskId: z.string().trim().min(1),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime(),
  note: z.string().max(1000).nullable().optional(),
  isBillable: z.boolean().optional().default(true),
  costRateSnapshot: z.number().min(0).max(100_000_000).nullable().optional(),
});

export const GET = withApiAuth(async (req: NextRequest, _ctx, user) => {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId") || undefined;
  const taskId = searchParams.get("taskId") || undefined;
  const userIdParam = searchParams.get("userId") || undefined;
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";
  const targetUserId = isAdmin && userIdParam ? userIdParam : user.id;

  if (projectId) {
    const access = await requireProjectMember(user, projectId);
    if (!access.ok) return access.response;
  }

  const where: Record<string, unknown> = {
    userId: targetUserId,
  };
  if (projectId) where.projectId = projectId;
  if (taskId) where.taskId = taskId;
  if (from || to) {
    where.startedAt = {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(to) } : {}),
    };
  }

  const logs = await prisma.timeLog.findMany({
    where,
    include: {
      task: { select: { id: true, number: true, title: true, status: true } },
      project: { select: { id: true, key: true, name: true } },
    },
    orderBy: { startedAt: "desc" },
    take: 500,
  });

  const activeLog = logs.find((l) => l.endedAt === null) ?? null;
  const summary = computeTimesheetSummary(logs);

  return NextResponse.json({ logs, activeLog, summary });
});

export const POST = withApiAuth(async (req: NextRequest, _ctx, user) => {
  const body = await req.json().catch(() => null);
  const parsed = createManualTimeLogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dữ liệu ghi nhận giờ công không hợp lệ", issues: parsed.error.issues },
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

  const startedAt = new Date(data.startedAt);
  const endedAt = new Date(data.endedAt);
  if (endedAt.getTime() <= startedAt.getTime()) {
    return NextResponse.json(
      { error: "Thời gian kết thúc phải lớn hơn thời gian bắt đầu" },
      { status: 400 }
    );
  }

  try {
    await assertWeekNotLocked(prisma, user.id, startedAt);
  } catch (err) {
    if (err instanceof TimesheetLockedError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 423 });
    }
    throw err;
  }

  const durationSec = Math.round((endedAt.getTime() - startedAt.getTime()) / 1000);
  const log = await prisma.timeLog.create({
    data: {
      projectId: data.projectId,
      taskId: data.taskId,
      userId: user.id,
      startedAt,
      endedAt,
      durationSec,
      note: data.note ?? null,
      source: "MANUAL",
      isBillable: data.isBillable,
      costRateSnapshot: data.costRateSnapshot ?? null,
    },
  });

  return NextResponse.json({ log }, { status: 201 });
});
