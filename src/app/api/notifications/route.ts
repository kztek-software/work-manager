import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";

export const GET = withApiAuth(async (_req: NextRequest, _ctx, user) => {
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id },
      include: {
        actor: { select: { id: true, name: true, avatarColor: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.notification.count({
      where: { userId: user.id, read: false },
    }),
  ]);

  return NextResponse.json({ notifications, unreadCount });
});

export const PATCH = withApiAuth(async (req: NextRequest, _ctx, user) => {
  const body = await req.json().catch(() => ({}));

  if (body?.action === "read_all") {
    await prisma.notification.updateMany({
      where: { userId: user.id, read: false },
      data: { read: true },
    });
    return NextResponse.json({ ok: true, unreadCount: 0 });
  }

  if (typeof body?.id === "string" && body.id.trim()) {
    await prisma.notification.updateMany({
      where: { id: body.id.trim(), userId: user.id },
      data: { read: typeof body.read === "boolean" ? body.read : true },
    });
  }

  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, read: false },
  });

  return NextResponse.json({ ok: true, unreadCount });
});

export const DELETE = withApiAuth(async (_req: NextRequest, _ctx, user) => {
  await prisma.notification.deleteMany({
    where: { userId: user.id, read: true },
  });

  return NextResponse.json({ ok: true });
});
