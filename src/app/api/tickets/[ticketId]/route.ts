import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getTicketById,
  getTicketByTrackingCode,
  updateTicket,
  addTicketComment,
} from "@/lib/tickets";
import { withApiAuth } from "@/lib/api-guard";
import { prisma } from "@/lib/prisma";
import { syncTaskFromTicketChange } from "@/lib/ticket-task-sync";

/**
 * GET & PATCH /api/tickets/[ticketId] — Endpoint NỘI BỘ dành cho nhân sự đã đăng nhập.
 * Luồng khách hàng công khai đã được tách sang /api/tickets/track/[code] (BR-16).
 */
export const GET = withApiAuth<{ ticketId: string }>(
  async (_req: NextRequest, { params }, user) => {
    try {
      const { ticketId } = await params;
      const isViewer = (user.role || "").toUpperCase() === "VIEWER";

      let ticket = await getTicketById(ticketId, !isViewer);
      if (!ticket) {
        ticket = await getTicketByTrackingCode(ticketId);
      }
      if (!ticket) {
        return NextResponse.json({ error: "Không tìm thấy ticket" }, { status: 404 });
      }

      let projectMemberRole: string | null = null;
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
        if (!member) {
          return NextResponse.json(
            { error: "Bạn không có quyền xem ticket thuộc dự án này" },
            { status: 403 }
          );
        }
        projectMemberRole = member.role;
      }

      const hideInternal =
        isViewer || (projectMemberRole !== null && projectMemberRole.toUpperCase() === "VIEWER");

      const safeTicket = hideInternal
        ? {
            ...ticket,
            internalNotes: undefined,
            comments: (ticket.comments || []).filter((c) => !c.isInternalOnly),
          }
        : ticket;

      let project = null;
      if (ticket.projectId) {
        project = await prisma.project.findUnique({
          where: { id: ticket.projectId },
          select: { id: true, name: true, key: true },
        });
      }

      return NextResponse.json({
        ticket: {
          ...safeTicket,
          project,
        },
      });
    } catch (error) {
      console.error("Lỗi khi tải ticket:", error);
      return NextResponse.json({ error: "Lỗi máy chủ" }, { status: 500 });
    }
  }
);

const updateTicketSchema = z.object({
  status: z
    .enum(["OPEN", "TRIAGED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REJECTED"])
    .optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  type: z.enum(["BUG", "SUPPORT", "INQUIRY", "FEATURE_REQ"]).optional(),
  internalNotes: z.string().nullable().optional(),
  resolutionNotes: z.string().nullable().optional(),
  newComment: z
    .object({
      message: z.string().min(1),
      isInternalOnly: z.boolean().default(false),
    })
    .optional(),
});

export const PATCH = withApiAuth<{ ticketId: string }>(
  async (req: NextRequest, { params }, user) => {
    try {
      // Chặn cứng tài khoản VIEWER cập nhật trạng thái/ghi chú Ticket (TDD Mục 3.2.2)
      if ((user.role || "").toUpperCase() === "VIEWER") {
        return NextResponse.json(
          {
            error:
              "Tài khoản Người xem (VIEWER) không có quyền cập nhật phiếu hỗ trợ hoặc ghi chú nội bộ",
            code: "FORBIDDEN_VIEWER",
          },
          { status: 403 }
        );
      }

      const { ticketId } = await params;

      const currentTicket = await prisma.customerTicket.findUnique({
        where: { id: ticketId },
        select: { id: true, projectId: true },
      });
      if (!currentTicket) {
        return NextResponse.json({ error: "Không tìm thấy ticket" }, { status: 404 });
      }

      if (currentTicket.projectId && user.role !== "ADMIN") {
        const member = await prisma.projectMember.findUnique({
          where: {
            projectId_userId: {
              projectId: currentTicket.projectId,
              userId: user.id,
            },
          },
          select: { role: true },
        });
        if (!member || member.role.toUpperCase() === "VIEWER") {
          return NextResponse.json(
            {
              error:
                "Tài khoản Người xem (VIEWER) hoặc người ngoài dự án không có quyền cập nhật phiếu hỗ trợ",
              code: "FORBIDDEN_VIEWER",
            },
            { status: 403 }
          );
        }
      }

      const body = await req.json().catch(() => null);
      const parsed = updateTicketSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
          { status: 400 }
        );
      }

      const { newComment, ...ticketUpdates } = parsed.data;

      let updatedTicket = null;
      if (Object.keys(ticketUpdates).length > 0) {
        updatedTicket = await updateTicket(ticketId, ticketUpdates);
        if (ticketUpdates.status && updatedTicket?.convertedTaskId) {
          await syncTaskFromTicketChange({
            ticketId,
            convertedTaskId: updatedTicket.convertedTaskId,
            projectId: updatedTicket.projectId,
            nextStatus: ticketUpdates.status,
            actorId: user.id,
            syncOrigin: "TICKET",
          }).catch((err) => {
            console.error("[ticket-task-sync] Lỗi đồng bộ Ticket -> Task:", err);
          });
        }
      }

      if (newComment) {
        await addTicketComment({
          ticketId,
          authorName: user.name,
          authorEmail: user.email,
          isStaff: true,
          isInternalOnly: newComment.isInternalOnly,
          message: newComment.message,
        });
        updatedTicket = await getTicketById(ticketId, true);
      }

      return NextResponse.json({ success: true, ticket: updatedTicket });
    } catch (error) {
      console.error("Lỗi cập nhật ticket:", error);
      return NextResponse.json({ error: "Lỗi máy chủ" }, { status: 500 });
    }
  }
);
