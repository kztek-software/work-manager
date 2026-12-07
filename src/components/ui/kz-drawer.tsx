"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export type KzDrawerSide = "right" | "left" | "bottom";
export type KzDrawerVariant = "drawer" | "sheet";

export interface KzDrawerProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  side?: KzDrawerSide;
  variant?: KzDrawerVariant;
  width?: number | string;
  minWidth?: number;
  maxWidth?: number;
  resizable?: boolean;
  backdrop?: boolean;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  showCloseButton?: boolean;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

export function KzDrawer({
  open,
  onClose,
  title,
  subtitle,
  headerActions,
  footer,
  side = "right",
  variant = "drawer",
  width = 560,
  minWidth = 360,
  maxWidth = 960,
  resizable = false,
  backdrop = true,
  closeOnBackdrop = true,
  closeOnEscape = true,
  showCloseButton = true,
  className,
  bodyClassName,
  children,
}: KzDrawerProps) {
  const [mounted, setMounted] = React.useState(false);
  const [currentWidth, setCurrentWidth] = React.useState<number>(
    typeof width === "number" ? width : parseInt(String(width), 10) || 560
  );
  const draggingRef = React.useRef(false);
  const effectiveSide: KzDrawerSide = variant === "sheet" ? "bottom" : side;

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (typeof width === "number") setCurrentWidth(width);
    else {
      const parsed = parseInt(String(width), 10);
      if (!Number.isNaN(parsed)) setCurrentWidth(parsed);
    }
  }, [width]);

  React.useEffect(() => {
    if (!open || !closeOnEscape) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, closeOnEscape, onClose]);

  React.useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    if (backdrop) document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, backdrop]);

  const startResize = React.useCallback(
    (e: React.PointerEvent) => {
      if (!resizable || effectiveSide === "bottom") return;
      e.preventDefault();
      draggingRef.current = true;
      const onMove = (ev: PointerEvent) => {
        if (!draggingRef.current) return;
        const next =
          effectiveSide === "right"
            ? window.innerWidth - ev.clientX
            : ev.clientX;
        setCurrentWidth(Math.max(minWidth, Math.min(maxWidth, next)));
      };
      const onUp = () => {
        draggingRef.current = false;
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [resizable, effectiveSide, minWidth, maxWidth]
  );

  if (!mounted || !open) return null;

  const panelStyle: React.CSSProperties =
    effectiveSide === "bottom"
      ? { maxHeight: "90vh" }
      : { width: `min(100vw, ${typeof width === "string" && !resizable ? width : `${currentWidth}px`})` };

  const positionClass =
    effectiveSide === "bottom"
      ? "inset-x-0 bottom-0 rounded-t-2xl border-t"
      : effectiveSide === "left"
      ? "inset-y-0 left-0 border-r"
      : "inset-y-0 right-0 border-l";

  const content = (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal={backdrop ? "true" : "false"}
    >
      {backdrop && (
        <div
          className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px] transition-opacity duration-200"
          onClick={closeOnBackdrop ? onClose : undefined}
          aria-hidden="true"
        />
      )}

      <div
        style={panelStyle}
        className={cn(
          "fixed z-10 flex flex-col bg-surface text-foreground border-line shadow-2xl transition-transform duration-200 ease-out",
          positionClass,
          className
        )}
      >
        {resizable && effectiveSide !== "bottom" && (
          <div
            onPointerDown={startResize}
            title="Kéo để thay đổi độ rộng"
            className={cn(
              "absolute inset-y-0 z-20 w-1.5 cursor-col-resize hover:bg-[#D94814]/40 transition-colors",
              effectiveSide === "right" ? "left-0" : "right-0"
            )}
          />
        )}

        {effectiveSide === "bottom" && (
          <div className="flex items-center justify-center pt-2.5 pb-1 shrink-0">
            <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
          </div>
        )}

        {(title || headerActions || showCloseButton) && (
          <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3.5 shrink-0">
            <div className="min-w-0 flex-1">
              {title && (
                <div className="flex items-center gap-2 text-sm font-bold text-foreground truncate">
                  {title}
                </div>
              )}
              {subtitle && (
                <div className="mt-0.5 text-xs text-muted truncate">
                  {subtitle}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {headerActions}
              {showCloseButton && (
                <button
                  type="button"
                  onClick={onClose}
                  title="Đóng (Esc)"
                  aria-label="Đóng ngăn kéo"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-line bg-surface-2/60 text-muted hover:bg-surface-2 hover:border-line-strong hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        )}

        <div className={cn("flex-1 overflow-y-auto px-5 py-4 bg-surface", bodyClassName)}>
          {children}
        </div>

        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-line bg-surface-2/40 px-5 py-3 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
