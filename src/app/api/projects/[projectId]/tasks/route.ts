import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { publish } from "@/lib/bus";
import { notifyTaskAssigned } from "@/lib/notifications";
import { checkUserPermission } from "@/lib/permissions-server";
import { TASK_INCLUDE } from "@/lib/task-activity";
import {
  TASK_STATUS_VALUES,
  parseOptionalDateInput,
  resolveTaskLifecycleTransition,
} from "@/lib/task-lifecycle";
import {
  encodeTaskCursor,
  parseOptionalTaskPagination,
} from "@/lib/cursor-pagination";
import {
  buildChildHierarchyPath,
  recomputeAncestorsRollup,
  validateHierarchyPlacement,
} from "@/lib/task-rollup";

export const GET = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;

    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id } },
    });
    if (!member && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
    }

    const searchParams = req.nextUrl.searchParams;
    const pagination = parseOptionalTaskPagination(searchParams);
    if (!pagination.ok) {
      return NextResponse.json({ error: pagination.error, code: "INVALID_PAGINATION" }, { status: 400 });
    }

    const rawParentId = searchParams.get("parentId");
    const parentFilter =
      rawParentId === null
        ? undefined
        : rawParentId === "root" || rawParentId.trim() === ""
          ? null
          : rawParentId.trim();

    // Khi KHÔNG truyền cursor/limit, giữ nguyên 100% cấu trúc JSON gốc để 0% hồi quy UI hiện hành
    if (!pagination.paginated) {
      const [project, tasks, sprints, labels, members] = await Promise.all([
        prisma.project.findUnique({ where: { id: projectId } }),
        prisma.task.findMany({
          where: {
            projectId,
            ...(parentFilter !== undefined ? { parentId: parentFilter } : {}),
          },
          include: TASK_INCLUDE,
          orderBy: { position: "asc" },
        }),
        prisma.sprint.findMany({ where: { projectId }, orderBy: { createdAt: "asc" } }),
        prisma.label.findMany({ where: { projectId }, orderBy: { name: "asc" } }),
        prisma.projectMember.findMany({
          where: { projectId },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarColor: true,
                title: true,
                team: { select: { id: true, name: true, code: true, color: true } },
              },
            },
          },
        }),
      ]);

      if (!project) return NextResponse.json({ error: "Không tìm thấy project" }, { status: 404 });

      return NextResponse.json({
        project,
        tasks,
        sprints,
        labels,
        members,
        currentRole: member?.role ?? (user.role === "ADMIN" ? "OWNER" : "MEMBER"),
      });
    }

    const { limit, cursor } = pagination;
    const [project, rawTasks, sprints, labels, members] = await Promise.all([
      prisma.project.findUnique({ where: { id: projectId } }),
      prisma.task.findMany({
        where: {
          projectId,
          ...(parentFilter !== undefined ? { parentId: parentFilter } : {}),
          ...(cursor
            ? {
                OR: [
                  { position: { gt: cursor.p } },
                  { position: cursor.p, id: { gt: cursor.id } },
                ],
              }
            : {}),
        },
        include: TASK_INCLUDE,
        orderBy: [{ position: "asc" }, { id: "asc" }],
        take: limit + 1,
      }),
      prisma.sprint.findMany({ where: { projectId }, orderBy: { createdAt: "asc" } }),
      prisma.label.findMany({ where: { projectId }, orderBy: { name: "asc" } }),
      prisma.projectMember.findMany({
        where: { projectId },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarColor: true,
              title: true,
              team: { select: { id: true, name: true, code: true, color: true } },
            },
          },
        },
      }),
    ]);

    if (!project) return NextResponse.json({ error: "Không tìm thấy project" }, { status: 404 });

    const hasMore = rawTasks.length > limit;
    const tasks = hasMore ? rawTasks.slice(0, limit) : rawTasks;
    const lastRow = tasks[tasks.length - 1];
    const nextCursor =
      hasMore && lastRow ? encodeTaskCursor({ p: lastRow.position, id: lastRow.id }) : null;

    return NextResponse.json({
      project,
      tasks,
      sprints,
      labels,
      members,
      currentRole: member?.role ?? (user.role === "ADMIN" ? "OWNER" : "MEMBER"),
      nextCursor,
      pageInfo: {
        nextCursor,
        hasMore,
        limit,
      },
    });
  }
);

const createSubtaskItemSchema = z.object({
  title: z.string().trim().min(1).max(200),
  done: z.boolean().optional().default(false),
  assigneeId: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  estimatedHours: z.number().min(0).max(10000).nullable().optional(),
  position: z.number().optional(),
});

const createTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  type: z.enum(["TASK", "STORY", "BUG", "EPIC"]).default("TASK"),
  status: z.enum(TASK_STATUS_VALUES).default("TODO"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  storyPoints: z.number().int().min(0).max(100).nullable().optional(),
  estimatedHours: z.number().min(0).max(100000).nullable().optional(),
  parentId: z.string().nullable().optional(),
  hierarchyLevel: z.number().int().min(1).max(3).optional(),
  assigneeId: z.string().nullable().optional(),
  sprintId: z.string().nullable().optional(),
  contactName: z.string().nullable().optional(),
  contactPhone: z.string().nullable().optional(),
  cancelReason: z.string().max(2000).nullable().optional(),
  startedAt: z.string().nullable().optional(),
  startDate: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  labelIds: z.array(z.string()).optional(),
  subtasks: z
    .union([
      z.array(z.string()),
      z.array(createSubtaskItemSchema),
    ])
    .optional(),
  attachments: z
    .array(
      z.object({
        fileName: z.string(),
        fileUrl: z.string(),
        fileType: z.string().optional().default("other"),
        fileSize: z.number().nullable().optional(),
        mimeType: z.string().nullable().optional(),
      })
    )
    .optional(),
});

export const POST = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    try {
      const { projectId } = await params;

      if ((user.role || "").toUpperCase() === "VIEWER") {
        return NextResponse.json(
          {
            error: "Tài khoản Người xem (VIEWER) không có quyền tạo công việc mới",
            code: "FORBIDDEN_VIEWER",
          },
          { status: 403 }
        );
      }

      const permCheck = await checkUserPermission(user.id, "tasks.create", projectId, user.role);
      if (!permCheck.allowed) {
        return NextResponse.json(
          { error: permCheck.reason || "Bạn không có quyền tạo công việc mới" },
          { status: 403 }
        );
      }

      const body = await req.json().catch(() => null);
      const parsed = createTaskSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Dữ liệu task không hợp lệ" },
          { status: 400 }
        );
      }
      const d = parsed.data;

      const rawStartedAt = d.startedAt !== undefined ? d.startedAt : d.startDate;
      const parsedStartedAt = parseOptionalDateInput(rawStartedAt, "Ngày bắt đầu thực hiện");
      if (!parsedStartedAt.ok) {
        return NextResponse.json({ error: parsedStartedAt.error }, { status: 400 });
      }
      const parsedDueDate = parseOptionalDateInput(d.dueDate, "Ngày hạn chót");
      if (!parsedDueDate.ok) {
        return NextResponse.json({ error: parsedDueDate.error }, { status: 400 });
      }

      const normalizedParentId =
        d.parentId === undefined || d.parentId === null || d.parentId.trim() === ""
          ? null
          : d.parentId.trim();

      let parentTask: {
        id: string;
        hierarchyLevel: number;
        hierarchyPath: string;
      } | null = null;

      if (normalizedParentId) {
        parentTask = await prisma.task.findFirst({
          where: { id: normalizedParentId, projectId },
          select: { id: true, hierarchyLevel: true, hierarchyPath: true },
        });
        if (!parentTask) {
          return NextResponse.json(
            {
              error: "Công việc cha không tồn tại trong dự án này",
              code: "INVALID_PARENT_TASK",
            },
            { status: 400 }
          );
        }
      }

      // Chống Cross-Project IDOR trên sprintId và labelIds khi tạo Task mới (OWASP A01)
      const normalizedSprintId =
        d.sprintId === undefined || d.sprintId === null || d.sprintId.trim() === ""
          ? null
          : d.sprintId.trim();
      if (normalizedSprintId) {
        const validSprint = await prisma.sprint.findFirst({
          where: { id: normalizedSprintId, projectId },
          select: { id: true },
        });
        if (!validSprint) {
          return NextResponse.json(
            { error: "Sprint không tồn tại trong dự án này", code: "INVALID_SPRINT" },
            { status: 400 }
          );
        }
      }

      const uniqueLabelIds = d.labelIds?.length
        ? Array.from(new Set(d.labelIds.map((id) => id.trim()).filter(Boolean)))
        : [];
      if (uniqueLabelIds.length > 0) {
        const validLabels = await prisma.label.findMany({
          where: { id: { in: uniqueLabelIds }, projectId },
          select: { id: true },
        });
        if (validLabels.length !== uniqueLabelIds.length) {
          return NextResponse.json(
            { error: "Một hoặc nhiều nhãn không thuộc dự án này", code: "INVALID_LABELS" },
            { status: 400 }
          );
        }
      }

      const placement = validateHierarchyPlacement({
        taskId: null,
        requestedLevel: d.hierarchyLevel,
        taskType: d.type,
        parentTask,
      });

      if (!placement.ok) {
        return NextResponse.json(
          { error: placement.error, code: placement.code },
          { status: placement.status }
        );
      }

      const lifecycle = resolveTaskLifecycleTransition({
        mode: "CREATE",
        currentStatus: null,
        currentStartedAt: null,
        currentCancelledAt: null,
        currentCancelReason: null,
        currentCompletedAt: null,
        nextStatus: d.status,
        nextStartedAt: parsedStartedAt.value,
        nextCancelReason: d.cancelReason,
      });
      if (!lifecycle.ok) {
        return NextResponse.json({ error: lifecycle.error }, { status: lifecycle.status });
      }

      const normalizedSubtasks: {
        title: string;
        done: boolean;
        assigneeId: string | null;
        dueDate: Date | null;
        estimatedHours: number | null;
        position: number;
      }[] = [];

      if (d.subtasks?.length) {
        for (let idx = 0; idx < d.subtasks.length; idx++) {
          const item = d.subtasks[idx];
          if (typeof item === "string") {
            normalizedSubtasks.push({
              title: item,
              done: false,
              assigneeId: null,
              dueDate: null,
              estimatedHours: null,
              position: (idx + 1) * 1000,
            });
          } else {
            const subDue = parseOptionalDateInput(item.dueDate, "Hạn chót việc con");
            if (!subDue.ok) {
              return NextResponse.json({ error: subDue.error }, { status: 400 });
            }
            normalizedSubtasks.push({
              title: item.title,
              done: item.done ?? false,
              assigneeId: item.assigneeId ?? null,
              dueDate: subDue.value ?? null,
              estimatedHours: item.estimatedHours ?? null,
              position: item.position ?? (idx + 1) * 1000,
            });
          }
        }
      }

      const createdDetail =
        lifecycle.status === "CANCELLED"
          ? `đã tạo task ở trạng thái Đã hủy (Lý do: ${lifecycle.cancelReason})`
          : lifecycle.autoFilledStartedAt
            ? "đã tạo task này (tự động ghi nhận ngày bắt đầu thực hiện)"
            : "đã tạo task này";

      const maxAttempts = 10;
      let attempt = 0;
      let task: any = null;

      while (attempt < maxAttempts) {
        try {
          task = await prisma.$transaction(async (tx) => {
            const [lastTask, maxPos] = await Promise.all([
              tx.task.findFirst({
                where: { projectId },
                orderBy: { number: "desc" },
                select: { number: true },
              }),
              tx.task.aggregate({
                where: { projectId, status: lifecycle.status },
                _max: { position: true },
              }),
            ]);

            const nextNumber = (lastTask?.number ?? 0) + 1;
            const nextPosition = (maxPos._max.position ?? 0) + 1000;

            const created = await tx.task.create({
              data: {
                projectId,
                parentId: normalizedParentId,
                hierarchyLevel: placement.hierarchyLevel,
                number: nextNumber,
                title: d.title,
                description: d.description,
                type: d.type,
                status: lifecycle.status,
                priority: d.priority,
                storyPoints: d.storyPoints ?? null,
                estimatedHours: d.estimatedHours ?? null,
                progressPercent: lifecycle.status === "DONE" ? 100 : 0,
                version: 1,
                fieldUpdatedMap: { title: 1, status: 1, priority: 1, type: 1 },
                assigneeId: d.assigneeId ?? null,
                creatorId: user.id,
                contactName: d.contactName ?? null,
                contactPhone: d.contactPhone ?? null,
                sprintId: normalizedSprintId,
                dueDate: parsedDueDate.value ?? null,
                startedAt: lifecycle.startedAt,
                position: nextPosition,
                completedAt: lifecycle.completedAt,
                cancelledAt: lifecycle.cancelledAt,
                cancelReason: lifecycle.cancelReason,
                labels: uniqueLabelIds.length
                  ? { create: uniqueLabelIds.map((labelId) => ({ labelId })) }
                  : undefined,
                subtasks: normalizedSubtasks.length
                  ? { create: normalizedSubtasks }
                  : undefined,
                attachments: d.attachments?.length
                  ? {
                      create: d.attachments.map((att) => ({
                        fileName: att.fileName,
                        fileUrl: att.fileUrl,
                        fileType: att.fileType || "other",
                        fileSize: att.fileSize ?? null,
                        mimeType: att.mimeType ?? null,
                        projectId,
                        uploaderId: user.id,
                      })),
                    }
                  : undefined,
                activity: {
                  create: { actorId: user.id, action: "CREATED", detail: createdDetail },
                },
              },
            });

            const hierarchyPath = buildChildHierarchyPath(
              parentTask?.hierarchyPath ?? null,
              created.id
            );

            await tx.task.update({
              where: { id: created.id },
              data: { hierarchyPath },
            });

            await recomputeAncestorsRollup(
              tx,
              projectId,
              [created.id, ...(parentTask ? [parentTask.id] : [])]
            );

            return tx.task.findUnique({
              where: { id: created.id },
              include: TASK_INCLUDE,
            });
          });
          break;
        } catch (err: any) {
          if (err?.code === "P2002" && attempt < maxAttempts - 1) {
            attempt++;
            await new Promise((resolve) =>
              setTimeout(resolve, Math.random() * 50 + 25 * attempt)
            );
            continue;
          }
          throw err;
        }
      }

      if (!task) {
        return NextResponse.json(
          { error: "Không thể tạo task sau nhiều lần thử" },
          { status: 500 }
        );
      }

      publish(projectId, { type: "TASK_CREATED", taskId: task.id, actorId: user.id });

      if (task.assigneeId) {
        notifyTaskAssigned({
          taskId: task.id,
          assigneeId: task.assigneeId,
          actorId: user.id,
          projectId,
        });
      }

      return NextResponse.json({ task }, { status: 201 });
    } catch (err) {
      console.error("POST /api/projects/[projectId]/tasks error:", err);
      return NextResponse.json(
        { error: "Đã xảy ra lỗi khi tạo công việc mới" },
        { status: 500 }
      );
    }
  }
);
