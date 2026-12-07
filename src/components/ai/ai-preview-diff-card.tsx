"use client";

import { useEffect } from "react";
import { Sparkles, Check, X, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { SovereignShieldBadge } from "./sovereign-shield-badge";

export interface AiDiffLine {
  id: string;
  label: string;
  detail?: string;
  badge?: string;
}

interface AiPreviewDiffCardProps {
  title: string;
  subtitle?: string;
  provider?: string;
  fallbackUsed?: boolean;
  addedLines: AiDiffLine[];
  applying?: boolean;
  enableKeyboardShortcuts?: boolean;
  onApprove: () => void;
  onReject: () => void;
  className?: string;
}

/**
 * Human-in-the-Loop Preview Diff Card (BR-12):
 * - Viền tím AI Accent (#7C3AED), tô xanh dòng thêm mới.
 * - Phím tắt Enter (Duyệt áp dụng) / Esc (Hủy bỏ).
 * - Không bao giờ tự ghi đè dữ liệu gốc khi chưa có xác nhận tường minh.
 */
export function AiPreviewDiffCard({
  title,
  subtitle,
  provider,
  fallbackUsed = false,
  addedLines,
  applying = false,
  enableKeyboardShortcuts = true,
  onApprove,
  onReject,
  className,
}: AiPreviewDiffCardProps) {
  useEffect(() => {
    if (!enableKeyboardShortcuts) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || target?.isContentEditable) return;

      if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (!applying) onApprove();
      } else if (e.key === "Escape") {
        e.preventDefault();
        onReject();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enableKeyboardShortcuts, applying, onApprove, onReject]);

  return (
    <div
      role="region"
      aria-label="Khung duyệt đề xuất AI Human-in-the-Loop"
      data-testid="ai-preview-diff-card"
      className={cn(
        "rounded-2xl border-2 border-[#7C3AED]/60 bg-surface shadow-lg overflow-hidden",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#7C3AED]/25 bg-[#7C3AED]/10 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#7C3AED] text-white shrink-0">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-foreground truncate">{title}</h3>
            {subtitle && <p className="text-xs text-muted truncate">{subtitle}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {fallbackUsed && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/12 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              <ShieldAlert className="h-3 w-3" />
              Heuristic
            </span>
          )}
          <SovereignShieldBadge compact />
        </div>
      </div>

      <div className="p-4 space-y-2 max-h-72 overflow-y-auto">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          Bản xem trước (Chưa ghi vào CSDL — cần xác nhận)
        </p>
        {addedLines.map((line) => (
          <div
            key={line.id}
            className="flex items-start justify-between gap-3 rounded-xl border border-emerald-500/30 border-l-4 border-l-emerald-500 bg-emerald-500/10 px-3 py-2"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">+</span>
                <span className="truncate">{line.label}</span>
              </div>
              {line.detail && <p className="mt-0.5 text-[11px] text-muted">{line.detail}</p>}
            </div>
            {line.badge && (
              <span className="inline-flex items-center rounded-md border border-emerald-500/35 bg-surface px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 shrink-0">
                {line.badge}
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface-2/60 px-4 py-3">
        <span className="text-[11px] text-muted">
          {provider ? `Nguồn: ${provider}` : "Chế độ Human-in-the-Loop (BR-12)"}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReject}
            disabled={applying}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-2 transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Hủy bỏ</span>
            <kbd className="rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-muted">
              Esc
            </kbd>
          </button>
          <button
            type="button"
            onClick={onApprove}
            disabled={applying}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            <Check className="h-3.5 w-3.5" />
            <span>{applying ? "Đang áp dụng..." : "Duyệt áp dụng"}</span>
            <kbd className="rounded border border-white/30 bg-white/15 px-1.5 py-0.5 font-mono text-[10px] text-white">
              Enter
            </kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
