import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getTicketById, getTicketByTrackingCode, addTicketComment } from "@/lib/tickets";
import { withApiAuth } from "@/lib/api-guard";

const commentSchema = z.object({
  authorName: z.string().min(1).max(100).optional(),
  authorEmail: z.string().email().optional().nullable(),
  message: z.string().min(1, "Nội dung phản hồi không được để trống").max(3000),
  isStaff: z.boolean().default(true),
  isInternalOnly: z.boolean().default(false),
});

/**
 * POST /api/tickets/[ticketId]/comments — Dành riêng cho nhân sự nội bộ đã đăng nhập.
 * Khách hàng bên ngoài sử dụng POST /api/tickets/track/[code] (A-06).
 */
export const POST = withApiAuth<{ ticketId: string }>(
  async (req: NextRequest, { params }, user) => {
    try {
      if ((user.role || "").toUpperCase() === "VIEWER") {
        return NextResponse.json(
          {
            error: "Tài khoản Người xem (VIEWER) không có quyền đăng phản hồi nhân danh nhân viên hỗ trợ",
            code: "FORBIDDEN_VIEWER",
          },
          { status: 403 }
        );
      }

      const { ticketId } = await params;
      let ticket = await getTicketById(ticketId, true);
      if (!ticket) {
        ticket = await getTicketByTrackingCode(ticketId);
      }

      if (!ticket) {
        return NextResponse.json({ error: "Không tìm thấy ticket" }, { status: 404 });
      }

      if (ticket.projectId && user.role !== "ADMIN") {
        const member = await prisma.projectMember.findUnique({
          where: {
            projectId_userId: {
              projectId: ticket.projectId,
              userId: user.id,
            },
          },
          select: { role: true },
        });
        if (!member || member.role.toUpperCase() === "VIEWER") {
          return NextResponse.json(
            { error: "Bạn không có quyền phản hồi phiếu hỗ trợ của dự án này", code: "FORBIDDEN_VIEWER" },
            { status: 403 }
          );
        }
      }

      const body = await req.json().catch(() => null);
      const parsed = commentSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
          { status: 400 }
        );
      }

      const comment = await addTicketComment({
        ticketId: ticket.id,
        authorName: user.name,
        authorEmail: user.email,
        message: parsed.data.message,
        isStaff: true,
        isInternalOnly: parsed.data.isInternalOnly ?? false,
      });

      return NextResponse.json({ comment }, { status: 201 });
    } catch (error) {
      console.error("Lỗi khi thêm bình luận ticket:", error);
      return NextResponse.json(
        { error: "Không thể thêm phản hồi vào lúc này" },
        { status: 500 }
      );
    }
  }
);
