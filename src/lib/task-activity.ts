import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import { publish } from "@/lib/bus";
import { priorityMeta, statusMeta, typeMeta } from "@/lib/constants";
import { canEditTask } from "@/lib/permissions";
import { notifyTaskAssigned, notifyTaskStatusChanged } from "@/lib/notifications";
import {
  TASK_STATUS_VALUES,
  parseOptionalDateInput,
  resolveTaskLifecycleTransition,
} from "@/lib/task-lifecycle";
import { computeBlockedState, type DagEdge, type DagTaskNode } from "@/lib/dag-cycle-checker";
import { resolveFieldLevelMerge } from "@/lib/field-merge";
import {
  buildChildHierarchyPath,
  cascadeDescendantHierarchyPaths,
  recomputeAncestorsRollup,
  sanitizeLtreeLabel,
  validateHierarchyPlacement,
} from "@/lib/task-rollup";
import { syncTicketFromTaskChange } from "@/lib/ticket-task-sync";

export const TASK_ACTIVITY_ACTIONS = {
  CREATED: "CREATED",
  STATUS_CHANGED: "STATUS_CHANGED",
  ASSIGNED: "ASSIGNED",
  UPDATED: "UPDATED",
  SUBTASK_ADDED: "SUBTASK_ADDED",
  SUBTASK_COMPLETED: "SUBTASK_COMPLETED",
  SUBTASK_REOPENED: "SUBTASK_REOPENED",
  SUBTASK_DELETED: "SUBTASK_DELETED",
  ATTACHMENT_ADDED: "ATTACHMENT_ADDED",
  ATTACHMENT_REMOVED: "ATTACHMENT_REMOVED",
  COMMENTED: "COMMENTED",
  DEPENDENCY_ADDED: "DEPENDENCY_ADDED",
  DEPENDENCY_REMOVED: "DEPENDENCY_REMOVED",
  WBS_REPARENTED: "WBS_REPARENTED",
} as const;

export const TASK_INCLUDE = {
  assignee: { select: { id: true, name: true, avatarColor: true } },
  labels: { include: { label: true } },
  subtasks: { orderBy: [{ position: "asc" as const }, { id: "asc" as const }] },
  attachments: true,
  _count: { select: { comments: true } },
} satisfies Prisma.TaskInclude;

export const optionalNullableDateSchema = z
  .string()
  .nullable()
  .optional()
  .refine(
    (val) => {
      if (val === undefined || val === null || val.trim() === "") return true;
      return !Number.isNaN(new Date(val).getTime());
    },
    { message: "Định dạng ngày giờ không hợp lệ" }
  );

export const TASK_UPDATE_SCHEMA = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(5000).nullable().optional(),
  type: z.enum(["TASK", "STORY", "BUG", "EPIC"]).optional(),
  status: z.enum(TASK_STATUS_VALUES).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  storyPoints: z.number().int().min(0).max(100).nullable().optional(),
  estimatedHours: z.number().min(0).max(100000).nullable().optional(),
  parentId: z.string().nullable().optional(),
  hierarchyLevel: z.number().int().min(1).max(3).optional(),
  version: z.number().int().min(1).optional(),
  baseVersion: z.number().int().min(1).optional(),
  overrideBlocked: z.boolean().optional(),
  assigneeId: z.string().nullable().optional(),
  sprintId: z.string().nullable().optional(),
  contactName: z.string().nullable().optional(),
  contactPhone: z.string().nullable().optional(),
  cancelReason: z.string().max(2000).nullable().optional(),
  startedAt: z
    .string()
    .nullable()
    .optional()
    .refine((val) => parseOptionalDateInput(val, "Ngày bắt đầu thực hiện").ok, {
      message: "Ngày bắt đầu thực hiện không hợp lệ",
    }),
  startDate: z
    .string()
    .nullable()
    .optional()
    .refine((val) => parseOptionalDateInput(val, "Ngày bắt đầu thực hiện").ok, {
      message: "Ngày bắt đầu thực hiện không hợp lệ",
    }),
  dueDate: z
    .string()
    .nullable()
    .optional()
    .refine(
      (val) => {
        if (val === undefined || val === null || val.trim() === "") return true;
        return !Number.isNaN(new Date(val).getTime());
      },
      { message: "Ngày hạn chót không hợp lệ" }
    ),
  labelIds: z.array(z.string()).optional(),
  position: z.number().optional(),
});

