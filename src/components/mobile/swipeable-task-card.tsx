"use client";

import * as React from "react";
import { CalendarClock, CheckCircle2, UserPlus } from "lucide-react";
import {
  clampSwipeOffset,
  resolveSwipeAxisLock,
  resolveSwipeRelease,
  SWIPE_LEFT_OPEN_OFFSET_PX,
  SWIPE_RIGHT_COMPLETE_THRESHOLD_PX,
  type SwipeAxisLock,
} from "@/lib/mobile-swipe";
import { cn } from "@/lib/utils";

export interface SwipeableTaskCardProps {
  disabled?: boolean;
  allowComplete?: boolean;
  onSwipeComplete?: () => void;
  onReschedule?: () => void;
  onReassign?: () => void;
  className?: string;
  children: React.ReactNode;
}

/**
 * SwipeableTaskCard (A2-UX-02):
 * - Vuốt phải (Swipe Right): mở nền #10B981 đánh dấu DONE tức thì + navigator.vibrate?.(15)
 * - Vuốt trái (Swipe Left): mở 2 nút hành động nhanh "Hẹn lại hạn" & "Giao người" (>= 44×44px)
 * - Khóa góc lệch < 25° chống xung đột cuộn dọc trang.
 */
export function SwipeableTaskCard({
  disabled = false,
  allowComplete = true,
  onSwipeComplete,
  onReschedule,
  onReassign,
  className,
  children,
}: SwipeableTaskCardProps) {
  const [offsetX, setOffsetX] = React.useState(0);
  const [isDragging, setIsDragging] = React.useState(false);

  const startXRef = React.useRef(0);
  const startYRef = React.useRef(0);
  const baseOffsetRef = React.useRef(0);
  const axisLockRef = React.useRef<SwipeAxisLock>("undecided");
  const didSwipeRef = React.useRef(false);

  const allowRight = !disabled && allowComplete && Boolean(onSwipeComplete);
  const allowLeft = !disabled && Boolean(onReschedule || onReassign);

  const resetSwipe = React.useCallback(() => {
    setOffsetX(0);
    setIsDragging(false);
    axisLockRef.current = "undecided";
  }, []);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (disabled || (!allowRight && !allowLeft) || e.touches.length !== 1) return;
    const touch = e.touches[0];
    startXRef.current = touch.clientX;
    startYRef.current = touch.clientY;
    baseOffsetRef.current = offsetX;
    axisLockRef.current = "undecided";
    didSwipeRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (disabled || (!allowRight && !allowLeft) || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - startXRef.current;
    const dy = touch.clientY - startYRef.current;

    if (axisLockRef.current === "undecided") {
      const lock = resolveSwipeAxisLock(dx, dy);
      if (lock === "undecided") return;
      axisLockRef.current = lock;
      if (lock === "horizontal") {
        setIsDragging(true);
        didSwipeRef.current = true;
      }
    }

    if (axisLockRef.current !== "horizontal") return;

    const rawNext = baseOffsetRef.current + dx;
    const clamped = clampSwipeOffset(rawNext, { allowRight, allowLeft });
    setOffsetX(clamped);
  };

  const handleTouchEnd = () => {
    if (axisLockRef.current !== "horizontal") {
      axisLockRef.current = "undecided";
      return;
    }

    setIsDragging(false);
    const action = resolveSwipeRelease(offsetX, { allowRight, allowLeft });
    axisLockRef.current = "undecided";

    if (action === "COMPLETE_RIGHT" && onSwipeComplete) {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(15);
      }
      setOffsetX(0);
      onSwipeComplete();
      return;
    }

    if (action === "OPEN_LEFT_ACTIONS") {
      setOffsetX(SWIPE_LEFT_OPEN_OFFSET_PX);
      return;
    }

    setOffsetX(0);
  };

  const isRightReady = offsetX >= SWIPE_RIGHT_COMPLETE_THRESHOLD_PX;

  return (
    <div
      className={cn("relative overflow-hidden touch-pan-y select-none sm:select-auto", className)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={resetSwipe}
    >
      {/* Nền vuốt phải: Hoàn thành nhanh #10B981 */}
      {allowRight && offsetX > 0 && (
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 right-0 flex items-center justify-start px-4 text-white"
          style={{ backgroundColor: "#10B981" }}
        >
          <span
            className={cn(
              "inline-flex items-center gap-2 text-xs font-bold transition-transform duration-150",
              isRightReady ? "scale-105" : "opacity-85"
            )}
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>{isRightReady ? "Thả để hoàn thành" : "Vuốt để hoàn thành"}</span>
          </span>
        </div>
      )}

      {/* Nền vuốt trái: 2 nút hành động nhanh Hẹn lại hạn & Giao người (>= 44×44px) */}
      {allowLeft && offsetX < 0 && (
        <div className="absolute inset-y-0 right-0 flex items-stretch bg-surface-2">
          {onReschedule && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                resetSwipe();
                onReschedule();
              }}
              aria-label="Hẹn lại hạn"
              className="min-w-[74px] min-h-[44px] px-2 bg-amber-600 hover:bg-amber-700 text-white inline-flex flex-col items-center justify-center gap-1 text-[10px] font-bold cursor-pointer"
            >
              <CalendarClock className="h-4 w-4 shrink-0" />
              <span className="leading-none">Hẹn lại</span>
            </button>
          )}
          {onReassign && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                resetSwipe();
                onReassign();
              }}
              aria-label="Giao người"
              className="min-w-[74px] min-h-[44px] px-2 bg-indigo-600 hover:bg-indigo-700 text-white inline-flex flex-col items-center justify-center gap-1 text-[10px] font-bold cursor-pointer"
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              <span className="leading-none">Giao người</span>
            </button>
          )}
        </div>
      )}

      {/* Nội dung thẻ chính trượt 60 FPS theo transform */}
      <div
        onClickCapture={(e) => {
          if (didSwipeRef.current) {
            e.stopPropagation();
            e.preventDefault();
            didSwipeRef.current = false;
            return;
          }
          if (offsetX !== 0) {
            e.stopPropagation();
            e.preventDefault();
            resetSwipe();
          }
        }}
        style={{ transform: `translate3d(${offsetX}px, 0, 0)` }}
        className={cn(
          "relative z-10 bg-surface will-change-transform",
          !isDragging && "transition-transform duration-200 ease-out"
        )}
      >
        {children}
      </div>
    </div>
  );
}
