import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { requireProjectMember } from "@/lib/project-guard";
import { computeNextRecurringRunAt } from "@/lib/recurring-engine";

const patchRecurringRuleSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(5000).nullable().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  assigneeId: z.string().trim().min(1).nullable().optional(),
  cronExpr: z.string().trim().min(3).max(64).optional(),
  skipVnHolidays: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const PATCH = withApiAuth<{ projectId: string; ruleId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, ruleId } = await params;
    const access = await requireProjectMember(user, projectId, { requireEdit: true });
    if (!access.ok) return access.response;

    const existing = await prisma.recurringRule.findFirst({ where: { id: ruleId, projectId } });
    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy quy tắc lặp lại" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = patchRecurringRuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dữ liệu cập nhật không hợp lệ" }, { status: 400 });
    }

    const nextCron = parsed.data.cronExpr ?? existing.cronExpr;
    const nextSkip = parsed.data.skipVnHolidays ?? existing.skipVnHolidays;
    const nextRunAt =
      parsed.data.cronExpr !== undefined || parsed.data.skipVnHolidays !== undefined
        ? computeNextRecurringRunAt({
            cronExpr: nextCron,
            fromDate: new Date(),
            skipVnHolidays: nextSkip,
          })
        : undefined;

    const rule = await prisma.recurringRule.update({
      where: { id: ruleId },
      data: {
        ...parsed.data,
        ...(nextRunAt ? { nextRunAt } : {}),
      },
    });

    return NextResponse.json({ rule });
  }
);

export const DELETE = withApiAuth<{ projectId: string; ruleId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId, ruleId } = await params;
    const access = await requireProjectMember(user, projectId, { requireEdit: true });
    if (!access.ok) return access.response;

    const existing = await prisma.recurringRule.findFirst({ where: { id: ruleId, projectId } });
    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy quy tắc lặp lại" }, { status: 404 });
    }

    await prisma.recurringRule.delete({ where: { id: ruleId } });
    return NextResponse.json({ ok: true });
  }
);
