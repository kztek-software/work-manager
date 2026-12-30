import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { publish } from "@/lib/bus";

const createSchema = z.object({ title: z.string().trim().min(1).max(200) });

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string; taskId: string }> }
) {
  const user = await requireUser();
  const { projectId, taskId } = await params;

  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: user.id } },
  });
  if (!member && user.role !== "ADMIN") return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

  const task = await prisma.task.findFirst({
    where: { id: taskId, projectId },
    select: { id: true },
  });
  if (!task) return NextResponse.json({ error: "Không tìm thấy công việc" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    const error = parsed.error.issues.some((issue) => issue.code === "too_big")
      ? "Tiêu đề việc con tối đa 200 ký tự"
      : "Tiêu đề việc con không được để trống";
    return NextResponse.json({ error }, { status: 400 });
  }

  const subtask = await prisma.subtask.create({
    data: { taskId, title: parsed.data.title },
  });
  publish(projectId, { type: "TASK_CHANGED", taskId, actorId: user.id });
  return NextResponse.json({ subtask }, { status: 201 });
}
