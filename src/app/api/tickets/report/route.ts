import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import {
  buildTicketScopeWhere,
  canUseTicketModule,
  getTicketAccess,
  ticketRouteError,
} from "@/lib/ticket-access";
import { TICKET_STATUS_META } from "@/lib/ticket-status";

const DAY_MS = 86_400_000;

function parseDateBounds(searchParams: URLSearchParams): {
  fromDate: Date | null;
  toDate: Date | null;
  range: string;
} {
  const range = (searchParams.get("range") || "30D").toUpperCase();
  const fromRaw = searchParams.get("from");
  const toRaw = searchParams.get("to");
  const now = new Date();

  if (range === "CUSTOM") {
    const fromDate = fromRaw ? new Date(`${fromRaw}T00:00:00`) : null;
    const toDate = toRaw ? new Date(`${toRaw}T23:59:59.999`) : null;
    return {
      fromDate: fromDate && !isNaN(fromDate.getTime()) ? fromDate : null,
      toDate: toDate && !isNaN(toDate.getTime()) ? toDate : null,
      range,
    };
  }

  if (range === "ALL") {
    return { fromDate: null, toDate: null, range };
  }

  if (range === "THIS_MONTH") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return { fromDate: start, toDate: now, range };
  }

  const days = range === "7D" ? 7 : range === "90D" ? 90 : 30;
  const start = new Date(now.getTime() - days * DAY_MS);
  start.setHours(0, 0, 0, 0);
  return { fromDate: start, toDate: now, range };
}

function formatDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export const GET = withApiAuth(async (req, _ctx, user) => {
  try {
    const access = await getTicketAccess(user);
    if (!canUseTicketModule(access)) {
      return NextResponse.json(
        { error: "Bạn không có quyền xem báo cáo Ticket khách hàng" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const rawProject = (searchParams.get("projectId") || "ALL").trim();
    const upperProject = rawProject.toUpperCase();
    const { fromDate, toDate, range } = parseDateBounds(searchParams);

    const scopeWhere = buildTicketScopeWhere(access);
    const whereAnd: Record<string, unknown>[] = [scopeWhere as Record<string, unknown>];

    if (upperProject === "UNASSIGNED") {
      if (!access.canAssign) {
        return NextResponse.json(
          { error: "Chỉ người điều phối mới xem được báo cáo ticket chưa gán dự án" },
          { status: 403 }
        );
      }
      whereAnd.push({ projectId: null });
    } else if (upperProject !== "ALL" && rawProject) {
      whereAnd.push({ projectId: rawProject });
    }

    if (fromDate || toDate) {
      const createdAt: Record<string, Date> = {};
      if (fromDate) createdAt.gte = fromDate;
      if (toDate) createdAt.lte = toDate;
      whereAnd.push({ createdAt });
    }

    const tickets = await prisma.customerTicket.findMany({
      where: { AND: whereAnd },
      include: {
        project: { select: { id: true, key: true, name: true } },
        assignee: { select: { id: true, name: true, avatarColor: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const total = tickets.length;
    const closedTickets = tickets.filter((t) => t.status === "CLOSED" || t.status === "RESOLVED");
    const cancelledTickets = tickets.filter((t) => t.status === "CANCELLED" || t.status === "REJECTED");
    const activeTickets = tickets.filter(
      (t) =>
        t.status !== "CLOSED" &&
        t.status !== "RESOLVED" &&
        t.status !== "CANCELLED" &&
        t.status !== "REJECTED"
    );

    const effectiveTotal = total - cancelledTickets.length;
    const resolutionRate =
      effectiveTotal > 0 ? Math.round((closedTickets.length / effectiveTotal) * 100) : 0;

    // Thời gian phản hồi đầu tiên TB (giờ)
    const firstRespHours: number[] = [];
    for (const t of tickets) {
      const ackTime = t.slaFirstRespondedAt ?? t.acknowledgedAt;
      if (ackTime) {
        const diffH = (ackTime.getTime() - t.createdAt.getTime()) / 3_600_000;
        if (diffH >= 0) firstRespHours.push(diffH);
      }
    }
    const avgFirstResponseHours =
      firstRespHours.length > 0
        ? Math.round((firstRespHours.reduce((a, b) => a + b, 0) / firstRespHours.length) * 10) / 10
        : null;

    // Thời gian đóng/xử lý TB (giờ)
    const resolveHours: number[] = [];
    for (const t of closedTickets) {
      if (t.resolvedAt) {
        const diffH = (t.resolvedAt.getTime() - t.createdAt.getTime()) / 3_600_000;
        if (diffH >= 0) resolveHours.push(diffH);
      }
    }
    const avgResolutionHours =
      resolveHours.length > 0
        ? Math.round((resolveHours.reduce((a, b) => a + b, 0) / resolveHours.length) * 10) / 10
        : null;

    // CSAT & SLA
    const csatRated = tickets.filter((t) => typeof t.csatRating === "number" && t.csatRating > 0);
    const avgCsatRating =
      csatRated.length > 0
        ? Math.round(
            (csatRated.reduce((s, t) => s + (t.csatRating ?? 0), 0) / csatRated.length) * 10
          ) / 10
        : null;
    const nowMs = Date.now();
    const slaBreachedCount = tickets.filter((t) => {
      if (t.slaBreachSentAt) return true;
      if (
        t.slaResolutionDueAt &&
        t.status !== "CLOSED" &&
        t.status !== "CANCELLED" &&
        t.slaResolutionDueAt.getTime() < nowMs
      ) {
        return true;
      }
      return false;
    }).length;

    // Phân bổ trạng thái
    const statusOrder = ["OPEN", "ACKNOWLEDGED", "TRIAGED", "IN_PROGRESS", "CLOSED", "CANCELLED"] as const;
    const byStatus = statusOrder.map((st) => ({
      key: st,
      label: TICKET_STATUS_META[st]?.label ?? st,
      count: tickets.filter((t) => t.status === st).length,
    }));

    // Phân bổ loại sự cố
    const typeDefs = [
      { key: "BUG", label: "Báo lỗi phần mềm" },
      { key: "SUPPORT", label: "Hỗ trợ kỹ thuật" },
      { key: "INQUIRY", label: "Tư vấn / Hỏi đáp" },
      { key: "FEATURE_REQ", label: "Yêu cầu tính năng" },
    ];
    const byType = typeDefs.map((td) => ({
      key: td.key,
      label: td.label,
      count: tickets.filter((t) => t.type === td.key).length,
    }));

    // Phân bổ mức độ ưu tiên
    const prioDefs = [
      { key: "URGENT", label: "Khẩn cấp" },
      { key: "HIGH", label: "Cao" },
      { key: "MEDIUM", label: "Trung bình" },
      { key: "LOW", label: "Thấp" },
    ];
    const byPriority = prioDefs.map((pd) => ({
      key: pd.key,
      label: pd.label,
      count: tickets.filter((t) => t.priority === pd.key).length,
    }));

    // Thống kê theo dự án
    const projMap = new Map<
      string,
      { projectId: string; projectKey: string; projectName: string; total: number; open: number; closed: number; cancelled: number }
    >();
    for (const t of tickets) {
      const pid = t.project?.id ?? "__UNASSIGNED__";
      const entry = projMap.get(pid) ?? {
        projectId: pid,
        projectKey: t.project?.key ?? "CHỜ",
        projectName: t.project?.name ?? "Chưa gán dự án (chờ điều phối)",
        total: 0,
        open: 0,
        closed: 0,
        cancelled: 0,
      };
      entry.total += 1;
      if (t.status === "CLOSED" || t.status === "RESOLVED") entry.closed += 1;
      else if (t.status === "CANCELLED" || t.status === "REJECTED") entry.cancelled += 1;
      else entry.open += 1;
      projMap.set(pid, entry);
    }
    const byProject = Array.from(projMap.values())
      .map((p) => {
        const eff = p.total - p.cancelled;
        return {
          ...p,
          resolutionRate: eff > 0 ? Math.round((p.closed / eff) * 100) : 0,
        };
      })
      .sort((a, b) => b.total - a.total);

    // Hiệu suất theo nhân sự xử lý
    const assigneeMap = new Map<
      string,
      {
        userId: string;
        name: string;
        avatarColor: string;
        total: number;
        open: number;
        closed: number;
        resolveHoursSum: number;
        resolveCount: number;
      }
    >();
    for (const t of tickets) {
      const uid = t.assignee?.id ?? "__UNASSIGNED__";
      const entry = assigneeMap.get(uid) ?? {
        userId: uid,
        name: t.assignee?.name ?? "Chưa gán người xử lý",
        avatarColor: t.assignee?.avatarColor ?? "#94A3B8",
        total: 0,
        open: 0,
        closed: 0,
        resolveHoursSum: 0,
        resolveCount: 0,
      };
      entry.total += 1;
      if (t.status === "CLOSED" || t.status === "RESOLVED") {
        entry.closed += 1;
        if (t.resolvedAt) {
          const diffH = (t.resolvedAt.getTime() - t.createdAt.getTime()) / 3_600_000;
          if (diffH >= 0) {
            entry.resolveHoursSum += diffH;
            entry.resolveCount += 1;
          }
        }
      } else if (t.status !== "CANCELLED" && t.status !== "REJECTED") {
        entry.open += 1;
      }
      assigneeMap.set(uid, entry);
    }
    const byAssignee = Array.from(assigneeMap.values())
      .map((a) => ({
        userId: a.userId,
        name: a.name,
        avatarColor: a.avatarColor,
        total: a.total,
        open: a.open,
        closed: a.closed,
        avgResolutionHours:
          a.resolveCount > 0 ? Math.round((a.resolveHoursSum / a.resolveCount) * 10) / 10 : null,
      }))
      .sort((a, b) => b.total - a.total);

    // Xu hướng theo ngày (tối đa 14-31 mốc gần nhất)
    const trendEnd = toDate ?? new Date();
    const trendStart =
      fromDate ??
      (tickets.length > 0
        ? new Date(Math.min(...tickets.map((t) => t.createdAt.getTime())))
        : new Date(trendEnd.getTime() - 13 * DAY_MS));
    const spanDays = Math.max(1, Math.ceil((trendEnd.getTime() - trendStart.getTime()) / DAY_MS));
    const bucketSize = spanDays > 31 ? 7 : 1; // > 31 ngày gom theo tuần

    const trendBuckets = new Map<string, { date: string; label: string; created: number; closed: number }>();
    const cursor = new Date(trendStart);
    cursor.setHours(0, 0, 0, 0);
    while (cursor.getTime() <= trendEnd.getTime() && trendBuckets.size < 32) {
      const key = formatDayKey(cursor);
      const label = `${cursor.getDate()}/${cursor.getMonth() + 1}`;
      trendBuckets.set(key, { date: key, label, created: 0, closed: 0 });
      cursor.setDate(cursor.getDate() + bucketSize);
    }
    const bucketKeys = Array.from(trendBuckets.keys());
    const findBucket = (d: Date) => {
      const k = formatDayKey(d);
      if (trendBuckets.has(k)) return trendBuckets.get(k)!;
      for (let i = bucketKeys.length - 1; i >= 0; i--) {
        if (bucketKeys[i] <= k) return trendBuckets.get(bucketKeys[i])!;
      }
      return bucketKeys.length > 0 ? trendBuckets.get(bucketKeys[0])! : null;
    };

    for (const t of tickets) {
      const bCreated = findBucket(t.createdAt);
      if (bCreated) bCreated.created += 1;
      if ((t.status === "CLOSED" || t.status === "RESOLVED") && t.resolvedAt) {
        const bClosed = findBucket(t.resolvedAt);
        if (bClosed) bClosed.closed += 1;
      }
    }

    const rows = tickets.map((t) => ({
      trackingCode: t.trackingCode,
      title: t.title,
      status: TICKET_STATUS_META[t.status as keyof typeof TICKET_STATUS_META]?.label ?? t.status,
      type: typeDefs.find((x) => x.key === t.type)?.label ?? t.type,
      priority: prioDefs.find((x) => x.key === t.priority)?.label ?? t.priority,
      projectName: t.project ? `${t.project.name} (${t.project.key})` : "Chưa gán dự án",
      customerName: t.customerName,
      customerCompany: t.customerCompany ?? "",
      customerEmail: t.customerEmail,
      assigneeName: t.assignee?.name ?? "Chưa gán",
      createdAt: t.createdAt.toISOString(),
      resolvedAt: t.resolvedAt ? t.resolvedAt.toISOString() : null,
      csatRating: t.csatRating ?? null,
    }));

    return NextResponse.json({
      range,
      summary: {
        total,
        open: activeTickets.length,
        closed: closedTickets.length,
        cancelled: cancelledTickets.length,
        resolutionRate,
        avgFirstResponseHours,
        avgResolutionHours,
        avgCsatRating,
        csatCount: csatRated.length,
        slaBreachedCount,
      },
      trend: Array.from(trendBuckets.values()),
      byStatus,
      byType,
      byPriority,
      byProject,
      byAssignee,
      rows,
    });
  } catch (error) {
    return ticketRouteError(error, "Lỗi tải báo cáo ticket:", "Không thể tải báo cáo ticket");
  }
});
