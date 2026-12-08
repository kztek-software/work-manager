"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Download,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  FileText,
  FileSpreadsheet,
} from "lucide-react";
import type { PortfolioSummaryResponse } from "@/contracts/wave3-plan11-enterprise";
import { SovereignShieldBadge } from "@/components/ai/sovereign-shield-badge";
import { PortfolioKpiCards } from "./portfolio-kpi-cards";
import { PortfolioProjectsTable } from "./portfolio-projects-table";
import { OkrTreePanel, type CompanyOkrRow } from "./okr-tree-panel";
import { MobileExecutiveDigest } from "@/components/mobile/mobile-executive-digest";

export function PortfolioCommandCenter() {
  const [summary, setSummary] = useState<PortfolioSummaryResponse | null>(null);
  const [okrs, setOkrs] = useState<CompanyOkrRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<string | null>(null);
  const [mobileMode, setMobileMode] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, okrRes] = await Promise.all([
        fetch("/api/portfolio/summary"),
        fetch("/api/okrs"),
      ]);
      if (sumRes.ok) {
        const data = await sumRes.json();
        setSummary(data);
      }
      if (okrRes.ok) {
        const okrData = await okrRes.json();
        setOkrs(Array.isArray(okrData.okrs) ? okrData.okrs : []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  function handleExport(format: "pdf" | "docx" | "xlsx") {
    setExporting(format);
    const url = `/api/portfolio/export?format=${format}`;
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `bao-cao-giao-ban-portfolio.${format}`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => setExporting(null), 900);
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-accent/15 text-accent border border-accent/30 shrink-0">
            <Briefcase className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-foreground tracking-tight truncate">
                Tổng Quan Dự Án &amp; Mục Tiêu
              </h1>
              <SovereignShieldBadge compact />
            </div>
            <p className="text-xs text-muted">
              Giám sát sức khỏe 100+ dự án theo công thức BR-17, cây Company OKRs &amp; xuất báo cáo giao ban 1 chạm
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport("pdf")}
            disabled={Boolean(exporting)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent hover:bg-accent-hover px-3 py-2 text-xs font-bold text-white shadow-sm cursor-pointer disabled:opacity-60"
            title="Xuất Báo cáo Giao ban định dạng PDF"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting === "pdf" ? "Đang xuất..." : "Xuất PDF"}</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport("docx")}
            disabled={Boolean(exporting)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-2 cursor-pointer"
            title="Xuất Báo cáo Giao ban định dạng Word DOCX"
          >
            <FileText className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            <span>DOCX</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport("xlsx")}
            disabled={Boolean(exporting)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-2 cursor-pointer"
            title="Xuất bảng Portfolio định dạng Excel XLSX"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>XLSX</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
              mobileMode
                ? "border-accent bg-accent/12 text-accent"
                : "border-line bg-surface text-muted hover:text-foreground"
            }`}
            title="Chuyển chế độ Mobile Executive Digest"
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Mobile Digest</span>
          </button>
          <Link
            href="/security"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-foreground hover:border-accent"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span className="hidden sm:inline">Bảo mật ASVS L2</span>
          </Link>
          <button
            type="button"
            onClick={() => void loadAll()}
            aria-label="Làm mới Portfolio"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-muted hover:text-foreground cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {mobileMode ? (
        <div className="max-w-md mx-auto">
          <MobileExecutiveDigest summary={summary} />
        </div>
      ) : (
        <>
          <div className="md:hidden">
            <MobileExecutiveDigest summary={summary} />
          </div>

          <div className="hidden md:block space-y-5">
            {summary && (
              <PortfolioKpiCards totals={summary.totals} durationMs={summary.durationMs} />
            )}

            <div className="grid grid-cols-1 xl:grid-cols-[1fr_420px] gap-5 items-start">
              <PortfolioProjectsTable projects={summary?.projects ?? []} />
              <OkrTreePanel okrs={okrs} projects={summary?.projects ?? []} onCreated={() => void loadAll()} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
