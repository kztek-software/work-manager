import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import {
  CreateAutomationRuleSchema,
  CreateRuleFromTemplateSchema,
} from "@/contracts/wave3-plan10";
import {
  getAutomationTemplateByKey,
  listAutomationTemplates,
} from "@/lib/automation/templates";

async function assertProjectAccess(projectId: string, userId: string, role: string) {
  if (role === "ADMIN") return { allowed: true, memberRole: "OWNER" };
  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
    select: { role: true },
  });
  return { allowed: Boolean(member), memberRole: member?.role ?? null };
}

export const GET = withApiAuth<{ projectId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const access = await assertProjectAccess(projectId, user.id, user.role);
    if (!access.allowed) {
      return NextResponse.json({ error: "Không có quyền truy cập dự án" }, { status: 403 });
    }

    const [rules, recentLogs] = await Promise.all([
      prisma.automationRule.findMany({
        where: { OR: [{ projectId }, { projectId: null }] },
        orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.automationExecutionLog.findMany({
        where: { projectId },
        orderBy: { executedAt: "desc" },
        take: 30,
      }),
    ]);

    return NextResponse.json({
      rules,
      templates: listAutomationTemplates(),
      recentLogs,
    });
  }
);

export const POST = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const access = await assertProjectAccess(projectId, user.id, user.role);
    if (!access.allowed || access.memberRole === "VIEWER") {
      return NextResponse.json(
        { error: "Bạn không có quyền tạo quy tắc tự động hóa trong dự án này" },
        { status: 403 }
      );
    }

    const rawBody = await req.json().catch(() => null);
    if (!rawBody || typeof rawBody !== "object") {
      return NextResponse.json({ error: "Dữ liệu yêu cầu không hợp lệ" }, { status: 400 });
    }

    // Hỗ trợ kích hoạt 1 chạm từ templateKey
    if ("templateKey" in rawBody && !("actions" in rawBody)) {
      const tplParsed = CreateRuleFromTemplateSchema.safeParse(rawBody);
      if (!tplParsed.success) {
        return NextResponse.json(
          { error: "Dữ liệu kích hoạt mẫu không hợp lệ", details: tplParsed.error.flatten() },
          { status: 400 }
        );
      }
      const template = getAutomationTemplateByKey(tplParsed.data.templateKey);
      if (!template) {
        return NextResponse.json(
          { error: `Không tìm thấy mẫu tự động hóa: ${tplParsed.data.templateKey}` },
          { status: 404 }
        );
      }

      const created = await prisma.automationRule.create({
        data: {
          projectId,
          name: tplParsed.data.name ?? template.name,
          description: template.description,
          templateKey: template.key,
          triggerType: template.triggerType,
          triggerConfigJson: template.triggerConfig as Prisma.InputJsonValue,
          conditionsJson: template.conditions as unknown as Prisma.InputJsonValue,
          actionsJson: template.actions as unknown as Prisma.InputJsonValue,
          isActive: tplParsed.data.isActive,
          maxHops: template.maxHops,
          createdById: user.id,
        },
      });
      return NextResponse.json({ rule: created }, { status: 201 });
    }

    const parsed = CreateAutomationRuleSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Quy tắc tự động hóa không hợp lệ", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const created = await prisma.automationRule.create({
      data: {
        projectId,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        templateKey: parsed.data.templateKey ?? null,
        triggerType: parsed.data.triggerType,
        triggerConfigJson: parsed.data.triggerConfig as Prisma.InputJsonValue,
        conditionsJson: parsed.data.conditions as unknown as Prisma.InputJsonValue,
        actionsJson: parsed.data.actions as unknown as Prisma.InputJsonValue,
        isActive: parsed.data.isActive,
        maxHops: Math.min(parsed.data.maxHops, 3),
        createdById: user.id,
      },
    });

    return NextResponse.json({ rule: created }, { status: 201 });
  }
);
