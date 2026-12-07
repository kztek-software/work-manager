import crypto from "node:crypto";
import { prisma } from "./prisma";
import { encryptSecret } from "./crypto-secrets";
import type { UpsertCalendarSyncSchema } from "@/contracts/wave3-plan11-enterprise";
import type { z } from "zod";

export interface CalendarEventItem {
  uid: string;
  summary: string;
  description?: string | null;
  startDate: Date;
  endDate?: Date | null;
  status?: string;
  projectKey?: string;
}

function formatIcalUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcalText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/**
 * Sinh chuỗi iCalendar chuẩn RFC 5545 (.ics) cho đồng bộ Google Calendar / Microsoft Outlook.
 */
export function generateIcalFeed(
  events: CalendarEventItem[],
  calendarName = "KZTEK Work Management"
): string {
  const dtstamp = formatIcalUtc(new Date());
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//KZTEK//Work OS 3.0 Calendar Sync//VI",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcalText(calendarName)}`,
  ];

  for (const ev of events) {
    const start = formatIcalUtc(ev.startDate);
    const end = formatIcalUtc(
      ev.endDate ?? new Date(ev.startDate.getTime() + 60 * 60 * 1000)
    );
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${ev.uid}@kztek.work`);
    lines.push(`DTSTAMP:${dtstamp}`);
    lines.push(`DTSTART:${start}`);
    lines.push(`DTEND:${end}`);
    lines.push(
      `SUMMARY:${escapeIcalText(
        ev.projectKey ? `[${ev.projectKey}] ${ev.summary}` : ev.summary
      )}`
    );
    if (ev.description) {
      lines.push(`DESCRIPTION:${escapeIcalText(ev.description.slice(0, 1000))}`);
    }
    if (ev.status) {
      lines.push(
        `STATUS:${ev.status === "DONE" ? "CONFIRMED" : "TENTATIVE"}`
      );
    }
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}

/**
 * Phân tích tệp iCalendar (.ics) cho chiều nhập (Two-Way Sync từ Google/Outlook về KZTEK).
 */
export function parseIcalEvents(icsContent: string): Array<{
  uid: string;
  summary: string;
  dtstart: string | null;
  dtend: string | null;
}> {
  const unfolded = icsContent.replace(/\r?\n[ \t]/g, "");
  const blocks = unfolded.split("BEGIN:VEVENT").slice(1);
  const results: Array<{
    uid: string;
    summary: string;
    dtstart: string | null;
    dtend: string | null;
  }> = [];

  for (const block of blocks) {
    const body = block.split("END:VEVENT")[0] ?? "";
    const getField = (name: string): string | null => {
      const m = body.match(new RegExp(`^${name}(?:;[^:]*)?:(.*)$`, "m"));
      return m ? m[1].trim() : null;
    };
    const uid = getField("UID");
    const summary = getField("SUMMARY");
    if (uid && summary) {
      results.push({
        uid,
        summary: summary.replace(/\\n/g, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";"),
        dtstart: getField("DTSTART"),
        dtend: getField("DTEND"),
      });
    }
  }
  return results;
}

export function hashIcalFeedToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken.trim(), "utf8").digest("hex");
}

export async function upsertCalendarConnection(
  userId: string,
  input: z.infer<typeof UpsertCalendarSyncSchema>
) {
  const rawIcalToken =
    input.provider === "ICAL" || input.regenerateIcalToken
      ? crypto.randomBytes(24).toString("hex")
      : null;

  const icalFeedTokenHash = rawIcalToken ? hashIcalFeedToken(rawIcalToken) : undefined;
  const accessTokenEncrypted = input.accessToken
    ? encryptSecret(input.accessToken)
    : undefined;
  const refreshTokenEncrypted = input.refreshToken
    ? encryptSecret(input.refreshToken)
    : undefined;

  const record = await prisma.calendarSyncConnection.upsert({
    where: {
      userId_provider: {
        userId,
        provider: input.provider,
      },
    },
    create: {
      userId,
      provider: input.provider,
      accountEmail: input.accountEmail ?? null,
      accessTokenEncrypted: accessTokenEncrypted ?? null,
      refreshTokenEncrypted: refreshTokenEncrypted ?? null,
      icalFeedTokenHash: icalFeedTokenHash ?? null,
      syncDirection: input.syncDirection,
      isEnabled: input.isEnabled,
      lastSyncedAt: new Date(),
    },
    update: {
      ...(input.accountEmail !== undefined ? { accountEmail: input.accountEmail } : {}),
      ...(accessTokenEncrypted !== undefined ? { accessTokenEncrypted } : {}),
      ...(refreshTokenEncrypted !== undefined ? { refreshTokenEncrypted } : {}),
      ...(icalFeedTokenHash !== undefined ? { icalFeedTokenHash } : {}),
      syncDirection: input.syncDirection,
      isEnabled: input.isEnabled,
      lastSyncedAt: new Date(),
    },
  });

  return {
    id: record.id,
    provider: record.provider,
    accountEmail: record.accountEmail,
    syncDirection: record.syncDirection,
    isEnabled: record.isEnabled,
    lastSyncedAt: record.lastSyncedAt,
    icalFeedToken: rawIcalToken, // Chỉ trả về 1 lần khi tạo mới/tái sinh
    icalFeedUrl: rawIcalToken ? `/api/calendar/ical?token=${rawIcalToken}` : null,
  };
}

export async function buildUserTaskIcalFeed(userId: string): Promise<string> {
  const tasks = await prisma.task.findMany({
    where: {
      dueDate: { not: null },
      status: { not: "CANCELLED" },
      OR: [{ assigneeId: userId }, { creatorId: userId }],
    },
    select: {
      id: true,
      title: true,
      description: true,
      dueDate: true,
      startedAt: true,
      status: true,
      project: { select: { key: true } },
    },
    orderBy: { dueDate: "asc" },
    take: 300,
  });

  const events: CalendarEventItem[] = tasks
    .filter((t) => t.dueDate !== null)
    .map((t) => ({
      uid: `task-${t.id}`,
      summary: t.title,
      description: t.description,
      startDate: t.startedAt ?? t.dueDate!,
      endDate: t.dueDate!,
      status: t.status,
      projectKey: t.project.key,
    }));

  return generateIcalFeed(events, "KZTEK Work — Lịch Công Việc & Milestone");
}
