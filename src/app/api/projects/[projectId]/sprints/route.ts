import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { publish } from "@/lib/bus";
import { checkUserPermission } from "@/lib/permissions-server";

const createSchema = z.object({
  name: z.string().min(2).max(100),
  goal: z.string().max(300).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const GET = withApiAuth<{ projectId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId } = await params;

    const currentMember = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id } },
    });
    if (!currentMember && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Không có quyền truy cập dự án này" }, { status: 403 });
    }

    const sprints = await prisma.sprint.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ sprints });
  }
);

export const POST = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;

    if ((user.role || "").toUpperCase() === "VIEWER") {
      return NextResponse.json(
        { error: "Tài khoản Người xem (VIEWER) không có quyền tạo Sprint mới", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      );
    }

    const permCheck = await checkUserPermission(user.id, "sprints.create", projectId, user.role);
    if (!permCheck.allowed) {
      return NextResponse.json(
        { error: permCheck.reason || "Không có quyền tạo Sprint mới" },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Tên sprint ≥ 2 ký tự" }, { status: 400 });
    }

    const sprint = await prisma.sprint.create({
      data: {
        projectId,
        name: parsed.data.name,
        goal: parsed.data.goal,
        startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : null,
        endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
      },
    });

    publish(projectId, { type: "SPRINT_CHANGED", actorId: user.id });
    return NextResponse.json({ sprint }, { status: 201 });
  }
);
