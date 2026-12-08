import { prisma } from "./prisma";
import { getExecutivePortfolioSummary } from "./portfolio-engine";
import type { PolicyUserContext } from "./security/field-policy-guard";
import type { WeeklySlaBriefingResponseSchema } from "@/contracts/wave3-plan11-enterprise";
import type { z } from "zod";

export type WeeklySlaBriefing = z.infer<typeof WeeklySlaBriefingResponseSchema>;

/**
 * Sinh Bản tin Giao ban Tuần SLA & CSAT (AI Weekly SLA & CSAT Briefing) cho Ban Giám đốc.
 * Chạy tổng hợp nhanh không N+1 và ưu tiên heuristic nội bộ để đảm bảo 0-byte egress ngoài LAN.
 */
export async function generateWeeklySlaBriefing(
  user: PolicyUserContext,
  periodDays = 7
): Promise<WeeklySlaBriefing> {
  const since = new Date(Date.now() - periodDays * 24 * 60 * 60 * 1000);

  const [portfolio, totalTickets, breachedTickets, csatAgg] = await Promise.all([
    getExecutivePortfolioSummary(user),
    prisma.customerTicket.count({
      where: { createdAt: { gte: since } },
    }),
    prisma.customerTicket.count({
      where: {
        createdAt: { gte: since },
        slaResolutionDueAt: { lt: new Date() },
        status: { notIn: ["RESOLVED", "CLOSED", "REJECTED"] },
      },
    }),
    prisma.ticketCsatReview.aggregate({
      where: { createdAt: { gte: since } },
      _avg: { rating: true },
      _count: { rating: true },
    }),
  ]);

  const slaCompliancePercent =
    totalTickets > 0
      ? Math.round(((totalTickets - breachedTickets) / totalTickets) * 1000) / 10
      : 100;

  const avgCsatRating =
    csatAgg._avg.rating !== null && csatAgg._avg.rating !== undefined
      ? Math.round(csatAgg._avg.rating * 100) / 100
      : null;

  const atRiskProjects = portfolio.projects
    .filter((p) => p.healthStatus === "RED" || p.healthStatus === "AMBER")
    .sort((a, b) => a.healthScore - b.healthScore)
    .slice(0, 10)
    .map((p) => ({
      id: p.id,
      key: p.key,
      name: p.name,
      healthStatus: p.healthStatus,
      healthScore: p.healthScore,
      overdueTasks: p.overdueTasks,
      slaBreachedTickets: p.slaBreachedTickets,
    }));

  const recommendations: string[] = [];
  if (portfolio.totals.redCount > 0) {
    recommendations.push(
      `Ưu tiên họp tháo gỡ ${portfolio.totals.redCount} dự án trạng thái RED (ưu tiên hàng đầu: ${atRiskProjects[0]?.key ?? "N/A"}).`
    );
  }
  if (slaCompliancePercent < 95) {
    recommendations.push(
      `Tỷ lệ tuân thủ SLA đạt ${slaCompliancePercent}% (< 95%): cần phân bổ thêm kỹ thuật viên cho ${breachedTickets} vé đang vi phạm SLA.`
    );
  }
  if (avgCsatRating !== null && avgCsatRating < 4.2) {
    recommendations.push(
      `Điểm hài lòng CSAT tuần đạt ${avgCsatRating}/5.0: rà soát các vé bị mở lại tự động và tăng cường kiểm soát chất lượng nghiệm thu.`
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      "Toàn bộ danh mục dự án và SLA vận hành ổn định trong ngưỡng mục tiêu; duy trì nhịp rà soát OKRs hàng tuần."
    );
  }

  const executiveSummary =
    `Trong ${periodDays} ngày qua, hệ thống ghi nhận ${portfolio.totals.totalProjects} dự án đang theo dõi ` +
    `(GREEN: ${portfolio.totals.greenCount}, AMBER: ${portfolio.totals.amberCount}, RED: ${portfolio.totals.redCount}), ` +
    `điểm sức khỏe trung bình ${portfolio.totals.avgHealthScore}/100. ` +
    `Tỷ lệ tuân thủ SLA đạt ${slaCompliancePercent}% (${totalTickets - breachedTickets}/${totalTickets} vé đúng hạn)` +
    (avgCsatRating !== null
      ? `, điểm CSAT trung bình ${avgCsatRating}/5.0 từ ${csatAgg._count.rating} đánh giá.`
      : `, chưa có đánh giá CSAT mới trong kỳ.`);

  return {
    generatedAt: new Date().toISOString(),
    periodDays,
    slaCompliancePercent,
    avgCsatRating,
    csatResponseCount: csatAgg._count.rating,
    atRiskProjects,
    executiveSummary,
    recommendations,
    provider: "local-heuristic",
  };
}
