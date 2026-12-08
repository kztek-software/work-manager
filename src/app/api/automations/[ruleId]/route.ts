import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { checkUserPermission } from "@/lib/permissions-server";
import { UpdateAutomationRuleSchema } from "@/contracts/wave3-plan10";

async function resolveAccessibleRule(ruleId: string, userId: string, role: string, write: boolean) {
  const rule = await prisma.automationRule.findUnique({ where: { id: ruleId } });
  if (!rule) {
    return { error: NextResponse.json({ error: "Không tìm thấy quy tắc tự động hóa" }, { status: 404 }) };
  }
  if (role === "ADMIN") return { rule };

  const requiredPerm = write ? "automations.manage" : "automations.view";
  const perm = await checkUserPermission(userId, requiredPerm, rule.projectId, role);
  const allowed =
    perm.allowed ||
    (!write && (await checkUserPermission(userId, "automations.manage", rule.projectId, role)).allowed);
  if (!allowed) {
    return {
      error: NextResponse.json(
        { error: "Bạn không đủ quyền hạn thao tác quy tắc tự động hóa", code: "FORBIDDEN_PERMISSION" },
        { status: 403 }
      ),
    };
  }

  if (!rule.projectId) {
    if (write) {
      return {
        error: NextResponse.json(
          { error: "Chỉ quản trị viên mới có thể sửa/xóa quy tắc cấp hệ thống" },
          { status: 403 }
        ),
      };
    }
    return { rule };
  }

  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId: rule.projectId, userId } },
    select: { role: true },
  });
  if (!member || (write && member.role === "VIEWER")) {
    return { error: NextResponse.json({ error: "Không có quyền thao tác quy tắc này" }, { status: 403 }) };
  }
  return { rule };
}

export const GET = withApiAuth<{ ruleId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { ruleId } = await params;
    const check = await resolveAccessibleRule(ruleId, user.id, user.role, false);
    if ("error" in check && check.error) return check.error;

    const logs = await prisma.automationExecutionLog.findMany({
      where: { ruleId },
      orderBy: { executedAt: "desc" },
      take: 25,
    });
    return NextResponse.json({ rule: check.rule, logs });
  }
);

export const PATCH = withApiAuth<{ ruleId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { ruleId } = await params;
    const check = await resolveAccessibleRule(ruleId, user.id, user.role, true);
    if ("error" in check && check.error) return check.error;

    const rawBody = await req.json().catch(() => null);
    const parsed = UpdateAutomationRuleSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu cập nhật không hợp lệ", details: parsed.error.flatten() },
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
        ...(parsed.data.maxHops !== undefined ? { maxHops: Math.min(parsed.data.maxHops, 3) } : {}),
      },
    });
    return NextResponse.json({ rule: updated });
  }
);

export const DELETE = withApiAuth<{ ruleId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { ruleId } = await params;
    const check = await resolveAccessibleRule(ruleId, user.id, user.role, true);
    if ("error" in check && check.error) return check.error;

    await prisma.automationRule.delete({ where: { id: ruleId } });
    return NextResponse.json({ deleted: true, ruleId });
  }
);
