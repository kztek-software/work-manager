import { prisma } from "@/lib/prisma";
import { getMesstieConfig, isMesstieReady } from "@/lib/messtie/config";
import { messtieSend, MesstieError } from "@/lib/messtie/client";
import { normalizeVnPhone } from "@/lib/messtie/phone";

export type MesstieNotifyType = "ASSIGNED" | "STATUS_CHANGED" | "COMMENTED" | "MENTIONED" | "OVERDUE";

type Recipient = { id: string; phone?: string | null; messtieThreadId?: string | null };

export type MesstieDirectResult = { ok: true } | { ok: false; error: string };

/**
 * Gửi thông báo (giao việc / đổi trạng thái / bình luận / nhắc tên) qua KZ-Messtie tới Zalo của user.
 * Kiểm tra công tắc từng loại thông báo rồi gửi qua sendMesstieDirect.
 * Trả true nếu tin đã vào hàng đợi. Không throw — lỗi ghi vào ZaloMessageLog.
 */
export async function notifyUserViaMesstie(
  recipient: Recipient,
  params: { type: MesstieNotifyType; title: string; message: string; link?: string }
): Promise<boolean> {
  try {
    const cfg = await getMesstieConfig();
    if (!isMesstieReady(cfg)) {
      console.log("[Messtie] Bỏ qua: chưa bật/cấu hình đủ KZ-Messtie");
      return false;
    }
    const enabled = params.type === "ASSIGNED" ? cfg.notifyOnAssign : params.type === "OVERDUE" ? cfg.overdueReminder : params.type === "STATUS_CHANGED" ? cfg.notifyOnStatusChange : cfg.notifyOnComment;
    if (!enabled) {
      console.log(`[Messtie] Bỏ qua ${params.type}: công tắc loại thông báo này đang tắt`);
      return false;
    }
    const text = [params.title, params.message, params.link].filter(Boolean).join("\n");
    const res = await sendMesstieDirect(recipient, { type: params.type, text });
    return res.ok;
  } catch (err) {
    console.error("[Messtie] Lỗi không mong đợi trong notifyUserViaMesstie:", err);
    return false;
  }
}

/**
 * Gửi một tin Zalo 1-1 qua KZ-Messtie, KHÔNG phụ thuộc công tắc loại thông báo (vd gửi tài khoản/mật khẩu).
 * - Đã có threadId cache → gửi thẳng theo threadId.
 * - Chưa có → gửi theo SĐT trong hồ sơ (§7.2), thành công thì cache threadId cho các lần sau.
 * - SĐT bị 404 (chưa có Zalo/chặn tìm kiếm) được đánh dấu, không gửi lại tới khi đổi SĐT (tránh bị tự khóa do spam).
 * `logText` (nếu có) được lưu vào ZaloMessageLog thay cho `text` — dùng để che dữ liệu nhạy cảm.
 * Không throw — trả lý do lỗi để hiển thị cho admin.
 */
