"use client";

import Link from "next/link";
import { Download, ExternalLink, FileCheck2, Star } from "lucide-react";
import { format } from "date-fns";
import {
  evaluateDualSlaClock,
  isSafePortalAssetUrl,
  type PortalSlaClockStatus,
} from "./portal-sla-logic";
import { SlaCompactBadge } from "./sla-dual-clock";

export interface B2bTicketItem {
  id: string;
  trackingCode: string;
  title: string;
  description: string;
  type: string;
  status: string;
  priority: string;
  customerName: string;
  customerCompany?: string | null;
  slaFirstResponseDueAt?: string | null;
  slaResolutionDueAt?: string | null;
  slaPausedAt?: string | null;
  resolvedAt?: string | null;
  acceptancePdfUrl?: string | null;
  csatRating?: number | null;
  createdAt: string;
  project?: { id: string; name: string; key: string } | null;
}

interface B2bTicketsTableProps {
  tickets: B2bTicketItem[];
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  OPEN: { label: "Tiếp nhận", cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30" },
  TRIAGED: { label: "Phân công", cls: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30" },
  IN_PROGRESS: { label: "Đang xử lý", cls: "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30" },
  RESOLVED: { label: "Chờ nghiệm thu", cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" },
  CLOSED: { label: "Hoàn tất", cls: "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30" },
  REJECTED: { label: "Từ chối", cls: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30" },
};

export function resolveB2bTicketSla(t: B2bTicketItem): {
  overallStatus: PortalSlaClockStatus;
  formattedTime: string;
} {
  const res = evaluateDualSlaClock({
    createdAt: t.createdAt,
    status: t.status,
    priority: t.priority,
    slaFirstResponseDueAt: t.slaFirstResponseDueAt,
    slaResolutionDueAt: t.slaResolutionDueAt,
    slaPausedAt: t.slaPausedAt,
    resolvedAt: t.resolvedAt,
  });
  return {
    overallStatus: res.overallStatus,
    formattedTime: res.resolution.formattedTime,
  };
}

export function B2bTicketsTable({ tickets }: B2bTicketsTableProps) {
  if (tickets.length === 0) {
    return (
      <div className="p-10 rounded-2xl border border-line bg-surface text-center space-y-2">
        <p className="text-sm font-bold text-foreground">Không có phiếu hỗ trợ nào khớp bộ lọc</p>
        <p className="text-xs text-muted">
          Thử thay đổi bộ lọc trạng thái SLA, trạm hoặc từ khóa tìm kiếm.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Desktop / Tablet: Auto-Size * flexible table (R14.3) */}
      <div className="hidden md:block rounded-2xl border border-line bg-surface shadow-sm overflow-hidden">
        <table className="w-full table-auto border-collapse text-left">
          <thead>
            <tr className="border-b border-line bg-surface-2/80 text-[11px] font-bold uppercase tracking-wider text-muted">
              <th className="py-3 px-4 whitespace-nowrap w-[150px]">Mã phiếu</th>
              <th className="py-3 px-4">Sự cố & Trạm trực thuộc</th>
              <th className="py-3 px-3 whitespace-nowrap w-[130px]">Trạng thái</th>
              <th className="py-3 px-3 whitespace-nowrap w-[165px]">Cam kết SLA</th>
              <th className="py-3 px-3 whitespace-nowrap w-[90px] text-center">CSAT</th>
              <th className="py-3 px-4 whitespace-nowrap w-[150px] text-right">Biên bản PDF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70 text-xs">
            {tickets.map((t) => {
              const sla = resolveB2bTicketSla(t);
              const st = STATUS_BADGE[t.status] ?? { label: t.status, cls: "bg-surface-2 text-muted border-line" };
              const hasPdf = isSafePortalAssetUrl(t.acceptancePdfUrl);

              return (
                <tr key={t.id} className="hover:bg-surface-2/50 transition-colors">
                  <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                    <Link
                      href={`/portal/tickets/${encodeURIComponent(t.trackingCode)}`}
                      className="font-mono font-bold text-[#251C53] dark:text-indigo-300 hover:text-[#D94814] inline-flex items-center gap-1"
                    >
                      <span>{t.trackingCode}</span>
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </Link>
                    <div className="text-[10px] text-muted tabular-nums mt-0.5">
                      {format(new Date(t.createdAt), "HH:mm dd/MM/yyyy")}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 align-middle min-w-0">
                    <Link
                      href={`/portal/tickets/${encodeURIComponent(t.trackingCode)}`}
                      className="font-bold text-foreground hover:text-[#D94814] line-clamp-1"
                    >
                      {t.title}
                    </Link>
                    <div className="text-[11px] text-muted mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>{t.project?.name || t.customerCompany || "Trạm chung"}</span>
                      <span>•</span>
                      <span>{t.customerName}</span>
                    </div>
                  </td>

                  <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                    <span className={`px-2 py-0.5 rounded-md border text-[11px] font-bold inline-flex items-center ${st.cls}`}>
                      {st.label}
                    </span>
                  </td>

                  <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                    <SlaCompactBadge status={sla.overallStatus} formattedTime={sla.formattedTime} />
                  </td>

                  <td className="py-3.5 px-3 align-middle text-center whitespace-nowrap">
                    {t.csatRating ? (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        <span>{t.csatRating}/5</span>
                      </span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                    {hasPdf && t.acceptancePdfUrl ? (
                      <a
                        href={t.acceptancePdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-[#251C53] hover:bg-[#31266c] text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                      >
                        <Download className="w-3 h-3" />
                        <span>Tải PDF</span>
                      </a>
                    ) : (
                      <span className="text-[11px] text-muted inline-flex items-center gap-1">
                        <FileCheck2 className="w-3 h-3 opacity-50" />
                        <span>Chưa có</span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile (360px–430px): Card layout 0px tràn ngang */}
      <div className="md:hidden space-y-3">
        {tickets.map((t) => {
          const sla = resolveB2bTicketSla(t);
          const st = STATUS_BADGE[t.status] ?? { label: t.status, cls: "bg-surface-2 text-muted border-line" };
          const hasPdf = isSafePortalAssetUrl(t.acceptancePdfUrl);

          return (
            <article key={t.id} className="p-4 rounded-2xl border border-line bg-surface space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Link
                  href={`/portal/tickets/${encodeURIComponent(t.trackingCode)}`}
                  className="font-mono text-xs font-black text-[#D94814]"
                >
                  {t.trackingCode}
                </Link>
                <span className={`px-2 py-0.5 rounded-md border text-[11px] font-bold inline-flex items-center ${st.cls}`}>
                  {st.label}
                </span>
              </div>

              <Link
                href={`/portal/tickets/${encodeURIComponent(t.trackingCode)}`}
                className="block text-sm font-bold text-foreground leading-snug"
              >
                {t.title}
              </Link>

              <div className="text-[11px] text-muted">
                {t.project?.name || t.customerCompany || "Trạm chung"} • {format(new Date(t.createdAt), "dd/MM/yyyy HH:mm")}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                <SlaCompactBadge status={sla.overallStatus} formattedTime={sla.formattedTime} />
                {hasPdf && t.acceptancePdfUrl && (
                  <a
                    href={t.acceptancePdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[36px] px-3 py-1 rounded-lg bg-[#251C53] text-white text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    <span>Biên bản PDF</span>
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
