import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { publish } from "@/lib/bus";
import {
  TASK_ACTIVITY_ACTIONS,
  buildAttachmentAddedDetail,
  requireProjectTaskAccess,
} from "@/lib/task-activity";

const SAFE_INTERNAL_UPLOAD_URL = /^\/uploads\/[a-zA-Z0-9/_.-]+$/;

const createAttachmentSchema = z.object({
  projectId: z.string().optional().nullable(),
  taskId: z.string().optional().nullable(),
  ticketId: z.string().optional().nullable(),
  fileName: z.string().trim().min(1).max(255),
  fileUrl: z
    .string()
    .min(1)
    .refine((u) => SAFE_INTERNAL_UPLOAD_URL.test(u) && !u.includes(".."), {
      message: "Đường dẫn tệp đính kèm không hợp lệ (chỉ chấp nhận /uploads/...)",
    }),
  fileType: z.enum(["image", "video", "document", "other"]).default("other"),
  fileSize: z.number().optional().nullable(),
  mimeType: z.string().optional().nullable(),
});

export const POST = withApiAuth(async (req: NextRequest, _ctx, user) => {
  try {
    const body = await req.json().catch(() => null);
    const parsed = createAttachmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { projectId, taskId, ticketId, fileName, fileUrl, fileType, fileSize, mimeType } =
      parsed.data;

    if (!projectId && !taskId && !ticketId) {
      return NextResponse.json(
        { error: "Phải chỉ định projectId, taskId hoặc ticketId" },
        { status: 400 }
      );
    }

    const userRoleUpper = (user.role || "MEMBER").toUpperCase();
    const isGlobalAdmin = userRoleUpper === "ADMIN";

    // Nhánh 1: Đính kèm vào Task (bảo toàn 100% logic $transaction + Activity + publish SSE)
    if (taskId) {
      const task = await prisma.task.findUnique({
        where: { id: taskId },
        select: { id: true, projectId: true },
      });
      if (!task) {
        return NextResponse.json({ error: "Không tìm thấy task" }, { status: 404 });
      }

      const targetProjectId = projectId || task.projectId;
      const access = await requireProjectTaskAccess(user, targetProjectId, taskId, {
        requireEdit: true,
      });
      if (!access.ok) return access.response;

      const attachment = await prisma.$transaction(async (tx) => {
        const created = await tx.attachment.create({
          data: {
            projectId: targetProjectId,
            taskId,
            ticketId: ticketId || null,
            uploaderId: user.id,
            fileName,
            fileUrl,
            fileType,
            fileSize: fileSize || null,
            mimeType: mimeType || null,
          },
          include: {
            uploader: {
              select: { id: true, name: true, avatarColor: true, title: true },
            },
          },
        });

        await tx.activity.create({
          data: {
            taskId,
            actorId: user.id,
            action: TASK_ACTIVITY_ACTIONS.ATTACHMENT_ADDED,
            detail: buildAttachmentAddedDetail([fileName]),
          },
        });

        return created;
      });

      publish(task.projectId, { type: "TASK_CHANGED", taskId, actorId: user.id });

      return NextResponse.json({ attachment }, { status: 201 });
    }

    // Nhánh 2: Đính kèm vào Ticket (cấm VIEWER; nếu gắn dự án thì phải là thành viên có quyền sửa)
    if (ticketId) {
      if (userRoleUpper === "VIEWER") {
        return NextResponse.json(
          { error: "Tài khoản Người xem (VIEWER) không có quyền đính kèm tệp vào Ticket", code: "FORBIDDEN_VIEWER" },
          { status: 403 }
        );
      }

      const ticket = await prisma.customerTicket.findUnique({
        where: { id: ticketId },
        select: { id: true, projectId: true },
      });
      if (!ticket) {
        return NextResponse.json({ error: "Không tìm thấy phiếu hỗ trợ" }, { status: 404 });
      }

      const effectiveTicketProjectId = ticket.projectId || projectId || null;
      if (effectiveTicketProjectId && !isGlobalAdmin) {
        const member = await prisma.projectMember.findUnique({
          where: {
            projectId_userId: {
              projectId: effectiveTicketProjectId,
              userId: user.id,
            },
          },
          select: { role: true },
        });

        if (!member || member.role.toUpperCase() === "VIEWER") {
          return NextResponse.json(
            { error: "Bạn không có quyền đính kèm tệp vào phiếu hỗ trợ của dự án này", code: "FORBIDDEN" },
            { status: 403 }
          );
        }
      }

      const attachment = await prisma.attachment.create({
        data: {
          projectId: effectiveTicketProjectId,
          taskId: null,
          ticketId,
          uploaderId: user.id,
          fileName,
          fileUrl,
          fileType,
          fileSize: fileSize || null,
          mimeType: mimeType || null,
        },
        include: {
          uploader: {
            select: { id: true, name: true, avatarColor: true, title: true },
          },
        },
      });

      return NextResponse.json({ attachment }, { status: 201 });
    }

    // Nhánh 3: Đính kèm vào Project (projectId có giá trị, không có taskId/ticketId)
    if (projectId) {
      if (userRoleUpper === "VIEWER") {
        return NextResponse.json(
          { error: "Tài khoản Người xem (VIEWER) không có quyền tải tài liệu dự án", code: "FORBIDDEN_VIEWER" },
          { status: 403 }
        );
      }

      const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: { id: true, ownerId: true },
      });
      if (!project) {
        return NextResponse.json({ error: "Không tìm thấy dự án" }, { status: 404 });
      }

      if (!isGlobalAdmin && project.ownerId !== user.id) {
        const member = await prisma.projectMember.findUnique({
          where: {
            projectId_userId: {
              projectId,
              userId: user.id,
            },
          },
          select: { role: true },
        });
        if (!member || member.role.toUpperCase() === "VIEWER") {
          return NextResponse.json(
            { error: "Bạn không có quyền đính kèm tài liệu vào dự án này", code: "FORBIDDEN" },
            { status: 403 }
          );
        }
      }

      const attachment = await prisma.attachment.create({
        data: {
          projectId,
          taskId: null,
          ticketId: null,
          uploaderId: user.id,
          fileName,
          fileUrl,
          fileType,
          fileSize: fileSize || null,
          mimeType: mimeType || null,
        },
        include: {
          uploader: {
            select: { id: true, name: true, avatarColor: true, title: true },
          },
        },
      });

      return NextResponse.json({ attachment }, { status: 201 });
    }

    return NextResponse.json({ error: "Yêu cầu không hợp lệ" }, { status: 400 });
  } catch (error) {
    console.error("Lỗi tạo attachment:", error);
    return NextResponse.json({ error: "Lỗi kết nối cơ sở dữ liệu" }, { status: 500 });
  }
});
