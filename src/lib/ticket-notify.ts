import { prisma } from "@/lib/prisma";
import { getAppBaseUrl } from "@/lib/system-config";
import { sendNotification } from "@/lib/notifications";
import { notifyUserViaMesstie, sendMesstieToTicketRequester } from "@/lib/messtie/notify";
import { getUserNotificationPreference, isChannelEnabledForEvent } from "@/lib/notification-preferences";
import {
  getTicketTypeMeta,
  htmlToPlainText,
  isTicketFinal,
  ticketStatusLabelFor,
} from "@/lib/ticket-status";

// ---------------------------------------------------------------------------
// Báo khi ticket được tiếp nhận hoặc đổi trạng thái, qua Zalo 1-1 (KZ-Messtie):
// 1. NGƯỜI TẠO trong hệ thống (createdById): Zalo theo hồ sơ user + thông báo in-app ("Yêu cầu của tôi").
//    Bỏ qua nếu chính người tạo thao tác. Zalo tôn trọng tùy chọn kênh cá nhân.
// 2. NGƯỜI YÊU CẦU ngoài hệ thống (khách gửi qua portal / được ghi nhận hộ): Zalo theo SĐT trên ticket
//    (form ghi rõ SĐT dùng để nhận thông báo qua Zalo). Bỏ qua khi người yêu cầu chính là người tạo.
// Cả hai cần KZ-Messtie đã bật + công tắc "Đổi trạng thái" (Cài đặt).
// Gọi SAU khi transaction commit; không throw, không chặn request.
// ---------------------------------------------------------------------------

const MAX_RESULT_CHARS = 500;

export function notifyTicketCreatorStatusChange(params: {
  ticketId: string;
  // Trạng thái trước thao tác (đọc trước transaction)
  fromStatus: string;
  actor: { id: string; name: string };
}): void {
  void (async () => {
    try {
      const t = await prisma.customerTicket.findUnique({
        where: { id: params.ticketId },
        select: {
          trackingCode: true,
          title: true,
          type: true,
          status: true,
          closeReason: true,
          resolutionNotes: true,
          customerEmail: true,
          customerPhone: true,
          createdBy: { select: { id: true, email: true, isActive: true, phone: true, messtieThreadId: true } },
        },
      });
      if (!t || t.status === params.fromStatus) return;
      const creator = t.createdBy;
      // Người yêu cầu chính là người tạo (tự gửi) -> chỉ báo qua tài khoản, không gửi lần 2 theo SĐT ticket
      const requesterIsCreator =
        Boolean(creator) && t.customerEmail.trim().toLowerCase() === creator!.email.trim().toLowerCase();

      const typeMeta = getTicketTypeMeta(t.type);
      const from = ticketStatusLabelFor(params.fromStatus, t.type, "customer");
      const to = ticketStatusLabelFor(t.status, t.type, "customer");
      const acknowledged = params.fromStatus === "OPEN";

      const title = acknowledged
        ? `🎫 Yêu cầu ${t.trackingCode} đã được tiếp nhận`
        : `🎫 Yêu cầu ${t.trackingCode}: ${from} → ${to}`;

      // Kết quả khi Đóng / Hủy (lý do + tóm tắt mô tả) — dùng chung cho mọi người nhận
      const resultLines: string[] = [];
      if (isTicketFinal(t.status)) {
        if (t.closeReason) resultLines.push(`Lý do: ${t.closeReason}`);
        const result = htmlToPlainText(t.resolutionNotes);
        if (result) {
          resultLines.push(`Nội dung: ${result.length > MAX_RESULT_CHARS ? `${result.slice(0, MAX_RESULT_CHARS)}…` : result}`);
        }
      }
      // Tin cho người tạo trong hệ thống: có tên nhân viên thao tác
      const message = [
        `${typeMeta.label}: ${t.title}`,
        acknowledged ? `${params.actor.name} đã tiếp nhận yêu cầu của bạn. Trạng thái hiện tại: ${to}.` : `Cập nhật bởi: ${params.actor.name}`,
        ...resultLines,
      ].join("\n");
      // Tin cho khách / người ngoài hệ thống: KHÔNG lộ tên nhân viên (giống trang tra cứu portal)
      const requesterMessage = [
        `${typeMeta.label}: ${t.title}`,
        acknowledged
          ? `KZTEK đã tiếp nhận yêu cầu của Quý khách. Trạng thái hiện tại: ${to}.`
          : `Trạng thái yêu cầu đã được cập nhật: ${to}.`,
        ...resultLines,
      ].join("\n");
      const portalLink = `👉 Xem chi tiết & phản hồi: ${getAppBaseUrl()}/portal/tickets/${t.trackingCode}`;

      // Người yêu cầu ngoài hệ thống: Zalo theo SĐT trên ticket
      if (!requesterIsCreator && t.customerPhone) {
        await sendMesstieToTicketRequester(params.ticketId, ["KZTEK thông báo", title, requesterMessage, portalLink].join("\n"));
      }

      if (!creator || !creator.isActive || creator.id === params.actor.id) return;

      // In-app: luôn tạo (trang "Yêu cầu của tôi" là nơi người tạo theo dõi)
      await sendNotification({
        userId: creator.id,
        actorId: params.actor.id,
        type: "TICKET_UPDATED",
        title,
        message,
        link: "/my-tickets",
      });

      // Zalo qua KZ-Messtie (tôn trọng tùy chọn kênh cá nhân + công tắc hệ thống)
      const pref = await getUserNotificationPreference(creator.id);
      if (!isChannelEnabledForEvent(pref, "zalo", "STATUS_CHANGED")) return;
      await notifyUserViaMesstie(
        { id: creator.id, phone: creator.phone, messtieThreadId: creator.messtieThreadId },
        {
          type: "STATUS_CHANGED",
          title,
          message,
          link: portalLink,
        }
      );
    } catch (err) {
      console.error("[ticket-notify] Lỗi báo người tạo ticket:", err);
    }
  })();
}
