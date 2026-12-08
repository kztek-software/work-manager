import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { withApiAuth } from "@/lib/api-guard";
import { invalidatePasswordResetTokens } from "@/lib/password-reset";
import { newPasswordSchema, NEW_PASSWORD_ERROR } from "@/lib/password-policy";

// Dùng chung quy tắc mật khẩu mới (6-100 ký tự) với Đổi mật khẩu / Quên mật khẩu
const resetPasswordSchema = z.object({
  password: newPasswordSchema,
});

/**
 * Chỉ Quản trị viên (ADMIN) mới có quyền đặt lại mật khẩu cho người dùng.
 * Tách riêng khỏi PATCH /api/users/[userId] để việc sửa thông tin không bao giờ đổi mật khẩu.
 */
export const POST = withApiAuth<{ params: Promise<{ userId: string }> }>(
  async (req: NextRequest, { params }, currentUser) => {
    const { userId } = await params;

    const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!target) {
      return NextResponse.json({ error: "Không tìm thấy người dùng" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: NEW_PASSWORD_ERROR }, { status: 400 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          passwordHash,
          // Admin đặt lại mật khẩu cho người khác -> buộc người đó đổi lại ở lần đăng nhập kế tiếp
          mustChangePassword: currentUser.id !== userId,
          // Thu hồi toàn bộ session/token cũ của user này
          tokenVersion: { increment: 1 },
        },
      });
      // Huỷ các link Quên mật khẩu đang chờ của user này (cùng transaction)
      await invalidatePasswordResetTokens(userId, tx);
    });

    return NextResponse.json({ ok: true });
  },
  { requiredRole: "ADMIN" }
);
