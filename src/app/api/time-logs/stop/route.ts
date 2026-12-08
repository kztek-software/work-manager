import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { stopTimerTransaction, TimesheetLockedError } from "@/lib/timelog-engine";

const stopTimerSchema = z.object({
  logId: z.string().trim().min(1).optional(),
});

export const POST = withApiAuth(async (req: NextRequest, _ctx, user) => {
  const body = await req.json().catch(() => ({}));
  const parsed = stopTimerSchema.safeParse(body ?? {});
  if (!parsed.success) {
    return NextResponse.json({ error: "Tham số dừng đồng hồ không hợp lệ" }, { status: 400 });
  }

  try {
    const stopped = await stopTimerTransaction(prisma, user.id, parsed.data.logId);
    if (!stopped) {
      return NextResponse.json(
        { error: "Không có phiên đồng hồ nào đang chạy", code: "NO_ACTIVE_TIMER" },
        { status: 404 }
      );
    }
    return NextResponse.json({ timeLog: stopped });
  } catch (err) {
    if (err instanceof TimesheetLockedError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 423 });
    }
    throw err;
  }
});
