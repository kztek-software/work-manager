"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Play, Square, Timer } from "lucide-react";

interface ActiveTimeLogDto {
  id: string;
  projectId: string;
  taskId: string;
  startedAt: string;
  task?: { id: string; number: number; title: string };
  project?: { id: string; key: string };
}

interface ElectronTimerBridgeApi {
  syncTimerPill?: (state: {
    running: boolean;
    taskId: string | null;
    taskCode: string;
    elapsedSec: number;
    visible?: boolean;
  }) => void;
  hideTimerPill?: () => void;
  onTimerPillAction?: (cb: (action: "start" | "stop") => void) => () => void;
  setBadgeCount?: (count: number) => void;
}

interface DesktopTimerBridgeProps {
  projectId: string | null;
  projectKey?: string;
  defaultTaskId?: string | null;
  unreadNotificationsCount?: number;
}

function getDesktopApi(): ElectronTimerBridgeApi | null {
  if (typeof window === "undefined") return null;
  const api = (window as unknown as { kztekDesktop?: ElectronTimerBridgeApi }).kztekDesktop;
  return api ?? null;
}

function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = String(Math.floor(safe / 3600)).padStart(2, "0");
  const m = String(Math.floor((safe % 3600) / 60)).padStart(2, "0");
  const s = String(safe % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export function DesktopTimerBridge({
  projectId,
  projectKey = "KZ",
  defaultTaskId = null,
  unreadNotificationsCount = 0,
}: DesktopTimerBridgeProps) {
  const [activeLog, setActiveLog] = useState<ActiveTimeLogDto | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [busy, setBusy] = useState(false);

  const taskCode = activeLog?.task
    ? `${activeLog.project?.key ?? projectKey}-${activeLog.task.number}`
    : projectKey;

  const fetchActiveTimer = useCallback(async () => {
    try {
      const res = await fetch("/api/time-logs", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { activeLog?: ActiveTimeLogDto | null };
      const log = data.activeLog ?? null;
      setActiveLog(log);
      if (log?.startedAt) {
        const sec = Math.max(0, Math.floor((Date.now() - new Date(log.startedAt).getTime()) / 1000));
        setElapsedSec(sec);
      } else {
        setElapsedSec(0);
      }
    } catch {
      // Giữ trạng thái hiện tại khi mất mạng
    }
  }, []);

  const handleStart = useCallback(async () => {
    if (!projectId || !defaultTaskId || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/time-logs/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          taskId: defaultTaskId,
          source: "DESKTOP_PILL",
        }),
      });
      if (res.ok) {
        await fetchActiveTimer();
      }
    } finally {
      setBusy(false);
    }
  }, [busy, defaultTaskId, fetchActiveTimer, projectId]);

  const handleStop = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/time-logs/stop", { method: "POST" });
      if (res.ok) {
        setActiveLog(null);
        setElapsedSec(0);
        getDesktopApi()?.hideTimerPill?.();
      }
    } finally {
      setBusy(false);
    }
  }, [busy]);

  useEffect(() => {
    void fetchActiveTimer();
  }, [fetchActiveTimer]);

  // Đồng hồ đếm từng giây khi có phiên TimeLog đang chạy
  useEffect(() => {
    if (!activeLog) return;
    const timer = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeLog]);

  // Đồng bộ 2 chiều với Electron Floating Mini-Timer Pill (190x36px)
  useEffect(() => {
    const api = getDesktopApi();
    if (!api?.syncTimerPill) return;
    if (activeLog) {
      api.syncTimerPill({
        running: true,
        taskId: activeLog.taskId,
        taskCode,
        elapsedSec,
        visible: true,
      });
    }
  }, [activeLog, elapsedSec, taskCode]);

  useEffect(() => {
    const api = getDesktopApi();
    if (!api?.onTimerPillAction) return;
    return api.onTimerPillAction((action) => {
      if (action === "stop") void handleStop();
      else if (action === "start") void handleStart();
    });
  }, [handleStart, handleStop]);

  // Đồng bộ Windows Taskbar Overlay Badge (setOverlayIcon)
  useEffect(() => {
    const api = getDesktopApi();
    if (api?.setBadgeCount) {
      api.setBadgeCount(unreadNotificationsCount);
    }
  }, [unreadNotificationsCount]);

  return (
    <div className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-2 text-xs">
      <Timer className={`h-3.5 w-3.5 ${activeLog ? "text-emerald-500 animate-pulse" : "text-muted"}`} />
      <span className="hidden xl:inline font-mono text-[11px] font-semibold text-foreground">
        {activeLog ? taskCode : "Timer"}
      </span>
      <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">
        {formatClock(elapsedSec)}
      </span>
      {activeLog ? (
        <button
          type="button"
          onClick={() => void handleStop()}
          disabled={busy}
          title="Dừng đồng hồ bấm giờ (Đồng bộ Floating Pill)"
          className="inline-flex h-5 w-5 items-center justify-center rounded bg-[#DC2626] text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
        >
          <Square className="h-2.5 w-2.5 fill-current" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleStart()}
          disabled={busy || !defaultTaskId}
          title={defaultTaskId ? "Bắt đầu bấm giờ (Mở Floating Mini-Timer 190×36)" : "Chọn công việc để bấm giờ"}
          className="inline-flex h-5 w-5 items-center justify-center rounded bg-[#D94814] text-white hover:bg-[#b83b0f] cursor-pointer disabled:opacity-40"
        >
          <Play className="h-2.5 w-2.5 fill-current" />
        </button>
      )}
    </div>
  );
}
