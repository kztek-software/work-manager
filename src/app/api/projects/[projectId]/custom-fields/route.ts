import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { requireProjectMember } from "@/lib/project-guard";
import { CUSTOM_FIELD_TYPES } from "@/lib/custom-fields";
import type { Prisma } from "@/generated/prisma/client";

const createCustomFieldSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z][a-z0-9_]*$/, "Key chỉ gồm chữ thường, số và dấu gạch dưới"),
  label: z.string().trim().min(1).max(120),
  fieldType: z.enum(CUSTOM_FIELD_TYPES),
  optionsJson: z.array(z.union([z.string(), z.object({ value: z.string(), label: z.string() })])).nullable().optional(),
  isRequired: z.boolean().optional().default(false),
  position: z.number().optional().default(0),
});

export const GET = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const access = await requireProjectMember(user, projectId);
    if (!access.ok) return access.response;

    const { searchParams } = new URL(req.url);
    const includeArchived = searchParams.get("includeArchived") === "true";

    const fields = await prisma.customFieldDefinition.findMany({
      where: {
        projectId,
        ...(includeArchived ? {} : { isArchived: false }),
      },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    });

    return NextResponse.json({ fields });
  }
);

export const POST = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const access = await requireProjectMember(user, projectId, { requireEdit: true });
    if (!access.ok) return access.response;

    const body = await req.json().catch(() => null);
    const parsed = createCustomFieldSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Định nghĩa trường động không hợp lệ", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const exists = await prisma.customFieldDefinition.findUnique({
      where: { projectId_key: { projectId, key: parsed.data.key } },
      select: { id: true },
    });
    if (exists) {
      return NextResponse.json(
        { error: `Trường động "${parsed.data.key}" đã tồn tại trong dự án`, code: "DUPLICATE_FIELD_KEY" },
        { status: 409 }
      );
    }

    const field = await prisma.customFieldDefinition.create({
      data: {
        projectId,
        key: parsed.data.key,
        label: parsed.data.label,
        fieldType: parsed.data.fieldType,
        optionsJson: (parsed.data.optionsJson ?? undefined) as Prisma.InputJsonValue | undefined,
        isRequired: parsed.data.isRequired,
        position: parsed.data.position,
      },
    });

    return NextResponse.json({ field }, { status: 201 });
  }
);
