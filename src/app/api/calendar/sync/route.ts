import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { prisma } from "@/lib/prisma";
import { upsertCalendarConnection } from "@/lib/calendar-sync";
import { UpsertCalendarSyncSchema } from "@/contracts/wave3-plan11-enterprise";

export const GET = withApiAuth(async (_req, _ctx, user) => {
  const connections = await prisma.calendarSyncConnection.findMany({
    where: { userId: user.id },
    select: {
      id: true,
      provider: true,
      accountEmail: true,
      syncDirection: true,
      isEnabled: true,
      lastSyncedAt: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ connections });
});

export const POST = withApiAuth(async (req, _ctx, user) => {
  const body = await req.json().catch(() => null);
  const parsed = UpsertCalendarSyncSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Cấu hình đồng bộ lịch không hợp lệ", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const connection = await upsertCalendarConnection(user.id, parsed.data);
  return NextResponse.json({ connection }, { status: 201 });
});

export const DELETE = withApiAuth(async (req, _ctx, user) => {
  const { searchParams } = new URL(req.url);
  const provider = searchParams.get("provider");
  if (!provider) {
    return NextResponse.json({ error: "Thiếu tham số provider" }, { status: 400 });
  }

  await prisma.calendarSyncConnection.deleteMany({
    where: { userId: user.id, provider: provider.toUpperCase() },
  });

  return NextResponse.json({ deleted: true, provider: provider.toUpperCase() });
});
