"use client";

import * as React from "react";
import { Clock, Play, Square } from "lucide-react";
import { cn } from "@/lib/utils";

interface ActiveLogDto {
  id: string;
  projectId: string;
  taskId: string;
  startedAt: string;
  task?: { number: number; title: string };
  project?: { key: string };
}

export interface ActiveTimerWidgetProps {
  defaultProjectId?: string;
  defaultTaskId?: string;
  onChanged?: () => void;
}

function formatHms(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = String(Math.floor(safe / 3600)).padStart(2, "0");
  const m = String(Math.floor((safe % 3600) / 60)).padStart(2, "0");
  const s = String(safe % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export function ActiveTimerWidget({
  defaultProjectId,
  defaultTaskId,
  onChanged,
}: ActiveTimerWidgetProps) {
  const [activeLog, setActiveLog] = React.useState<ActiveLogDto | null>(null);
  const [elapsedSec, setElapsedSec] = React.useState(0);
  const [busy, setBusy] = React.useState(false);

  const loadActive = React.useCallback(async () => {
    try {
      const res = await fetch("/api/time-logs");
      if (!res.ok) return;
      const json = await res.json();
      setActiveLog(json.activeLog ?? null);
    } catch {
      // ignore
    }
  }, []);

  React.useEffect(() => {
    void loadActive();
  }, [loadActive]);

  React.useEffect(() => {
    if (!activeLog) {
      setElapsedSec(0);
      return;
    }
    const tick = () => {
      setElapsedSec(Math.max(0, (Date.now() - new Date(activeLog.startedAt).getTime()) / 1000));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [activeLog]);

  const handleStop = async () => {
    if (!activeLog) return;
    setBusy(true);
    try {
      const res = await fetch("/api/time-logs/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logId: activeLog.id }),
      });
      if (res.ok) {
        setActiveLog(null);
        onChanged?.();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleStart = async () => {
    if (!defaultProjectId || !defaultTaskId) return;
    setBusy(true);
    try {
      const res = await fetch("/api/time-logs/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: defaultProjectId, taskId: defaultTaskId, source: "WEB" }),
      });
      if (res.ok) {
        await loadActive();
        onChanged?.();
      }
    } finally {
      setBusy(false);
    }
  };

  const taskCode = activeLog?.task
    ? `${activeLog.project?.key ?? "KZ"}-${activeLog.task.number}`
    : null;

  return (
    <div
      className={cn(
        "inline-flex h-8 items-center gap-2 rounded-xl border px-2.5 text-xs font-semibold transition-colors",
        activeLog
          ? "border-accent/50 bg-accent/10 text-accent"
          : "border-line bg-surface text-muted"
      )}
      title="Đồng hồ bấm giờ đơn phiên (BR-06 — tối đa 1 phiên đang chạy)"
    >
      <Clock className={cn("h-3.5 w-3.5 shrink-0", activeLog && "animate-pulse")} />
      <span className="font-mono tabular-nums font-bold">{formatHms(elapsedSec)}</span>
      {taskCode && <span className="hidden sm:inline font-mono text-[11px]">{taskCode}</span>}

      {activeLog ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleStop()}
          title="Dừng bấm giờ"
          className="inline-flex h-6 items-center gap-1 rounded-lg bg-[#DC2626] px-2 text-[11px] font-bold text-white hover:bg-red-700 cursor-pointer"
        >
          <Square className="h-3 w-3" />
          <span>Dừng</span>
        </button>
      ) : (
        defaultProjectId &&
        defaultTaskId && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleStart()}
            title="Bắt đầu bấm giờ"
            className="inline-flex h-6 items-center gap-1 rounded-lg bg-[#D94814] px-2 text-[11px] font-bold text-white hover:bg-[#B83B0E] cursor-pointer"
          >
            <Play className="h-3 w-3" />
            <span>Chạy</span>
          </button>
        )
      )}
    </div>
  );
}
