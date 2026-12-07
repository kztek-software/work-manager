import { NextRequest, NextResponse } from "next/server";
import { CsatSubmitRequestSchema } from "@/contracts/wave2-plan07-08";
import { CsatError, submitTicketCsatReview } from "@/lib/csat-reopen";
import { checkRateLimit, createRateLimitResponse, getClientIp } from "@/lib/rate-limit";

const TRACKING_CODE_REGEX = /^(TK-\d{8}-[A-Z0-9]{4,10}|[A-Z0-9]{8})$/;

/**
 * POST /api/tickets/track/[code]/csat (Public Allowlist #10)
 * Khách hàng chấm CSAT 1–5 sao (<= 2 sao tự REOPEN cả Ticket & Task mức URGENT < 2s — BR-15).
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const clientIp = getClientIp(req);
    const rl = checkRateLimit(`ticket_csat:${clientIp}`, {
      maxRequests: 10,
      windowMs: 60 * 1000,
    });
    if (!rl.success) {
      return createRateLimitResponse(
        "Bạn đã gửi quá nhiều đánh giá liên tiếp. Vui lòng thử lại sau 1 phút.",
        rl
      );
    }

    const { code } = await params;
    const normalizedCode = decodeURIComponent(code || "").trim().toUpperCase();
    if (!TRACKING_CODE_REGEX.test(normalizedCode)) {
      return NextResponse.json(
        { error: "Mã tra cứu phiếu không hợp lệ", code: "INVALID_TRACKING_CODE" },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = CsatSubmitRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu đánh giá CSAT không hợp lệ", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const headerToken = req.headers.get("x-magic-token") ?? req.nextUrl.searchParams.get("token");
    const magicToken = parsed.data.magicToken ?? headerToken ?? undefined;

    const result = await submitTicketCsatReview({
      trackingCode: normalizedCode,
      rating: parsed.data.rating,
      comment: parsed.data.comment ?? null,
      customerName: parsed.data.customerName ?? null,
      magicToken,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof CsatError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    console.error("POST /api/tickets/track/[code]/csat error:", err);
    return NextResponse.json({ error: "Lỗi máy chủ khi lưu đánh giá CSAT" }, { status: 500 });
  }
}
