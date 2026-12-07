import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { getTicketById, updateTicket, addTicketComment } from "@/lib/tickets";
import { syncTaskFromTicketChange } from "@/lib/ticket-task-sync";

export const GET = withApiAuth<{ projectId: string; ticketId: string }>(
  async (_req: NextRequest, { params }, user) => {
    try {
      const { projectId, ticketId } = await params;

      const member = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId, userId: user.id } },
      });
      if (!member && user.role !== "ADMIN") {
        return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
      }

      const isViewer =
        (user.role || "").toUpperCase() === "VIEWER" ||
        (member?.role || "").toUpperCase() === "VIEWER";

      const ticket = await getTicketById(ticketId, !isViewer);
      if (!ticket || ticket.projectId !== projectId) {
        return NextResponse.json({ error: "Không tìm thấy ticket" }, { status: 404 });
      }

      return NextResponse.json({ ticket });
    } catch (error) {
      console.error("Lỗi khi lấy chi tiết ticket:", error);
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

export const PATCH = withApiAuth<{ projectId: string; ticketId: string }>(
  async (req: NextRequest, { params }, user) => {
    try {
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

      const { projectId, ticketId } = await params;

      const member = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId, userId: user.id } },
      });
      if (!member && user.role !== "ADMIN") {
        return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
      }
      if (member && member.role.toUpperCase() === "VIEWER" && user.role !== "ADMIN") {
        return NextResponse.json(
          {
            error:
              "Tài khoản Người xem (VIEWER) không có quyền cập nhật phiếu hỗ trợ hoặc ghi chú nội bộ",
            code: "FORBIDDEN_VIEWER",
          },
          { status: 403 }
        );
      }

      const existing = await getTicketById(ticketId, true);
      if (!existing || existing.projectId !== projectId) {
        return NextResponse.json({ error: "Không tìm thấy ticket" }, { status: 404 });
      }

      const body = await req.json().catch(() => null);
      const parsed = updateTicketSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
          { status: 400 }
        );
      }

      const d = parsed.data;

      await updateTicket(ticketId, {
        status: d.status,
        priority: d.priority,
        type: d.type,
        internalNotes: d.internalNotes,
        resolutionNotes: d.resolutionNotes,
      });

      if (d.status && existing.convertedTaskId) {
        await syncTaskFromTicketChange({
          ticketId,
          convertedTaskId: existing.convertedTaskId,
          projectId,
          nextStatus: d.status,
          actorId: user.id,
          syncOrigin: "TICKET",
        }).catch((err) => {
          console.error("[ticket-task-sync] Lỗi đồng bộ Ticket -> Task:", err);
        });
      }

      if (d.newComment && d.newComment.message.trim()) {
        await addTicketComment({
          ticketId,
          authorName: user.name,
          authorEmail: user.email,
          isStaff: true,
          isInternalOnly: d.newComment.isInternalOnly,
          message: d.newComment.message,
        });
      }

      const result = await getTicketById(ticketId, true);
      return NextResponse.json({ ticket: result });
    } catch (error) {
      console.error("Lỗi khi cập nhật ticket:", error);
      return NextResponse.json({ error: "Lỗi máy chủ" }, { status: 500 });
    }
  }
);
