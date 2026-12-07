"use client";

import { useState } from "react";
import { Sparkles, X, Loader2, Filter } from "lucide-react";
import type { NlFilterChip } from "@/contracts/wave3-plan09-ai";
import {
  buildFallbackNlChips,
  dedupeFilterChips,
  removeFilterChip,
} from "@/lib/wave3-ui-logic";
import { cn } from "@/lib/utils";

interface NlpFilterBarProps {
  query: string;
  projectId?: string;
  onApplyChips?: (chips: NlFilterChip[]) => void;
  className?: string;
}

export function NlpFilterBar({
  query,
  projectId,
  onApplyChips,
  className,
}: NlpFilterBarProps) {
  const [chips, setChips] = useState<NlFilterChip[]>([]);
  const [loading, setLoading] = useState(false);
  const [usedFallback, setUsedFallback] = useState(false);

  async function compileNaturalQuery() {
    const trimmed = query.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setUsedFallback(false);
    try {
      const res = await fetch("/api/ai/nl-filter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed, projectId }),
      });
      if (!res.ok) throw new Error("AI_OFFLINE");
      const data = await res.json();
      const parsed: NlFilterChip[] = Array.isArray(data.chips) ? data.chips : [];
      const next = dedupeFilterChips(parsed.length > 0 ? parsed : buildFallbackNlChips(trimmed));
      setChips(next);
      setUsedFallback(Boolean(data.fallbackUsed));
    } catch {
      const fallback = buildFallbackNlChips(trimmed);
      setChips(fallback);
      setUsedFallback(true);
    } finally {
      setLoading(false);
    }
  }

  function handleRemove(index: number) {
    setChips((prev) => removeFilterChip(prev, index));
  }

  return (
    <div
      data-testid="nlp-filter-bar"
      className={cn(
        "border-b border-line bg-[#7C3AED]/6 px-4 py-2.5 space-y-2",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5B21B6] dark:text-violet-300">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>Lọc ngôn ngữ tự nhiên AI (Tiếng Việt)</span>
          {usedFallback && (
            <span className="rounded-full border border-amber-500/35 bg-amber-500/12 px-1.5 py-0.5 text-[10px] text-amber-800 dark:text-amber-300">
              Heuristic cục bộ
            </span>
          )}
        </div>
        <button
          type="button"
          disabled={!query.trim() || loading}
          onClick={() => void compileNaturalQuery()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] px-2.5 py-1 text-[11px] font-bold text-white transition-colors cursor-pointer disabled:opacity-50"
          title="Biên dịch câu truy vấn tiếng Việt thành Filter Chips"
        >
          {loading ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Filter className="h-3 w-3" />
          )}
          <span>Phân tích AI</span>
        </button>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((chip, idx) => (
            <span
              key={`${chip.field}-${chip.value}-${idx}`}
              className="inline-flex items-center gap-1 rounded-full border border-[#7C3AED]/40 bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-foreground"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                aria-label={`Gỡ điều kiện ${chip.label}`}
                onClick={() => handleRemove(idx)}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-foreground cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {onApplyChips && (
            <button
              type="button"
              onClick={() => onApplyChips(chips)}
              className="inline-flex items-center gap-1 rounded-full bg-accent hover:bg-accent-hover px-2.5 py-0.5 text-[11px] font-bold text-white cursor-pointer"
            >
              <span>Áp dụng ({chips.length})</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
