import { prisma } from "./prisma";
import {
  FieldPolicyGuard,
  type PolicyUserContext,
} from "./security/field-policy-guard";
import { generateKztekPdfBuffer } from "./pdf-generator";
import { generateKztekDocxBuffer } from "./docx-generator";
import { buildSimpleXlsxBuffer } from "./xlsx-mini";
import { sanitizeSpreadsheetCell } from "./excel-csv-io";
import type {
  HealthStatus,
  PortfolioProjectItem,
  PortfolioSummaryResponse,
} from "@/contracts/wave3-plan11-enterprise";

export interface RawPortfolioProjectInput {
  id: string;
  key: string;
  name: string;
  status: string;
  color: string;
  budgetHours?: number | null;
  costRate?: number | null;
  targetEndDate?: Date | string | null;
  healthOverride?: string | null;
  projectRole?: string | null;
  totalTasks: number;
  doneTasks: number;
  overdueTasks: number;
  blockedTasks: number;
  avgProgress: number;
  loggedHours: number;
  slaBreachedTickets: number;
}

export interface HealthScoreBreakdown {
  healthScore: number;
  healthStatus: HealthStatus;
  progressScore: number;
  scheduleScore: number;
  slaBudgetScore: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function normalizeOverride(override?: string | null): HealthStatus | null {
  if (!override) return null;
  const upper = override.toUpperCase();
  if (upper === "GREEN" || upper === "AMBER" || upper === "RED") return upper;
  return null;
}

/**
 * Công thức chấm điểm sức khỏe dự án chuẩn BR-17 (0–100):
 * - Tiến độ (40%): avgProgress * 0.40
 * - Tiến độ thời gian (30%): max(0, 100 - overdueRatio * 150) * 0.30
 * - SLA & Ngân sách (30%): max(0, 100 - slaBreachPenalty - budgetOverrunPenalty) * 0.30
 * Ngưỡng: GREEN (>= 80), AMBER (50–79), RED (< 50).
 */
export function computeProjectHealthScore(
  input: Pick<
    RawPortfolioProjectInput,
    | "avgProgress"
    | "totalTasks"
    | "overdueTasks"
    | "slaBreachedTickets"
    | "loggedHours"
    | "budgetHours"
    | "healthOverride"
  >
): HealthScoreBreakdown {
  const avgProgress = clamp(Number(input.avgProgress) || 0, 0, 100);
  const progressScore = round1(avgProgress * 0.4);

  const overdueRatio =
    input.totalTasks > 0 ? clamp(input.overdueTasks / input.totalTasks, 0, 1) : 0;
  const scheduleRaw = Math.max(0, 100 - overdueRatio * 150);
  const scheduleScore = round1(scheduleRaw * 0.3);

  const slaBreachPenalty = Math.min(60, Math.max(0, input.slaBreachedTickets) * 15);
  let budgetOverrunPenalty = 0;
  if (
    typeof input.budgetHours === "number" &&
    input.budgetHours > 0 &&
    input.loggedHours > input.budgetHours
  ) {
    budgetOverrunPenalty = Math.min(
      50,
      ((input.loggedHours - input.budgetHours) / input.budgetHours) * 100
    );
  }
  const slaBudgetRaw = Math.max(0, 100 - slaBreachPenalty - budgetOverrunPenalty);
  const slaBudgetScore = round1(slaBudgetRaw * 0.3);

  const healthScore = round1(clamp(progressScore + scheduleScore + slaBudgetScore, 0, 100));
  const computedStatus: HealthStatus =
    healthScore >= 80 ? "GREEN" : healthScore >= 50 ? "AMBER" : "RED";

  const override = normalizeOverride(input.healthOverride);
  return {
    healthScore,
    healthStatus: override ?? computedStatus,
    progressScore,
    scheduleScore,
    slaBudgetScore,
  };
}

/**
 * Đánh giá hàng loạt 100+ dự án trong bộ nhớ & áp dụng FieldPolicyGuard (US-012).
 */
export function evaluatePortfolioBatch(
  projects: RawPortfolioProjectInput[],
  user: PolicyUserContext
): PortfolioSummaryResponse {
  const startedAt = performance.now();

  let greenCount = 0;
  let amberCount = 0;
  let redCount = 0;
  let healthSum = 0;
  let totalTasks = 0;
  let overdueTasks = 0;
  let slaBreachedTickets = 0;

  const items: PortfolioProjectItem[] = projects.map((p) => {
    const score = computeProjectHealthScore(p);
    if (score.healthStatus === "GREEN") greenCount += 1;
    else if (score.healthStatus === "AMBER") amberCount += 1;
    else redCount += 1;

    healthSum += score.healthScore;
    totalTasks += p.totalTasks;
    overdueTasks += p.overdueTasks;
    slaBreachedTickets += p.slaBreachedTickets;

    const estimatedCost =
      typeof p.costRate === "number" && p.costRate > 0
        ? round1(p.loggedHours * p.costRate)
        : null;

    const rawItem: Record<string, unknown> = {
      id: p.id,
      key: p.key,
      name: p.name,
      status: p.status,
      color: p.color,
      healthScore: score.healthScore,
      healthStatus: score.healthStatus,
      healthOverride: normalizeOverride(p.healthOverride),
      progressScore: score.progressScore,
      scheduleScore: score.scheduleScore,
      slaBudgetScore: score.slaBudgetScore,
      avgProgress: round1(clamp(p.avgProgress, 0, 100)),
      totalTasks: p.totalTasks,
      doneTasks: p.doneTasks,
      overdueTasks: p.overdueTasks,
      blockedTasks: p.blockedTasks,
      slaBreachedTickets: p.slaBreachedTickets,
      loggedHours: round1(p.loggedHours),
      targetEndDate: p.targetEndDate
        ? typeof p.targetEndDate === "string"
          ? p.targetEndDate
          : p.targetEndDate.toISOString()
        : null,
      budgetHours: p.budgetHours ?? null,
      costRate: p.costRate ?? null,
      estimatedCost,
    };

    const projectRole = p.projectRole ?? user.projectRoles?.[p.id] ?? null;
    return FieldPolicyGuard.sanitizePortfolioItem(
      rawItem,
      user,
      projectRole
    ) as unknown as PortfolioProjectItem;
  });

  const durationMs = round1(performance.now() - startedAt);
  return {
    generatedAt: new Date().toISOString(),
    durationMs,
    totals: {
      totalProjects: items.length,
      greenCount,
      amberCount,
      redCount,
      avgHealthScore: items.length > 0 ? round1(healthSum / items.length) : 100,
      totalTasks,
      overdueTasks,
      slaBreachedTickets,
    },
    projects: items,
  };
}

interface AggTaskRow {
  projectId: string;
  totalTasks: bigint | number;
  doneTasks: bigint | number;
  overdueTasks: bigint | number;
  blockedTasks: bigint | number;
  avgProgress: number | null;
}

interface AggTimeTicketRow {
  projectId: string;
  loggedSec: bigint | number;
  slaBreached: bigint | number;
}

/**
 * Truy vấn gộp 2 câu lệnh SQL song song (0 N+1 query, P95 < 120ms cho 100+ dự án).
 */
export async function getExecutivePortfolioSummary(
  user: PolicyUserContext,
  options?: { statusFilter?: string; healthFilter?: HealthStatus }
): Promise<PortfolioSummaryResponse> {
  const startedAt = performance.now();
  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";

  const projects = await prisma.project.findMany({
    where: {
      ...(options?.statusFilter ? { status: options.statusFilter } : {}),
      ...(isAdmin
        ? {}
        : {
            members: {
              some: { userId: user.id },
            },
          }),
    },
    select: {
      id: true,
      key: true,
      name: true,
      status: true,
      budgetHours: true,
      costRate: true,
      targetEndDate: true,
      healthOverride: true,
      members: {
        where: { userId: user.id },
        select: { role: true },
        take: 1,
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 250,
  });

  if (projects.length === 0) {
    return evaluatePortfolioBatch([], user);
  }

  const projectIds = projects.map((p) => p.id);

  // Tối đa 2 câu lệnh SQL gộp song song (Promise.all) — tuyệt đối không N+1
  const [taskAggs, timeAndSlaAggs] = await Promise.all([
    prisma.$queryRaw<AggTaskRow[]>`
      SELECT
        "projectId",
        COUNT(*) FILTER (WHERE "status" <> 'CANCELLED')::bigint AS "totalTasks",
        COUNT(*) FILTER (WHERE "status" = 'DONE')::bigint AS "doneTasks",
        COUNT(*) FILTER (
          WHERE "status" NOT IN ('DONE', 'CANCELLED')
            AND "dueDate" IS NOT NULL
            AND "dueDate" < NOW()
        )::bigint AS "overdueTasks",
        COUNT(*) FILTER (WHERE "status" = 'BLOCKED')::bigint AS "blockedTasks",
        COALESCE(AVG("progressPercent") FILTER (WHERE "status" <> 'CANCELLED'), 0)::float AS "avgProgress"
      FROM "Task"
      WHERE "projectId" = ANY(${projectIds}::text[])
      GROUP BY "projectId"
    `,
    prisma.$queryRaw<AggTimeTicketRow[]>`
      SELECT
        p."id" AS "projectId",
        COALESCE(tl."loggedSec", 0)::bigint AS "loggedSec",
        COALESCE(tk."slaBreached", 0)::bigint AS "slaBreached"
      FROM "Project" p
      LEFT JOIN (
        SELECT t."projectId", SUM(l."durationSec")::bigint AS "loggedSec"
        FROM "TimeLog" l
        INNER JOIN "Task" t ON t."id" = l."taskId"
        WHERE t."projectId" = ANY(${projectIds}::text[])
        GROUP BY t."projectId"
      ) tl ON tl."projectId" = p."id"
      LEFT JOIN (
        SELECT "projectId", COUNT(*)::bigint AS "slaBreached"
        FROM "CustomerTicket"
        WHERE "projectId" = ANY(${projectIds}::text[])
          AND "status" NOT IN ('RESOLVED', 'CLOSED', 'REJECTED')
          AND "slaResolutionDueAt" IS NOT NULL
          AND "slaResolutionDueAt" < NOW()
        GROUP BY "projectId"
      ) tk ON tk."projectId" = p."id"
      WHERE p."id" = ANY(${projectIds}::text[])
    `,
  ]);

  const taskMap = new Map(taskAggs.map((r) => [r.projectId, r]));
  const timeSlaMap = new Map(timeAndSlaAggs.map((r) => [r.projectId, r]));

  const rawInputs: RawPortfolioProjectInput[] = projects.map((p) => {
    const t = taskMap.get(p.id);
    const ts = timeSlaMap.get(p.id);
    return {
      id: p.id,
      key: p.key,
      name: p.name,
      status: p.status,
      color: "#D94814",
      budgetHours: p.budgetHours,
      costRate: p.costRate,
      targetEndDate: p.targetEndDate,
      healthOverride: p.healthOverride,
      projectRole: p.members[0]?.role ?? null,
      totalTasks: Number(t?.totalTasks ?? 0),
      doneTasks: Number(t?.doneTasks ?? 0),
      overdueTasks: Number(t?.overdueTasks ?? 0),
      blockedTasks: Number(t?.blockedTasks ?? 0),
      avgProgress: Number(t?.avgProgress ?? 0),
      loggedHours: Number(ts?.loggedSec ?? 0) / 3600,
      slaBreachedTickets: Number(ts?.slaBreached ?? 0),
    };
  });

  const summary = evaluatePortfolioBatch(rawInputs, user);
  summary.durationMs = round1(performance.now() - startedAt);

  if (options?.healthFilter) {
    summary.projects = summary.projects.filter(
      (item) => item.healthStatus === options.healthFilter
    );
  }
  return summary;
}

/**
 * Xuất Báo cáo Giao ban 1 chạm (DOCX / PDF / XLSX) thuần TypeScript, 0 phụ thuộc nhị phân ngoài.
 */
export function exportPortfolioReport(
  summary: PortfolioSummaryResponse,
  format: "docx" | "pdf" | "xlsx",
  authorName: string
): { buffer: Buffer; contentType: string; extension: string } {
  const dateStamp = summary.generatedAt.slice(0, 10);

  if (format === "xlsx") {
    const headers = [
      "Key",
      "Project Name",
      "Status",
      "Health",
      "Score",
      "Avg Progress (%)",
      "Total Tasks",
      "Done Tasks",
      "Overdue Tasks",
      "SLA Breached",
      "Logged Hours",
    ];
    const rows: string[][] = [
      headers,
      ...summary.projects.map((p) => [
        sanitizeSpreadsheetCell(p.key),
        sanitizeSpreadsheetCell(p.name),
        sanitizeSpreadsheetCell(p.status),
        sanitizeSpreadsheetCell(p.healthStatus),
        String(p.healthScore),
        String(p.avgProgress),
        String(p.totalTasks),
        String(p.doneTasks),
        String(p.overdueTasks),
        String(p.slaBreachedTickets),
        String(p.loggedHours),
      ]),
    ];
    return {
      buffer: buildSimpleXlsxBuffer("Executive Portfolio", rows),
      contentType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      extension: "xlsx",
    };
  }

  const lines = [
    `Tong so du an: ${summary.totals.totalProjects} (GREEN: ${summary.totals.greenCount} | AMBER: ${summary.totals.amberCount} | RED: ${summary.totals.redCount})`,
    `Diem suc khoe trung binh: ${summary.totals.avgHealthScore}/100 | Cong viec qua han: ${summary.totals.overdueTasks} | Ve vi pham SLA: ${summary.totals.slaBreachedTickets}`,
    "",
    ...summary.projects.map(
      (p) =>
        `[${p.healthStatus} ${p.healthScore}] ${p.key} - ${p.name}: Tien do ${p.avgProgress}%, Hoan thanh ${p.doneTasks}/${p.totalTasks}, Qua han ${p.overdueTasks}, Vi pham SLA ${p.slaBreachedTickets}`
    ),
  ];

  if (format === "pdf") {
    return {
      buffer: generateKztekPdfBuffer({
        title: `BAO CAO GIAO BAN EXECUTIVE PORTFOLIO (${dateStamp})`,
        subtitle: "KZTEK Work OS 3.0 — Danh gia suc khoe da du an BR-17",
        metadataLines: [`Nguoi xuat: ${authorName}`, `Thoi diem: ${summary.generatedAt}`],
        bodyLines: lines,
        footer: "Tai lieu noi bo KZTEK - Bao ve boi FieldPolicyGuard US-012",
      }),
      contentType: "application/pdf",
      extension: "pdf",
    };
  }

  const markdown = [
    `# Báo Cáo Giao Ban Executive Portfolio (${dateStamp})`,
    "",
    "## 1. Tổng Quan Danh Mục Dự Án",
    `- Tổng số dự án: **${summary.totals.totalProjects}** (GREEN: ${summary.totals.greenCount} | AMBER: ${summary.totals.amberCount} | RED: ${summary.totals.redCount})`,
    `- Điểm sức khỏe trung bình: **${summary.totals.avgHealthScore}/100**`,
    `- Tổng công việc quá hạn: **${summary.totals.overdueTasks}** | Vé vi phạm SLA: **${summary.totals.slaBreachedTickets}**`,
    "",
    "## 2. Chi Tiết Sức Khỏe Từng Dự Án (BR-17)",
    ...summary.projects.map(
      (p) =>
        `- **[${p.healthStatus} — ${p.healthScore}/100] ${p.key} — ${p.name}**: Tiến độ ${p.avgProgress}%, Hoàn thành ${p.doneTasks}/${p.totalTasks}, Quá hạn ${p.overdueTasks}, Vi phạm SLA ${p.slaBreachedTickets}`
    ),
  ].join("\n");

  return {
    buffer: generateKztekDocxBuffer({
      title: `Báo Cáo Giao Ban Executive Portfolio (${dateStamp})`,
      subtitle: "KZTEK Work OS 3.0 — Đánh giá sức khỏe đa dự án BR-17",
      projectName: "Executive Portfolio",
      authorName,
      markdown,
    }),
    contentType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    extension: "docx",
  };
}
