import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import {
  computeBlockedState,
  computeCriticalPath,
  type DagEdge,
  type DagTaskNode,
} from "@/lib/dag-cycle-checker";

export const GET = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;

    const [member, project] = await Promise.all([
      prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId, userId: user.id } },
      }),
      prisma.project.findUnique({
        where: { id: projectId },
        select: { id: true, key: true, name: true },
      }),
    ]);

    if (!member && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
    }

    if (!project) {
      return NextResponse.json({ error: "Không tìm thấy dự án" }, { status: 404 });
    }

    const sprintId = req.nextUrl.searchParams.get("sprintId")?.trim() || undefined;

    const [tasks, dependencies] = await Promise.all([
      prisma.task.findMany({
        where: {
          projectId,
          ...(sprintId ? { sprintId } : {}),
        },
        select: {
          id: true,
          number: true,
          title: true,
          status: true,
          startedAt: true,
          dueDate: true,
          estimatedHours: true,
        },
        orderBy: { number: "asc" },
      }),
      prisma.taskDependency.findMany({
        where: { projectId },
        select: {
          blockerTaskId: true,
          blockedTaskId: true,
          type: true,
          lagDays: true,
        },
      }),
    ]);

    const taskIdSet = new Set(tasks.map((t) => t.id));
    const dagNodes: DagTaskNode[] = tasks.map((t) => ({
      id: t.id,
      code: `${project.key}-${t.number}`,
      status: t.status,
      startedAt: t.startedAt,
      dueDate: t.dueDate,
      estimatedHours: t.estimatedHours,
    }));

    const scopedEdges: DagEdge[] = dependencies
      .filter((e) => taskIdSet.has(e.blockerTaskId) && taskIdSet.has(e.blockedTaskId))
      .map((e) => ({
        blockerTaskId: e.blockerTaskId,
        blockedTaskId: e.blockedTaskId,
        type: e.type as DagEdge["type"],
        lagDays: e.lagDays,
      }));

    try {
      const cpm = computeCriticalPath(dagNodes, scopedEdges);
      const nodeLookup = new Map(dagNodes.map((n) => [n.id, n]));
      const blockedTaskIds: string[] = [];
      const blockedByTaskId: Record<string, { isBlocked: boolean; activeBlockerCodes: string[] }> = {};

      for (const node of dagNodes) {
        if (node.status === "CANCELLED") continue;
        const blocked = computeBlockedState(node.id, scopedEdges, nodeLookup);
        blockedByTaskId[node.id] = {
          isBlocked: blocked.isBlocked,
          activeBlockerCodes: blocked.activeBlockerCodes,
        };
        if (blocked.isBlocked) {
          blockedTaskIds.push(node.id);
        }
      }

      return NextResponse.json({
        projectDurationDays: cpm.projectDurationDays,
        criticalTaskIds: cpm.criticalTaskIds,
        criticalCodes: cpm.criticalCodes,
        metricsByTaskId: cpm.metricsByTaskId,
        blockedTaskIds,
        blockedByTaskId,
      });
    } catch (err) {
      if (err instanceof Error && err.message === "DAG_CORRUPTED_CYCLE") {
        return NextResponse.json(
          {
            error: "Đồ thị phụ thuộc hiện tại chứa chu trình bất hợp lệ, không thể tính đường găng",
            code: "DAG_CORRUPTED_CYCLE",
          },
          { status: 422 }
        );
      }
      throw err;
    }
  }
);
