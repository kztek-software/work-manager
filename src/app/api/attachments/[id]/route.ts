import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { publish } from "@/lib/bus";
import { TASK_ACTIVITY_ACTIONS, requireProjectTaskAccess } from "@/lib/task-activity";
import { findAccessibleTicket, getTicketAccess, getTicketCapabilities } from "@/lib/ticket-access";

export const DELETE = withApiAuth<{ id: string }>(async (_req: NextRequest, { params }, user) => {
  try {
    const { id } = await params;

    const attachment = await prisma.attachment.findUnique({
      where: { id },
      include: {
        task: { select: { id: true, projectId: true } },
      },
    });

    if (!attachment) {
      return NextResponse.json({ error: "Không tìm thấy tệp đính kèm" }, { status: 404 });
    }

    // Nếu là attachment gắn với Task: bảo toàn 100% logic requireProjectTaskAccess + $transaction + ATTACHMENT_REMOVED + SSE
    if (attachment.taskId && attachment.task) {
      const access = await requireProjectTaskAccess(
        user,
        attachment.task.projectId,
        attachment.task.id,
        { requireEdit: true }
      );
      if (!access.ok) return access.response;

      await prisma.$transaction(async (tx) => {
        await tx.attachment.delete({ where: { id } });
        await tx.activity.create({
          data: {
            taskId: attachment.task!.id,
            actorId: user.id,
            action: TASK_ACTIVITY_ACTIONS.ATTACHMENT_REMOVED,
            detail: `đã xóa tệp đính kèm ${attachment.fileName}`,
          },
        });
      });

      publish(attachment.task.projectId, {
        type: "TASK_CHANGED",
        taskId: attachment.task.id,
        actorId: user.id,
      });

      return NextResponse.json({ success: true, message: "Đã xóa tệp đính kèm" });
    }

    // Tệp của ticket: kiểm tra phạm vi xem & quyền xử lý ticket
    if (attachment.ticketId) {
      const access = await getTicketAccess(user);
      const ticket = await findAccessibleTicket(access, attachment.ticketId);
      if (!ticket) {
        return NextResponse.json({ error: "Không tìm thấy tệp đính kèm" }, { status: 404 });
      }
      if (!getTicketCapabilities(access, ticket.projectId).canWrite) {
        return NextResponse.json({ error: "Bạn chỉ có quyền xem ticket này" }, { status: 403 });
      }
    } else {
      // Kiểm tra quyền xóa: ADMIN | Người tải lên (uploader) | Quản lý dự án (OWNER / MANAGER)
      let canDelete = false;

      if (user.role === "ADMIN") {
        canDelete = true;
      } else if (attachment.uploaderId && attachment.uploaderId === user.id) {
        canDelete = true;
      } else if (attachment.projectId) {
        const membership = await prisma.projectMember.findUnique({
          where: {
            projectId_userId: {
              projectId: attachment.projectId,
              userId: user.id,
            },
          },
        });
        if (membership && (membership.role === "OWNER" || membership.role === "MANAGER")) {
          canDelete = true;
        }
      }

      if (!canDelete) {
        return NextResponse.json(
          { error: "Bạn không có quyền xóa tệp đính kèm này" },
          { status: 403 }
        );
      }
    }

    await prisma.attachment.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "Đã xóa tệp đính kèm" });
  } catch (error) {
    console.error("Lỗi xóa attachment:", error);
    return NextResponse.json({ error: "Không thể xóa tệp đính kèm" }, { status: 500 });
  }
});
