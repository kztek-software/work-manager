"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { useIsClient } from "@/lib/client-store";

export type KzConfirmTone = "danger" | "warning" | "primary";

export interface KzConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: KzConfirmTone;
}

export type KzConfirmInput = string | KzConfirmOptions;

export type KzNotifyVariant = "error" | "warning" | "success" | "info";

export interface KzNotifyOptions {
  title?: string;
  message: string;
  variant?: KzNotifyVariant;
  durationMs?: number;
}

export type KzNotifyInput = string | KzNotifyOptions;

interface PendingConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  tone: KzConfirmTone;
  resolve: (accepted: boolean) => void;
}

interface ToastItem {
  id: string;
  title?: string;
  message: string;
  variant: KzNotifyVariant;
}

interface KzFeedbackContextValue {
  requestConfirm: (input: KzConfirmInput) => Promise<boolean>;
  pushToast: (input: KzNotifyInput, variantOverride?: KzNotifyVariant) => void;
}

const KzFeedbackContext = createContext<KzFeedbackContextValue | null>(null);

function normalizeConfirmInput(input: KzConfirmInput): Omit<PendingConfirmRequest, "resolve"> {
  if (typeof input === "string") {
    return {
      title: "Xác nhận thao tác",
      message: input,
      confirmLabel: "Xác nhận",
      cancelLabel: "Hủy bỏ",
      tone: "danger",
    };
  }
  return {
    title: input.title || "Xác nhận thao tác",
    message: input.message,
    confirmLabel: input.confirmLabel || "Xác nhận",
    cancelLabel: input.cancelLabel || "Hủy bỏ",
    tone: input.tone || "danger",
  };
}

function normalizeNotifyInput(
  input: KzNotifyInput,
  variantOverride?: KzNotifyVariant
): Omit<ToastItem, "id"> & { durationMs: number } {
  if (typeof input === "string") {
    return {
      message: input,
      variant: variantOverride || "error",
      durationMs: 4200,
    };
  }
  return {
    title: input.title,
    message: input.message,
    variant: variantOverride || input.variant || "error",
    durationMs: input.durationMs ?? 4200,
  };
}

