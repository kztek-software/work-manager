import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { UpdateAutomationRuleSchema } from "@/contracts/wave3-plan10";

async function assertProjectRuleAccess(
  projectId: string,
  ruleId: string,
  userId: string,
  role: string,
  requireWrite: boolean
) {
  if (role !== "ADMIN") {
    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
      select: { role: true },
    });
    if (!member) {
      return { error: NextResponse.json({ error: "Không có quyền truy cập dự án" }, { status: 403 }) };
    }
    if (requireWrite && member.role === "VIEWER") {
      return {
        error: NextResponse.json(
          { error: "Vai trò VIEWER không thể sửa/xóa quy tắc tự động hóa" },
          { status: 403 }
        ),
      };
    }
  }

  const rule = await prisma.automationRule.findFirst({
    where: { id: ruleId, projectId },
  });
  if (!rule) {
    return { error: NextResponse.json({ error: "Không tìm thấy quy tắc tự động hóa" }, { status: 404 }) };
  }
  return { rule };
}

export const GET = withApiAuth<{ projectId: string; ruleId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId, ruleId } = await params;
    const check = await assertProjectRuleAccess(projectId, ruleId, user.id, user.role, false);
    if ("error" in check && check.error) return check.error;

    const logs = await prisma.automationExecutionLog.findMany({
      where: { ruleId },
      orderBy: { executedAt: "desc" },
      take: 25,
    });

    return NextResponse.json({ rule: check.rule, logs });
  }
);

export const PATCH = withApiAuth<{ projectId: string; ruleId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, ruleId } = await params;
    const check = await assertProjectRuleAccess(projectId, ruleId, user.id, user.role, true);
    if ("error" in check && check.error) return check.error;

    const rawBody = await req.json().catch(() => null);
    const parsed = UpdateAutomationRuleSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu cập nhật quy tắc không hợp lệ", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await prisma.automationRule.update({
      where: { id: ruleId },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.triggerType !== undefined ? { triggerType: parsed.data.triggerType } : {}),
        ...(parsed.data.triggerConfig !== undefined
          ? { triggerConfigJson: parsed.data.triggerConfig as Prisma.InputJsonValue }
          : {}),
        ...(parsed.data.conditions !== undefined
          ? { conditionsJson: parsed.data.conditions as unknown as Prisma.InputJsonValue }
          : {}),
        ...(parsed.data.actions !== undefined
          ? { actionsJson: parsed.data.actions as unknown as Prisma.InputJsonValue }
          : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
        ...(parsed.data.maxHops !== undefined
          ? { maxHops: Math.min(parsed.data.maxHops, 3) }
          : {}),
      },
    });

    return NextResponse.json({ rule: updated });
  }
);

export const DELETE = withApiAuth<{ projectId: string; ruleId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId, ruleId } = await params;
    const check = await assertProjectRuleAccess(projectId, ruleId, user.id, user.role, true);
    if ("error" in check && check.error) return check.error;

    await prisma.automationRule.delete({ where: { id: ruleId } });
    return NextResponse.json({ deleted: true, ruleId });
  }
);
