import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { requireProjectMember } from "@/lib/project-guard";
import { getWeekStartDate } from "@/lib/timelog-engine";

const DEFAULT_WEEKLY_CAPACITY_HOURS = 40;

export const GET = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const access = await requireProjectMember(user, projectId);
    if (!access.ok) return access.response;

    const { searchParams } = new URL(req.url);
    const weeksParam = Math.min(12, Math.max(1, Number(searchParams.get("weeks") ?? 4) || 4));
    const startWeek = getWeekStartDate(
      searchParams.get("from") ? new Date(searchParams.get("from")!) : new Date()
    );

    const weekStarts: Date[] = [];
    for (let i = 0; i < weeksParam; i += 1) {
      weekStarts.push(new Date(startWeek.getTime() + i * 7 * 24 * 60 * 60 * 1000));
    }
    const endRange = new Date(startWeek.getTime() + weeksParam * 7 * 24 * 60 * 60 * 1000);

    const [members, tasks, timeLogs] = await Promise.all([
      prisma.projectMember.findMany({
        where: { projectId },
        include: {
          user: { select: { id: true, name: true, email: true, avatarColor: true } },
        },
      }),
      prisma.task.findMany({
        where: {
          projectId,
          status: { not: "CANCELLED" },
          assigneeId: { not: null },
        },
        select: {
          id: true,
          number: true,
          title: true,
          assigneeId: true,
          status: true,
          estimatedHours: true,
          startedAt: true,
          dueDate: true,
        },
      }),
      prisma.timeLog.findMany({
        where: {
          projectId,
          startedAt: { gte: startWeek, lt: endRange },
        },
        select: { userId: true, startedAt: true, durationSec: true },
      }),
    ]);

    const rows = members.map((m) => {
      const cells = weekStarts.map((ws) => {
        const we = new Date(ws.getTime() + 7 * 24 * 60 * 60 * 1000);
        const weekTasks = tasks.filter((t) => {
          if (t.assigneeId !== m.userId) return false;
          const anchor = t.dueDate ?? t.startedAt;
          if (!anchor) return ws.getTime() === startWeek.getTime();
          const ts = new Date(anchor).getTime();
          return ts >= ws.getTime() && ts < we.getTime();
        });

        const estimatedHours = weekTasks.reduce((sum, t) => sum + (t.estimatedHours ?? 0), 0);
        const loggedHours =
          timeLogs
            .filter((l) => l.userId === m.userId && l.startedAt >= ws && l.startedAt < we)
            .reduce((sum, l) => sum + l.durationSec, 0) / 3600;

        const allocationHours = Math.round(Math.max(estimatedHours, loggedHours) * 100) / 100;
        const utilizationPercent = Math.round((allocationHours / DEFAULT_WEEKLY_CAPACITY_HOURS) * 100);
        const status: "OK" | "WARN" | "OVERLOADED" =
          utilizationPercent > 100 ? "OVERLOADED" : utilizationPercent > 75 ? "WARN" : "OK";

        return {
          weekStart: ws.toISOString().slice(0, 10),
          estimatedHours: Math.round(estimatedHours * 100) / 100,
          loggedHours: Math.round(loggedHours * 100) / 100,
          capacityHours: DEFAULT_WEEKLY_CAPACITY_HOURS,
          utilizationPercent,
          status,
          taskCount: weekTasks.length,
        };
      });

      return {
        user: m.user,
        role: m.role,
        cells,
      };
    });

    return NextResponse.json({
      projectId,
      weeks: weekStarts.map((d) => d.toISOString().slice(0, 10)),
      capacityHoursPerWeek: DEFAULT_WEEKLY_CAPACITY_HOURS,
      rows,
    });
  }
);
