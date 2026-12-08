import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";

const updateLabelSchema = z.object({
  name: z.string().min(1, "Tên nhãn không được để trống").max(50).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Mã màu hex không hợp lệ").optional(),
});

export const PATCH = withApiAuth<{ projectId: string; labelId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, labelId } = await params;

    if ((user.role || "").toUpperCase() === "VIEWER") {
      return NextResponse.json(
        { error: "Tài khoản Người xem (VIEWER) không có quyền sửa nhãn", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      );
    }

    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id } },
    });
    if ((!member || member.role.toUpperCase() === "VIEWER") && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Không có quyền sửa nhãn" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = updateLabelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const label = await prisma.label.findFirst({
      where: { id: labelId, projectId },
    });
    if (!label) {
      return NextResponse.json({ error: "Không tìm thấy nhãn" }, { status: 404 });
    }

    const updated = await prisma.label.update({
      where: { id: labelId },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}),
        ...(parsed.data.color ? { color: parsed.data.color } : {}),
      },
    });

    return NextResponse.json(updated);
  }
);

export const DELETE = withApiAuth<{ projectId: string; labelId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId, labelId } = await params;

    if ((user.role || "").toUpperCase() === "VIEWER") {
      return NextResponse.json(
        { error: "Tài khoản Người xem (VIEWER) không có quyền xóa nhãn", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      );
    }

    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id } },
    });
    if ((!member || member.role.toUpperCase() === "VIEWER") && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Không có quyền xóa nhãn" }, { status: 403 });
    }

    const label = await prisma.label.findFirst({
      where: { id: labelId, projectId },
    });
    if (!label) {
      return NextResponse.json({ error: "Không tìm thấy nhãn" }, { status: 404 });
    }

    await prisma.taskLabel.deleteMany({
      where: { labelId },
    });

    await prisma.label.delete({
      where: { id: labelId },
    });

    return NextResponse.json({ success: true });
  }
);
