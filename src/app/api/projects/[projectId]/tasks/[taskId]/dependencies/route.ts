import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { publish } from "@/lib/bus";
import {
  DEPENDENCY_TYPES,
  computeBlockedState,
  detectDependencyCycle,
  type DagEdge,
  type DagTaskNode,
} from "@/lib/dag-cycle-checker";
import { TASK_ACTIVITY_ACTIONS, requireProjectTaskAccess } from "@/lib/task-activity";

const createDependencySchema = z.object({
  direction: z.enum(["BLOCKS", "BLOCKED_BY"]).optional(),
  targetTaskId: z.string().trim().min(1).optional(),
  blockerTaskId: z.string().trim().min(1).optional(),
  blockedTaskId: z.string().trim().min(1).optional(),
  type: z.enum(DEPENDENCY_TYPES).optional().default("FINISH_TO_START"),
  lagDays: z.number().int().min(-365).max(365).optional().default(0),
});

export const GET = withApiAuth<{ projectId: string; taskId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId, taskId } = await params;

    const access = await requireProjectTaskAccess(user, projectId, taskId);
    if (!access.ok) return access.response;

    const [project, blocking, blockedBy] = await Promise.all([
      prisma.project.findUnique({
        where: { id: projectId },
        select: { key: true },
      }),
      prisma.taskDependency.findMany({
        where: { projectId, blockerTaskId: taskId },
        include: {
          blockedTask: {
            select: {
              id: true,
              number: true,
              title: true,
              status: true,
              priority: true,
              type: true,
              dueDate: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.taskDependency.findMany({
        where: { projectId, blockedTaskId: taskId },
        include: {
          blockerTask: {
            select: {
              id: true,
              number: true,
              title: true,
              status: true,
              priority: true,
              type: true,
              dueDate: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    const projectKey = project?.key ?? "TASK";
    const blockerNodes = new Map<string, DagTaskNode>();
    const incomingEdges: DagEdge[] = [];

    for (const edge of blockedBy) {
      blockerNodes.set(edge.blockerTask.id, {
        id: edge.blockerTask.id,
        code: `${projectKey}-${edge.blockerTask.number}`,
        status: edge.blockerTask.status,
      });
      incomingEdges.push({
        blockerTaskId: edge.blockerTaskId,
        blockedTaskId: edge.blockedTaskId,
        type: edge.type as DagEdge["type"],
        lagDays: edge.lagDays,
      });
    }

    const blockedState = computeBlockedState(taskId, incomingEdges, blockerNodes);

    return NextResponse.json({
      blocking,
      blockedBy,
      isBlocked: blockedState.isBlocked,
      activeBlockerIds: blockedState.activeBlockerIds,
      activeBlockerCodes: blockedState.activeBlockerCodes,
    });
  }
);

export const POST = withApiAuth<{ projectId: string; taskId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, taskId } = await params;

    if ((user.role || "").toUpperCase() === "VIEWER") {
      return NextResponse.json(
        {
          error: "Tài khoản Người xem (VIEWER) không có quyền thay đổi quan hệ phụ thuộc",
          code: "FORBIDDEN_VIEWER",
        },
        { status: 403 }
      );
    }

    const access = await requireProjectTaskAccess(user, projectId, taskId, {
      requireEdit: true,
    });
    if (!access.ok) return access.response;

    const body = await req.json().catch(() => null);
    const parsed = createDependencySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Dữ liệu quan hệ phụ thuộc không hợp lệ",
          code: "INVALID_DEPENDENCY_INPUT",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let blockerTaskId: string | undefined;
    let blockedTaskId: string | undefined;

    if (d.blockerTaskId && d.blockedTaskId) {
      blockerTaskId = d.blockerTaskId;
      blockedTaskId = d.blockedTaskId;
      if (blockerTaskId !== taskId && blockedTaskId !== taskId) {
        return NextResponse.json(
          {
            error: "Một trong hai đầu việc của cạnh phụ thuộc phải là công việc hiện tại",
            code: "INVALID_DEPENDENCY_ENDPOINT",
          },
          { status: 400 }
        );
      }
    } else if (d.blockerTaskId) {
      blockerTaskId = d.blockerTaskId;
      blockedTaskId = taskId;
    } else if (d.blockedTaskId) {
      blockerTaskId = taskId;
      blockedTaskId = d.blockedTaskId;
    } else if (d.targetTaskId) {
      if (d.direction === "BLOCKS") {
        blockerTaskId = taskId;
        blockedTaskId = d.targetTaskId;
      } else {
        blockerTaskId = d.targetTaskId;
        blockedTaskId = taskId;
      }
    }

    if (!blockerTaskId || !blockedTaskId) {
      return NextResponse.json(
        {
          error: "Cần chỉ định targetTaskId hoặc cặp blockerTaskId/blockedTaskId",
          code: "MISSING_DEPENDENCY_TARGET",
        },
        { status: 400 }
      );
    }

    const txResult = await prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({
        where: { id: projectId },
        select: { id: true, key: true },
      });
      if (!project) {
        return {
          ok: false as const,
          status: 404,
          payload: { error: "Không tìm thấy dự án", code: "PROJECT_NOT_FOUND" },
        };
      }

      // Kiểm tra tự phụ thuộc chính mình ngay trước khi mở rộng đồ thị
      if (blockerTaskId === blockedTaskId) {
        const selfCode = `${project.key}-${access.task.number}`;
        return {
          ok: false as const,
          status: 422,
          payload: {
            error: `Công việc ${selfCode} không thể tự phụ thuộc vào chính nó`,
            code: "CYCLE_DETECTED",
            cycleTaskIds: [taskId, taskId],
            cycleCodes: [selfCode, selfCode],
          },
        };
      }

      // Xác minh cả 2 đầu việc đều thuộc cùng projectId (chống Cross-Project IDOR)
      const [blockerTask, blockedTask] = await Promise.all([
        tx.task.findFirst({
          where: { id: blockerTaskId, projectId },
          select: { id: true, number: true, title: true, status: true },
        }),
        tx.task.findFirst({
          where: { id: blockedTaskId, projectId },
          select: { id: true, number: true, title: true, status: true },
        }),
      ]);

      if (!blockerTask || !blockedTask) {
        return {
          ok: false as const,
          status: 404,
          payload: {
            error: "Cả hai đầu việc trong quan hệ phụ thuộc phải tồn tại và thuộc cùng dự án",
            code: "CROSS_PROJECT_OR_MISSING_TASK",
          },
        };
      }

      const duplicate = await tx.taskDependency.findUnique({
        where: {
          blockerTaskId_blockedTaskId: {
            blockerTaskId,
            blockedTaskId,
          },
        },
      });

      if (duplicate) {
        return {
          ok: false as const,
          status: 409,
          payload: {
            error: "Quan hệ phụ thuộc giữa hai công việc này đã tồn tại",
            code: "DUPLICATE_DEPENDENCY",
          },
        };
      }

      const [projectTasks, existingDeps] = await Promise.all([
        tx.task.findMany({
          where: { projectId },
          select: { id: true, number: true, status: true },
        }),
        tx.taskDependency.findMany({
          where: { projectId },
          select: {
            blockerTaskId: true,
            blockedTaskId: true,
            type: true,
            lagDays: true,
          },
        }),
      ]);

      const dagNodes: DagTaskNode[] = projectTasks.map((t) => ({
        id: t.id,
        code: `${project.key}-${t.number}`,
        status: t.status,
      }));

      const dagEdges: DagEdge[] = existingDeps.map((e) => ({
        blockerTaskId: e.blockerTaskId,
        blockedTaskId: e.blockedTaskId,
        type: e.type as DagEdge["type"],
        lagDays: e.lagDays,
      }));

      const proposedEdge: DagEdge = {
        blockerTaskId,
        blockedTaskId,
        type: d.type,
        lagDays: d.lagDays,
      };

      const cycleCheck = detectDependencyCycle(dagNodes, dagEdges, proposedEdge);
      if (cycleCheck.hasCycle) {
        return {
          ok: false as const,
          status: 422,
          payload: {
            error: `Phát hiện chu trình phụ thuộc vòng tròn: ${cycleCheck.cycleCodes.join(" → ")}`,
            code: "CYCLE_DETECTED",
            cycleTaskIds: cycleCheck.cycleTaskIds,
            cycleCodes: cycleCheck.cycleCodes,
          },
        };
      }

      const created = await tx.taskDependency.create({
        data: {
          projectId,
          blockerTaskId,
          blockedTaskId,
          type: d.type,
          lagDays: d.lagDays,
          createdById: user.id,
        },
        include: {
          blockerTask: { select: { id: true, number: true, title: true, status: true } },
          blockedTask: { select: { id: true, number: true, title: true, status: true } },
        },
      });

      await tx.activity.create({
        data: {
          taskId,
          actorId: user.id,
          action: TASK_ACTIVITY_ACTIONS.DEPENDENCY_ADDED,
          detail: `thiết lập phụ thuộc (${d.type}): ${project.key}-${blockerTask.number} → ${project.key}-${blockedTask.number}`,
        },
      });

      const nodeMap = new Map(dagNodes.map((n) => [n.id, n]));
      const nextBlocked = computeBlockedState(
        taskId,
        [...dagEdges, proposedEdge],
        nodeMap
      );

      return {
        ok: true as const,
        status: 201,
        payload: {
          dependency: created,
          isBlocked: nextBlocked.isBlocked,
          activeBlockerCodes: nextBlocked.activeBlockerCodes,
        },
      };
    });

    if (!txResult.ok) {
      return NextResponse.json(txResult.payload, { status: txResult.status });
    }

    publish(projectId, { type: "TASK_CHANGED", taskId, actorId: user.id });
    return NextResponse.json(txResult.payload, { status: 201 });
  }
);

export const DELETE = withApiAuth<{ projectId: string; taskId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, taskId } = await params;

    if ((user.role || "").toUpperCase() === "VIEWER") {
      return NextResponse.json(
        {
          error: "Tài khoản Người xem (VIEWER) không có quyền xóa quan hệ phụ thuộc",
          code: "FORBIDDEN_VIEWER",
        },
        { status: 403 }
      );
    }

    const access = await requireProjectTaskAccess(user, projectId, taskId, {
      requireEdit: true,
    });
    if (!access.ok) return access.response;

    const queryDepId = req.nextUrl.searchParams.get("dependencyId")?.trim();
    let bodyDepId: string | undefined;
    if (!queryDepId) {
      const body = await req.json().catch(() => null);
      if (body && typeof body.dependencyId === "string") {
        bodyDepId = body.dependencyId.trim();
      }
    }

    const dependencyId = queryDepId || bodyDepId;
    if (!dependencyId) {
      return NextResponse.json(
        { error: "Thiếu tham số dependencyId cần xóa", code: "MISSING_DEPENDENCY_ID" },
        { status: 400 }
      );
    }

    const existing = await prisma.taskDependency.findFirst({
      where: {
        id: dependencyId,
        projectId,
        OR: [{ blockerTaskId: taskId }, { blockedTaskId: taskId }],
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy quan hệ phụ thuộc", code: "DEPENDENCY_NOT_FOUND" },
        { status: 404 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.taskDependency.delete({ where: { id: existing.id } });
      await tx.syncTombstone.create({
        data: {
          projectId,
          entityType: "DEPENDENCY",
          entityId: existing.id,
          deletedById: user.id,
        },
      });
      await tx.activity.create({
        data: {
          taskId,
          actorId: user.id,
          action: TASK_ACTIVITY_ACTIONS.DEPENDENCY_REMOVED,
          detail: "đã gỡ quan hệ phụ thuộc công việc",
        },
      });
    });

    publish(projectId, { type: "TASK_CHANGED", taskId, actorId: user.id });
    return NextResponse.json({ ok: true, deletedId: existing.id });
  }
);
