"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, CheckCircle2, ExternalLink, BookOpen } from "lucide-react";
import {
  DEFLECTION_DEBOUNCE_MS,
  MAX_DEFLECTION_SUGGESTIONS,
  shouldTriggerDeflection,
} from "@/lib/wave3-ui-logic";

export interface DeflectionSuggestion {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  score: number;
}

interface AiSmartDeflectionBarProps {
  title: string;
  description?: string;
  onResolved?: () => void;
}

/**
 * Portal AI Smart Deflection Bar (A5):
 * - Debounce 300ms bắt đầu từ ký tự thứ 5 của tiêu đề sự cố.
 * - Tối đa 3 bài hướng dẫn tự khắc phục + nút "Đã khắc phục xong".
 * - CLS = 0.00: Dùng khung CSS grid-rows-[0fr] -> grid-rows-[1fr] mượt 180ms
 *   nằm inline ngay dưới ô tiêu đề, tuyệt đối không che khuất nút Gửi Báo Lỗi.
 */
export function AiSmartDeflectionBar({
  title,
  description,
  onResolved,
}: AiSmartDeflectionBarProps) {
  const [suggestions, setSuggestions] = useState<DeflectionSuggestion[]>([]);
  const [resolvedDone, setResolvedDone] = useState(false);

  useEffect(() => {
    setResolvedDone(false);
    if (!shouldTriggerDeflection(title)) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/portal/ai-deflect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            description: description?.trim() || undefined,
            limit: MAX_DEFLECTION_SUGGESTIONS,
          }),
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        const items: DeflectionSuggestion[] = Array.isArray(data.suggestions)
          ? data.suggestions.slice(0, MAX_DEFLECTION_SUGGESTIONS)
          : [];
        setSuggestions(items);
      } catch {
        // Bỏ qua khi abort hoặc offline — không làm gián đoạn khách gửi phiếu
      }
    }, DEFLECTION_DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [title, description]);

  const isVisible = resolvedDone || suggestions.length > 0;

  return (
    <div
      data-testid="ai-smart-deflection-bar"
      aria-live="polite"
      className={`grid transition-[grid-template-rows,opacity] duration-[180ms] ease-out ${
        isVisible ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 pointer-events-none"
      }`}
    >
      <div className="overflow-hidden">
        {resolvedDone ? (
          <div className="mt-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Tuyệt vời! Bạn đã tự khắc phục thành công mà không cần chờ tạo phiếu hỗ trợ.</span>
          </div>
        ) : suggestions.length > 0 ? (
          <div className="mt-2 rounded-xl border border-[#7C3AED]/40 bg-[#7C3AED]/8 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B21B6] dark:text-violet-300">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>Gợi ý tự khắc phục tức thì ({suggestions.length})</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResolvedDone(true);
                  setSuggestions([]);
                  onResolved?.();
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white transition-colors cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Đã khắc phục xong</span>
              </button>
            </div>

            <div className="space-y-1.5">
              {suggestions.map((item) => (
                <Link
                  key={item.id}
                  href={`/portal/faq?q=${encodeURIComponent(item.title)}`}
                  target="_blank"
                  className="flex items-start justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2 hover:border-[#7C3AED]/50 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                      <BookOpen className="h-3.5 w-3.5 text-[#7C3AED] shrink-0" />
                      <span className="truncate">{item.title}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted line-clamp-2">{item.summary}</p>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 text-muted shrink-0 mt-0.5" />
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
