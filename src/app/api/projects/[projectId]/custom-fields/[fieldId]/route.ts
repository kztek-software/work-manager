import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { requireProjectMember } from "@/lib/project-guard";
import type { Prisma } from "@/generated/prisma/client";

const patchCustomFieldSchema = z.object({
  label: z.string().trim().min(1).max(120).optional(),
  optionsJson: z.array(z.union([z.string(), z.object({ value: z.string(), label: z.string() })])).nullable().optional(),
  isRequired: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  position: z.number().optional(),
});

export const PATCH = withApiAuth<{ projectId: string; fieldId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, fieldId } = await params;
    const access = await requireProjectMember(user, projectId, { requireEdit: true });
    if (!access.ok) return access.response;

    const existing = await prisma.customFieldDefinition.findFirst({
      where: { id: fieldId, projectId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy trường động" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = patchCustomFieldSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dữ liệu cập nhật trường động không hợp lệ" }, { status: 400 });
    }

    const updated = await prisma.customFieldDefinition.update({
      where: { id: fieldId },
      data: {
        label: parsed.data.label ?? undefined,
        optionsJson:
          parsed.data.optionsJson !== undefined
            ? ((parsed.data.optionsJson ?? null) as Prisma.InputJsonValue)
            : undefined,
        isRequired: parsed.data.isRequired ?? undefined,
        isArchived: parsed.data.isArchived ?? undefined,
        position: parsed.data.position ?? undefined,
      },
    });

    return NextResponse.json({ field: updated });
  }
);

/**
 * EC-12: Cấm xóa vật lý CustomFieldDefinition để bảo toàn toàn bộ dữ liệu JSONB lịch sử trên Task.
 * Mọi yêu cầu DELETE chỉ đặt `isArchived = true`.
 */
export const DELETE = withApiAuth<{ projectId: string; fieldId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId, fieldId } = await params;
    const access = await requireProjectMember(user, projectId, { requireEdit: true });
    if (!access.ok) return access.response;

    const existing = await prisma.customFieldDefinition.findFirst({
      where: { id: fieldId, projectId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy trường động" }, { status: 404 });
    }

    const archived = await prisma.customFieldDefinition.update({
      where: { id: fieldId },
      data: { isArchived: true, isRequired: false },
    });

    return NextResponse.json({
      field: archived,
      archived: true,
      message: "Trường động đã được lưu trữ (EC-12: không xóa vật lý để bảo toàn dữ liệu lịch sử)",
    });
  }
);
