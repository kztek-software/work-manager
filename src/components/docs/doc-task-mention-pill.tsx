"use client";

import * as React from "react";
import { Archive, ExternalLink } from "lucide-react";
import { useNormalizedStore } from "@/lib/store/normalized-store";
import { cn } from "@/lib/utils";

export interface DocTaskMentionPillProps {
  code: string;
  fallbackTitle?: string;
  fallbackStatus?: string;
  isArchived?: boolean;
  onClickTask?: (taskId: string) => void;
}

const STATUS_DOT: Record<string, string> = {
  BACKLOG: "bg-slate-400",
  TODO: "bg-sky-500",
  IN_PROGRESS: "bg-[#D94814]",
  IN_REVIEW: "bg-amber-500",
  DONE: "bg-emerald-500",
  CANCELLED: "bg-[#DC2626]",
};

export function DocTaskMentionPill({
  code,
  fallbackTitle,
  fallbackStatus,
  isArchived = false,
  onClickTask,
}: DocTaskMentionPillProps) {
  const numPart = Number(code.split("-").pop() ?? 0);
  const liveTask = useNormalizedStore((s) =>
    Object.values(s.tasksById).find((t) => t.number === numPart)
  );

  const status = liveTask?.status ?? fallbackStatus ?? "TODO";
  const title = liveTask?.title ?? fallbackTitle ?? "Đầu việc liên kết";
  const dotClass = STATUS_DOT[status] ?? STATUS_DOT.TODO;

  if (isArchived) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted"
        title="Đầu việc đã lưu trữ (BR-10: không bao giờ gãy 404)"
      >
        <Archive className="h-3 w-3 shrink-0" />
        <span className="font-mono">{code}</span>
        <span>[Đã lưu trữ]</span>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => liveTask && onClickTask?.(liveTask.id)}
      title={`${code} (${status}): ${title}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] font-semibold text-foreground shadow-2xs hover:border-accent/60 transition-colors cursor-pointer"
      )}
    >
      <span className={cn("h-2 w-2 shrink-0 rounded-full", dotClass)} />
      <span className="font-mono font-bold text-accent">{code}</span>
      <span className="max-w-[160px] truncate">{title}</span>
      <span className="rounded bg-surface-2 px-1 py-0.2 text-[9px] font-mono text-muted">
        {status}
      </span>
      <ExternalLink className="h-2.5 w-2.5 shrink-0 text-muted" />
    </button>
  );
}
