import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

const toggleSchema = z.object({ done: z.boolean() });

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string; taskId: string; subtaskId: string }> }
) {
  const user = await requireUser();
  const { projectId, taskId, subtaskId } = await params;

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
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  const { count } = await prisma.subtask.updateMany({
    where: { id: subtaskId, taskId },
    data: { done: parsed.data.done },
  });
  if (count === 0) return NextResponse.json({ error: "Việc con không tồn tại hoặc đã bị xóa" }, { status: 404 });
  const subtask = await prisma.subtask.findUnique({ where: { id: subtaskId, taskId } });
  if (!subtask) return NextResponse.json({ error: "Việc con không tồn tại hoặc đã bị xóa" }, { status: 404 });
  return NextResponse.json({ subtask });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ projectId: string; taskId: string; subtaskId: string }> }
) {
  const user = await requireUser();
  const { projectId, taskId, subtaskId } = await params;

  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: user.id } },
  });
  if (!member && user.role !== "ADMIN") return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });

  const task = await prisma.task.findFirst({
    where: { id: taskId, projectId },
    select: { id: true },
  });
  if (!task) return NextResponse.json({ error: "Không tìm thấy công việc" }, { status: 404 });

  const { count } = await prisma.subtask.deleteMany({ where: { id: subtaskId, taskId } });
  if (count === 0) return NextResponse.json({ error: "Việc con không tồn tại hoặc đã bị xóa" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
