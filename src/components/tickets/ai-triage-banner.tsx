"use client";

import { useEffect, useState } from "react";
import { Sparkles, CopyCheck, UserCheck } from "lucide-react";

interface DuplicateMatch {
  ticketId: string;
  trackingCode: string;
  title: string;
  status: string;
  similarity: number;
}

interface TriageResult {
  duplicateDetected: boolean;
  duplicates: DuplicateMatch[];
  suggestedPriority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  suggestedAssignee: {
    id: string;
    name: string;
    activeTaskCount: number;
  } | null;
  provider: string;
}

interface AiTriageBannerProps {
  ticketId: string;
  title: string;
  description?: string | null;
  projectId?: string | null;
}

/**
 * Thẻ AI Triage & Cảnh báo vé trùng lặp (>= 85%) đặt gọn đầu TicketDrawer.
 */
export function AiTriageBanner({
  ticketId,
  title,
  description,
  projectId,
}: AiTriageBannerProps) {
  const [result, setResult] = useState<TriageResult | null>(null);

  useEffect(() => {
    if (!ticketId || !title || title.trim().length < 3) {
      setResult(null);
      return;
    }
    let active = true;
    fetch("/api/ai/triage-ticket", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticketId,
        title: title.trim(),
        description: description?.slice(0, 1500) ?? "",
        projectId: projectId || undefined,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setResult(data);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [ticketId, title, description, projectId]);

  if (!result) return null;
  const hasDuplicates = result.duplicateDetected && result.duplicates.length > 0;
  if (!hasDuplicates && !result.suggestedAssignee) return null;

  return (
    <div
      data-testid="ai-triage-banner"
      className="rounded-xl border border-[#7C3AED]/40 bg-[#7C3AED]/8 p-3 space-y-2 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-bold text-[#5B21B6] dark:text-violet-300">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>AI Triage &amp; Điều phối thông minh</span>
        </span>
        <span className="inline-flex items-center rounded-full border border-[#7C3AED]/35 bg-surface px-2 py-0.5 text-[10px] font-bold text-foreground">
          Gợi ý ưu tiên: {result.suggestedPriority}
        </span>
      </div>

      {hasDuplicates && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/12 p-2.5 space-y-1">
          <div className="inline-flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
            <CopyCheck className="h-3.5 w-3.5 shrink-0" />
            <span>Cảnh báo trùng lặp ≥ 85% ({result.duplicates.length} phiếu)</span>
          </div>
          {result.duplicates.slice(0, 2).map((dup) => (
            <div key={dup.ticketId} className="flex items-center justify-between gap-2 text-[11px]">
              <span className="truncate text-foreground">
                <strong className="font-mono text-accent">{dup.trackingCode}</strong> — {dup.title}
              </span>
              <span className="font-mono font-bold text-amber-800 dark:text-amber-300 shrink-0">
                {Math.round(dup.similarity * 100)}%
              </span>
            </div>
          ))}
        </div>
      )}

      {result.suggestedAssignee && (
        <div className="inline-flex items-center gap-1.5 text-[11px] text-foreground">
          <UserCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          <span>
            Kỹ sư rảnh tải đề xuất: <strong>{result.suggestedAssignee.name}</strong> (đang giữ{" "}
            <span className="font-mono font-bold">{result.suggestedAssignee.activeTaskCount}</span> việc)
          </span>
        </div>
      )}
    </div>
  );
}
