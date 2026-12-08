import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, hashPassword, generateTempPassword } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions-server";
import { sendAccountCredentialsEmail } from "@/lib/mail";
import { getAppBaseUrl } from "@/lib/system-config";
import { getMesstieConfig, isMesstieReady } from "@/lib/messtie/config";
import { normalizeVnPhone } from "@/lib/messtie/phone";
import { sendMesstieDirect } from "@/lib/messtie/notify";
import { invalidatePasswordResetTokens } from "@/lib/password-reset";

type Channel = "EMAIL" | "ZALO";
type ChannelResult = { channel: Channel; status: "SENT" | "SIMULATED" | "FAILED"; error?: string };

async function authorize() {
  const currentUser = await getSessionUser();
  if (!currentUser) return { error: NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 }) };
  if (!(await hasPermission(currentUser.role, "users.manage"))) {
    return { error: NextResponse.json({ error: "Bạn không có quyền quản lý tài khoản" }, { status: 403 }) };
  }
  return { currentUser };
}

/** Lý do không gửi được Zalo cho user này (null = gửi được). Kiểm tra trước, không gọi API KZ-Messtie. */
async function zaloUnavailableReason(target: { phone: string | null; messtieThreadId: string | null; messtieNoZaloPhone: string | null }) {
  if (!isMesstieReady(await getMesstieConfig())) return "Chưa bật hoặc chưa cấu hình đủ KZ-Messtie";
  if (target.messtieThreadId) return null;
  const phone = normalizeVnPhone(target.phone);
  if (!phone) return "Chưa có số điện thoại hợp lệ trong hồ sơ";
  if (target.messtieNoZaloPhone === phone) return "SĐT chưa đăng ký Zalo hoặc chặn tìm kiếm";
  return null;
}

const TARGET_SELECT = { id: true, name: true, email: true, phone: true, messtieThreadId: true, messtieNoZaloPhone: true } as const;

// Kênh khả dụng để hộp thoại gửi tài khoản hiển thị trạng thái từng kênh.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ userId: string }> }) {
  const auth = await authorize();
  if (auth.error) return auth.error;

  const { userId } = await params;
  const target = await prisma.user.findUnique({ where: { id: userId }, select: TARGET_SELECT });
  if (!target) return NextResponse.json({ error: "Không tìm thấy người dùng" }, { status: 404 });

  const reason = await zaloUnavailableReason(target);
  return NextResponse.json({
    email: { available: true, address: target.email },
    zalo: { available: !reason, reason, phone: target.phone, linked: !!target.messtieThreadId },
  });
}

// Cấp mật khẩu tạm mới + gửi tài khoản/mật khẩu cho người dùng qua Email và/hoặc Zalo (KZ-Messtie).
// Mật khẩu chỉ lưu dạng hash nên không thể gửi lại mật khẩu cũ — luôn sinh mật khẩu mới
// và bật mustChangePassword để buộc người dùng đổi ở lần đăng nhập kế tiếp.
export async function POST(req: NextRequest, { params }: { params: Promise<{ userId: string }> }) {
  const auth = await authorize();
  if (auth.error) return auth.error;
  const currentUser = auth.currentUser;

  const body = (await req.json().catch(() => ({}))) as { channels?: unknown };
  const requested = Array.isArray(body.channels) ? body.channels : ["EMAIL"]; // tương thích lời gọi cũ không có body
  const channels = (["EMAIL", "ZALO"] as const).filter((c) => requested.includes(c));
  if (channels.length === 0) {
    return NextResponse.json({ error: "Chọn ít nhất một kênh gửi (Email hoặc Zalo)" }, { status: 400 });
  }

  const { userId } = await params;
  const target = await prisma.user.findUnique({ where: { id: userId }, select: TARGET_SELECT });
  if (!target) return NextResponse.json({ error: "Không tìm thấy người dùng" }, { status: 404 });

  const password = generateTempPassword();
  const results: ChannelResult[] = [];

  if (channels.includes("EMAIL")) {
    const log = await sendAccountCredentialsEmail({
      recipientName: target.name,
      recipientEmail: target.email,
      password,
      senderName: currentUser.name,
    });
    results.push({
      channel: "EMAIL",
      status: log.status === "FAILED" ? "FAILED" : log.status === "SIMULATED" ? "SIMULATED" : "SENT",
      error: log.status === "FAILED" ? log.error ?? "Lỗi SMTP" : undefined,
    });
  }

  if (channels.includes("ZALO")) {
    const reason = await zaloUnavailableReason(target);
    if (reason) {
      results.push({ channel: "ZALO", status: "FAILED", error: reason });
    } else {
      const loginUrl = `${getAppBaseUrl()}/login`;
      const lines = (pw: string) => [
        "[KZTEK Work] Thông tin tài khoản đăng nhập",
        `Xin chào ${target.name},`,
        `Tài khoản: ${target.email}`,
        `Mật khẩu tạm: ${pw}`,
        `Đăng nhập tại: ${loginUrl}`,
        "Vui lòng đổi mật khẩu ở lần đăng nhập đầu tiên và không chia sẻ tin nhắn này.",
      ].join("\n");
      const res = await sendMesstieDirect(target, {
        type: "ACCOUNT_CREDENTIALS",
        text: lines(password),
        logText: lines("••••••••"), // không lưu mật khẩu thật vào log
      });
      results.push(res.ok ? { channel: "ZALO", status: "SENT" } : { channel: "ZALO", status: "FAILED", error: res.error });
    }
  }

  const delivered = results.some((r) => r.status === "SENT");
  const simulated = results.some((r) => r.status === "SIMULATED");

  // Không kênh nào gửi được -> giữ nguyên mật khẩu cũ để người dùng không bị khóa ngoài
  if (!delivered && !simulated) {
    const detail = results.map((r) => `${r.channel === "EMAIL" ? "Email" : "Zalo"}: ${r.error}`).join(" · ");
    return NextResponse.json({ error: `Gửi thất bại — ${detail}`, results }, { status: 502 });
  }

  const passwordHash = await hashPassword(password);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { passwordHash, mustChangePassword: true, tokenVersion: { increment: 1 } },
    });
    // Huỷ các link Quên mật khẩu đang chờ của user này (cùng transaction)
    await invalidatePasswordResetTokens(userId, tx);
  });

  // Chỉ có email giả lập (chưa cấu hình SMTP) -> không kênh nào thực sự tới người dùng, trả mật khẩu để Admin tự bàn giao
  return NextResponse.json({
    ok: true,
    results,
    password: !delivered ? password : undefined,
  });
}
