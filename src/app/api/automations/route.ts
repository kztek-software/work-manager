import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { checkUserPermission } from "@/lib/permissions-server";
import {
  CreateAutomationRuleSchema,
  CreateRuleFromTemplateSchema,
} from "@/contracts/wave3-plan10";
import {
  getAutomationTemplateByKey,
  listAutomationTemplates,
} from "@/lib/automation/templates";

export const GET = withApiAuth(async (req: NextRequest, _ctx, user) => {
  const projectId = req.nextUrl.searchParams.get("projectId")?.trim() || undefined;
  const viewPerm = await checkUserPermission(user.id, "automations.view", projectId, user.role);
  const canView =
    viewPerm.allowed ||
    (await checkUserPermission(user.id, "automations.manage", projectId, user.role)).allowed;
  if (!canView) {
    return NextResponse.json(
      { error: "Bạn không có quyền xem quy tắc tự động hóa", code: "FORBIDDEN_PERMISSION" },
      { status: 403 }
    );
  }

  let allowedProjectIds: string[] | undefined;
  if (user.role !== "ADMIN") {
    const memberships = await prisma.projectMember.findMany({
      where: { userId: user.id },
      select: { projectId: true },
    });
    allowedProjectIds = memberships.map((m) => m.projectId);
    if (projectId && !allowedProjectIds.includes(projectId)) {
      return NextResponse.json({ error: "Không có quyền truy cập dự án này" }, { status: 403 });
    }
  }

  const whereClause: Prisma.AutomationRuleWhereInput = projectId
    ? { OR: [{ projectId }, { projectId: null }] }
    : allowedProjectIds
      ? { OR: [{ projectId: { in: allowedProjectIds } }, { projectId: null }] }
      : {};

  const rules = await prisma.automationRule.findMany({
    where: whereClause,
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    include: {
      createdBy: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({
    rules,
    templates: listAutomationTemplates(),
  });
});

export const POST = withApiAuth(async (req: NextRequest, _ctx, user) => {
  const rawBody = await req.json().catch(() => null);
  if (!rawBody || typeof rawBody !== "object") {
    return NextResponse.json({ error: "Dữ liệu yêu cầu không hợp lệ" }, { status: 400 });
  }

  const targetProjectId =
    "projectId" in rawBody && typeof rawBody.projectId === "string" && rawBody.projectId.trim()
      ? rawBody.projectId.trim()
      : null;

  const managePerm = await checkUserPermission(user.id, "automations.manage", targetProjectId, user.role);
  if (!managePerm.allowed) {
    return NextResponse.json(
      { error: "Bạn không có quyền tạo quy tắc tự động hóa", code: "FORBIDDEN_PERMISSION" },
      { status: 403 }
    );
  }

  if (targetProjectId && user.role !== "ADMIN") {
    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: targetProjectId, userId: user.id } },
      select: { role: true },
    });
    if (!member || member.role === "VIEWER") {
      return NextResponse.json({ error: "Không có quyền tạo quy tắc cho dự án này" }, { status: 403 });
    }
  } else if (!targetProjectId && user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Chỉ quản trị viên mới có thể tạo quy tắc cấp hệ thống" },
      { status: 403 }
    );
  }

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
        { error: `Không tìm thấy mẫu: ${tplParsed.data.templateKey}` },
        { status: 404 }
      );
    }

    const created = await prisma.automationRule.create({
      data: {
        projectId: targetProjectId,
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
      projectId: targetProjectId,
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
});
