"use client";

import { FolderKanban, CheckCircle2, AlertTriangle, ShieldAlert } from "lucide-react";
import type { PortfolioSummaryResponse } from "@/contracts/wave3-plan11-enterprise";

interface PortfolioKpiCardsProps {
  totals: PortfolioSummaryResponse["totals"];
  durationMs: number;
}

export function PortfolioKpiCards({ totals, durationMs }: PortfolioKpiCardsProps) {
  const cards = [
    {
      label: "Tổng danh mục dự án",
      value: String(totals.totalProjects),
      sub: `Điểm TB: ${Math.round(totals.avgHealthScore)}/100 • ${Math.round(durationMs)}ms`,
      icon: FolderKanban,
      tone: "text-accent bg-accent/12 border-accent/30",
    },
    {
      label: "Khỏe mạnh (GREEN ≥ 80)",
      value: String(totals.greenCount),
      sub: "Đúng tiến độ & đạt cam kết SLA",
      icon: CheckCircle2,
      tone: "text-emerald-700 dark:text-emerald-300 bg-emerald-500/12 border-emerald-500/30",
    },
    {
      label: "Cần chú ý (AMBER 50–79)",
      value: String(totals.amberCount),
      sub: `${totals.overdueTasks} đầu việc quá hạn`,
      icon: AlertTriangle,
      tone: "text-amber-800 dark:text-amber-300 bg-amber-500/12 border-amber-500/30",
    },
    {
      label: "Báo động (RED < 50)",
      value: String(totals.redCount),
      sub: `${totals.slaBreachedTickets} vi phạm SLA toàn hệ thống`,
      icon: ShieldAlert,
      tone: "text-red-700 dark:text-red-300 bg-red-500/12 border-red-500/30",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-line bg-surface p-4 flex items-start justify-between gap-3"
          >
            <div className="min-w-0 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted truncate">
                {card.label}
              </p>
              <p className="text-2xl font-black font-mono tabular-nums text-foreground">
                {card.value}
              </p>
              <p className="text-[11px] text-muted truncate">{card.sub}</p>
            </div>
            <div
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border shrink-0 ${card.tone}`}
            >
              <Icon className="h-5 w-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
