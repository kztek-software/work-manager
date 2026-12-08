"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, PauseCircle, ShieldAlert } from "lucide-react";
import { format } from "date-fns";
import {
  evaluateDualSlaClock,
  type DualSlaClockInput,
  type PortalSlaClockStatus,
  type SingleSlaClockState,
} from "./portal-sla-logic";

interface SlaDualClockProps {
  ticket: Omit<DualSlaClockInput, "now">;
}

const SLA_STYLE_MAP: Record<
  PortalSlaClockStatus,
  {
    card: string;
    badge: string;
    bar: string;
    icon: typeof CheckCircle2;
  }
> = {
  ON_TRACK: {
    card: "border-emerald-500/35 bg-emerald-500/10 dark:bg-emerald-950/30",
    badge: "bg-emerald-600 text-white",
    bar: "bg-emerald-500",
    icon: CheckCircle2,
  },
  WARNING: {
    card: "border-amber-500/45 bg-amber-500/10 dark:bg-amber-950/30",
    badge: "bg-amber-600 text-white",
    bar: "bg-amber-500",
    icon: AlertTriangle,
  },
  PAUSED: {
    card: "border-sky-500/40 bg-sky-500/10 dark:bg-sky-950/30",
    badge: "bg-sky-600 text-white",
    bar: "bg-sky-500",
    icon: PauseCircle,
  },
  BREACHED: {
    card: "border-red-500/45 bg-red-500/10 dark:bg-red-950/30",
    badge: "bg-red-600 text-white",
    bar: "bg-red-500",
    icon: ShieldAlert,
  },
};

function SlaClockBadgeCard({ clock }: { clock: SingleSlaClockState }) {
  const style = SLA_STYLE_MAP[clock.status];
  const Icon = style.icon;
  const dueFormatted = clock.dueAt ? format(new Date(clock.dueAt), "HH:mm dd/MM/yyyy") : null;

  return (
    <div className={`p-3.5 rounded-xl border transition-colors space-y-2 min-w-0 ${style.card}`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-bold text-foreground inline-flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-muted shrink-0" />
          <span>{clock.label}</span>
        </span>
        <span
          className={`px-2 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${style.badge}`}
        >
          <Icon className="w-3 h-3 shrink-0" />
          <span>{clock.statusLabel}</span>
        </span>
      </div>

      <div className="flex items-baseline justify-between gap-2 flex-wrap">
        <span className="text-base sm:text-lg font-black tracking-tight text-foreground tabular-nums">
          {clock.formattedTime}
        </span>
        {dueFormatted && (
          <span className="text-[11px] text-muted tabular-nums">Hạn: {dueFormatted}</span>
        )}
      </div>

      <div className="h-1.5 w-full rounded-full bg-surface-3 overflow-hidden" role="progressbar" aria-valuenow={clock.remainingPercent} aria-valuemin={0} aria-valuemax={100}>
        <div
          className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
          style={{ width: `${Math.max(clock.status === "BREACHED" ? 100 : 4, clock.remainingPercent)}%` }}
        />
      </div>
    </div>
  );
}

export function SlaDualClock({ ticket }: SlaDualClockProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const evaluated = evaluateDualSlaClock({ ...ticket, now });

  return (
    <section aria-label="Đồng hồ cam kết SLA kép" className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
      <SlaClockBadgeCard clock={evaluated.firstResponse} />
      <SlaClockBadgeCard clock={evaluated.resolution} />
    </section>
  );
}

export function SlaCompactBadge({
  status,
  formattedTime,
}: {
  status: PortalSlaClockStatus;
  formattedTime: string;
}) {
  const style = SLA_STYLE_MAP[status];
  const Icon = style.icon;
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 tabular-nums whitespace-nowrap ${style.badge}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{status === "PAUSED" ? "⏸ Tạm dừng" : formattedTime}</span>
    </span>
  );
}
