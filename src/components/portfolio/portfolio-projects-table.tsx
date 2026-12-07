"use client";

import { useState } from "react";
import Link from "next/link";
import { Info, Search, ExternalLink } from "lucide-react";
import type { HealthStatus, PortfolioProjectItem } from "@/contracts/wave3-plan11-enterprise";
import {
  computeBr17TooltipLines,
  filterPortfolioProjects,
  healthStatusMeta,
} from "@/lib/wave3-ui-logic";

interface PortfolioProjectsTableProps {
  projects: PortfolioProjectItem[];
}

export function PortfolioProjectsTable({ projects }: PortfolioProjectsTableProps) {
  const [query, setQuery] = useState("");
  const [healthFilter, setHealthFilter] = useState<"ALL" | HealthStatus>("ALL");

  const rows = filterPortfolioProjects(projects, query, healthFilter);

  return (
    <div className="rounded-2xl border border-line bg-surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-2/50 px-4 py-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm dự án theo tên hoặc mã..."
            className="h-9 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-xs text-foreground focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", "GREEN", "AMBER", "RED"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setHealthFilter(status)}
              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                healthFilter === status
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-surface text-muted hover:text-foreground"
              }`}
            >
              {status === "ALL" ? `Tất cả (${projects.length})` : status}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-xs" style={{ tableLayout: "fixed" }}>
          <thead className="border-b border-line bg-surface-2/70 text-left text-[11px] uppercase text-muted">
            <tr>
              <th className="w-[260px] px-4 py-3 whitespace-nowrap">Dự án</th>
              <th className="w-[132px] px-3 py-3 whitespace-nowrap">Đèn sức khỏe</th>
              <th className="w-[96px] px-3 py-3 text-right whitespace-nowrap">Điểm BR-17</th>
              <th className="w-[124px] px-3 py-3 whitespace-nowrap">Tiến độ</th>
              <th className="w-[84px] px-3 py-3 text-right whitespace-nowrap">Quá hạn</th>
              <th className="w-[80px] px-3 py-3 text-right whitespace-nowrap">SLA lỗi</th>
              <th className="w-[64px] px-3 py-3 text-right whitespace-nowrap">Mở</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted">
                  Không có dự án nào khớp điều kiện lọc.
                </td>
              </tr>
            ) : (
              rows.map((p) => {
                const meta = healthStatusMeta(p.healthStatus);
                const formulaTooltip = computeBr17TooltipLines(p).join("\n");
                return (
                  <tr key={p.id} className="hover:bg-surface-2/50">
                    <td className="px-4 py-3 overflow-hidden">
                      <div className="flex items-center gap-2 min-w-0 overflow-hidden">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: p.color || "#D94814" }}
                        />
                        <span className="font-mono text-[11px] font-bold text-muted shrink-0 whitespace-nowrap">
                          {p.key}
                        </span>
                        <span
                          title={p.name}
                          className="min-w-0 font-bold text-foreground overflow-hidden text-ellipsis whitespace-nowrap"
                        >
                          {p.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 overflow-hidden">
                      <span
                        title={formulaTooltip}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold cursor-help whitespace-nowrap ${meta.badgeClass}`}
                      >
                        <span className={`h-2 w-2 rounded-full shrink-0 ${meta.dotClass}`} />
                        <span>{p.healthStatus}</span>
                        <Info className="h-3 w-3 opacity-70 shrink-0" />
                      </span>
                    </td>
                    <td
                      title={formulaTooltip}
                      className="px-3 py-3 text-right font-mono font-bold tabular-nums text-foreground cursor-help"
                    >
                      {Math.round(p.healthScore)}/100
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 rounded-full bg-surface-3 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-accent"
                            style={{ width: `${Math.min(100, Math.round(p.avgProgress))}%` }}
                          />
                        </div>
                        <span className="w-9 text-right font-mono text-[11px] tabular-nums text-muted">
                          {Math.round(p.avgProgress)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      <span className={p.overdueTasks > 0 ? "font-bold text-red-600 dark:text-red-400" : "text-muted"}>
                        {p.overdueTasks}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      <span className={p.slaBreachedTickets > 0 ? "font-bold text-amber-700 dark:text-amber-300" : "text-muted"}>
                        {p.slaBreachedTickets}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <Link
                        href={`/board?projectId=${p.id}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-2 text-muted hover:border-accent hover:text-foreground"
                        title={`Mở Board ${p.name}`}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
