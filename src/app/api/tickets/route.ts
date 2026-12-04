import { NextRequest, NextResponse } from "next/server";
import { getTicketsByProject, createTicket } from "@/lib/tickets";
import { withApiAuth } from "@/lib/api-guard";
import { checkRateLimit, createRateLimitResponse, getClientIp } from "@/lib/rate-limit";

export const GET = withApiAuth(async (req: NextRequest, _ctx, user) => {
  try {
    const { searchParams } = new URL(req.url);

    const projectId = searchParams.get("projectId") || "ALL";
    const status = searchParams.get("status") || "ALL";
    const priority = searchParams.get("priority") || "ALL";
    const type = searchParams.get("type") || "ALL";
    const search = searchParams.get("search") || undefined;
    const unassignedOnly = searchParams.get("unassignedOnly") === "true";

    const result = await getTicketsByProject(projectId, {
      status,
      priority,
      type,
      search,
      unassignedOnly,
    });

    const isViewer = (user.role || "").toUpperCase() === "VIEWER";
    if (isViewer) {
      return NextResponse.json({
        ...result,
        tickets: result.tickets.map((t) => ({
          ...t,
          internalNotes: undefined,
          comments: (t.comments || []).filter((c) => !c.isInternalOnly),
        })),
      });
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("GET /api/tickets error:", err);
    return NextResponse.json({ error: "Lỗi tải danh sách tickets" }, { status: 500 });
  }
});

export const POST = withApiAuth(async (req: NextRequest, _ctx, user) => {
  try {
    if ((user.role || "").toUpperCase() === "VIEWER") {
      return NextResponse.json(
        { error: "Tài khoản Người xem (VIEWER) không có quyền tạo Ticket nội bộ", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      );
    }

    const clientIp = getClientIp(req);
    const rl = checkRateLimit(`ticket_create:${clientIp}`, {
      maxRequests: 5,
      windowMs: 60 * 1000,
    });
    if (!rl.success) {
      return createRateLimitResponse(
        "Bạn đã tạo quá nhiều tickets trong thời gian ngắn. Vui lòng thử lại sau 1 phút.",
        rl
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || !body.title || !body.customerName || !body.customerEmail) {
      return NextResponse.json(
        { error: "Tiêu đề, tên khách hàng và email là bắt buộc" },
        { status: 400 }
      );
    }

    const ticket = await createTicket(body);
    return NextResponse.json({ ticket }, { status: 201 });
  } catch (err) {
    console.error("POST /api/tickets error:", err);
    return NextResponse.json({ error: "Lỗi tạo ticket" }, { status: 500 });
  }
});
