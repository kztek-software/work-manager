import { NextRequest, NextResponse, after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, createRateLimitResponse, getClientIp } from "@/lib/rate-limit";
import { createPasswordResetToken, PASSWORD_RESET_TTL_MS } from "@/lib/password-reset";
import { sendPasswordResetEmail } from "@/lib/mail";
import { getAppBaseUrl, getSystemConfigAsync } from "@/lib/system-config";
import { getMesstieConfig, isMesstieReady } from "@/lib/messtie/config";
import { normalizeVnPhone } from "@/lib/messtie/phone";
import { sendMesstieDirect } from "@/lib/messtie/notify";

// Chỉ nhận email đầy đủ — không nhận username / phần trước @ / tên hiển thị như form đăng nhập
const schema = z.object({
  email: z.string().trim().toLowerCase().max(254).email(),
});

const IP_LIMIT = { maxRequests: 5, windowMs: 15 * 60 * 1000 };
const ACCOUNT_LIMIT = { maxRequests: 3, windowMs: 60 * 60 * 1000 };
const EXPIRES_IN_MINUTES = Math.round(PASSWORD_RESET_TTL_MS / 60000);

type ZaloTarget = { id: string; phone: string | null; messtieThreadId: string | null; messtieNoZaloPhone: string | null };

/** User có gửi được Zalo không (cùng điều kiện với gửi tài khoản qua Zalo). Không gọi API KZ-Messtie. */
async function canSendZalo(target: ZaloTarget): Promise<boolean> {
  if (!isMesstieReady(await getMesstieConfig())) return false;
  if (target.messtieThreadId) return true;
  const phone = normalizeVnPhone(target.phone);
  return !!phone && target.messtieNoZaloPhone !== phone;
}

/** Base URL trỏ về máy chủ cục bộ (localhost / 127.0.0.1 / ::1 / 0.0.0.0) — URL không đọc được cũng coi là hỏng */
function isLocalhostUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.replace(/^\[|\]$/g, "").toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "0.0.0.0";
  } catch {
    return true;
  }
}

/** Tra user, tạo token, gửi link qua Email + Zalo. Chạy sau khi đã trả phản hồi — không throw. */
async function processForgotPassword(email: string, ip: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, isActive: true, phone: true, messtieThreadId: true, messtieNoZaloPhone: true },
  });
  if (!user || !user.isActive) return;

  // Giới hạn theo tài khoản: hết lượt thì lặng lẽ bỏ qua (không trả 429 để không lộ tài khoản tồn tại)
  if (!checkRateLimit(`forgot-password:user:${user.id}`, ACCOUNT_LIMIT).success) {
    console.log(`[ForgotPassword] Bỏ qua user ${user.id}: vượt giới hạn ${ACCOUNT_LIMIT.maxRequests} lần/giờ`);
    return;
  }

  // Nạp xong cấu hình từ DB trước khi dựng link (App URL có thể đặt trong Cấu hình & Cài đặt)
  await getSystemConfigAsync();
  const appBaseUrl = getAppBaseUrl();
  // Production mà base URL vẫn là localhost thì link gửi đi sẽ hỏng — không tạo token, không gửi
  if (process.env.NODE_ENV === "production" && isLocalhostUrl(appBaseUrl)) {
    console.error(
      `[ForgotPassword] Không gửi link đặt lại mật khẩu cho user ${user.id}: App URL đang là "${appBaseUrl}". ` +
        "Hãy đặt App URL trong Cấu hình & Cài đặt hoặc biến môi trường APP_URL."
    );
    return;
  }

  const rawToken = await createPasswordResetToken(user.id, ip);
  // Token đặt sau dấu # để không lọt vào log server/proxy hay header Referer. Base URL lấy từ cấu hình, KHÔNG từ Host/Origin.
  const baseLink = `${appBaseUrl}/reset-password#token=`;
  const resetUrl = baseLink + rawToken;

  const mailLog = await sendPasswordResetEmail({
    recipientName: user.name,
    recipientEmail: user.email,
    resetUrl,
    expiresInMinutes: EXPIRES_IN_MINUTES,
  });

  // Chỉ môi trường dev và chưa cấu hình SMTP (thư giả lập, outbox chỉ lưu link đã che): in link ra log server
  // để test được luồng. KHÔNG BAO GIỜ chạy ở production.
  if (process.env.NODE_ENV === "development" && mailLog.status === "SIMULATED") {
    console.log(`\n🔑 [ForgotPassword][DEV] Link đặt lại mật khẩu cho ${user.email} (hiệu lực ${EXPIRES_IN_MINUTES} phút):\n${resetUrl}\n`);
  }

  if (await canSendZalo(user)) {
    const lines = (url: string) => [
      "[KZTEK Work] Đặt lại mật khẩu",
      `Link đặt lại mật khẩu (hiệu lực ${EXPIRES_IN_MINUTES} phút): ${url}`,
      "Nếu bạn không yêu cầu, hãy bỏ qua và báo quản trị viên.",
    ].join("\n");
    await sendMesstieDirect(user, {
      type: "PASSWORD_RESET",
      text: lines(resetUrl),
      logText: lines(`${baseLink}••••••••`), // không lưu token thật vào log
    });
  }
}

// Quên mật khẩu: luôn trả cùng một phản hồi 200 ngay lập tức, mọi việc tra cứu/gửi chạy trong after()
// để nội dung lẫn thời gian phản hồi không lộ email nào có tài khoản.
export async function POST(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rl = checkRateLimit(`forgot-password:${clientIp}`, IP_LIMIT);
  if (!rl.success) {
    return createRateLimitResponse("Bạn đã yêu cầu quá nhiều lần, vui lòng thử lại sau 15 phút", rl);
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Email không hợp lệ" }, { status: 400 });
  }
  const { email } = parsed.data;

  after(async () => {
    try {
      await processForgotPassword(email, clientIp);
    } catch (err) {
      console.error("POST /api/auth/forgot-password (after) error:", err);
    }
  });

  return NextResponse.json({ ok: true });
}
