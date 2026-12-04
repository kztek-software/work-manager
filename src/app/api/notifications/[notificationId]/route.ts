import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";

const markNotificationSchema = z.object({
  read: z.boolean().optional(),
});

/**
 * PATCH /api/notifications/[notificationId]
 * Đồng bộ hợp đồng API với ứng dụng Mobile C# Avalonia (DomainServices.cs:191)
 * và Web client: đánh dấu đã đọc/chưa đọc thông báo thuộc sở hữu của chính user.id.
 */
export const PATCH = withApiAuth<{ notificationId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { notificationId } = await params;
    if (!notificationId || !notificationId.trim()) {
      return NextResponse.json({ error: "Thiếu mã thông báo" }, { status: 400 });
    }

    const rawBody = await req.json().catch(() => ({}));
    const parsed = markNotificationSchema.safeParse(rawBody);
    const nextReadState = parsed.success && typeof parsed.data.read === "boolean"
      ? parsed.data.read
      : true;

    await prisma.notification.updateMany({
      where: { id: notificationId.trim(), userId: user.id },
      data: { read: nextReadState },
    });

    const unreadCount = await prisma.notification.count({
      where: { userId: user.id, read: false },
    });

    return NextResponse.json({ ok: true, unreadCount }, { status: 200 });
  }
);
