"use client";

import * as React from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Lock, Send } from "lucide-react";
import { KzBadge } from "@/components/ui/kz-badge";
import { ActiveTimerWidget } from "./active-timer-widget";

interface TimeLogRowDto {
  id: string;
  projectId: string;
  taskId: string;
  startedAt: string;
  endedAt: string | null;
  durationSec: number;
  isBillable: boolean;
  task?: { id: string; number: number; title: string };
  project?: { id: string; key: string; name: string };
}

interface TimesheetApprovalDto {
  id: string;
  weekStartDate: string;
  totalMinutes: number;
  billableMinutes: number;
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED";
  isLocked: boolean;
}

export interface WeeklyTimesheetViewProps {
  projectId?: string;
  canApprove?: boolean;
  defaultTaskId?: string;
}

const WEEK_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const DAY_MS = 24 * 60 * 60 * 1000;

function mondayOf(d: Date): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = copy.getDay();
  copy.setDate(copy.getDate() + (day === 0 ? -6 : 1 - day));
  return copy;
}

function toYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function WeeklyTimesheetView({
  projectId,
  canApprove = false,
  defaultTaskId,
}: WeeklyTimesheetViewProps) {
  const [weekStart, setWeekStart] = React.useState<Date>(() => mondayOf(new Date()));
  const [logs, setLogs] = React.useState<TimeLogRowDto[]>([]);
  const [approval, setApproval] = React.useState<TimesheetApprovalDto | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);

  const weekStartYmd = toYmd(weekStart);
  const weekDays = React.useMemo(
    () => Array.from({ length: 7 }, (_, i) => new Date(weekStart.getTime() + i * DAY_MS)),
    [weekStart]
  );

  const loadData = React.useCallback(async () => {
    const fromIso = weekStart.toISOString();
    const toIso = new Date(weekStart.getTime() + 7 * DAY_MS).toISOString();
    const q = new URLSearchParams({ from: fromIso, to: toIso });
    if (projectId) q.set("projectId", projectId);

    const [logsRes, tsRes] = await Promise.all([
      fetch(`/api/time-logs?${q.toString()}`),
      fetch(`/api/timesheets?weekStartDate=${weekStartYmd}${projectId ? `&projectId=${projectId}` : ""}`),
    ]);
    if (logsRes.ok) {
      const json = await logsRes.json();
      setLogs(json.logs ?? []);
    }
    if (tsRes.ok) {
      const json = await tsRes.json();
      const list: TimesheetApprovalDto[] = json.timesheets ?? [];
      setApproval(list[0] ?? null);
    }
  }, [weekStart, weekStartYmd, projectId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const rows = React.useMemo(() => {
    const map = new Map<string, { code: string; title: string; perDayHours: number[]; total: number }>();
    for (const log of logs) {
      const key = log.taskId;
      const code = log.task ? `${log.project?.key ?? "KZ"}-${log.task.number}` : log.taskId.slice(0, 6);
      const entry = map.get(key) ?? {
        code,
        title: log.task?.title ?? "Công việc",
        perDayHours: [0, 0, 0, 0, 0, 0, 0],
        total: 0,
      };
      const idx = Math.floor((new Date(log.startedAt).getTime() - weekStart.getTime()) / DAY_MS);
      const hours = log.durationSec / 3600;
      if (idx >= 0 && idx < 7) {
        entry.perDayHours[idx] += hours;
        entry.total += hours;
      }
      map.set(key, entry);
    }
    return Array.from(map.entries()).map(([taskId, data]) => ({ taskId, ...data }));
  }, [logs, weekStart]);

  const dayTotals = React.useMemo(
    () => WEEK_LABELS.map((_, idx) => rows.reduce((sum, r) => sum + r.perDayHours[idx], 0)),
    [rows]
  );
  const grandTotal = dayTotals.reduce((a, b) => a + b, 0);

  const handleSubmitWeek = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/timesheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStartDate: weekStartYmd, projectId: projectId ?? null, status: "SUBMITTED" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg(json.error || "Không thể gửi duyệt bảng giờ công"); return; }
      setMsg("Đã gửi bảng giờ công tuần để Quản lý phê duyệt");
      await loadData();
    } finally { setBusy(false); }
  };

  const handleLockApprove = async () => {
    if (!approval) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/timesheets/${approval.id}/lock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision: "APPROVED" }),
      });
      if (res.ok) { setMsg("Đã phê duyệt & khóa sổ cứng tuần (BR-07: chặn sửa HTTP 423)"); await loadData(); }
    } finally { setBusy(false); }
  };

  const isLocked = Boolean(approval?.isLocked);
  const status = approval?.status ?? "DRAFT";

  return (
    <div className="flex flex-1 min-h-0 flex-col gap-3 overflow-hidden p-4 bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-4 py-3 shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="text-sm font-extrabold text-foreground mr-1">Bảng Giờ Công (Timesheet)</h1>
          <button type="button" onClick={() => setWeekStart(new Date(weekStart.getTime() - 7 * DAY_MS))} aria-label="Tuần trước" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-2 hover:bg-surface-3 cursor-pointer"><ChevronLeft className="h-4 w-4" /></button>
          <span className="font-mono text-xs font-bold tabular-nums text-foreground">Tuần {weekStartYmd}</span>
          <button type="button" onClick={() => setWeekStart(new Date(weekStart.getTime() + 7 * DAY_MS))} aria-label="Tuần sau" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-2 hover:bg-surface-3 cursor-pointer"><ChevronRight className="h-4 w-4" /></button>
          <KzBadge variant={isLocked ? "success" : status === "SUBMITTED" ? "warning" : "neutral"} icon={isLocked ? <Lock className="h-3 w-3" /> : undefined}>
            {isLocked ? "APPROVED • ĐÃ KHÓA SỔ" : status}
          </KzBadge>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <ActiveTimerWidget defaultProjectId={projectId} defaultTaskId={defaultTaskId} onChanged={() => void loadData()} />
          {!isLocked && (
            <button type="button" disabled={busy} onClick={() => void handleSubmitWeek()} className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#D94814] px-3 text-xs font-semibold text-white hover:bg-[#B83B0E] disabled:opacity-50 cursor-pointer">
              <Send className="h-3.5 w-3.5" /><span>Gửi duyệt tuần</span>
            </button>
          )}
          {canApprove && approval && !isLocked && (
            <button type="button" disabled={busy} onClick={() => void handleLockApprove()} className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer">
              <CheckCircle2 className="h-3.5 w-3.5" /><span>Phê duyệt & Khóa sổ</span>
            </button>
          )}
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-accent/30 bg-accent/10 px-3.5 py-2 text-xs font-semibold text-accent">
          {msg}
        </div>
      )}

      <div className="flex-1 overflow-auto rounded-2xl border border-line bg-surface">
        <table className="w-full table-auto border-collapse text-xs">
          <thead>
            <tr className="border-b border-line bg-surface-2/70 text-[11px] font-bold uppercase text-muted">
              <th className="px-4 py-2.5 text-left">Công việc</th>
              {weekDays.map((d, idx) => (
                <th key={idx} className="px-2 py-2.5 text-right font-mono tabular-nums">
                  {WEEK_LABELS[idx]} ({d.getDate()}/{d.getMonth() + 1})
                </th>
              ))}
              <th className="px-4 py-2.5 text-right font-mono tabular-nums text-foreground">Tổng giờ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.taskId} className="border-b border-line/60 hover:bg-surface-2/40">
                <td className="px-4 py-2.5">
                  <span className="font-mono font-bold text-accent mr-2">{r.code}</span>
                  <span className="font-medium text-foreground">{r.title}</span>
                </td>
                {r.perDayHours.map((h, i) => (
                  <td key={i} className="px-2 py-2.5 text-right font-mono tabular-nums text-foreground">
                    {h > 0 ? h.toFixed(2) : "—"}
                  </td>
                ))}
                <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-accent">
                  {r.total.toFixed(2)}h
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-xs text-muted">
                  Chưa có bản ghi giờ công nào trong tuần {weekStartYmd}.
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-line bg-surface-2/80 font-bold">
              <td className="px-4 py-2.5 text-foreground">Tổng cộng tuần</td>
              {dayTotals.map((t, i) => (
                <td key={i} className="px-2 py-2.5 text-right font-mono tabular-nums text-foreground">
                  {t > 0 ? `${t.toFixed(2)}h` : "0.00h"}
                </td>
              ))}
              <td className="px-4 py-2.5 text-right font-mono tabular-nums text-accent">
                {grandTotal.toFixed(2)}h
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
