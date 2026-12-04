import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { dispatchTicketToProject } from "@/lib/tickets";
import { sendNotification } from "@/lib/notifications";
import { publish } from "@/lib/bus";

const dispatchSchema = z
  .object({
    targetProjectId: z.string().optional(),
    projectId: z.string().optional(),
    notes: z.string().optional(),
  })
  .refine((data) => Boolean(data.targetProjectId || data.projectId), {
    message: "Vui lòng chọn dự án đích",
    path: ["targetProjectId"],
  });

export const PATCH = withApiAuth<{ ticketId: string }>(
  async (req: NextRequest, { params }, user) => {
    try {
      if ((user.role || "").toUpperCase() === "VIEWER") {
        return NextResponse.json(
          { error: "Tài khoản Người xem (VIEWER) không có quyền điều phối phiếu khách hàng", code: "FORBIDDEN_VIEWER" },
          { status: 403 }
        );
      }

      const { ticketId } = await params;
      const body = await req.json().catch(() => null);
      const parsed = dispatchSchema.safeParse(body);

      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
          { status: 400 }
        );
      }

      const targetProjectId = (parsed.data.targetProjectId || parsed.data.projectId)!;

      const targetProject = await prisma.project.findUnique({
        where: { id: targetProjectId },
        include: {
          members: {
            include: {
              user: { select: { id: true, name: true, email: true, role: true } },
            },
          },
        },
      });

      if (!targetProject) {
        return NextResponse.json({ error: "Không tìm thấy dự án đích" }, { status: 404 });
      }

      const isSystemAdmin = (user.role || "").toUpperCase() === "ADMIN";
      const memberInTarget = targetProject.members.find((m) => m.userId === user.id);
      const canDispatch =
        isSystemAdmin ||
        targetProject.ownerId === user.id ||
        (memberInTarget &&
          (memberInTarget.role.toUpperCase() === "OWNER" ||
            memberInTarget.role.toUpperCase() === "MANAGER"));

      if (!canDispatch) {
        return NextResponse.json(
          { error: "Chỉ Quản trị viên hoặc Quản lý dự án đích (OWNER/MANAGER) mới có quyền điều phối ticket" },
          { status: 403 }
        );
      }

      const updatedTicket = await dispatchTicketToProject({
        ticketId,
        targetProjectId,
        adminUser: { id: user.id, name: user.name },
      });

      if (!updatedTicket) {
        return NextResponse.json({ error: "Không tìm thấy ticket để điều phối" }, { status: 404 });
      }

      for (const member of targetProject.members) {
        if (member.userId === user.id) continue;
        await sendNotification({
          userId: member.userId,
          type: "TICKET_CREATED",
          title: `🎫 Ticket mới được điều phối: ${updatedTicket.title}`,
          message: `${user.name} đã điều phối ticket "${updatedTicket.trackingCode}" từ khách hàng ${updatedTicket.customerName} tới dự án ${targetProject.name}.`,
          link: `/projects/${targetProject.id}/tickets?ticketId=${updatedTicket.id}`,
        }).catch((e) => console.error("Lỗi gửi thông báo điều phối:", e));
      }

      publish(targetProject.id, {
        type: "TICKET_UPDATED",
        ticketId: updatedTicket.id,
        actorId: user.id,
      });

      return NextResponse.json({
        success: true,
        ticket: updatedTicket,
        message: `Đã điều phối thành công ticket tới dự án ${targetProject.name}`,
      });
    } catch (error) {
      console.error("Lỗi khi điều phối ticket:", error);
      return NextResponse.json({ error: "Lỗi hệ thống khi điều phối ticket" }, { status: 500 });
    }
  }
);
