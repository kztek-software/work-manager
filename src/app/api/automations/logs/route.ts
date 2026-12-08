import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { checkUserPermission } from "@/lib/permissions-server";

export const GET = withApiAuth(async (req: NextRequest, _ctx, user) => {
  const projectId = req.nextUrl.searchParams.get("projectId")?.trim() || undefined;
  const viewPerm = await checkUserPermission(user.id, "automations.view", projectId, user.role);
  const canView =
    viewPerm.allowed ||
    (await checkUserPermission(user.id, "automations.manage", projectId, user.role)).allowed;
  if (!canView) {
    return NextResponse.json(
      { error: "Bạn không có quyền xem nhật ký tự động hóa", code: "FORBIDDEN_PERMISSION" },
      { status: 403 }
    );
  }
  const ruleId = req.nextUrl.searchParams.get("ruleId")?.trim() || undefined;
  const limitRaw = Number(req.nextUrl.searchParams.get("limit") ?? 50);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(1, Math.floor(limitRaw)), 200) : 50;

  let allowedProjectIds: string[] | undefined;
  if (user.role !== "ADMIN") {
    const memberships = await prisma.projectMember.findMany({
      where: { userId: user.id },
      select: { projectId: true },
    });
    allowedProjectIds = memberships.map((m) => m.projectId);
    if (projectId && !allowedProjectIds.includes(projectId)) {
      return NextResponse.json({ error: "Không có quyền xem nhật ký dự án này" }, { status: 403 });
    }
  }

  const logs = await prisma.automationExecutionLog.findMany({
    where: {
      ...(ruleId ? { ruleId } : {}),
      ...(projectId
        ? { projectId }
        : allowedProjectIds
          ? { OR: [{ projectId: { in: allowedProjectIds } }, { projectId: null }] }
          : {}),
    },
    orderBy: { executedAt: "desc" },
    take: limit,
    include: {
      rule: { select: { id: true, name: true, triggerType: true } },
    },
  });

  return NextResponse.json({ logs });
});
