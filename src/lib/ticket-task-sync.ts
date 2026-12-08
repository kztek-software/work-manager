// Lazy-import prisma & bus inside async DB helpers so pure mapping functions run without DATABASE_URL in unit tests.

export type SyncOrigin = "TASK" | "TICKET";

export interface TaskToTicketPlan {
  shouldSync: boolean;
  nextTicketStatus?: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  setResolvedAt?: boolean;
  internalComment?: string;
}

export interface TicketToTaskPlan {
  shouldSync: boolean;
  nextTaskStatus?: "IN_PROGRESS" | "DONE" | "CANCELLED";
  cancelReason?: string;
}

/**
 * Thuần hàm ánh xạ trạng thái Task → CustomerTicket (kèm xử lý EC-06 khi hủy Task).
 */
export function mapTaskStatusToTicketStatus(
  taskStatus: string,
  currentTicketStatus: string,
  cancelReason?: string | null,
  syncOrigin: SyncOrigin = "TASK"
): TaskToTicketPlan {
  if (syncOrigin === "TICKET") {
    return { shouldSync: false };
  }

  const tStatus = taskStatus.toUpperCase();
  const cStatus = currentTicketStatus.toUpperCase();

  if (tStatus === "IN_PROGRESS" || tStatus === "IN_REVIEW") {
    if (cStatus === "OPEN" || cStatus === "ACKNOWLEDGED" || cStatus === "TRIAGED") {
      return {
        shouldSync: true,
        nextTicketStatus: "IN_PROGRESS",
      };
    }
    return { shouldSync: false };
  }

  if (tStatus === "DONE") {
    if (cStatus !== "RESOLVED" && cStatus !== "CLOSED" && cStatus !== "REJECTED" && cStatus !== "CANCELLED") {
      return {
        shouldSync: true,
        nextTicketStatus: "RESOLVED",
        setResolvedAt: true,
      };
    }
    return { shouldSync: false };
  }

  // EC-06: Khi Task bị hủy (CANCELLED) nhưng Ticket vẫn đang mở/xử lý → mở lại OPEN để điều phối lại, không để Ticket mồ côi
  if (tStatus === "CANCELLED") {
    if (cStatus === "OPEN" || cStatus === "ACKNOWLEDGED" || cStatus === "TRIAGED" || cStatus === "IN_PROGRESS") {
      const reasonSuffix = cancelReason?.trim() ? ` (Lý do: ${cancelReason.trim()})` : "";
      return {
        shouldSync: true,
        nextTicketStatus: "OPEN",
        internalComment: `[Đồng bộ tự động] Công việc liên kết đã chuyển sang Đã hủy (CANCELLED)${reasonSuffix}. Phiếu được chuyển về trạng thái OPEN để điều phối viên rà soát.`,
      };
    }
    return { shouldSync: false };
  }

  return { shouldSync: false };
}

/**
 * Thuần hàm ánh xạ trạng thái CustomerTicket → Task (chống vòng lặp qua `syncOrigin`).
 */
export function mapTicketStatusToTaskStatus(
  ticketStatus: string,
  currentTaskStatus: string,
  syncOrigin: SyncOrigin = "TICKET"
): TicketToTaskPlan {
  if (syncOrigin === "TASK") {
    return { shouldSync: false };
  }

  const cStatus = ticketStatus.toUpperCase();
  const tStatus = currentTaskStatus.toUpperCase();

  if (cStatus === "IN_PROGRESS") {
    if (tStatus === "BACKLOG" || tStatus === "TODO") {
      return { shouldSync: true, nextTaskStatus: "IN_PROGRESS" };
    }
    return { shouldSync: false };
  }

  if (cStatus === "RESOLVED" || cStatus === "CLOSED") {
    if (tStatus !== "DONE" && tStatus !== "CANCELLED") {
      return { shouldSync: true, nextTaskStatus: "DONE" };
    }
    return { shouldSync: false };
  }

  if (cStatus === "REJECTED" || cStatus === "CANCELLED") {
    if (tStatus !== "CANCELLED" && tStatus !== "DONE") {
      return {
        shouldSync: true,
        nextTaskStatus: "CANCELLED",
        cancelReason: `Phiếu hỗ trợ khách hàng liên kết đã bị hủy (${cStatus})`,
      };
    }
    return { shouldSync: false };
  }

  return { shouldSync: false };
}

/**
 * Đồng bộ Ticket khi Task thay đổi trạng thái (gọi từ `executeTaskPatch`).
 * Phát ngay SSE `TICKET_UPDATED` (< 1s) sau khi cập nhật DB.
 */
