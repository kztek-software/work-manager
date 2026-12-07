import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { ExecuteAutomationSchema } from "@/contracts/wave3-plan10";
import { executeAutomationRulesForEvent } from "@/lib/automation/engine";

export const POST = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;

    if (user.role !== "ADMIN") {
      const member = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId, userId: user.id } },
        select: { role: true },
      });
      if (!member || member.role === "VIEWER") {
        return NextResponse.json(
          { error: "Không có quyền thực thi quy tắc tự động hóa trong dự án này" },
          { status: 403 }
        );
      }
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = ExecuteAutomationSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Tham số thực thi không hợp lệ", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const results = await executeAutomationRulesForEvent({
      projectId,
      triggerEvent: parsed.data.triggerEvent,
      entityType: parsed.data.entityType,
      entityId: parsed.data.entityId,
      payload: parsed.data.payload,
      hopCount: parsed.data.hopCount,
      dryRun: parsed.data.dryRun,
      ruleId: parsed.data.ruleId,
      actorUserId: user.id,
    });

    return NextResponse.json({
      executedCount: results.length,
      results,
    });
  }
);
