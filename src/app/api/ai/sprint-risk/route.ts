import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { prisma } from "@/lib/prisma";
import { SprintRiskRequestSchema } from "@/contracts/wave3-plan09-ai";
import { calculateSprintRiskMetrics } from "@/lib/ai/skills";

export const POST = withApiAuth(async (req, _ctx, user) => {
  const body = await req.json().catch(() => null);
  const parsed = SprintRiskRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Tham số dự báo rủi ro Sprint không hợp lệ", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { projectId, sprintId } = parsed.data;

  if (user.role !== "ADMIN") {
    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id } },
      select: { id: true },
    });
    if (!member) {
      return NextResponse.json({ error: "Không có quyền truy cập dự án" }, { status: 403 });
    }
  }

  const now = new Date();
  const [tasks, sprint] = await Promise.all([
    prisma.task.findMany({
      where: {
        projectId,
        ...(sprintId ? { sprintId } : {}),
        status: { not: "CANCELLED" },
      },
      select: {
        id: true,
        status: true,
        dueDate: true,
        blockedByEdges: {
          select: {
            blockerTask: { select: { status: true } },
          },
        },
      },
    }),
    sprintId
      ? prisma.sprint.findUnique({
          where: { id: sprintId },
          select: { endDate: true },
        })
      : Promise.resolve(null),
  ]);

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.status === "DONE").length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== "DONE" && t.dueDate && t.dueDate < now
  ).length;
  const blockedTasks = tasks.filter(
    (t) =>
      t.status !== "DONE" &&
      t.blockedByEdges.some((e) => e.blockerTask.status !== "DONE")
  ).length;

  const daysRemaining = sprint?.endDate
    ? Math.ceil((sprint.endDate.getTime() - now.getTime()) / (24 * 3600 * 1000))
    : undefined;

  const result = calculateSprintRiskMetrics({
    totalTasks,
    doneTasks,
    overdueTasks,
    blockedTasks,
    daysRemaining,
  });

  return NextResponse.json(result);
});
