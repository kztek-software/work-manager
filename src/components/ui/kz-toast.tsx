"use client";

import * as React from "react";
import { CheckCircle2, AlertTriangle, Info, XCircle, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type KzToastVariant = "info" | "success" | "warning" | "error";

export interface KzToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: KzToastVariant;
  durationMs?: number;
  undoLabel?: string;
  onUndo?: () => void | Promise<void>;
  createdAt: number;
}

export interface KzToastInput {
  title: string;
  description?: string;
  variant?: KzToastVariant;
  durationMs?: number;
  undoLabel?: string;
  onUndo?: () => void | Promise<void>;
}

interface KzToastContextValue {
  toasts: KzToastItem[];
  pushToast: (input: KzToastInput) => string;
  dismissToast: (id: string) => void;
}

const KzToastContext = React.createContext<KzToastContextValue | null>(null);

const VARIANT_ICON: Record<KzToastVariant, React.ReactNode> = {
  info: <Info className="h-4 w-4 text-sky-600 dark:text-sky-400" />,
  success: <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />,
  warning: <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />,
  error: <XCircle className="h-4 w-4 text-[#DC2626] dark:text-red-400" />,
};

export function KzToast({
  item,
  onDismiss,
}: {
  item: KzToastItem;
  onDismiss: (id: string) => void;
}) {
  const duration = item.durationMs ?? (item.onUndo ? 8000 : 4000);
  const [remainingSec, setRemainingSec] = React.useState(
    Math.ceil(duration / 1000)
  );
  const [progress, setProgress] = React.useState(100);

  React.useEffect(() => {
    const start = item.createdAt;
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const left = Math.max(0, duration - elapsed);
      setRemainingSec(Math.ceil(left / 1000));
      setProgress(Math.max(0, (left / duration) * 100));
      if (left <= 0) {
        window.clearInterval(timer);
        onDismiss(item.id);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [item.id, item.createdAt, duration, onDismiss]);

  const handleUndo = async () => {
    if (!item.onUndo) return;
    await item.onUndo();
    onDismiss(item.id);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xl w-[360px] max-w-[calc(100vw-2rem)]"
    >
      <div className="flex items-center gap-3 px-3.5 py-3">
        <span className="inline-flex shrink-0 items-center justify-center">
          {VARIANT_ICON[item.variant ?? "info"]}
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-[var(--text-primary)] leading-snug">
            {item.title}
          </div>
          {item.description && (
            <div className="mt-0.5 text-[11px] text-[var(--text-secondary)] leading-snug">
              {item.description}
            </div>
          )}
        </div>
        {item.onUndo && (
          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-lg bg-[#D94814] px-2.5 text-[11px] font-semibold text-white hover:bg-[#B83B0E] transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{item.undoLabel ?? "Hoàn tác"}</span>
            <span className="opacity-85 tabular-nums">({remainingSec}s)</span>
            <kbd className="ml-0.5 hidden sm:inline-flex items-center justify-center rounded bg-black/20 px-1 py-0.5 text-[9px] font-mono leading-none">
              Ctrl+Z
            </kbd>
          </button>
        )}
        <button
          type="button"
          onClick={() => onDismiss(item.id)}
          aria-label="Đóng thông báo"
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      {item.onUndo && (
        <div className="h-0.5 w-full bg-[var(--bg-subtle)]">
          <div
            className="h-full bg-[#D94814] transition-[width] duration-100 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
}

export function KzToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<KzToastItem[]>([]);

  const dismissToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = React.useCallback((input: KzToastInput) => {
    const id = `kz-toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const next: KzToastItem = {
      id,
      title: input.title,
      description: input.description,
      variant: input.variant ?? "info",
      durationMs: input.durationMs ?? (input.onUndo ? 8000 : 4000),
      undoLabel: input.undoLabel,
      onUndo: input.onUndo,
      createdAt: Date.now(),
    };
    setToasts((prev) => [...prev.slice(-4), next]);
    return id;
  }, []);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement | null)?.isContentEditable) {
          return;
        }
        const latestUndo = [...toasts].reverse().find((t) => typeof t.onUndo === "function");
        if (latestUndo?.onUndo) {
          e.preventDefault();
          void latestUndo.onUndo();
          dismissToast(latestUndo.id);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toasts, dismissToast]);

  const value = React.useMemo(
    () => ({ toasts, pushToast, dismissToast }),
    [toasts, pushToast, dismissToast]
  );

  return (
    <KzToastContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div
          className={cn(
            "fixed bottom-5 right-5 z-[80] flex flex-col gap-2 pointer-events-none"
          )}
        >
          {toasts.map((item) => (
            <div key={item.id} className="pointer-events-auto">
              <KzToast item={item} onDismiss={dismissToast} />
            </div>
          ))}
        </div>
      )}
    </KzToastContext.Provider>
  );
}

export function useKzToast() {
  const ctx = React.useContext(KzToastContext);
  if (!ctx) {
    return {
      toasts: [] as KzToastItem[],
      pushToast: (_input: KzToastInput) => "",
      dismissToast: (_id: string) => {},
    };
  }
  return ctx;
}
