import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

// Link đặt lại mật khẩu có hiệu lực 30 phút và chỉ dùng được 1 lần
export const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

// Token hết hạn quá thời gian này thì bị xoá hẳn khỏi DB (dọn lúc tạo token mới)
const EXPIRED_TOKEN_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

// Client thường hoặc tx trong prisma.$transaction(async (tx) => ...)
type PasswordResetDbClient = Pick<typeof prisma, "passwordResetToken">;

/** sha256 hex — DB chỉ lưu hash, lộ DB cũng không dùng được token */
function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

/**
 * Tạo token đặt lại mật khẩu mới cho user. Các token chưa dùng trước đó bị xoá
 * (chỉ link gửi gần nhất còn hiệu lực). Trả token thô để đưa vào link — không lưu ở đâu khác.
 */
export async function createPasswordResetToken(userId: string, ip: string | null): Promise<string> {
  const raw = randomBytes(32).toString("base64url");

  // Dọn token (mọi user) đã hết hạn quá 7 ngày để bảng không phình — lỗi ở đây không chặn việc tạo link
  try {
    await prisma.passwordResetToken.deleteMany({
      where: { expiresAt: { lt: new Date(Date.now() - EXPIRED_TOKEN_RETENTION_MS) } },
    });
  } catch (err) {
    console.error("[PasswordReset] Không dọn được token hết hạn:", err);
  }

  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId, usedAt: null } }),
    prisma.passwordResetToken.create({
      data: {
        userId,
        tokenHash: hashToken(raw),
        expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
        requestIp: ip,
      },
    }),
  ]);

  return raw;
}

/**
 * Dùng token để đặt mật khẩu mới. Trả user nếu thành công, null nếu token sai / hết hạn /
 * đã dùng / user bị khoá — caller trả cùng một thông báo lỗi cho mọi trường hợp.
 */
export async function consumePasswordResetToken(raw: string, newPasswordHash: string) {
  if (!raw) return null;
  const tokenHash = hashToken(raw);
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    // Đánh dấu đã dùng có điều kiện: 2 request đồng thời cùng token thì chỉ 1 request có count = 1
    const marked = await tx.passwordResetToken.updateMany({
      where: { tokenHash, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (marked.count !== 1) return null;

    const token = await tx.passwordResetToken.findUnique({ where: { tokenHash }, select: { userId: true } });
    if (!token) return null;

    const user = await tx.user.findUnique({ where: { id: token.userId }, select: { id: true, isActive: true } });
    if (!user || !user.isActive) return null; // token vẫn bị đánh dấu đã dùng — không mở lại được

    // Tăng tokenVersion để thu hồi mọi phiên đăng nhập cũ (kể cả phiên của kẻ chiếm tài khoản nếu có)
    const updated = await tx.user.update({
      where: { id: user.id },
      data: { passwordHash: newPasswordHash, mustChangePassword: false, tokenVersion: { increment: 1 } },
      select: { id: true, name: true, email: true },
    });

    await tx.passwordResetToken.deleteMany({ where: { userId: user.id, tokenHash: { not: tokenHash } } });

    return updated;
  });
}

/**
 * Huỷ mọi link đặt lại mật khẩu của user — gọi khi mật khẩu đổi theo đường khác hoặc tài khoản bị khoá / đổi email / đổi SĐT.
 * Truyền `db` = tx để huỷ cùng transaction với việc cập nhật user.
 */
export async function invalidatePasswordResetTokens(userId: string, db: PasswordResetDbClient = prisma): Promise<void> {
  await db.passwordResetToken.deleteMany({ where: { userId } });
}
