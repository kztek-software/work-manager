import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";

const createLabelSchema = z.object({
  name: z.string().min(1, "Tên nhãn không được để trống").max(50),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Mã màu hex không hợp lệ").default("#6366f1"),
});

export const GET = withApiAuth<{ projectId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId } = await params;

    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id } },
    });
    if (!member && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
    }

    const labels = await prisma.label.findMany({
      where: { projectId },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });

    return NextResponse.json(labels);
  }
);

export const POST = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;

    if ((user.role || "").toUpperCase() === "VIEWER") {
      return NextResponse.json(
        { error: "Tài khoản Người xem (VIEWER) không có quyền tạo nhãn", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      );
    }

    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id } },
    });
    if ((!member || member.role.toUpperCase() === "VIEWER") && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Không có quyền tạo nhãn" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = createLabelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const existing = await prisma.label.findUnique({
      where: {
        projectId_name: {
          projectId,
          name: parsed.data.name.trim(),
        },
      },
    });
    if (existing) {
      return NextResponse.json({ error: "Nhãn này đã tồn tại trong dự án" }, { status: 400 });
    }

    const label = await prisma.label.create({
      data: {
        projectId,
        name: parsed.data.name.trim(),
        color: parsed.data.color,
      },
    });

    return NextResponse.json(label, { status: 201 });
  }
);
