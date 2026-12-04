import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { publish } from "@/lib/bus";
import { notifyTaskComment, notifyTaskMention } from "@/lib/notifications";
import {
  TASK_ACTIVITY_ACTIONS,
  requireProjectTaskAccess,
} from "@/lib/task-activity";

export const GET = withApiAuth<{ projectId: string; taskId: string }>(
  async (req: NextRequest, { params }, user) => {
  const { projectId, taskId } = await params;

  const access = await requireProjectTaskAccess(user, projectId, taskId);
  if (!access.ok) return access.response;

  const searchParams = req.nextUrl.searchParams;
  const rawLimit = Number(searchParams.get("activityLimit") ?? "200");
  const activityLimit = Number.isFinite(rawLimit)
    ? Math.min(500, Math.max(1, Math.trunc(rawLimit)))
    : 200;
  const onlyActivity = searchParams.get("only") === "activity";

  const [comments, activity, activityTotal] = await Promise.all([
    onlyActivity
      ? Promise.resolve(undefined)
      : prisma.comment.findMany({
          where: { taskId },
          include: { author: { select: { id: true, name: true, email: true, avatarColor: true } } },
          orderBy: { createdAt: "asc" },
        }),
    prisma.activity.findMany({
      where: { taskId },
      include: { actor: { select: { id: true, name: true, avatarColor: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: activityLimit,
    }),
    prisma.activity.count({ where: { taskId } }),
  ]);

  if (onlyActivity) {
    return NextResponse.json({ activity, activityTotal });
  }

  return NextResponse.json({ comments: comments ?? [], activity, activityTotal });
});

const commentSchema = z.object({
  body: z.string().min(1).max(3000),
  mentionedUserIds: z.array(z.string()).optional().default([]),
});

export const POST = withApiAuth<{ projectId: string; taskId: string }>(
  async (req: NextRequest, { params }, user) => {
  const { projectId, taskId } = await params;

  const access = await requireProjectTaskAccess(user, projectId, taskId, {
    requireEdit: true,
  });
  if (!access.ok) return access.response;

  const body = await req.json().catch(() => null);
  const parsed = commentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Bình luận không được để trống" }, { status: 400 });
  }

  const commentText = parsed.data.body;
  const mentionedUserIds = [...(parsed.data.mentionedUserIds || [])];

  // Tự động tìm thêm user IDs nếu trong nội dung có định dạng @[Name](userId) hoặc @username
  if (mentionedUserIds.length === 0 && commentText.includes("@")) {
    const projectMembers = await prisma.projectMember.findMany({
      where: { projectId },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    for (const pm of projectMembers) {
      if (
        pm.user.id !== user.id &&
        (commentText.toLowerCase().includes(`@${pm.user.name.toLowerCase()}`) ||
          commentText.toLowerCase().includes(`@${pm.user.email.toLowerCase()}`))
      ) {
        if (!mentionedUserIds.includes(pm.user.id)) {
          mentionedUserIds.push(pm.user.id);
        }
      }
    }
  }

  const comment = await prisma.$transaction(async (tx) => {
    const created = await tx.comment.create({
      data: { taskId, authorId: user.id, body: commentText },
      include: { author: { select: { id: true, name: true, email: true, avatarColor: true } } },
    });

    await tx.activity.create({
      data: {
        taskId,
        actorId: user.id,
        action: TASK_ACTIVITY_ACTIONS.COMMENTED,
        detail:
          mentionedUserIds.length > 0
            ? `đã bình luận và nhắc đến ${mentionedUserIds.length} thành viên`
            : "đã bình luận",
      },
    });

    return created;
  });

  publish(projectId, { type: "TASK_CHANGED", taskId, actorId: user.id });

  // 1. Gửi thông báo & Email trực tiếp cho những người được tag (@mention) (Async Queue, non-blocking)
  if (mentionedUserIds.length > 0) {
    notifyTaskMention({
      taskId,
      authorId: user.id,
      commentBody: commentText,
      mentionedUserIds,
      projectId,
    });
  }

  // 2. Gửi thông báo & Email bình luận thông thường cho Assignee/Creator (Async Queue, non-blocking)
  notifyTaskComment({
    taskId,
    authorId: user.id,
    commentBody: commentText,
    projectId,
    excludeUserIds: mentionedUserIds,
  });

  return NextResponse.json({ comment }, { status: 201 });
});
