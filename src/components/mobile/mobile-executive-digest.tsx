"use client";

import { useEffect, useState } from "react";
import { Check, X, Clock, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { PortfolioSummaryResponse } from "@/contracts/wave3-plan11-enterprise";
import { healthStatusMeta } from "@/lib/wave3-ui-logic";
import { useKzConfirm } from "@/components/ui/kz-confirm-popover";

interface PendingTimesheetItem {
  id: string;
  weekStart: string;
  totalHours: number;
  status: string;
  user?: { name: string; email?: string };
}

interface MobileExecutiveDigestProps {
  summary: PortfolioSummaryResponse | null;
}

/**
 * Mobile Web A2 Responsive Card Stack (390x844, >= 44x44px touch targets, 0px overflow):
 * Tóm tắt danh mục Ban Giám đốc & Duyệt nhanh Timesheet 1 chạm trên điện thoại.
 */
export function MobileExecutiveDigest({ summary }: MobileExecutiveDigestProps) {
  const confirmAction = useKzConfirm();
  const [timesheets, setTimesheets] = useState<PendingTimesheetItem[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/timesheets?status=SUBMITTED")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const rows = Array.isArray(data.timesheets) ? data.timesheets : Array.isArray(data) ? data : [];
        setTimesheets(rows.slice(0, 6));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function handleReview(item: PendingTimesheetItem, decision: "APPROVED" | "REJECTED") {
    if (decision === "REJECTED") {
      const ok = await confirmAction({
        title: "Từ chối bảng công tuần",
        message: `Trả lại bảng công tuần ${item.weekStart} của ${item.user?.name ?? "nhân sự"} để chỉnh sửa?`,
        confirmLabel: "Từ chối",
        tone: "danger",
      });
      if (!ok) return;
    }

    setBusyId(item.id);
    try {
      const res = await fetch(`/api/timesheets/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: decision }),
      });
      if (res.ok) {
        setTimesheets((prev) => prev.filter((t) => t.id !== item.id));
        setNotice(decision === "APPROVED" ? "Đã duyệt bảng công thành công" : "Đã trả lại bảng công");
      }
    } finally {
      setBusyId(null);
    }
  }

  const atRisk = (summary?.projects ?? []).filter((p) => p.healthStatus !== "GREEN").slice(0, 4);

  return (
    <div data-testid="mobile-executive-digest" className="space-y-4 w-full max-w-full overflow-x-hidden">
      <div className="rounded-2xl border border-line bg-surface p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-foreground">Bản tin Điều hành Di động</h3>
          <span className="font-mono text-xs font-bold text-accent">
            TB {Math.round(summary?.totals.avgHealthScore ?? 0)}/100
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 py-2">
            <div className="font-mono text-lg font-black text-emerald-700 dark:text-emerald-300">
              {summary?.totals.greenCount ?? 0}
            </div>
            <div className="text-[10px] font-bold text-muted">GREEN</div>
          </div>
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 py-2">
            <div className="font-mono text-lg font-black text-amber-800 dark:text-amber-300">
              {summary?.totals.amberCount ?? 0}
            </div>
            <div className="text-[10px] font-bold text-muted">AMBER</div>
          </div>
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 py-2">
            <div className="font-mono text-lg font-black text-red-700 dark:text-red-300">
              {summary?.totals.redCount ?? 0}
            </div>
            <div className="text-[10px] font-bold text-muted">RED</div>
          </div>
        </div>

        {atRisk.length > 0 && (
          <div className="space-y-2 pt-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted uppercase">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              <span>Dự án cần lưu ý</span>
            </div>
            {atRisk.map((p) => {
              const meta = healthStatusMeta(p.healthStatus);
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2/60 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-foreground truncate">{p.name}</div>
                    <div className="text-[11px] text-muted">
                      Quá hạn: {p.overdueTasks} • SLA lỗi: {p.slaBreachedTickets}
                    </div>
                  </div>
                  <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${meta.badgeClass}`}>
                    {Math.round(p.healthScore)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-line bg-surface p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
            <Clock className="h-4 w-4 text-accent shrink-0" />
            <span>Duyệt nhanh Timesheet</span>
          </span>
          <span className="text-xs font-mono text-muted">{timesheets.length} chờ</span>
        </div>

        {notice && (
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{notice}</span>
          </div>
        )}

        {timesheets.length === 0 ? (
          <p className="text-xs text-muted py-2">Không có bảng công tuần nào đang chờ duyệt.</p>
        ) : (
          <div className="space-y-2.5">
            {timesheets.map((ts) => (
              <div
                key={ts.id}
                className="rounded-xl border border-line bg-surface-2/60 p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-foreground truncate">
                    {ts.user?.name ?? "Nhân sự KZTEK"}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-muted">
                    Tuần {ts.weekStart?.slice(0, 10)} • {Number(ts.totalHours ?? 0).toFixed(1)}h
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === ts.id}
                    onClick={() => void handleReview(ts, "REJECTED")}
                    aria-label="Từ chối Timesheet"
                    className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === ts.id}
                    onClick={() => void handleReview(ts, "APPROVED")}
                    aria-label="Duyệt Timesheet"
                    className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
