import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { checkUserPermission } from "@/lib/permissions-server";
import {
  computeTimesheetSummary,
  getWeekStartDate,
  TimesheetLockedError,
} from "@/lib/timelog-engine";

const submitTimesheetSchema = z.object({
  weekStartDate: z.string().min(10),
  projectId: z.string().trim().min(1).nullable().optional(),
  status: z.enum(["DRAFT", "SUBMITTED"]).optional().default("SUBMITTED"),
  costRateSnapshot: z.number().min(0).max(100_000_000).nullable().optional(),
  note: z.string().max(1000).nullable().optional(),
});

export const GET = withApiAuth(async (req: NextRequest, _ctx, user) => {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId") || undefined;
  const weekParam = searchParams.get("weekStartDate");
  const approvePerm = await checkUserPermission(user.id, "timesheet.approve", projectId, user.role);
  const logPerm = approvePerm.allowed
    ? approvePerm
    : await checkUserPermission(user.id, "timesheet.log", projectId, user.role);
  if (!logPerm.allowed) {
    return NextResponse.json(
      { error: "Bạn không có quyền xem bảng giờ công", code: "FORBIDDEN_PERMISSION" },
      { status: 403 }
    );
  }
  const userIdParam = searchParams.get("userId") || undefined;

  const where: Record<string, unknown> = {};
  if (!approvePerm.allowed) {
    where.userId = user.id;
  } else if (userIdParam) {
    where.userId = userIdParam;
  }
  if (projectId) where.projectId = projectId;
  if (weekParam) {
    where.weekStartDate = getWeekStartDate(new Date(weekParam));
  }

  const approvals = await prisma.timesheetApproval.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true } },
      approver: { select: { id: true, name: true } },
    },
    orderBy: { weekStartDate: "desc" },
    take: 100,
  });

  return NextResponse.json({ timesheets: approvals });
});

export const POST = withApiAuth(async (req: NextRequest, _ctx, user) => {
  const body = await req.json().catch(() => null);
  const parsed = submitTimesheetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dữ liệu bảng chấm công không hợp lệ", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const logPerm = await checkUserPermission(
    user.id,
    "timesheet.log",
    parsed.data.projectId ?? undefined,
    user.role
  );
  if (!logPerm.allowed) {
    return NextResponse.json(
      { error: "Bạn không có quyền ghi nhận và nộp bảng giờ công (Yêu cầu: timesheet.log)", code: "FORBIDDEN_PERMISSION" },
      { status: 403 }
    );
  }

  const weekStartDate = getWeekStartDate(new Date(parsed.data.weekStartDate));
  const weekEndDate = new Date(weekStartDate.getTime() + 7 * 24 * 60 * 60 * 1000);

  const existing = await prisma.timesheetApproval.findUnique({
    where: { userId_weekStartDate: { userId: user.id, weekStartDate } },
  });

  if (existing?.isLocked) {
    const err = new TimesheetLockedError();
    return NextResponse.json({ error: err.message, code: err.code }, { status: 423 });
  }

  const logs = await prisma.timeLog.findMany({
    where: {
      userId: user.id,
      startedAt: { gte: weekStartDate, lt: weekEndDate },
      ...(parsed.data.projectId ? { projectId: parsed.data.projectId } : {}),
    },
    select: { id: true, durationSec: true, isBillable: true, costRateSnapshot: true },
  });

  const summary = computeTimesheetSummary(logs, parsed.data.costRateSnapshot ?? 0);

  const approval = await prisma.timesheetApproval.upsert({
    where: { userId_weekStartDate: { userId: user.id, weekStartDate } },
    create: {
      userId: user.id,
      projectId: parsed.data.projectId ?? null,
      weekStartDate,
      totalMinutes: summary.totalMinutes,
      billableMinutes: summary.billableMinutes,
      costRateSnapshot: parsed.data.costRateSnapshot ?? null,
      status: parsed.data.status,
      isLocked: false,
      note: parsed.data.note ?? null,
    },
    update: {
      projectId: parsed.data.projectId ?? undefined,
      totalMinutes: summary.totalMinutes,
      billableMinutes: summary.billableMinutes,
      costRateSnapshot: parsed.data.costRateSnapshot ?? undefined,
      status: parsed.data.status,
      note: parsed.data.note ?? undefined,
    },
  });

  if (logs.length > 0) {
    await prisma.timeLog.updateMany({
      where: { id: { in: logs.map((l) => l.id) } },
      data: { timesheetApprovalId: approval.id },
    });
  }

  return NextResponse.json({ timesheet: approval, summary }, { status: 201 });
});