export async function syncTicketFromTaskChange(params: {
  taskId: string;
  projectId: string;
  nextStatus: string;
  cancelReason?: string | null;
  actorId: string;
  actorName?: string;
  actorEmail?: string;
  syncOrigin?: SyncOrigin;
}): Promise<{ synced: boolean; ticketId?: string; nextTicketStatus?: string }> {
  if (params.syncOrigin === "TICKET") {
    return { synced: false };
  }

  const [{ prisma }, { publish }] = await Promise.all([
    import("@/lib/prisma"),
    import("@/lib/bus"),
  ]);

  const ticket = await prisma.customerTicket.findFirst({
    where: { convertedTaskId: params.taskId },
    select: { id: true, projectId: true, status: true },
  });

  if (!ticket) {
    return { synced: false };
  }

  // TL-FIX-G1-02: Chống Cross-Project IDOR — từ chối đồng bộ nếu Ticket thuộc dự án khác Task
  if (ticket.projectId && params.projectId && ticket.projectId !== params.projectId) {
    console.warn(
      `[Ticket-Task Sync] Chặn đồng bộ chéo dự án: task=${params.taskId} (${params.projectId}) vs ticket=${ticket.id} (${ticket.projectId})`
    );
    return { synced: false };
  }

  const plan = mapTaskStatusToTicketStatus(
    params.nextStatus,
    ticket.status,
    params.cancelReason,
    params.syncOrigin ?? "TASK"
  );

  if (!plan.shouldSync || !plan.nextTicketStatus) {
    return { synced: false };
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.customerTicket.update({
      where: { id: ticket.id },
      data: {
        status: plan.nextTicketStatus,
        ...(plan.setResolvedAt ? { resolvedAt: now } : {}),
      },
    });

    if (plan.internalComment) {
      await tx.ticketComment.create({
        data: {
          ticketId: ticket.id,
          authorName: params.actorName || "Hệ thống đồng bộ",
          authorEmail: params.actorEmail || null,
          isStaff: true,
          isInternalOnly: true,
          message: plan.internalComment,
        },
      });
    }
  });

  const targetProjectId = ticket.projectId || params.projectId;
  if (targetProjectId) {
    publish(targetProjectId, {
      type: "TICKET_UPDATED",
      ticketId: ticket.id,
      taskId: params.taskId,
      actorId: params.actorId,
    });
  }

  return {
    synced: true,
    ticketId: ticket.id,
    nextTicketStatus: plan.nextTicketStatus,
  };
}

/**
 * Đồng bộ Task khi CustomerTicket thay đổi trạng thái (gọi từ PATCH Ticket routes).
 * Phát ngay SSE `TASK_CHANGED` (< 1s) sau khi cập nhật DB.
 */
export async function syncTaskFromTicketChange(params: {
  ticketId: string;
  convertedTaskId: string | null | undefined;
  projectId?: string | null;
  nextStatus: string;
  actorId: string;
  syncOrigin?: SyncOrigin;
}): Promise<{ synced: boolean; taskId?: string; nextTaskStatus?: string }> {
  if (!params.convertedTaskId || params.syncOrigin === "TASK") {
    return { synced: false };
  }

  const [{ prisma }, { publish }] = await Promise.all([
    import("@/lib/prisma"),
    import("@/lib/bus"),
  ]);

  const task = await prisma.task.findUnique({
    where: { id: params.convertedTaskId },
    select: { id: true, projectId: true, status: true, startedAt: true },
  });

  if (!task) {
    return { synced: false };
  }

  // TL-FIX-G1-02: Chống Cross-Project IDOR — từ chối đồng bộ nếu Task thuộc dự án khác Ticket
  if (params.projectId && task.projectId && task.projectId !== params.projectId) {
    console.warn(
      `[Ticket-Task Sync] Chặn đồng bộ chéo dự án: ticket=${params.ticketId} (${params.projectId}) vs task=${task.id} (${task.projectId})`
    );
    return { synced: false };
  }

  const plan = mapTicketStatusToTaskStatus(
    params.nextStatus,
    task.status,
    params.syncOrigin ?? "TICKET"
  );

  if (!plan.shouldSync || !plan.nextTaskStatus) {
    return { synced: false };
  }

  const now = new Date();
  await prisma.task.update({
    where: { id: task.id },
    data: {
      status: plan.nextTaskStatus,
      version: { increment: 1 },
      ...(plan.nextTaskStatus === "IN_PROGRESS" && !task.startedAt ? { startedAt: now } : {}),
      ...(plan.nextTaskStatus === "DONE"
        ? { completedAt: now, progressPercent: 100, cancelledAt: null, cancelReason: null }
        : {}),
      ...(plan.nextTaskStatus === "CANCELLED"
        ? { cancelledAt: now, cancelReason: plan.cancelReason || "Ticket bị từ chối", completedAt: null }
        : {}),
    },
  });

  const targetProjectId = task.projectId || params.projectId;
  if (targetProjectId) {
    publish(targetProjectId, {
      type: "TASK_CHANGED",
      taskId: task.id,
      ticketId: params.ticketId,
      actorId: params.actorId,
    });
  }

  return {
    synced: true,
    taskId: task.id,
    nextTaskStatus: plan.nextTaskStatus,
  };
}
