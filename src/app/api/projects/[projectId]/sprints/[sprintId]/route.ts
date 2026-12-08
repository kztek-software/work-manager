import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { publish } from "@/lib/bus";
import { checkUserPermission } from "@/lib/permissions-server";

const updateSchema = z.object({
  status: z.enum(["PLANNING", "ACTIVE", "COMPLETED"]).optional(),
  name: z.string().min(2).max(100).optional(),
  goal: z.string().max(300).nullable().optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
});

export const PATCH = withApiAuth<{ projectId: string; sprintId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, sprintId } = await params;

    if ((user.role || "").toUpperCase() === "VIEWER") {
      return NextResponse.json(
        { error: "Tài khoản Người xem (VIEWER) không có quyền sửa Sprint", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      );
    }

    const permCheck = await checkUserPermission(user.id, "sprints.manage", projectId, user.role);
    if (!permCheck.allowed) {
      return NextResponse.json(
        { error: permCheck.reason || "Không có quyền quản trị Sprint này" },
        { status: 403 }
      );
    }

    const existingSprint = await prisma.sprint.findFirst({
      where: { id: sprintId, projectId },
    });
    if (!existingSprint) {
      return NextResponse.json({ error: "Không tìm thấy Sprint trong dự án" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
    }
    const d = parsed.data;

    if (d.status === "ACTIVE") {
      await prisma.sprint.updateMany({
        where: { projectId, status: "ACTIVE", NOT: { id: sprintId } },
        data: { status: "COMPLETED", endDate: new Date() },
      });
    }

    const sprint = await prisma.sprint.update({
      where: { id: sprintId },
      data: {
        status: d.status,
        name: d.name,
        goal: d.goal,
        startDate:
          d.startDate === undefined ? undefined : d.startDate ? new Date(d.startDate) : null,
        endDate: d.endDate === undefined ? undefined : d.endDate ? new Date(d.endDate) : null,
      },
    });

    publish(projectId, { type: "SPRINT_CHANGED", actorId: user.id });
    return NextResponse.json({ sprint });
  }
);

export const DELETE = withApiAuth<{ projectId: string; sprintId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId, sprintId } = await params;

    if ((user.role || "").toUpperCase() === "VIEWER") {
      return NextResponse.json(
        { error: "Tài khoản Người xem (VIEWER) không có quyền xóa Sprint", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      );
    }

    const permCheck = await checkUserPermission(user.id, "sprints.manage", projectId, user.role);
    if (!permCheck.allowed) {
      return NextResponse.json(
        { error: permCheck.reason || "Không có quyền xóa Sprint này" },
        { status: 403 }
      );
    }

    const existingSprint = await prisma.sprint.findFirst({
      where: { id: sprintId, projectId },
    });
    if (!existingSprint) {
      return NextResponse.json({ error: "Không tìm thấy Sprint trong dự án" }, { status: 404 });
    }

    await prisma.task.updateMany({
      where: { projectId, sprintId },
      data: { sprintId: null },
    });

    await prisma.sprint.delete({
      where: { id: sprintId },
    });

    publish(projectId, { type: "SPRINT_CHANGED", actorId: user.id });
    publish(projectId, { type: "TASK_CHANGED", actorId: user.id });

    return NextResponse.json({ ok: true });
  }
);
