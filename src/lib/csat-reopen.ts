import { verifyMagicTrackingToken } from "@/lib/acceptance-pdf";

export interface CsatReopenDecision {
  shouldAutoReopen: boolean;
  nextTicketStatus?: "OPEN";
  nextTicketPriority?: "URGENT";
  nextTaskStatus?: "TODO";
  nextTaskPriority?: "URGENT";
}

export class CsatError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "CsatError";
    this.status = status;
    this.code = code;
  }
}

/**
 * Quy tắc BR-15: Khách chấm CSAT <= 2 sao tự động mở lại (REOPEN) cả CustomerTicket lẫn Task ở mức URGENT.
 */
export function evaluateCsatReopenDecision(rating: number): CsatReopenDecision {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new CsatError(400, "INVALID_CSAT_RATING", "Điểm đánh giá CSAT phải là số nguyên từ 1 đến 5 sao");
  }

  if (rating <= 2) {
    return {
      shouldAutoReopen: true,
      nextTicketStatus: "OPEN",
      nextTicketPriority: "URGENT",
      nextTaskStatus: "TODO",
      nextTaskPriority: "URGENT",
    };
  }

  return { shouldAutoReopen: false };
}

export interface SubmitCsatParams {
  trackingCode: string;
  rating: number;
  comment?: string | null;
  customerName?: string | null;
  magicToken?: string | null;
}

export interface SubmitCsatResult {
  reviewId: string;
  ticketId: string;
  trackingCode: string;
  rating: number;
  autoReopened: boolean;
  reopenedTaskId: string | null;
  ticketStatus: string;
  ticketPriority: string;
  elapsedMs: number;
}

/**
 * Lưu đánh giá CSAT 1–5 sao và thực thi tự động mở lại REOPEN mức URGENT (< 2s) khi rating <= 2 (BR-15).
 */
export async function submitTicketCsatReview(
  params: SubmitCsatParams
): Promise<SubmitCsatResult> {
  const startedAt = Date.now();
  const decision = evaluateCsatReopenDecision(params.rating);

  const [{ prisma }, { publish }] = await Promise.all([
    import("@/lib/prisma"),
    import("@/lib/bus"),
  ]);

  const normalizedCode = params.trackingCode.trim().toUpperCase();
  const ticket = await prisma.customerTicket.findUnique({
    where: { trackingCode: normalizedCode },
    include: {
      csatReview: true,
      convertedTask: {
        select: { id: true, projectId: true, creatorId: true, status: true, priority: true },
      },
    },
  });

  if (!ticket) {
    throw new CsatError(404, "TICKET_NOT_FOUND", "Không tìm thấy phiếu hỗ trợ tương ứng");
  }

  // Nếu phiếu đã cấp magicTokenHash và người gửi truyền token thì bắt buộc khớp bằng timingSafeEqual
  if (ticket.magicTokenHash && params.magicToken !== undefined && params.magicToken !== null) {
    const valid = verifyMagicTrackingToken(params.magicToken, ticket.magicTokenHash);
    if (!valid) {
      throw new CsatError(403, "INVALID_MAGIC_TOKEN", "Mã xác thực liên kết khảo sát không hợp lệ");
    }
  }

  if (ticket.csatReview) {
    throw new CsatError(409, "CSAT_ALREADY_SUBMITTED", "Phiếu hỗ trợ này đã được gửi đánh giá CSAT trước đó");
  }

  const trimmedComment = params.comment?.trim() || null;
  const reviewerName = params.customerName?.trim() || ticket.customerName;

  const txResult = await prisma.$transaction(async (tx) => {
    const review = await tx.ticketCsatReview.create({
      data: {
        ticketId: ticket.id,
        rating: params.rating,
        comment: trimmedComment,
        customerName: reviewerName,
        autoReopened: decision.shouldAutoReopen,
      },
    });

    const updatedTicket = await tx.customerTicket.update({
      where: { id: ticket.id },
      data: {
        csatRating: params.rating,
        csatComment: trimmedComment,
        ...(decision.shouldAutoReopen
          ? {
              status: "OPEN",
              priority: "URGENT",
              resolvedAt: null,
            }
          : {}),
      },
    });

    let reopenedTaskId: string | null = null;

    if (decision.shouldAutoReopen) {
      await tx.ticketComment.create({
        data: {
          ticketId: ticket.id,
          authorName: "Hệ thống CSAT KZTEK",
          isStaff: true,
          isInternalOnly: true,
          message: `[Tự động mở lại — BR-15] Khách hàng đánh giá ${params.rating}/5 sao${trimmedComment ? `: "${trimmedComment}"` : ""}. Phiếu và công việc kỹ thuật liên kết đã tự động mở lại ở mức KHẨN CẤP (URGENT).`,
        },
      });

      if (ticket.convertedTask) {
        reopenedTaskId = ticket.convertedTask.id;
        await tx.task.update({
          where: { id: ticket.convertedTask.id },
          data: {
            status: "TODO",
            priority: "URGENT",
            completedAt: null,
          },
        });

        await tx.activity.create({
          data: {
            taskId: ticket.convertedTask.id,
            actorId: ticket.convertedTask.creatorId,
            action: "STATUS_CHANGED",
            detail: `[CSAT ${params.rating}/5 sao — BR-15] Tự động mở lại công việc từ ${ticket.convertedTask.status} → TODO (mức URGENT) do khách hàng chưa hài lòng trên phiếu ${ticket.trackingCode}.`,
          },
        });
      }
    }

    return { review, updatedTicket, reopenedTaskId };
  });

  // Phát sự kiện SSE tức thì (< 2s)
  if (ticket.projectId) {
    publish(ticket.projectId, {
      type: "TICKET_UPDATED",
      ticketId: ticket.id,
    });

    if (txResult.reopenedTaskId) {
      publish(ticket.projectId, {
        type: "TASK_CHANGED",
        taskId: txResult.reopenedTaskId,
      });
    }
  }

  return {
    reviewId: txResult.review.id,
    ticketId: ticket.id,
    trackingCode: ticket.trackingCode,
    rating: params.rating,
    autoReopened: decision.shouldAutoReopen,
    reopenedTaskId: txResult.reopenedTaskId,
    ticketStatus: txResult.updatedTicket.status,
    ticketPriority: txResult.updatedTicket.priority,
    elapsedMs: Date.now() - startedAt,
  };
}

/**
 * Tự động đóng (`CLOSED`) các phiếu `RESOLVED` đã quá 72 giờ mà khách hàng không phản hồi / không đánh giá.
 */
export async function autoCloseResolvedTicketsAfterHours(
  now = new Date(),
  hoursThreshold = 72
): Promise<{ closedCount: number; ticketIds: string[] }> {
  const { prisma } = await import("@/lib/prisma");
  const cutoff = new Date(now.getTime() - hoursThreshold * 60 * 60 * 1000);

  const candidates = await prisma.customerTicket.findMany({
    where: {
      status: "RESOLVED",
      resolvedAt: { lte: cutoff },
      csatReview: null,
    },
    select: { id: true },
  });

  if (candidates.length === 0) {
    return { closedCount: 0, ticketIds: [] };
  }

  const ids = candidates.map((c) => c.id);
  await prisma.customerTicket.updateMany({
    where: { id: { in: ids } },
    data: { status: "CLOSED" },
  });

  return { closedCount: ids.length, ticketIds: ids };
}
