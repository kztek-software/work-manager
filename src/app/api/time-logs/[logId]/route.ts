import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { assertWeekNotLocked, TimesheetLockedError } from "@/lib/timelog-engine";

const patchTimeLogSchema = z.object({
  note: z.string().max(1000).nullable().optional(),
  isBillable: z.boolean().optional(),
  durationSec: z.number().int().min(0).max(86400 * 7).optional(),
  costRateSnapshot: z.number().min(0).max(100_000_000).nullable().optional(),
});

export const PATCH = withApiAuth<{ logId: string }>(async (req: NextRequest, { params }, user) => {
  const { logId } = await params;
  const existing = await prisma.timeLog.findUnique({ where: { id: logId } });
  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy bản ghi giờ công" }, { status: 404 });
  }

  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";
  if (existing.userId !== user.id && !isAdmin) {
    return NextResponse.json({ error: "Không có quyền chỉnh sửa bản ghi này" }, { status: 403 });
  }

  try {
    await assertWeekNotLocked(prisma, existing.userId, existing.startedAt);
  } catch (err) {
    if (err instanceof TimesheetLockedError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 423 });
    }
    throw err;
  }

  const body = await req.json().catch(() => null);
  const parsed = patchTimeLogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu cập nhật không hợp lệ", issues: parsed.error.issues }, { status: 400 });
  }

  const updated = await prisma.timeLog.update({
    where: { id: logId },
    data: parsed.data,
  });

  return NextResponse.json({ timeLog: updated });
});

export const DELETE = withApiAuth<{ logId: string }>(async (_req: NextRequest, { params }, user) => {
  const { logId } = await params;
  const existing = await prisma.timeLog.findUnique({ where: { id: logId } });
  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy bản ghi giờ công" }, { status: 404 });
  }

  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";
  if (existing.userId !== user.id && !isAdmin) {
    return NextResponse.json({ error: "Không có quyền xóa bản ghi này" }, { status: 403 });
  }

  try {
    await assertWeekNotLocked(prisma, existing.userId, existing.startedAt);
  } catch (err) {
    if (err instanceof TimesheetLockedError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 423 });
    }
    throw err;
  }

  await prisma.timeLog.delete({ where: { id: logId } });
  return NextResponse.json({ ok: true });
});
