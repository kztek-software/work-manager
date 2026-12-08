import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { checkUserPermission } from "@/lib/permissions-server";
import { ExecuteAutomationSchema } from "@/contracts/wave3-plan10";
import { executeAutomationRulesForEvent } from "@/lib/automation/engine";

export const POST = withApiAuth<{ ruleId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { ruleId } = await params;
    const rule = await prisma.automationRule.findUnique({ where: { id: ruleId } });
    if (!rule) {
      return NextResponse.json({ error: "Không tìm thấy quy tắc tự động hóa" }, { status: 404 });
    }

    const managePerm = await checkUserPermission(user.id, "automations.manage", rule.projectId, user.role);
    if (!managePerm.allowed) {
      return NextResponse.json(
        { error: "Bạn không có quyền chạy thử quy tắc tự động hóa", code: "FORBIDDEN_PERMISSION" },
        { status: 403 }
      );
    }

    if (rule.projectId && user.role !== "ADMIN") {
      const member = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId: rule.projectId, userId: user.id } },
        select: { role: true },
      });
      if (!member || member.role === "VIEWER") {
        return NextResponse.json({ error: "Không có quyền chạy thử quy tắc này" }, { status: 403 });
      }
    }

    const rawBody = await req.json().catch(() => ({}));
    const merged = {
      triggerEvent: rule.triggerType,
      entityType: "TASK",
      entityId: "dry-run-entity",
      dryRun: true,
      ...(rawBody && typeof rawBody === "object" ? rawBody : {}),
      ruleId,
    };

    const parsed = ExecuteAutomationSchema.safeParse(merged);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Tham số chạy thử không hợp lệ", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const results = await executeAutomationRulesForEvent({
      projectId: rule.projectId,
      triggerEvent: parsed.data.triggerEvent,
      entityType: parsed.data.entityType,
      entityId: parsed.data.entityId,
      payload: parsed.data.payload,
      hopCount: parsed.data.hopCount,
      dryRun: parsed.data.dryRun,
      ruleId,
      actorUserId: user.id,
    });

    return NextResponse.json({ results });
  }
);
