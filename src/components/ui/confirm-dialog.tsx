"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Dialog } from "primereact/dialog";
import { AlertTriangle, Loader2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Hộp xác nhận dùng chung (thay cho window.confirm) — cùng phong cách với BulkConfirmDialog.
 * tone="danger": biểu tượng thùng rác + nút xác nhận màu accent (cam KZTEK, không dùng đỏ).
 */
export function ConfirmDialog({
  open,
  title,
  description,
  children,
  icon,
  warning,
  confirmLabel = "Xác nhận",
  busyLabel = "Đang xử lý…",
  cancelLabel = "Hủy",
  tone = "danger",
  busy = false,
  error,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: ReactNode;
  /** Nội dung bổ sung (VD: thẻ hiển thị mục sắp xóa) */
  children?: ReactNode;
  /** Biểu tượng đầu hộp; mặc định thùng rác khi tone="danger" */
  icon?: ReactNode;
  /** Dòng cảnh báo nền cam nhạt, VD: "Thao tác này không thể hoàn tác." */
  warning?: ReactNode;
  confirmLabel?: string;
  busyLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const id = useId();
  // Giữ nội dung trong lúc hộp thoại chạy hiệu ứng đóng.
  const content = useMemo(
    () => ({ title, description, children, warning, confirmLabel, icon }),
    [title, description, children, warning, confirmLabel, icon]
  );
  const lastOpen = useRef(content);
  const [closing, setClosing] = useState(content);
  useLayoutEffect(() => {
    if (open) lastOpen.current = content;
    else setClosing(lastOpen.current);
  }, [open, content]);
  const shown = open ? content : closing;
  const describedBy = [shown.description && `${id}-body`, shown.warning && `${id}-warning`].filter(Boolean).join(" ");
  const isDanger = tone === "danger";

  return (
    <Dialog
      visible={open}
      onHide={() => !busy && onCancel()}
      closable // Giữ Esc ở hộp này khi bận, onHide sẽ chặn đóng.
      showHeader={false}
      closeOnEscape
      dismissableMask={!busy}
      aria-labelledby={`${id}-title`}
      aria-describedby={describedBy || undefined}
      aria-busy={busy}
      className="w-[92vw] max-w-sm rounded-2xl border border-line bg-surface p-0 shadow-2xl overflow-hidden"
      // globals.css đặt padding !important cho .p-dialog .p-dialog-content -> cần selector mạnh hơn
      contentClassName="[&.p-dialog-content.p-dialog-content]:!p-0 bg-surface"
    >
      <form
        className="text-foreground"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) onConfirm();
        }}
      >
        <div className="flex items-start gap-3 px-4 pt-4 pb-3">
          {(shown.icon || isDanger) && (
            <span className="h-10 w-10 shrink-0 rounded-full bg-accent-subtle text-accent flex items-center justify-center [&>svg]:h-5 [&>svg]:w-5">
              {shown.icon ?? <Trash2 />}
            </span>
          )}
          <div className="flex-1 min-w-0 pt-0.5">
            <h3 id={`${id}-title`} className="text-sm font-bold text-foreground">
              {shown.title}
            </h3>
            {shown.description && (
              <div id={`${id}-body`} className="mt-1 text-xs text-muted leading-relaxed">
                {shown.description}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Đóng"
            className="-mr-1 -mt-1 h-8 w-8 shrink-0 rounded-lg flex items-center justify-center text-muted hover:bg-surface-3 hover:text-foreground cursor-pointer disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {(shown.children || shown.warning || error) && (
          <div className="px-4 pb-3 space-y-2.5 text-xs">
            {shown.children}
            {shown.warning && (
              <div id={`${id}-warning`} className="rounded-xl border border-kz-peach/50 bg-kz-peach/20 px-3 py-2 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-kz-warn shrink-0 mt-px" />
                <div>{shown.warning}</div>
              </div>
            )}
            {error && (
              <div role="alert" className="rounded-xl border border-kz-orange/40 bg-accent-subtle px-3 py-2 font-semibold text-foreground flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-accent shrink-0" />
                {error}
              </div>
            )}
          </div>
        )}

        <div className="border-t border-line bg-surface-2 px-4 py-3 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={onCancel}
            data-pc-autofocus="true" // Mặc định focus "Hủy" để Enter không xóa nhầm
            className="rounded-xl text-xs"
          >
            {cancelLabel}
          </Button>
          {/* Không dùng accent-hover (#FFAA80 ở giao diện sáng → nền nhạt, chữ trắng bị chìm): hover/nhấn phải đậm hơn */}
          <Button
            type="submit"
            size="sm"
            disabled={busy}
            className="rounded-xl text-xs font-bold min-w-[96px] shadow-sm transition-[filter,box-shadow] hover:bg-accent hover:brightness-90 hover:shadow-md active:brightness-[0.82] disabled:opacity-80"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : isDanger && !shown.icon && <Trash2 className="h-3.5 w-3.5" />}
            {busy ? busyLabel : shown.confirmLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
