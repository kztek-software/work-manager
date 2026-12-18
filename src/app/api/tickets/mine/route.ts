import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getMyTickets } from "@/lib/tickets";
import { ticketRouteError } from "@/lib/ticket-access";

// GET /api/tickets/mine -> Ticket do user đang đăng nhập gửi (mọi user, không cần quyền module ticket)
export async function GET(req: NextRequest) {
  try {
    const user = await requireUser(req);
    return NextResponse.json({ tickets: await getMyTickets(user) });
  } catch (err) {
    return ticketRouteError(err, "GET /api/tickets/mine error:", "Lỗi tải danh sách yêu cầu");
  }
}
