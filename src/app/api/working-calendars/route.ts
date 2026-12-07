import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import {
  DEFAULT_SLA_TARGETS,
  DEFAULT_VN_HOLIDAYS,
  DEFAULT_WORKING_CALENDAR,
  normalizeWorkingCalendarConfig,
} from "@/lib/sla-calendar";
import { WorkShiftSchema, SlaTargetSchema } from "@/contracts/wave2-plan07-08";

const upsertCalendarSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(120),
  projectId: z.string().nullable().optional(),
  timezone: z.string().trim().min(1).max(40).default("Asia/Ho_Chi_Minh"),
  workDaysJson: z.array(z.number().int().min(0).max(6)).min(1).default([1, 2, 3, 4, 5]),
  shiftsJson: z.array(WorkShiftSchema).min(1).default(DEFAULT_WORKING_CALENDAR.shifts),
  holidaysJson: z
    .array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .default([...DEFAULT_VN_HOLIDAYS]),
  slaTargetsJson: z.record(z.string(), SlaTargetSchema).default(DEFAULT_SLA_TARGETS),
});

export const GET = withApiAuth(async (req: NextRequest) => {
  const projectId = req.nextUrl.searchParams.get("projectId")?.trim() || undefined;

  const calendars = await prisma.workingCalendar.findMany({
    where: projectId ? { OR: [{ projectId }, { projectId: null }] } : undefined,
    orderBy: [{ projectId: "asc" }, { createdAt: "asc" }],
  });

  if (calendars.length === 0) {
    return NextResponse.json({
      calendars: [
        {
          id: "default-vn",
          name: DEFAULT_WORKING_CALENDAR.name,
          projectId: null,
          timezone: DEFAULT_WORKING_CALENDAR.timezone,
          workDaysJson: DEFAULT_WORKING_CALENDAR.workDays,
          shiftsJson: DEFAULT_WORKING_CALENDAR.shifts,
          holidaysJson: DEFAULT_WORKING_CALENDAR.holidays,
          slaTargetsJson: DEFAULT_WORKING_CALENDAR.slaTargets,
        },
      ],
    });
  }

  return NextResponse.json({
    calendars: calendars.map((c) => {
      const normalized = normalizeWorkingCalendarConfig(c);
      return {
        id: c.id,
        name: c.name,
        projectId: c.projectId,
        timezone: normalized.timezone,
        workDaysJson: normalized.workDays,
        shiftsJson: normalized.shifts,
        holidaysJson: normalized.holidays,
        slaTargetsJson: normalized.slaTargets,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      };
    }),
  });
});

export const POST = withApiAuth(
  async (req: NextRequest) => {
    const body = await req.json().catch(() => null);
    const parsed = upsertCalendarSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu lịch làm việc không hợp lệ", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const created = await prisma.workingCalendar.create({
      data: {
        name: d.name,
        projectId: d.projectId ?? null,
        timezone: d.timezone,
        workDaysJson: d.workDaysJson as unknown as Prisma.InputJsonValue,
        shiftsJson: d.shiftsJson as unknown as Prisma.InputJsonValue,
        holidaysJson: d.holidaysJson as unknown as Prisma.InputJsonValue,
        slaTargetsJson: d.slaTargetsJson as unknown as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({ calendar: created }, { status: 201 });
  },
  { requiredRole: "ADMIN" }
);

export const PATCH = withApiAuth(
  async (req: NextRequest) => {
    const body = await req.json().catch(() => null);
    const parsed = upsertCalendarSchema.extend({ id: z.string().min(1) }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Thiếu mã lịch hoặc dữ liệu cập nhật không hợp lệ", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const existing = await prisma.workingCalendar.findUnique({ where: { id: d.id } });
    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy lịch làm việc" }, { status: 404 });
    }

    const updated = await prisma.workingCalendar.update({
      where: { id: d.id },
      data: {
        name: d.name,
        projectId: d.projectId ?? existing.projectId,
        timezone: d.timezone,
        workDaysJson: d.workDaysJson as unknown as Prisma.InputJsonValue,
        shiftsJson: d.shiftsJson as unknown as Prisma.InputJsonValue,
        holidaysJson: d.holidaysJson as unknown as Prisma.InputJsonValue,
        slaTargetsJson: d.slaTargetsJson as unknown as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({ calendar: updated });
  },
  { requiredRole: "ADMIN" }
);
