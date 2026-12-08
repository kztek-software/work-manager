import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  buildUserTaskIcalFeed,
  hashIcalFeedToken,
} from "@/lib/calendar-sync";

/**
 * GET /api/calendar/ical?token=<signed_ical_token>
 * Trả nguồn cấp iCalendar RFC 5545 (.ics) tương thích Google Calendar / Microsoft Outlook.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawToken = searchParams.get("token")?.trim();
  if (!rawToken || rawToken.length < 16) {
    return NextResponse.json(
      { error: "Thiếu hoặc sai mã token nguồn cấp iCal" },
      { status: 401 }
    );
  }

  const tokenHash = hashIcalFeedToken(rawToken);
  const conn = await prisma.calendarSyncConnection.findFirst({
    where: {
      icalFeedTokenHash: tokenHash,
      isEnabled: true,
    },
    select: {
      id: true,
      userId: true,
      user: { select: { isActive: true } },
    },
  });

  if (!conn || !conn.user.isActive) {
    return NextResponse.json(
      { error: "Nguồn cấp lịch không hợp lệ hoặc đã bị thu hồi" },
      { status: 403 }
    );
  }

  const icsBody = await buildUserTaskIcalFeed(conn.userId);
  await prisma.calendarSyncConnection
    .update({
      where: { id: conn.id },
      data: { lastSyncedAt: new Date() },
    })
    .catch(() => undefined);

  return new NextResponse(icsBody, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="kztek-work-calendar.ics"',
      "Cache-Control": "private, max-age=300",
    },
  });
}
