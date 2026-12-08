import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { prisma } from "@/lib/prisma";
import { SummarizeCommentsRequestSchema } from "@/contracts/wave3-plan09-ai";
import { summarizeComments } from "@/lib/ai/skills";

export const POST = withApiAuth(async (req, _ctx, user) => {
  const body = await req.json().catch(() => null);
  const parsed = SummarizeCommentsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dữ liệu tóm tắt bình luận không hợp lệ", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  let items = parsed.data.comments ?? [];

  if (parsed.data.taskId && items.length === 0) {
    const task = await prisma.task.findUnique({
      where: { id: parsed.data.taskId },
      select: {
        id: true,
        projectId: true,
        comments: {
          orderBy: { createdAt: "asc" },
          take: 100,
          select: {
            body: true,
            createdAt: true,
            author: { select: { name: true } },
          },
        },
      },
    });

    if (!task) {
      return NextResponse.json({ error: "Không tìm thấy công việc" }, { status: 404 });
    }

    if (user.role !== "ADMIN") {
      const member = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId: task.projectId, userId: user.id } },
        select: { id: true },
      });
      if (!member) {
        return NextResponse.json({ error: "Không có quyền truy cập công việc này" }, { status: 403 });
      }
    }

    items = task.comments.map((c) => ({
      author: c.author.name,
      body: c.body,
      createdAt: c.createdAt.toISOString(),
    }));
  }

  if (items.length === 0) {
    return NextResponse.json(
      { error: "Không có bình luận nào để tóm tắt" },
      { status: 400 }
    );
  }

  const result = await summarizeComments(items);
  return NextResponse.json(result);
});
