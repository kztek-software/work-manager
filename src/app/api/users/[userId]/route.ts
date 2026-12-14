import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { invalidatePasswordResetTokens } from "@/lib/password-reset";

const updateUserSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  title: z.string().max(100).nullable().optional(),
  avatarColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  role: z.string().optional(),
  isActive: z.boolean().optional(),
  teamId: z.string().nullable().optional(),
  phone: z.string().max(20).nullable().optional(),
  discordUserId: z.string().max(32).nullable().optional(),
  // GitHub username (Admin nhập tay) — dùng gắn tác giả commit/PR; lưu chữ thường. Chuỗi rỗng/null = gỡ.
  githubLogin: z.union([z.string().trim().toLowerCase().regex(/^[a-z0-9](?:[a-z0-9-]{0,38})$/, "GitHub username không hợp lệ"), z.literal("")]).nullable().optional(),
});

/**
 * Chỉ Quản trị viên (ADMIN) mới có quyền cập nhật thông tin, trạng thái và phân quyền người dùng.
 * KHÔNG nhận `password` (zod tự bỏ key lạ) — đặt lại mật khẩu dùng POST ./reset-password,
 * tránh việc trình duyệt tự điền mật khẩu vào form sửa làm đổi mật khẩu ngoài ý muốn.
 */
export const PATCH = withApiAuth<{ params: Promise<{ userId: string }> }>(
  async (req: NextRequest, { params }, currentUser) => {
    const { userId } = await params;

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) {
      return NextResponse.json({ error: "Không tìm thấy người dùng" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dữ liệu cập nhật không hợp lệ" }, { status: 400 });
    }

    const { name, email, title, avatarColor, role, isActive, teamId, phone, discordUserId, githubLogin } = parsed.data;

    // Khoá tài khoản: không tự khoá chính mình, không khoá Quản trị viên đang hoạt động cuối cùng
    const isLocking = isActive === false && target.isActive;
    if (isLocking && currentUser.id === userId) {
      return NextResponse.json({ error: "Không thể tự khóa tài khoản của chính mình" }, { status: 400 });
    }
    // Hạ quyền Admin (đổi role khác ADMIN) cũng không được bỏ hệ thống lại không còn Admin hoạt động
    const isDemotingAdmin = target.role === "ADMIN" && !!role && role !== "ADMIN";
    if ((isLocking || isDemotingAdmin) && target.isActive) {
      if (target.role === "ADMIN") {
        const otherActiveAdmins = await prisma.user.count({
          where: { role: "ADMIN", isActive: true, id: { not: userId } },
        });
        if (otherActiveAdmins === 0) {
          return NextResponse.json(
            {
              error: isLocking
                ? "Không thể khóa Quản trị viên đang hoạt động cuối cùng của hệ thống"
                : "Không thể hạ quyền Quản trị viên đang hoạt động cuối cùng của hệ thống",
            },
            { status: 400 }
          );
        }
      }
    }

    if (email && email !== target.email) {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        return NextResponse.json({ error: "Email này đã tồn tại" }, { status: 400 });
      }
    }

    const updateData: {
      name?: string;
      email?: string;
      isActive?: boolean;
      title?: string | null;
      avatarColor?: string;
      role?: string;
      teamId?: string | null;
      phone?: string | null;
      messtieThreadId?: string | null;
      messtieLinkedAt?: Date | null;
      messtieNoZaloPhone?: string | null;
      discordUserId?: string | null;
      discordUsername?: string | null;
      discordLinkedAt?: Date | null;
      githubLogin?: string | null;
      githubUserId?: string | null;
      githubLinkedAt?: Date | null;
      tokenVersion?: { increment: number };
    } = {};

    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (title !== undefined) updateData.title = title;
    if (avatarColor) updateData.avatarColor = avatarColor;
    if (role) updateData.role = role;
    if (isActive !== undefined) updateData.isActive = isActive;
    // Khoá -> tăng tokenVersion để mọi phiên đăng nhập hiện có mất hiệu lực (kể cả sau khi được mở khoá lại)
    if (isLocking) updateData.tokenVersion = { increment: 1 };
    if (teamId !== undefined) updateData.teamId = teamId;
    if (phone !== undefined) {
      updateData.phone = phone;
      // Đổi SĐT → bỏ threadId Zalo đã cache và đánh dấu "không có Zalo" của số cũ (KZ-Messtie tra lại theo số mới)
      if ((phone || null) !== (target.phone || null)) {
        updateData.messtieThreadId = null;
        updateData.messtieLinkedAt = null;
        updateData.messtieNoZaloPhone = null;
      }
    }

    if (discordUserId !== undefined) {
      if (discordUserId) {
        await prisma.user.updateMany({
          where: { discordUserId, id: { not: userId } },
          data: { discordUserId: null, discordUsername: null, discordLinkedAt: null },
        });
      }
      updateData.discordUserId = discordUserId;
      updateData.discordUsername = discordUserId ? target.discordUsername : null;
      updateData.discordLinkedAt = discordUserId ? new Date() : null;
    }

    if (githubLogin !== undefined && (githubLogin || null) !== target.githubLogin) {
      if (githubLogin) {
        const owner = await prisma.user.findUnique({ where: { githubLogin }, select: { id: true } });
        if (owner && owner.id !== userId) {
          return NextResponse.json({ error: "GitHub username này đã liên kết với người dùng khác" }, { status: 400 });
        }
      }
      // Nhập tay = chưa xác thực qua OAuth → bỏ githubUserId
      updateData.githubLogin = githubLogin || null;
      updateData.githubUserId = null;
      updateData.githubLinkedAt = githubLogin ? new Date() : null;
    }

    // Khoá tài khoản, đổi email hoặc đổi SĐT (link đã gửi tới email/Zalo cũ) -> huỷ các link Quên mật khẩu đang chờ
    const shouldInvalidateResetTokens =
      isActive === false ||
      (!!email && email !== target.email) ||
      (phone !== undefined && (phone || null) !== (target.phone || null));

    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id: userId },
        data: updateData,
        select: {
          id: true,
          name: true,
          email: true,
          title: true,
          avatarColor: true,
          role: true,
          isActive: true,
          teamId: true,
          phone: true,
          messtieThreadId: true,
          messtieLinkedAt: true,
          discordUserId: true,
          discordUsername: true,
          discordLinkedAt: true,
          githubLogin: true,
          githubUserId: true,
          team: {
            select: {
              id: true,
              name: true,
              code: true,
              color: true,
            },
          },
          createdAt: true,
        },
      });
      // Cùng transaction với cập nhật user
      if (shouldInvalidateResetTokens) {
        await invalidatePasswordResetTokens(userId, tx);
      }
      return u;
    });

    return NextResponse.json({ user: updated });
  },
  { requiredRole: "ADMIN" }
);

