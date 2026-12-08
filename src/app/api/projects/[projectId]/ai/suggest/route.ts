import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { suggestTask } from "@/lib/ai";

const schema = z.object({ title: z.string().min(3).max(200) });

export const POST = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const isGlobalAdmin = (user.role || "").toUpperCase() === "ADMIN";

    if ((user.role || "").toUpperCase() === "VIEWER") {
      return NextResponse.json(
        { error: "Tài khoản Người xem (VIEWER) không có quyền gợi ý tạo công việc", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      );
    }

    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id } },
    });
    if ((!member || member.role.toUpperCase() === "VIEWER") && !isGlobalAdmin) {
      return NextResponse.json({ error: "Không có quyền thao tác trên dự án này" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Tiêu đề task ≥ 3 ký tự để AI có thể phân tích" },
        { status: 400 }
      );
    }

    const labels = await prisma.label.findMany({
      where: { projectId },
      select: { name: true },
    });

    const suggestion = await suggestTask(
      parsed.data.title,
      labels.map((l) => l.name)
    );
    return NextResponse.json({ suggestion });
  }
);
