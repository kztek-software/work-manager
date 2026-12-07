import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { requireProjectMember } from "@/lib/project-guard";
import {
  ensureDefaultWorkflowTemplates,
  IMMUTABLE_STATUS_CATEGORIES,
} from "@/lib/workflow-templates";

const createWorkflowSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[A-Z0-9_]+$/),
  name: z.string().trim().min(1).max(120),
  industry: z.string().trim().min(1).max(64).default("CUSTOM"),
  description: z.string().max(1000).nullable().optional(),
  statuses: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(64),
        name: z.string().trim().min(1).max(120),
        color: z.string().max(32).default("#6366f1"),
        statusCategory: z.enum(IMMUTABLE_STATUS_CATEGORIES),
        position: z.number().default(0),
        isDefault: z.boolean().optional().default(false),
      })
    )
    .min(1),
});

export const GET = withApiAuth<{ projectId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const access = await requireProjectMember(user, projectId);
    if (!access.ok) return access.response;

    await ensureDefaultWorkflowTemplates(prisma);

    const templates = await prisma.workflowTemplate.findMany({
      where: { OR: [{ isSystem: true }, { projectId }] },
      include: {
        statuses: { where: { isArchived: false }, orderBy: { position: "asc" } },
      },
      orderBy: [{ isSystem: "desc" }, { createdAt: "asc" }],
    });

    return NextResponse.json({
      activeWorkflowTemplateId: access.project.workflowTemplateId,
      templates,
    });
  }
);

export const POST = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const access = await requireProjectMember(user, projectId, { requireAdmin: true });
    if (!access.ok) return access.response;

    const body = await req.json().catch(() => null);
    const parsed = createWorkflowSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu mẫu quy trình không hợp lệ", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const template = await prisma.workflowTemplate.create({
      data: {
        projectId,
        key: `${parsed.data.key}_${projectId.slice(-4).toUpperCase()}`,
        name: parsed.data.name,
        industry: parsed.data.industry,
        description: parsed.data.description ?? null,
        isSystem: false,
        statuses: {
          create: parsed.data.statuses,
        },
      },
      include: { statuses: { orderBy: { position: "asc" } } },
    });

    return NextResponse.json({ template }, { status: 201 });
  }
);
