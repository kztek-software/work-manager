import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getTicketByTrackingCode, addTicketComment } from "@/lib/tickets";
import { checkRateLimit, createRateLimitResponse, getClientIp } from "@/lib/rate-limit";

const TRACKING_CODE_REGEX = /^(TK-\d{8}-[A-Z0-9]{4,10}|[A-Z0-9]{8})$/;

const publicReplySchema = z.object({
  authorName: z.string().trim().min(1, "Vui lòng nhập họ tên của bạn").max(100),
  authorEmail: z.string().trim().email("Email không hợp lệ").max(150).optional().nullable(),
  message: z.string().trim().min(1, "Nội dung phản hồi không được để trống").max(3000),
});

function sanitizePublicTicketPayload(ticket: Awaited<ReturnType<typeof getTicketByTrackingCode>>) {
  if (!ticket) return null;

  const publicComments = (ticket.comments || [])
    .filter((c) => !c.isInternalOnly)
    .map((c) => ({
      id: c.id,
      ticketId: c.ticketId,
      authorName: c.authorName,
      // Ẩn email nội bộ của kỹ sư KZTEK khi trả ra cổng tra cứu công khai (BR-16)
      authorEmail: c.isStaff ? null : c.authorEmail,
      isStaff: Boolean(c.isStaff),
      isInternalOnly: false,
      message: c.message,
      createdAt: c.createdAt,
    }));

  return {
    id: ticket.id,
    trackingCode: ticket.trackingCode,
    projectId: ticket.projectId,
    project: ticket.project ? { id: ticket.project.id, name: ticket.project.name, key: ticket.project.key } : null,
    title: ticket.title,
    description: ticket.description,
    type: ticket.type,
    status: ticket.status,
    priority: ticket.priority,
    customerName: ticket.customerName,
    customerEmail: ticket.customerEmail,
    customerPhone: ticket.customerPhone,
    customerCompany: ticket.customerCompany,
    environment: ticket.environment,
    resolutionNotes: ticket.resolutionNotes,
    resolvedAt: ticket.resolvedAt,
    slaFirstResponseDueAt: ticket.slaFirstResponseDueAt ?? null,
    slaResolutionDueAt: ticket.slaResolutionDueAt ?? null,
    slaFirstRespondedAt: ticket.slaFirstRespondedAt ?? null,
    slaPausedAt: ticket.slaPausedAt ?? null,
    slaAccumulatedPauseSec: ticket.slaAccumulatedPauseSec ?? 0,
    acceptancePdfUrl: ticket.acceptancePdfUrl ?? null,
    acceptanceSignedAt: ticket.acceptanceSignedAt ?? null,
    csatRating: ticket.csatRating ?? null,
    csatComment: ticket.csatComment ?? null,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
    attachments: ticket.attachments || [],
    comments: publicComments,
    _count: { comments: publicComments.length },
  };
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const clientIp = getClientIp(req);
    const rl = checkRateLimit(`ticket_track_get:${clientIp}`, {
      maxRequests: 30,
      windowMs: 60 * 1000,
    });
    if (!rl.success) {
      return createRateLimitResponse(
        "Quá nhiều lượt tra cứu liên tiếp. Vui lòng thử lại sau ít phút.",
        rl
      );
    }

    const { code } = await params;
    const normalizedCode = decodeURIComponent(code || "").trim().toUpperCase();

    if (!TRACKING_CODE_REGEX.test(normalizedCode)) {
      return NextResponse.json(
        { error: "Định dạng mã tra cứu không hợp lệ (VD: TK-20261204-ABCD)", code: "INVALID_TRACKING_CODE" },
        { status: 400 }
      );
    }

    const ticket = await getTicketByTrackingCode(normalizedCode);
    if (!ticket) {
      return NextResponse.json(
        { error: "Không tìm thấy phiếu hỗ trợ tương ứng với mã tra cứu này" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ticket: sanitizePublicTicketPayload(ticket),
    });
  } catch (err) {
    console.error("GET /api/tickets/track/[code] error:", err);
    return NextResponse.json({ error: "Lỗi máy chủ khi tra cứu phiếu hỗ trợ" }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const clientIp = getClientIp(req);
    const rl = checkRateLimit(`ticket_track_post:${clientIp}`, {
      maxRequests: 5,
      windowMs: 60 * 1000,
    });
    if (!rl.success) {
      return createRateLimitResponse(
        "Bạn đã gửi quá nhiều phản hồi liên tiếp. Vui lòng thử lại sau 1 phút.",
        rl
      );
    }

    const { code } = await params;
    const normalizedCode = decodeURIComponent(code || "").trim().toUpperCase();

    if (!TRACKING_CODE_REGEX.test(normalizedCode)) {
      return NextResponse.json(
        { error: "Định dạng mã tra cứu không hợp lệ", code: "INVALID_TRACKING_CODE" },
        { status: 400 }
      );
    }

    const ticket = await getTicketByTrackingCode(normalizedCode);
    if (!ticket) {
      return NextResponse.json(
        { error: "Không tìm thấy phiếu hỗ trợ tương ứng với mã tra cứu này" },
        { status: 404 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = publicReplySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu phản hồi không hợp lệ" },
        { status: 400 }
      );
    }

    // Ép cứng isStaff: false và isInternalOnly: false trên cổng khách hàng công khai
    const comment = await addTicketComment({
      ticketId: ticket.id,
      authorName: parsed.data.authorName,
      authorEmail: parsed.data.authorEmail || ticket.customerEmail || null,
      message: parsed.data.message,
      isStaff: false,
      isInternalOnly: false,
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch (err) {
    console.error("POST /api/tickets/track/[code] error:", err);
    return NextResponse.json(
      { error: "Không thể gửi phản hồi vào lúc này" },
      { status: 500 }
    );
  }
}