export function KzConfirmDialogProvider({ children }: { children: React.ReactNode }) {
  const isClient = useIsClient();
  const [pending, setPending] = useState<PendingConfirmRequest | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);
  const pendingRef = useRef<PendingConfirmRequest | null>(null);

  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);

  const settleConfirm = useCallback((accepted: boolean) => {
    const active = pendingRef.current;
    if (!active) return;
    pendingRef.current = null;
    setPending(null);
    active.resolve(accepted);
  }, []);

  const requestConfirm = useCallback((input: KzConfirmInput): Promise<boolean> => {
    const normalized = normalizeConfirmInput(input);
    return new Promise<boolean>((resolve) => {
      if (pendingRef.current) {
        pendingRef.current.resolve(false);
      }
      const nextReq: PendingConfirmRequest = {
        ...normalized,
        resolve,
      };
      pendingRef.current = nextReq;
      setPending(nextReq);
    });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (input: KzNotifyInput, variantOverride?: KzNotifyVariant) => {
      const normalized = normalizeNotifyInput(input, variantOverride);
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [
        ...prev.slice(-4),
        {
          id,
          title: normalized.title,
          message: normalized.message,
          variant: normalized.variant,
        },
      ]);
      if (normalized.durationMs > 0) {
        window.setTimeout(() => {
          dismissToast(id);
        }, normalized.durationMs);
      }
    },
    [dismissToast]
  );

  // Focus nút xác nhận & lắng nghe phím Enter / Esc (Rule R14.2)
  useEffect(() => {
    if (!pending) return;
    const focusTimer = window.setTimeout(() => {
      confirmBtnRef.current?.focus();
    }, 20);

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        settleConfirm(false);
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        settleConfirm(true);
      }
    }

    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [pending, settleConfirm]);

  const confirmButtonStyles =
    pending?.tone === "danger"
      ? "bg-[var(--danger)] hover:bg-[var(--danger-hover)] text-white"
      : pending?.tone === "warning"
      ? "bg-amber-600 hover:bg-amber-700 text-white"
      : "bg-accent hover:bg-accent-hover text-white";

  return (
    <KzFeedbackContext.Provider value={{ requestConfirm, pushToast }}>
      {children}

      {isClient &&
        pending &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="kz-confirm-dialog-title"
            aria-describedby="kz-confirm-dialog-desc"
            className="fixed inset-0 z-[10050] flex items-center justify-center p-4"
          >
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
              onClick={() => settleConfirm(false)}
            />
            <div className="relative z-10 w-full max-w-md rounded-2xl border border-line bg-surface p-5 text-foreground shadow-2xl animate-fade-in-up space-y-4">
              <div className="flex items-start gap-3">
                <div
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                    pending.tone === "danger"
                      ? "bg-red-500/10 border-red-500/30 text-[var(--danger)] dark:text-red-400"
                      : "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {pending.tone === "danger" ? (
                    <Trash2 className="h-5 w-5" />
                  ) : (
                    <AlertTriangle className="h-5 w-5" />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <h3
                    id="kz-confirm-dialog-title"
                    className="text-sm font-bold text-foreground leading-snug"
                  >
                    {pending.title}
                  </h3>
                  <p
                    id="kz-confirm-dialog-desc"
                    className="text-xs text-muted leading-relaxed whitespace-pre-line"
                  >
                    {pending.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => settleConfirm(false)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-foreground transition-colors cursor-pointer"
                  title="Đóng hộp thoại (Esc)"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-line pt-3.5">
                <button
                  type="button"
                  onClick={() => settleConfirm(false)}
                  className="inline-flex min-h-[40px] sm:min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-2 px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-3 transition-colors cursor-pointer"
                  title="Hủy bỏ thao tác (Esc)"
                >
                  <span>{pending.cancelLabel}</span>
                  <kbd className="inline-flex items-center rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted">
                    Esc
                  </kbd>
                </button>
                <button
                  ref={confirmBtnRef}
                  type="button"
                  onClick={() => settleConfirm(true)}
                  className={`inline-flex min-h-[40px] sm:min-h-[36px] items-center justify-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold shadow-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${confirmButtonStyles}`}
                  title="Xác nhận thực hiện (Enter)"
                >
                  <span>{pending.confirmLabel}</span>
                  <kbd className="inline-flex items-center rounded border border-white/30 bg-white/20 px-1.5 py-0.5 font-mono text-[10px] text-white">
                    Enter
                  </kbd>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {isClient &&
        toasts.length > 0 &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-4 right-4 z-[10060] flex max-w-sm flex-col gap-2 pointer-events-none"
          >
            {toasts.map((item) => {
              const Icon =
                item.variant === "success"
                  ? CheckCircle2
                  : item.variant === "warning"
                  ? AlertTriangle
                  : item.variant === "info"
                  ? Info
                  : XCircle;
              const palette =
                item.variant === "success"
                  ? "border-emerald-500/35 text-emerald-700 dark:text-emerald-300"
                  : item.variant === "warning"
                  ? "border-amber-500/35 text-amber-700 dark:text-amber-300"
                  : item.variant === "info"
                  ? "border-blue-500/35 text-blue-700 dark:text-blue-300"
                  : "border-red-500/35 text-[var(--danger)] dark:text-red-300";

              return (
                <div
                  key={item.id}
                  className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border bg-surface px-3.5 py-2.5 shadow-xl animate-fade-in-up ${palette}`}
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="min-w-0 flex-1 text-xs">
                    {item.title && (
                      <div className="font-bold text-foreground mb-0.5">{item.title}</div>
                    )}
                    <div className="font-medium text-foreground leading-snug">{item.message}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => dismissToast(item.id)}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-foreground cursor-pointer"
                    title="Đóng thông báo"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>,
          document.body
        )}
    </KzFeedbackContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(KzFeedbackContext);
  if (!ctx) {
    throw new Error("useConfirm phải được sử dụng bên trong KzConfirmDialogProvider");
  }
  return ctx.requestConfirm;
}

export function useNotify() {
  const ctx = useContext(KzFeedbackContext);
  if (!ctx) {
    throw new Error("useNotify phải được sử dụng bên trong KzConfirmDialogProvider");
  }
  return ctx.pushToast;
}

export const KzConfirmProvider = KzConfirmDialogProvider;
export const useKzConfirm = useConfirm;
export const useKzNotify = useNotify;
