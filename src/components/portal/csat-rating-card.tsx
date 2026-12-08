"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, Send, Sparkles, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  evaluatePortalCsatUiState,
  validateCsatSubmission,
} from "./portal-sla-logic";

interface CsatRatingCardProps {
  trackingCode: string;
  customerName?: string | null;
  magicToken?: string | null;
  existingRating?: number | null;
  existingComment?: string | null;
  onSubmitted?: (result: { rating: number; autoReopened: boolean }) => void;
}

const STAR_LABELS = ["", "Rất không hài lòng", "Chưa hài lòng", "Bình thường", "Hài lòng", "Rất hài lòng"];

export function CsatRatingCard({
  trackingCode,
  customerName,
  magicToken,
  existingRating,
  existingComment,
  onSubmitted,
}: CsatRatingCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);
  const [selectedRating, setSelectedRating] = useState<number | null>(existingRating ?? null);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [comment, setComment] = useState(existingComment ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedState, setSubmittedState] = useState<{
    rating: number;
    autoReopened: boolean;
    comment?: string | null;
  } | null>(
    existingRating
      ? { rating: existingRating, autoReopened: existingRating <= 2, comment: existingComment }
      : null
  );

  // Zero-Login Magic Tracking < 15 giây: tự cuộn mượt tới khung chấm CSAT khi có magicToken từ Zalo ZNS
  useEffect(() => {
    if (magicToken && cardRef.current) {
      const timer = window.setTimeout(() => {
        cardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 220);
      return () => window.clearTimeout(timer);
    }
  }, [magicToken]);

  const uiState = evaluatePortalCsatUiState(selectedRating);
  const activeDisplayRating = hoveredRating ?? selectedRating ?? 0;

  async function submitRating(ratingToSubmit: number, commentToSubmit: string) {
    const check = validateCsatSubmission(ratingToSubmit, commentToSubmit);
    if (!check.valid) {
      setError(check.error || "Vui lòng kiểm tra lại thông tin đánh giá.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/tickets/track/${encodeURIComponent(trackingCode)}/csat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(magicToken ? { "x-magic-token": magicToken } : {}),
        },
        body: JSON.stringify({
          rating: ratingToSubmit,
          comment: commentToSubmit.trim() || null,
          customerName: customerName || null,
          magicToken: magicToken || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể gửi đánh giá lúc này. Vui lòng thử lại.");
        return;
      }

      const autoReopened = Boolean(data.autoReopened);
      setSubmittedState({
        rating: ratingToSubmit,
        autoReopened,
        comment: commentToSubmit.trim() || null,
      });
      onSubmitted?.({ rating: ratingToSubmit, autoReopened });
    } catch {
      setError("Lỗi kết nối mạng khi gửi đánh giá CSAT.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSelectStar(star: number) {
    setError("");
    setSelectedRating(star);
    // 4–5 sao với Magic Token: tối ưu < 15 giây bằng gửi xác nhận ngay nếu chưa nhập góp ý
    if (star >= 4 && magicToken && !submitting) {
      void submitRating(star, comment);
    }
  }

  if (submittedState) {
    return (
      <section
        ref={cardRef}
        id="csat-rating-section"
        aria-label="Kết quả đánh giá CSAT"
        className={`p-5 rounded-2xl border shadow-sm space-y-2.5 ${
          submittedState.autoReopened
            ? "border-amber-500/45 bg-amber-500/10 dark:bg-amber-950/30"
            : "border-emerald-500/40 bg-emerald-500/10 dark:bg-emerald-950/30"
        }`}
      >
        <div className="flex items-center gap-2.5">
          {submittedState.autoReopened ? (
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          )}
          <h3 className="text-sm font-bold text-foreground">
            {submittedState.autoReopened
              ? "Đã ghi nhận góp ý & Tự động mở lại phiếu ở mức KHẨN CẤP"
              : "Cảm ơn bạn đã đánh giá chất lượng dịch vụ KZTEK!"}
          </h3>
        </div>

        <div className="flex items-center gap-1" aria-label={`Đã đánh giá ${submittedState.rating} trên 5 sao`}>
          {[1, 2, 3, 4, 5].map((s) => (
            <Star
              key={s}
              className={`w-5 h-5 ${
                s <= submittedState.rating
                  ? "fill-amber-400 text-amber-500"
                  : "text-line"
              }`}
            />
          ))}
          <span className="ml-2 text-xs font-bold text-foreground tabular-nums">
            {submittedState.rating}/5 sao
          </span>
        </div>

        <p className="text-xs text-muted leading-relaxed">
          {submittedState.autoReopened
            ? "Phiếu hỗ trợ và công việc kỹ thuật liên kết đã được tự động mở lại mức Khẩn cấp (URGENT). Kỹ sư KZTEK sẽ liên hệ xử lý triệt để ngay."
            : "Đánh giá của bạn đã được lưu lại giúp đội ngũ kỹ thuật KZTEK không ngừng nâng cao chất lượng hỗ trợ."}
        </p>
        {submittedState.comment && (
          <div className="p-3 rounded-xl bg-surface/80 border border-line text-xs text-foreground">
            “{submittedState.comment}”
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      ref={cardRef}
      id="csat-rating-section"
      aria-label="Đánh giá mức độ hài lòng CSAT 5 sao"
      className={`p-5 rounded-2xl border bg-surface shadow-sm space-y-4 transition-all ${
        magicToken
          ? "border-[#D94814] ring-2 ring-[#D94814]/20"
          : "border-line"
      }`}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D94814] dark:text-orange-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Đánh giá nhanh CSAT (&lt; 15 giây)</span>
          </div>
          <h3 className="text-base font-bold text-foreground">Bạn hài lòng với kết quả xử lý của KZTEK chứ?</h3>
          <p className="text-xs text-muted">{uiState.promptText}</p>
        </div>
        {magicToken && (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#251C53] text-white inline-flex items-center">
            Zero-Login Verified
          </span>
        )}
      </div>

      {/* 5 Ngôi sao cảm ứng lớn >= 48x48px */}
      <div className="flex items-center justify-center sm:justify-start gap-2 sm:gap-3" role="radiogroup" aria-label="Chọn từ 1 đến 5 sao">
        {[1, 2, 3, 4, 5].map((star) => {
          const isFilled = star <= activeDisplayRating;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={selectedRating === star}
              aria-label={`${star} sao — ${STAR_LABELS[star]}`}
              disabled={submitting}
              onMouseEnter={() => setHoveredRating(star)}
              onMouseLeave={() => setHoveredRating(null)}
              onClick={() => handleSelectStar(star)}
              className={`min-w-[48px] min-h-[48px] w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border inline-flex items-center justify-center transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#D94814] ${
                selectedRating === star
                  ? "border-[#D94814] bg-[#D94814]/15 scale-105 shadow-sm"
                  : isFilled
                  ? "border-amber-400/60 bg-amber-400/10"
                  : "border-line bg-surface-2 hover:border-amber-400/50"
              }`}
            >
              <Star className={`w-7 h-7 transition-colors ${isFilled ? "fill-amber-400 text-amber-500" : "text-muted"}`} />
            </button>
          );
        })}
      </div>

      {selectedRating !== null && (
        <div className="space-y-3 pt-1">
          {uiState.willTriggerReopen && (
            <div className="p-3.5 rounded-xl border border-amber-500/45 bg-amber-500/10 text-xs text-foreground flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Tự động mở lại phiếu mức Khẩn cấp (URGENT):</span>{" "}
                Hãy cho KZTEK biết điểm nào chưa được khắc phục triệt để để kỹ sư xử lý ngay.
              </div>
            </div>
          )}

          {(uiState.requiresFeedback || selectedRating === 3) && (
            <div className="space-y-1.5">
              <label htmlFor="csat-feedback-input" className="text-xs font-bold text-foreground block">
                {uiState.promptText}
                {uiState.requiresFeedback && <span className="text-red-600 ml-1">*</span>}
              </label>
              <Textarea
                id="csat-feedback-input"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                placeholder="VD: Camera làn vào vẫn còn độ trễ khi nhận diện biển số vào buổi tối..."
                className="bg-surface-2 border-line text-sm"
              />
            </div>
          )}

          {error && <p className="text-xs font-semibold text-red-600 dark:text-red-400">{error}</p>}

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="text-xs font-semibold text-muted">
              Đã chọn: <strong className="text-foreground">{selectedRating} sao ({STAR_LABELS[selectedRating]})</strong>
            </span>
            <Button
              type="button"
              disabled={submitting}
              onClick={() => void submitRating(selectedRating, comment)}
              className={`min-h-[44px] px-5 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer ${
                uiState.willTriggerReopen
                  ? "bg-amber-600 hover:bg-amber-700"
                  : "bg-[#D94814] hover:bg-[#b83b0f]"
              }`}
            >
              {submitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>{uiState.submitLabel}</span>
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