export type TaskUpdateInput = z.infer<typeof TASK_UPDATE_SCHEMA>;

/**
 * Xác thực người dùng từ request (Cookie hoặc Bearer JWT) và trả về 401 JSON
 * thay vì throw Response không được Next.js Route Handler tự bắt.
 */
export async function requireAuthUser(req?: Request | null) {
  const user = await getSessionUser(req);
  if (!user) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 }),
    };
  }
  return { ok: true as const, user };
}

/**
 * Kiểm tra quyền truy cập task trong dự án (hỗ trợ ADMIN hệ thống, chặn VIEWER khi sửa,
 * và ngăn chặn cross-project IDOR bằng cách xác minh task thuộc projectId).
 */
export async function requireProjectTaskAccess(
  user: SessionUser,
  projectId: string,
  taskId: string,
  opts?: { requireEdit?: boolean }
) {
  if (opts?.requireEdit && (user.role || "").toUpperCase() === "VIEWER") {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Người xem (Viewer) không có quyền chỉnh sửa task", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      ),
    };
  }

  const [member, task] = await Promise.all([
    prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id } },
    }),
    prisma.task.findFirst({ where: { id: taskId, projectId } }),
  ]);

  if (!member && user.role !== "ADMIN") {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 }),
    };
  }

  if (!task) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Không tìm thấy task" }, { status: 404 }),
    };
  }

  if (opts?.requireEdit && member && !canEditTask(member.role) && user.role !== "ADMIN") {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Người xem (Viewer) không có quyền chỉnh sửa task", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, member, task };
}

function normText(v?: string | null): string {
  return (v ?? "").trim();
}

function normOptStr(v?: string | null): string | null {
  const trimmed = (v ?? "").trim();
  return trimmed ? trimmed : null;
}

function truncateText(text: string, max = 80): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function toDateKey(v?: Date | string | null): string | null {
  if (v === undefined || v === null) return null;
  if (typeof v === "string" && v.trim() === "") return null;
  const date = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function formatDateKeyVi(key: string | null): string {
  if (!key) return "Chưa đặt";
  const [y, m, d] = key.split("-");
  if (!y || !m || !d) return key;
  return `${d}/${m}/${y}`;
}

function toDateTimeMinuteKey(v?: Date | string | null): string | null {
  if (v === undefined || v === null) return null;
  const date = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 16);
}

function formatDateTimeVi(v?: Date | string | null): string {
  if (!v) return "Chưa đặt";
  const date = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(date.getTime())) return "Chưa đặt";
  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function formatPoints(points: number | null | undefined): string {
  return points !== null && points !== undefined ? String(points) : "Chưa có";
}

function formatHours(hours: number | null | undefined): string {
  return hours !== null && hours !== undefined ? `${hours}h` : "Chưa có";
}

/**
 * Chuẩn hóa tên tệp đính kèm khi ghi Activity (1 tệp hoặc nhiều tệp).
 */
export function buildAttachmentAddedDetail(fileNames: string[]): string {
  if (fileNames.length <= 1) {
    return `đã đính kèm tệp ${fileNames[0] ?? "không rõ"}`;
  }
  const preview = fileNames.slice(0, 3).join(", ");
  const moreSuffix = fileNames.length > 3 ? ` và ${fileNames.length - 3} tệp khác` : "";
  return `đã đính kèm ${fileNames.length} tệp (${preview}${moreSuffix})`;
}

const CONCURRENT_VERSION_RACE = "CONCURRENT_VERSION_RACE";

/**
 * Cập nhật task kèm:
 * 1. Hòa giải xung đột cấp trường (`Field-Level Merge` — EC-02: Auto-Merge 200 OK hoặc 409 FIELD_CONFLICT).
 * 2. Chốt chặn đóng việc đang bị phụ thuộc (`BR-03`: 422 TASK_BLOCKED trừ khi ADMIN/OWNER override).
 * 3. Kiểm tra cây WBS 4 tầng (`parentId`, `hierarchyLevel`, `hierarchyPath` ltree) & tự động cuộn tiến độ cha (`BR-01..02`).
 * 4. Diff chi tiết từng trường để ghi Activity nguyên tử.
 */
