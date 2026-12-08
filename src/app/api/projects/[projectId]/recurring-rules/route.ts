import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { requireProjectMember } from "@/lib/project-guard";
import { computeNextRecurringRunAt } from "@/lib/recurring-engine";

const createRecurringRuleSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).nullable().optional(),
  type: z.enum(["TASK", "BUG", "STORY", "EPIC"]).optional().default("TASK"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional().default("MEDIUM"),
  assigneeId: z.string().trim().min(1).nullable().optional(),
  cronExpr: z.string().trim().min(3).max(64),
  timezone: z.string().max(40).optional().default("Asia/Ho_Chi_Minh"),
  skipVnHolidays: z.boolean().optional().default(true),
  isActive: z.boolean().optional().default(true),
});

export const GET = withApiAuth<{ projectId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const access = await requireProjectMember(user, projectId);
    if (!access.ok) return access.response;

    const rules = await prisma.recurringRule.findMany({
      where: { projectId },
      include: {
        assignee: { select: { id: true, name: true, avatarColor: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ rules });
  }
);

export const POST = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const access = await requireProjectMember(user, projectId, { requireEdit: true });
    if (!access.ok) return access.response;

    const body = await req.json().catch(() => null);
    const parsed = createRecurringRuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu quy tắc lặp lại không hợp lệ", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const nextRunAt = computeNextRecurringRunAt({
      cronExpr: parsed.data.cronExpr,
      fromDate: new Date(),
      skipVnHolidays: parsed.data.skipVnHolidays,
    });

    const rule = await prisma.recurringRule.create({
      data: {
        projectId,
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        type: parsed.data.type,
        priority: parsed.data.priority,
        assigneeId: parsed.data.assigneeId ?? null,
        cronExpr: parsed.data.cronExpr,
        timezone: parsed.data.timezone,
        skipVnHolidays: parsed.data.skipVnHolidays,
        isActive: parsed.data.isActive,
        nextRunAt,
        createdById: user.id,
      },
    });

    return NextResponse.json({ rule }, { status: 201 });
  }
);