export async function sendMesstieDirect(
  recipient: Recipient,
  params: { type: string; text: string; logText?: string }
): Promise<MesstieDirectResult> {
  try {
    const cfg = await getMesstieConfig();
    if (!isMesstieReady(cfg)) return { ok: false, error: "Chưa bật/cấu hình đủ KZ-Messtie (Cấu hình & Cài đặt)" };

    const phone = normalizeVnPhone(recipient.phone);
    let threadId = recipient.messtieThreadId || null;
    if (!threadId) {
      if (!phone) {
        // chưa có SĐT hợp lệ → bỏ qua, không gọi API (tránh 400 tính vào ngưỡng spam)
        console.log(`[Messtie] Bỏ qua user ${recipient.id}: chưa có SĐT Việt Nam hợp lệ trong hồ sơ`);
        return { ok: false, error: "Người dùng chưa có số điện thoại Việt Nam hợp lệ trong hồ sơ" };
      }
      const u = await prisma.user.findUnique({ where: { id: recipient.id }, select: { messtieNoZaloPhone: true } });
      if (u?.messtieNoZaloPhone === phone) {
        console.log(`[Messtie] Bỏ qua user ${recipient.id}: SĐT đã bị KZ-Messtie trả 404 trước đó (đổi SĐT để thử lại)`);
        return { ok: false, error: "SĐT này chưa đăng ký Zalo hoặc chặn tìm kiếm (đổi SĐT để thử lại)" };
      }
    }

    const log = await prisma.zaloMessageLog.create({
      data: {
        userId: recipient.id,
        zaloUserId: threadId,
        channel: "MESSTIE",
        notificationType: params.type,
        content: params.logText ?? params.text,
        status: "PENDING",
      },
    });

    try {
      const res = await messtieSend(threadId ? { threadId } : { phone: phone! }, params.text);
      threadId = res.threadId ?? threadId;
      await prisma.zaloMessageLog.update({
        where: { id: log.id },
        data: { zaloUserId: threadId, providerMsgId: res.id != null ? String(res.id) : null },
      });
      if (!recipient.messtieThreadId && res.threadId) await cacheThreadId(recipient.id, res.threadId);
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[Messtie] Gửi thất bại cho user ${recipient.id}:`, message);
      await prisma.zaloMessageLog.update({ where: { id: log.id }, data: { status: "FAILED", errorMessage: message } });
      if (err instanceof MesstieError && err.status === 404 && !threadId && phone) {
        await prisma.user.update({ where: { id: recipient.id }, data: { messtieNoZaloPhone: phone } }).catch(() => {});
      }
      return { ok: false, error: message };
    }
  } catch (err) {
    console.error("[Messtie] Lỗi không mong đợi trong sendMesstieDirect:", err);
    return { ok: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

async function cacheThreadId(userId: string, threadId: string) {
  try {
    await prisma.$transaction([
      // threadId là unique: nếu user khác đang giữ (vd trùng SĐT), gỡ ở user đó trước
      prisma.user.updateMany({ where: { messtieThreadId: threadId, id: { not: userId } }, data: { messtieThreadId: null, messtieLinkedAt: null } }),
      prisma.user.update({ where: { id: userId }, data: { messtieThreadId: threadId, messtieLinkedAt: new Date(), messtieNoZaloPhone: null } }),
    ]);
  } catch (err) {
    console.error("[Messtie] Không cache được threadId:", err);
  }
}

/**
 * Gửi tin Zalo 1-1 tới NGƯỜI YÊU CẦU của ticket (khách hàng / người ngoài hệ thống) theo SĐT trên ticket.
 * - Tôn trọng công tắc "Đổi trạng thái" của KZ-Messtie (cùng nhóm thông báo tiến độ).
 * - threadId tra được lưu trên ticket để lần sau gửi thẳng; SĐT bị 404 được đánh dấu trên ticket
 *   và không gửi lại (tránh bị KZ-Messtie tự khóa do spam).
 * - Log vào ZaloMessageLog (userId = null). Không throw.
 */
export async function sendMesstieToTicketRequester(ticketId: string, text: string): Promise<MesstieDirectResult> {
  try {
    const cfg = await getMesstieConfig();
    if (!isMesstieReady(cfg)) return { ok: false, error: "Chưa bật/cấu hình đủ KZ-Messtie" };
    if (!cfg.notifyOnStatusChange) return { ok: false, error: "Công tắc thông báo đổi trạng thái đang tắt" };

    const t = await prisma.customerTicket.findUnique({
      where: { id: ticketId },
      select: { trackingCode: true, customerPhone: true, customerMesstieThreadId: true, customerNoZaloPhone: true },
    });
    if (!t) return { ok: false, error: "Không tìm thấy ticket" };
    const phone = normalizeVnPhone(t.customerPhone);
    let threadId = t.customerMesstieThreadId || null;
    if (!threadId) {
      if (!phone) return { ok: false, error: "Ticket không có SĐT Việt Nam hợp lệ" };
      if (t.customerNoZaloPhone === phone) {
        return { ok: false, error: "SĐT này chưa đăng ký Zalo hoặc chặn tìm kiếm" };
      }
    }

    const log = await prisma.zaloMessageLog.create({
      data: {
        userId: null,
        zaloUserId: threadId,
        channel: "MESSTIE",
        notificationType: "TICKET_STATUS",
        content: text,
        status: "PENDING",
      },
    });

    try {
      const res = await messtieSend(threadId ? { threadId } : { phone: phone! }, text);
      threadId = res.threadId ?? threadId;
      await prisma.zaloMessageLog.update({
        where: { id: log.id },
        data: { zaloUserId: threadId, providerMsgId: res.id != null ? String(res.id) : null },
      });
      if (!t.customerMesstieThreadId && res.threadId) {
        await prisma.customerTicket
          .update({ where: { id: ticketId }, data: { customerMesstieThreadId: res.threadId, customerNoZaloPhone: null } })
          .catch(() => {});
      }
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[Messtie] Gửi tin cho người yêu cầu ticket ${t.trackingCode} thất bại:`, message);
      await prisma.zaloMessageLog.update({ where: { id: log.id }, data: { status: "FAILED", errorMessage: message } });
      if (err instanceof MesstieError && err.status === 404 && !threadId && phone) {
        await prisma.customerTicket.update({ where: { id: ticketId }, data: { customerNoZaloPhone: phone } }).catch(() => {});
      }
      return { ok: false, error: message };
    }
  } catch (err) {
    console.error("[Messtie] Lỗi không mong đợi trong sendMesstieToTicketRequester:", err);
    return { ok: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}