export async function executeTaskPatch(params: {
  user: SessionUser;
  projectId: string;
  taskId: string;
  memberRole?: string | null;
  data: TaskUpdateInput;
}) {
  const { user, projectId, taskId, memberRole, data: d } = params;

  const rawStartedAt = d.startedAt !== undefined ? d.startedAt : d.startDate;
  const parsedStartedAt = parseOptionalDateInput(rawStartedAt, "Ngày bắt đầu thực hiện");
  if (!parsedStartedAt.ok) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: parsedStartedAt.error }, { status: 400 }),
    };
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const task = await prisma.task.findFirst({
      where: { id: taskId, projectId },
      include: {
        project: { select: { key: true } },
        labels: {
          include: {
            label: { select: { id: true, name: true } },
          },
        },
        blockedByEdges: {
          include: {
            blockerTask: {
              select: { id: true, number: true, status: true },
            },
          },
        },
      },
    });

    if (!task) {
      return {
        ok: false as const,
        response: NextResponse.json({ error: "Không tìm thấy task" }, { status: 404 }),
      };
    }

    const currentLabelIds = task.labels.map((tl) => tl.labelId);
    const mergeRes = resolveFieldLevelMerge({
      dbTask: task,
      clientPatch: d as Record<string, unknown>,
      currentLabelIds,
    });

    if (!mergeRes.ok) {
      return {
        ok: false as const,
        response: NextResponse.json(
          {
            error: "Phát hiện xung đột chỉnh sửa đồng thời trên cùng trường dữ liệu",
            code: mergeRes.code,
            conflictingFields: mergeRes.conflictingFields,
            serverVersion: mergeRes.serverVersion,
            clientBaseVersion: mergeRes.clientBaseVersion,
            serverState: mergeRes.serverState,
            clientPatch: mergeRes.clientPatch,
          },
          { status: 409 }
        ),
      };
    }

    const lifecycle = resolveTaskLifecycleTransition({
      mode: "UPDATE",
      currentStatus: task.status,
      currentStartedAt: task.startedAt,
      currentCancelledAt: task.cancelledAt,
      currentCancelReason: task.cancelReason,
      currentCompletedAt: task.completedAt,
      nextStatus: d.status,
      nextStartedAt: parsedStartedAt.value,
      nextCancelReason: d.cancelReason,
    });

    if (!lifecycle.ok) {
      return {
        ok: false as const,
        response: NextResponse.json({ error: lifecycle.error }, { status: lifecycle.status }),
      };
    }

    const activityEntries: { actorId: string; action: string; detail: string }[] = [];

    // Kiểm tra chặn đóng việc đang bị phụ thuộc (BR-03)
    if (lifecycle.status === "DONE" && task.status !== "DONE" && task.blockedByEdges.length > 0) {
      const projKey = task.project.key;
      const blockerMap = new Map<string, DagTaskNode>();
      const incomingEdges: DagEdge[] = [];

      for (const edge of task.blockedByEdges) {
        blockerMap.set(edge.blockerTask.id, {
          id: edge.blockerTask.id,
          code: `${projKey}-${edge.blockerTask.number}`,
          status: edge.blockerTask.status,
        });
        incomingEdges.push({
          blockerTaskId: edge.blockerTaskId,
          blockedTaskId: edge.blockedTaskId,
          type: edge.type as DagEdge["type"],
          lagDays: edge.lagDays,
        });
      }

      const blockedState = computeBlockedState(taskId, incomingEdges, blockerMap);
      if (blockedState.isBlocked) {
        const effectiveRole = (memberRole ?? "").toUpperCase();
        const canOverride =
          (user.role || "").toUpperCase() === "ADMIN" ||
          effectiveRole === "OWNER" ||
          effectiveRole === "ADMIN";

        if (!canOverride || d.overrideBlocked !== true) {
          return {
            ok: false as const,
            response: NextResponse.json(
              {
                error: `Công việc đang bị chặn bởi đầu việc chưa hoàn thành (${blockedState.activeBlockerCodes.join(", ")})`,
                code: "TASK_BLOCKED",
                activeBlockerIds: blockedState.activeBlockerIds,
                activeBlockerCodes: blockedState.activeBlockerCodes,
              },
              { status: 422 }
            ),
          };
        }

        activityEntries.push({
          actorId: user.id,
          action: TASK_ACTIVITY_ACTIONS.STATUS_CHANGED,
          detail: `xác nhận hoàn thành vượt rào phụ thuộc đang mở (${blockedState.activeBlockerCodes.join(", ")})`,
        });
      }
    }

    // Kiểm tra cập nhật cây WBS (parentId & hierarchyLevel)
    const oldHierarchyPath = task.hierarchyPath || buildChildHierarchyPath(null, task.id);
    const nextParentId =
      d.parentId === undefined
        ? task.parentId
        : d.parentId === null || d.parentId.trim() === ""
          ? null
          : d.parentId.trim();
    const parentChanged = nextParentId !== task.parentId;
    const hierarchyTouched = parentChanged || d.hierarchyLevel !== undefined;

    let nextHierarchyLevel = task.hierarchyLevel;
    let nextHierarchyPath = oldHierarchyPath;

    if (hierarchyTouched) {
      let parentTask: {
        id: string;
        number: number;
        title: string;
        hierarchyLevel: number;
        hierarchyPath: string;
      } | null = null;

      if (nextParentId) {
        if (nextParentId === taskId) {
          return {
            ok: false as const,
            response: NextResponse.json(
              {
                error: "Công việc không thể chọn chính mình làm công việc cha",
                code: "HIERARCHY_CYCLE_DETECTED",
              },
              { status: 422 }
            ),
          };
        }

        parentTask = await prisma.task.findFirst({
          where: { id: nextParentId, projectId },
          select: {
            id: true,
            number: true,
            title: true,
            hierarchyLevel: true,
            hierarchyPath: true,
          },
        });

        if (!parentTask) {
          return {
            ok: false as const,
            response: NextResponse.json(
              {
                error: "Công việc cha không tồn tại trong dự án này",
                code: "INVALID_PARENT_TASK",
              },
              { status: 400 }
            ),
          };
        }
      }

      const descendants = await prisma.task.findMany({
        where: {
          projectId,
          hierarchyPath: { startsWith: `${oldHierarchyPath}.` },
        },
        select: { hierarchyPath: true },
      });

      const selfDepth = oldHierarchyPath.split(".").filter(Boolean).length || 1;
      let maxOffset = 0;
      for (const desc of descendants) {
        const descDepth = desc.hierarchyPath.split(".").filter(Boolean).length;
        const offset = Math.max(0, descDepth - selfDepth);
        if (offset > maxOffset) maxOffset = offset;
      }

      const placement = validateHierarchyPlacement({
        taskId,
        requestedLevel:
          d.hierarchyLevel !== undefined
            ? d.hierarchyLevel
            : parentChanged
              ? undefined
              : task.hierarchyLevel,
        taskType: d.type ?? task.type,
        parentTask,
        currentMaxSubtreeDepthOffset: maxOffset,
      });

      if (!placement.ok) {
        return {
          ok: false as const,
          response: NextResponse.json(
            { error: placement.error, code: placement.code },
            { status: placement.status }
          ),
        };
      }

      nextHierarchyLevel = placement.hierarchyLevel;
      nextHierarchyPath = placement.hierarchyPath;

      if (parentChanged) {
        activityEntries.push({
          actorId: user.id,
          action: TASK_ACTIVITY_ACTIONS.WBS_REPARENTED,
          detail: parentTask
            ? `gắn vào dưới công việc cha #${parentTask.number} "${truncateText(parentTask.title, 60)}"`
            : "đưa lên thành công việc gốc (bỏ công việc cha)",
        });
      }
    }

    // 1. Tiêu đề
    if (d.title !== undefined) {
      const prevTitle = normText(task.title);
      const nextTitle = normText(d.title);
      if (nextTitle && nextTitle !== prevTitle) {
        activityEntries.push({
          actorId: user.id,
          action: TASK_ACTIVITY_ACTIONS.UPDATED,
          detail: `đổi tiêu đề từ "${truncateText(prevTitle)}" sang "${truncateText(nextTitle)}"`,
        });
      }
    }

    // 2. Mô tả chi tiết
    if (d.description !== undefined) {
      const prevDesc = normText(task.description);
      const nextDesc = normText(d.description);
      if (nextDesc !== prevDesc) {
        activityEntries.push({
          actorId: user.id,
          action: TASK_ACTIVITY_ACTIONS.UPDATED,
          detail: nextDesc ? "đã cập nhật mô tả chi tiết" : "đã xóa mô tả chi tiết",
        });
      }
    }

    // 3. Loại công việc
    if (d.type !== undefined && d.type !== task.type) {
      activityEntries.push({
        actorId: user.id,
        action: TASK_ACTIVITY_ACTIONS.UPDATED,
        detail: `đổi loại công việc từ ${typeMeta(task.type).label} sang ${typeMeta(d.type).label}`,
      });
    }

    // 4. Trạng thái & Lý do hủy
    if (lifecycle.statusChanged) {
      let statusDetail = `chuyển trạng thái từ ${statusMeta(task.status).label} sang ${statusMeta(lifecycle.status).label}`;
      if (lifecycle.status === "CANCELLED") {
        statusDetail = `chuyển trạng thái từ ${statusMeta(task.status).label} sang Đã hủy (Lý do: ${truncateText(lifecycle.cancelReason ?? "", 120)})`;
      } else if (lifecycle.restoredFromCancelled) {
        statusDetail = `chuyển trạng thái từ Đã hủy sang ${statusMeta(lifecycle.status).label} (khôi phục công việc)`;
      }
      activityEntries.push({
        actorId: user.id,
        action: TASK_ACTIVITY_ACTIONS.STATUS_CHANGED,
        detail: statusDetail,
      });
    } else if (
      lifecycle.status === "CANCELLED" &&
      d.cancelReason !== undefined &&
      normText(lifecycle.cancelReason) !== normText(task.cancelReason)
    ) {
      activityEntries.push({
        actorId: user.id,
        action: TASK_ACTIVITY_ACTIONS.UPDATED,
        detail: `cập nhật lý do hủy: "${truncateText(lifecycle.cancelReason ?? "", 120)}"`,
      });
    }

    // 4b. Ngày bắt đầu thực hiện
    const prevStartedKey = toDateTimeMinuteKey(task.startedAt);
    const nextStartedKey = toDateTimeMinuteKey(lifecycle.startedAt);
    if (prevStartedKey !== nextStartedKey) {
      let startedDetail = "";
      if (lifecycle.autoFilledStartedAt) {
        startedDetail = `tự động ghi nhận ngày bắt đầu thực hiện (${formatDateTimeVi(lifecycle.startedAt)})`;
      } else if (!task.startedAt && lifecycle.startedAt) {
        startedDetail = `đặt ngày bắt đầu thực hiện (${formatDateTimeVi(lifecycle.startedAt)})`;
      } else if (task.startedAt && !lifecycle.startedAt) {
        startedDetail = "đã xóa ngày bắt đầu thực hiện";
      } else {
        startedDetail = `đổi ngày bắt đầu thực hiện từ ${formatDateTimeVi(task.startedAt)} sang ${formatDateTimeVi(lifecycle.startedAt)}`;
      }
      activityEntries.push({
        actorId: user.id,
        action: TASK_ACTIVITY_ACTIONS.UPDATED,
        detail: startedDetail,
      });
    }

    // 5. Độ ưu tiên
    if (d.priority !== undefined && d.priority !== task.priority) {
      activityEntries.push({
        actorId: user.id,
        action: TASK_ACTIVITY_ACTIONS.UPDATED,
        detail: `đổi độ ưu tiên từ ${priorityMeta(task.priority).label} sang ${priorityMeta(d.priority).label}`,
      });
    }

    // 6. Điểm ước lượng & Giờ dự toán
    if (d.storyPoints !== undefined && d.storyPoints !== task.storyPoints) {
      activityEntries.push({
        actorId: user.id,
        action: TASK_ACTIVITY_ACTIONS.UPDATED,
        detail: `đổi điểm ước lượng từ ${formatPoints(task.storyPoints)} sang ${formatPoints(d.storyPoints)}`,
      });
    }

    if (d.estimatedHours !== undefined && d.estimatedHours !== task.estimatedHours) {
      activityEntries.push({
        actorId: user.id,
        action: TASK_ACTIVITY_ACTIONS.UPDATED,
        detail: `đổi giờ dự toán từ ${formatHours(task.estimatedHours)} sang ${formatHours(d.estimatedHours)}`,
      });
    }

    // 7. Người thực hiện
    const nextAssigneeId =
      d.assigneeId === undefined ? undefined : d.assigneeId === "" ? null : d.assigneeId;
    const assigneeChanged =
      nextAssigneeId !== undefined && nextAssigneeId !== task.assigneeId;

    if (assigneeChanged) {
      const ids = [task.assigneeId, nextAssigneeId].filter((id): id is string => Boolean(id));
      const users = ids.length
        ? await prisma.user.findMany({
            where: { id: { in: ids } },
            select: { id: true, name: true },
          })
        : [];
      const userMap = new Map(users.map((u) => [u.id, u.name]));

      if (nextAssigneeId && !userMap.has(nextAssigneeId)) {
        return {
          ok: false as const,
          response: NextResponse.json({ error: "Người thực hiện không tồn tại" }, { status: 400 }),
        };
      }

      const oldName = task.assigneeId ? userMap.get(task.assigneeId) ?? "Không rõ" : null;
      const newName = nextAssigneeId ? userMap.get(nextAssigneeId) ?? "Không rõ" : null;

      let detail = "";
      if (!nextAssigneeId) {
        detail = "đã bỏ người thực hiện";
      } else if (!task.assigneeId) {
        detail = `giao task cho ${newName}`;
      } else {
        detail = `đổi người thực hiện từ ${oldName} sang ${newName}`;
      }

      activityEntries.push({
        actorId: user.id,
        action: TASK_ACTIVITY_ACTIONS.ASSIGNED,
        detail,
      });
    }

    // 8. Hạn chót
    const newDueKey = d.dueDate !== undefined ? toDateKey(d.dueDate) : undefined;
    if (d.dueDate !== undefined) {
      const oldDueKey = toDateKey(task.dueDate);
      if (newDueKey !== oldDueKey) {
        const fromText = formatDateKeyVi(oldDueKey);
        const toText = newDueKey ? formatDateKeyVi(newDueKey) : "Bỏ hạn chót";
        activityEntries.push({
          actorId: user.id,
          action: TASK_ACTIVITY_ACTIONS.UPDATED,
          detail: `đổi hạn chót từ ${fromText} sang ${toText}`,
        });
      }
    }

    // 9. Sprint
    const nextSprintId =
      d.sprintId === undefined ? undefined : d.sprintId === "" ? null : d.sprintId;
    const sprintChanged = nextSprintId !== undefined && nextSprintId !== task.sprintId;

    if (sprintChanged) {
      const sprintIds = [task.sprintId, nextSprintId].filter((id): id is string => Boolean(id));
      const sprints = sprintIds.length
        ? await prisma.sprint.findMany({
            where: { id: { in: sprintIds }, projectId },
            select: { id: true, name: true },
          })
        : [];
      const sprintMap = new Map(sprints.map((s) => [s.id, s.name]));

      if (nextSprintId && !sprintMap.has(nextSprintId)) {
        return {
          ok: false as const,
          response: NextResponse.json(
            { error: "Sprint không tồn tại trong dự án" },
            { status: 400 }
          ),
        };
      }

      const oldSprintName = task.sprintId ? sprintMap.get(task.sprintId) : null;
      const newSprintName = nextSprintId ? sprintMap.get(nextSprintId) : null;

      const detail = nextSprintId
        ? `chuyển sang sprint ${newSprintName}`
        : oldSprintName
          ? `đưa về Backlog (bỏ khỏi sprint ${oldSprintName})`
          : "đưa về Backlog";

      activityEntries.push({
        actorId: user.id,
        action: TASK_ACTIVITY_ACTIONS.UPDATED,
        detail,
      });
    }

    // 10. Nhãn phân loại
    let labelsChanged = false;
    let nextLabelIds: string[] = [];
    if (d.labelIds !== undefined) {
      nextLabelIds = Array.from(new Set(d.labelIds));
      const oldLabelMap = new Map(task.labels.map((tl) => [tl.labelId, tl.label.name]));
      const oldSet = new Set(oldLabelMap.keys());
      const nextSet = new Set(nextLabelIds);

      const addedIds = nextLabelIds.filter((id) => !oldSet.has(id));
      const removedIds = Array.from(oldSet).filter((id) => !nextSet.has(id));
      labelsChanged = addedIds.length > 0 || removedIds.length > 0;

      if (labelsChanged) {
        const addedLabels = addedIds.length
          ? await prisma.label.findMany({
              where: { id: { in: addedIds }, projectId },
              select: { id: true, name: true },
            })
          : [];

        if (addedLabels.length !== addedIds.length) {
          return {
            ok: false as const,
            response: NextResponse.json({ error: "Nhãn không thuộc dự án này" }, { status: 400 }),
          };
        }

        const addedNames = addedLabels.map((l) => l.name);
        const removedNames = removedIds
          .map((id) => oldLabelMap.get(id))
          .filter((name): name is string => Boolean(name));

        const parts: string[] = [];
        if (addedNames.length > 0) parts.push(`thêm ${addedNames.join(", ")}`);
        if (removedNames.length > 0) parts.push(`gỡ ${removedNames.join(", ")}`);

        if (parts.length > 0) {
          activityEntries.push({
            actorId: user.id,
            action: TASK_ACTIVITY_ACTIONS.UPDATED,
            detail: `cập nhật nhãn: ${parts.join(", ")}`,
          });
        }
      }
    }

    // 11. Người liên hệ & SĐT
    const prevContactName = normOptStr(task.contactName);
    const prevContactPhone = normOptStr(task.contactPhone);
    const nextContactName =
      d.contactName === undefined ? prevContactName : normOptStr(d.contactName);
    const nextContactPhone =
      d.contactPhone === undefined ? prevContactPhone : normOptStr(d.contactPhone);

    if (nextContactName !== prevContactName || nextContactPhone !== prevContactPhone) {
      const info = [nextContactName, nextContactPhone].filter(Boolean).join(" - ");
      activityEntries.push({
        actorId: user.id,
        action: TASK_ACTIVITY_ACTIONS.UPDATED,
        detail: info ? `cập nhật người liên hệ (${info})` : "đã xóa thông tin người liên hệ",
      });
    }

    try {
      const updated = await prisma.$transaction(async (tx) => {
        const updateRes = await tx.task.updateMany({
          where: { id: taskId, version: task.version },
          data: {
            title: d.title,
            description:
              d.description === undefined
                ? undefined
                : d.description === null || d.description.trim() === ""
                  ? null
                  : d.description,
            type: d.type,
            status: lifecycle.status,
            priority: d.priority,
            storyPoints: d.storyPoints,
            estimatedHours: d.estimatedHours,
            parentId: d.parentId === undefined ? undefined : nextParentId,
            hierarchyLevel: hierarchyTouched ? nextHierarchyLevel : undefined,
            hierarchyPath: hierarchyTouched ? nextHierarchyPath : undefined,
            version: mergeRes.nextVersion,
            fieldUpdatedMap: mergeRes.nextFieldUpdatedMap,
            assigneeId: nextAssigneeId,
            sprintId: nextSprintId,
            contactName: d.contactName === undefined ? undefined : nextContactName,
            contactPhone: d.contactPhone === undefined ? undefined : nextContactPhone,
            dueDate:
              d.dueDate === undefined
                ? undefined
                : newDueKey
                  ? new Date(d.dueDate!.trim())
                  : null,
            startedAt: lifecycle.startedAt,
            position: d.position,
            completedAt: lifecycle.completedAt,
            cancelledAt: lifecycle.cancelledAt,
            cancelReason: lifecycle.cancelReason,
          },
        });

        if (updateRes.count === 0) {
          throw new Error(CONCURRENT_VERSION_RACE);
        }

        if (labelsChanged) {
          await tx.taskLabel.deleteMany({ where: { taskId } });
          if (nextLabelIds.length > 0) {
            await tx.taskLabel.createMany({
              data: nextLabelIds.map((labelId) => ({ taskId, labelId })),
            });
          }
        }

        if (activityEntries.length > 0) {
          await tx.activity.createMany({
            data: activityEntries.map((entry) => ({
              taskId,
              actorId: entry.actorId,
              action: entry.action,
              detail: entry.detail,
            })),
          });
        }

        if (hierarchyTouched && nextHierarchyPath !== oldHierarchyPath) {
          await cascadeDescendantHierarchyPaths(
            tx,
            projectId,
            oldHierarchyPath,
            nextHierarchyPath
          );
        }

        const rollupSeedIds = [
          taskId,
          task.parentId ?? "",
          nextParentId ?? "",
        ].filter(Boolean);
        await recomputeAncestorsRollup(tx, projectId, rollupSeedIds);

        const refreshed = await tx.task.findUnique({
          where: { id: taskId },
          include: TASK_INCLUDE,
        });

        if (!refreshed) {
          throw new Error("TASK_NOT_FOUND_AFTER_UPDATE");
        }
        return refreshed;
      });

      publish(projectId, { type: "TASK_CHANGED", taskId, actorId: user.id });

      if (d.status && d.status !== task.status) {
        await syncTicketFromTaskChange({
          taskId,
          projectId,
          nextStatus: d.status,
          cancelReason: updated.cancelReason,
          actorId: user.id,
          actorName: user.name,
          actorEmail: user.email,
          syncOrigin: "TASK",
        }).catch((err) => {
          console.error("[ticket-task-sync] Lỗi đồng bộ Task -> Ticket:", err);
        });
      }

      if (nextAssigneeId && nextAssigneeId !== task.assigneeId) {
        notifyTaskAssigned({
          taskId,
          assigneeId: nextAssigneeId,
          actorId: user.id,
          projectId,
        });
      } else if (d.status && d.status !== task.status) {
        notifyTaskStatusChanged({
          taskId,
          actorId: user.id,
          oldStatus: task.status,
          newStatus: d.status,
          projectId,
        });
      }

      return {
        ok: true as const,
        task: updated,
        autoMerged: mergeRes.autoMerged,
        version: updated.version,
      };
    } catch (err) {
      if (err instanceof Error && err.message === CONCURRENT_VERSION_RACE && attempt < 2) {
        continue;
      }
      throw err;
    }
  }

  return {
    ok: false as const,
    response: NextResponse.json(
      { error: "Không thể hoàn tất cập nhật do xung đột đồng thời liên tiếp, vui lòng thử lại", code: "CONCURRENT_RETRY_EXHAUSTED" },
      { status: 409 }
    ),
  };
}

