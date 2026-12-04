import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, generateTempPassword } from "@/lib/auth";
import { withApiAuth } from "@/lib/api-guard";
import { sendAccountCredentialsEmail } from "@/lib/mail";

export const POST = withApiAuth<{ userId: string }>(
  async (_req: NextRequest, { params }, currentUser) => {
    const { userId } = await params;
    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true },
    });
    if (!target) {
      return NextResponse.json({ error: "Không tìm thấy người dùng" }, { status: 404 });
    }

    const password = generateTempPassword();
    const log = await sendAccountCredentialsEmail({
      recipientName: target.name,
      recipientEmail: target.email,
      password,
      senderName: currentUser.name,
    });

    if (log.status === "FAILED") {
      return NextResponse.json(
        { error: `Gửi email thất bại: ${log.error ?? "lỗi SMTP"}` },
        { status: 502 }
      );
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: await hashPassword(password),
        mustChangePassword: true,
        tokenVersion: { increment: 1 },
      },
    });

    return NextResponse.json({
      ok: true,
      status: log.status,
      password: log.status === "SIMULATED" ? password : undefined,
    });
  },
  { requiredRole: "ADMIN" }
);
