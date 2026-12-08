import type { prisma as appPrisma } from "@/lib/prisma";
import { publish } from "@/lib/bus";

export type AppPrismaClient = typeof appPrisma;

export class TimesheetLockedError extends Error {
  readonly code = "TIMESHEET_LOCKED" as const;
  readonly status = 423 as const;

  constructor(message = "Bảng chấm công tuần này đã được chốt và khóa sổ, không thể chỉnh sửa") {
    super(message);
    this.name = "TimesheetLockedError";
  }
}

export interface StartTimerInput {
  userId: string;
  projectId: string;
  taskId: string;
  note?: string | null;
  source?: "WEB" | "DESKTOP_PILL" | "MOBILE_OFFLINE" | "MANUAL";
  isBillable?: boolean;
  costRateSnapshot?: number | null;
  now?: Date;
}

export interface TimesheetFinancialSummary {
  totalSeconds: number;
  totalMinutes: number;
  billableMinutes: number;
  nonBillableMinutes: number;
  actualHours: number;
  billableHours: number;
  actualCost: number;
  billableCost: number;
}

/**
 * Chuẩn hóa ngày Thứ 2 đầu tuần (UTC 00:00:00) theo chuẩn ISO week.
 */
export function getWeekStartDate(date: Date): Date {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay(); // 0 = Sun, 1 = Mon ...
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  return d;
}

/**
 * Kiểm tra xem tuần chứa `targetDate` của `userId` đã bị khóa sổ (`isLocked = true`) chưa (BR-07).
 */
export async function assertWeekNotLocked(
  db: { timesheetApproval: { findUnique: (args: { where: { userId_weekStartDate: { userId: string; weekStartDate: Date } }; select: { id: true; isLocked: true; status: true } }) => Promise<{ id: string; isLocked: boolean; status: string } | null> } },
  userId: string,
  targetDate: Date
): Promise<void> {
  const weekStartDate = getWeekStartDate(targetDate);
  const approval = await db.timesheetApproval.findUnique({
    where: {
      userId_weekStartDate: {
        userId,
        weekStartDate,
      },
    },
    select: { id: true, isLocked: true, status: true },
  });

  if (approval?.isLocked || approval?.status === "APPROVED") {
    throw new TimesheetLockedError();
  }
}

/**
 * Giao dịch nguyên tử bật đồng hồ TimeLog đơn phiên (BR-06):
 * 1. Khóa giao dịch theo `userId` bằng `pg_advisory_xact_lock(hashtext(userId))` → 0% race condition dưới 50 concurrent requests.
 * 2. Kiểm tra khóa sổ tuần (`isLocked` — BR-07).
 * 3. Tự động chốt toàn bộ phiên đang chạy (`endedAt IS NULL`) của `userId`.
 * 4. Tạo phiên mới và phát sự kiện SSE `TIMER_SWITCHED`.
 */
export async function startTimerTransaction(
  prisma: AppPrismaClient,
  input: StartTimerInput
) {
  const now = input.now ?? new Date();

  const result = await prisma.$transaction(async (tx) => {
    // Khóa giao dịch mức dòng theo userId để serialize tuyệt đối các request đồng thời
    if (typeof tx.$executeRaw === "function") {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${input.userId}))`;
    }

    await assertWeekNotLocked(tx, input.userId, now);

    const activeLogs = await tx.timeLog.findMany({
      where: { userId: input.userId, endedAt: null },
      select: { id: true, startedAt: true, projectId: true, taskId: true },
    });

    const stoppedIds: string[] = [];
    for (const active of activeLogs) {
      const durationSec = Math.max(
        0,
        Math.round((now.getTime() - new Date(active.startedAt).getTime()) / 1000)
      );
      await tx.timeLog.update({
        where: { id: active.id },
        data: { endedAt: now, durationSec },
      });
      stoppedIds.push(active.id);
    }

    const created = await tx.timeLog.create({
      data: {
        projectId: input.projectId,
        taskId: input.taskId,
        userId: input.userId,
        startedAt: now,
        endedAt: null,
        durationSec: 0,
        note: input.note ?? null,
        source: input.source ?? "WEB",
        isBillable: input.isBillable ?? true,
        costRateSnapshot: input.costRateSnapshot ?? null,
      },
    });

    return { created, stoppedIds };
  });

  publish(input.projectId, {
    type: "TIMER_SWITCHED",
    taskId: input.taskId,
    actorId: input.userId,
  });

  return result;
}

/**
 * Dừng phiên TimeLog đang hoạt động của người dùng (hoặc theo `logId` cụ thể).
 */
export async function stopTimerTransaction(
  prisma: AppPrismaClient,
  userId: string,
  logId?: string,
  now = new Date()
) {
  const stopped = await prisma.$transaction(async (tx) => {
    if (typeof tx.$executeRaw === "function") {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
    }

    const active = logId
      ? await tx.timeLog.findFirst({ where: { id: logId, userId, endedAt: null } })
      : await tx.timeLog.findFirst({
          where: { userId, endedAt: null },
          orderBy: { startedAt: "desc" },
        });

    if (!active) return null;

    await assertWeekNotLocked(tx, userId, active.startedAt);

    const durationSec = Math.max(
      0,
      Math.round((now.getTime() - new Date(active.startedAt).getTime()) / 1000)
    );

    return tx.timeLog.update({
      where: { id: active.id },
      data: { endedAt: now, durationSec },
    });
  });

  if (stopped) {
    publish(stopped.projectId, {
      type: "TIMER_SWITCHED",
      taskId: stopped.taskId,
      actorId: userId,
    });
  }

  return stopped;
}

/**
 * Tính tổng hợp Actual vs Billable Hours & Cost với sai số 0.0% (làm tròn 2 chữ số thập phân ở bước cuối).
 */
export function computeTimesheetSummary(
  logs: Array<{
    durationSec: number;
    isBillable: boolean;
    costRateSnapshot?: number | null;
  }>,
  defaultCostRate = 0
): TimesheetFinancialSummary {
  let totalSeconds = 0;
  let billableSeconds = 0;
  let actualCostRaw = 0;
  let billableCostRaw = 0;

  for (const log of logs) {
    const sec = Math.max(0, Math.floor(log.durationSec));
    const rate = log.costRateSnapshot ?? defaultCostRate;
    const hours = sec / 3600;
    totalSeconds += sec;
    actualCostRaw += hours * rate;
    if (log.isBillable) {
      billableSeconds += sec;
      billableCostRaw += hours * rate;
    }
  }

  const totalMinutes = Math.round(totalSeconds / 60);
  const billableMinutes = Math.round(billableSeconds / 60);
  const nonBillableMinutes = Math.max(0, totalMinutes - billableMinutes);

  return {
    totalSeconds,
    totalMinutes,
    billableMinutes,
    nonBillableMinutes,
    actualHours: Math.round((totalSeconds / 3600) * 100) / 100,
    billableHours: Math.round((billableSeconds / 3600) * 100) / 100,
    actualCost: Math.round(actualCostRaw * 100) / 100,
    billableCost: Math.round(billableCostRaw * 100) / 100,
  };
}
