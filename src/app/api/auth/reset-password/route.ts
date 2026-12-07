import { NextRequest, NextResponse, after } from "next/server";
import { hashPassword } from "@/lib/auth";
import { checkRateLimit, createRateLimitResponse, getClientIp } from "@/lib/rate-limit";
import { consumePasswordResetToken } from "@/lib/password-reset";
import { newPasswordSchema, NEW_PASSWORD_ERROR } from "@/lib/password-policy";
import { sendPasswordChangedEmail } from "@/lib/mail";
import { getSystemConfigAsync } from "@/lib/system-config";

// Chỉ nhận token + mật khẩu mới — KHÔNG nhận userId/email và không đọc phiên đăng nhập:
// user được xác định duy nhất qua token trong link đã gửi tới email/Zalo của chính họ.
const TOKEN_MAX_LENGTH = 200;

const INVALID_LINK_ERROR = "Link không hợp lệ hoặc đã hết hạn.";

export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const rl = checkRateLimit(`reset-password:${clientIp}`, { maxRequests: 10, windowMs: 15 * 60 * 1000 });
    if (!rl.success) {
      return createRateLimitResponse("Quá nhiều yêu cầu, vui lòng thử lại sau 15 phút", rl);
    }

    const body: unknown = await req.json().catch(() => null);
    const data = body && typeof body === "object" ? (body as { token?: unknown; newPassword?: unknown }) : {};

    // Kiểm token trước: body không phải JSON / thiếu token / token sai kiểu → coi như link hỏng
    const token = data.token;
    if (typeof token !== "string" || !token || token.length > TOKEN_MAX_LENGTH) {
      return NextResponse.json({ error: INVALID_LINK_ERROR }, { status: 400 });
    }

    // Sai quy tắc mật khẩu → báo lỗi mật khẩu, token chưa bị đánh dấu đã dùng (người dùng sửa rồi gửi lại được)
    const parsedPassword = newPasswordSchema.safeParse(data.newPassword);
    if (!parsedPassword.success) {
      return NextResponse.json({ error: NEW_PASSWORD_ERROR }, { status: 400 });
    }

    // Sai / hết hạn / đã dùng / user bị khoá -> cùng một thông báo
    const user = await consumePasswordResetToken(token, await hashPassword(parsedPassword.data));
    if (!user) {
      return NextResponse.json({ error: INVALID_LINK_ERROR }, { status: 400 });
    }

    // Không tạo phiên đăng nhập — người dùng tự đăng nhập lại bằng mật khẩu mới
    const changedAt = new Date();
    after(async () => {
      try {
        // Mail có nút Đăng nhập dùng App URL — nạp xong cấu hình từ DB trước
        await getSystemConfigAsync();
        await sendPasswordChangedEmail({ recipientName: user.name, recipientEmail: user.email, changedAt, ip: clientIp });
      } catch (err) {
        console.error("POST /api/auth/reset-password (after) error:", err);
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/auth/reset-password error:", err);
    return NextResponse.json({ error: "Không thể đặt lại mật khẩu, vui lòng thử lại sau" }, { status: 500 });
  }
}