/**
 * Chỉ Quản trị viên (ADMIN) mới có quyền xóa người dùng
 */
export const DELETE = withApiAuth<{ params: Promise<{ userId: string }> }>(
  async (_req: NextRequest, { params }, currentUser) => {
    const { userId } = await params;

    if (currentUser.id === userId) {
      return NextResponse.json({ error: "Không thể tự xóa tài khoản của chính mình" }, { status: 400 });
    }

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) {
      return NextResponse.json({ error: "Không tìm thấy người dùng" }, { status: 404 });
    }

    // Các quan hệ NoAction bắt buộc (không thể null) — còn dữ liệu thì không xóa cứng được,
    // xóa sẽ mất lịch sử dự án/công việc. Gợi ý khóa tài khoản thay thế.
    const [ownedProjects, createdTasks, comments, activities] = await Promise.all([
      prisma.project.count({ where: { ownerId: userId } }),
      prisma.task.count({ where: { creatorId: userId } }),
      prisma.comment.count({ where: { authorId: userId } }),
      prisma.activity.count({ where: { actorId: userId } }),
    ]);
    const blockers = [
      ownedProjects && `sở hữu ${ownedProjects} dự án`,
      createdTasks && `đã tạo ${createdTasks} công việc`,
      comments && `có ${comments} bình luận`,
      activities && `có ${activities} lịch sử hoạt động`,
    ].filter(Boolean);
    if (blockers.length > 0) {
      return NextResponse.json(
        {
          error: `Không thể xóa "${target.name}" vì người dùng ${blockers.join(", ")}. Hãy chuyển quyền sở hữu dự án hoặc khóa tài khoản thay vì xóa.`,
        },
        { status: 409 }
      );
    }

    // Gỡ các tham chiếu tùy chọn rồi xóa — trong cùng transaction
    await prisma.$transaction([
      prisma.task.updateMany({ where: { assigneeId: userId }, data: { assigneeId: null } }),
      prisma.team.updateMany({ where: { leaderId: userId }, data: { leaderId: null } }),
      prisma.attachment.updateMany({ where: { uploaderId: userId }, data: { uploaderId: null } }),
      prisma.notification.updateMany({ where: { actorId: userId }, data: { actorId: null } }),
      prisma.user.delete({ where: { id: userId } }),
    ]);

    return NextResponse.json({ ok: true });
  },
  { requiredRole: "ADMIN" }
);