/**
 * Xóa task nguyên tử kèm:
 * 1. Ghi vết `SyncTombstone` cho chính Task và mọi cạnh `TaskDependency` bị cascade xóa.
 * 2. Chuẩn hóa lại `hierarchyPath` cho các Task con trực tiếp bị đưa về gốc (`ON DELETE SET NULL`).
 * 3. Cuộn lại tiến độ cho nhánh cha cũ (`recomputeAncestorsRollup`).
 */
export async function executeTaskDelete(params: {
  user: SessionUser;
  projectId: string;
  task: { id: string; parentId?: string | null };
}) {
  const { user, projectId, task } = params;
  const taskId = task.id;

  await prisma.$transaction(async (tx) => {
    const [attachedDeps, directChildren] = await Promise.all([
      tx.taskDependency.findMany({
        where: {
          projectId,
          OR: [{ blockerTaskId: taskId }, { blockedTaskId: taskId }],
        },
        select: { id: true },
      }),
      tx.task.findMany({
        where: { projectId, parentId: taskId },
        select: { id: true, type: true, hierarchyPath: true },
      }),
    ]);

    await tx.task.delete({ where: { id: taskId } });

    const tombstoneRows: {
      projectId: string;
      entityType: string;
      entityId: string;
      deletedById: string;
    }[] = [
      {
        projectId,
        entityType: "TASK",
        entityId: taskId,
        deletedById: user.id,
      },
      ...attachedDeps.map((dep) => ({
        projectId,
        entityType: "DEPENDENCY",
        entityId: dep.id,
        deletedById: user.id,
      })),
    ];

    await tx.syncTombstone.createMany({ data: tombstoneRows });

    for (const child of directChildren) {
      const oldChildPath = child.hierarchyPath || sanitizeLtreeLabel(child.id);
      const newChildPath = buildChildHierarchyPath(null, child.id);
      const rootLevel = child.type === "EPIC" ? 1 : child.type === "STORY" ? 2 : 3;

      await tx.task.update({
        where: { id: child.id },
        data: {
          hierarchyPath: newChildPath,
          hierarchyLevel: rootLevel,
        },
      });

      await cascadeDescendantHierarchyPaths(tx, projectId, oldChildPath, newChildPath);
    }

    if (task.parentId) {
      await recomputeAncestorsRollup(tx, projectId, [task.parentId]);
    }
  });

  publish(projectId, { type: "TASK_DELETED", taskId, actorId: user.id });
}
