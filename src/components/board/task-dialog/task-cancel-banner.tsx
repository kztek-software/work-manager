"use client";

import type { RefObject } from "react";
import { AlertTriangle, Ban, Pencil, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { statusMeta } from "@/lib/constants";
import { formatCancelledAtVi } from "@/lib/date-input";
import { CANCEL_REASON_MAX_LENGTH } from "@/lib/task-lifecycle";
import { Label } from "@/components/ui/label";
import type { TaskDto } from "@/lib/types";

const QUICK_CHIPS = [
  "Thay đổi phạm vi",
  "Trùng lặp công việc",
  "Khách hàng tạm dừng",
  "Không còn khả thi",
];

export function TaskCancelBanner({
  task,
  status,
  canEdit,
  cancelReason,
  cancelReasonError,
  isEditingCancelReason,
  cancelReasonInputRef,
  onSetCancelReason,
  onClearError,
  onStartEditReason,
}: {
  task: TaskDto;
  status: string;
  canEdit: boolean;
  cancelReason: string;
  cancelReasonError: string | null;
  isEditingCancelReason: boolean;
  cancelReasonInputRef: RefObject<HTMLTextAreaElement | null>;
  onSetCancelReason: (val: string) => void;
  onClearError: () => void;
  onStartEditReason: () => void;
}) {
  return (
    <>
      {task.status === "CANCELLED" &&
        (status === "CANCELLED" ? (
          <div className="rounded-xl border border-slate-500/30 bg-slate-500/10 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Ban className="h-4 w-4 text-slate-600 dark:text-slate-300 shrink-0" />
                <span className="text-xs font-bold text-foreground">Công việc này đã bị hủy</span>
                {task.cancelledAt && (
                  <span className="text-[11px] font-mono text-muted">
                    · {formatCancelledAtVi(task.cancelledAt)}
                  </span>
                )}
              </div>
              {canEdit && !isEditingCancelReason && (
                <button
                  type="button"
                  onClick={onStartEditReason}
                  className="h-7 px-2.5 text-[11px] font-semibold inline-flex items-center gap-1 rounded-lg border border-line bg-surface hover:bg-surface-2 text-foreground transition-colors cursor-pointer"
                >
                  <Pencil className="h-3 w-3" /> Sửa lý do
                </button>
              )}
            </div>
            {!isEditingCancelReason && task.cancelReason && (
              <div className="text-xs text-foreground/90 bg-surface/70 rounded-lg px-2.5 py-2 border border-line whitespace-pre-wrap">
                {task.cancelReason}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-2.5 flex items-center gap-2 text-xs text-blue-700 dark:text-blue-300">
            <RotateCcw className="h-4 w-4 shrink-0" />
            <span>
              Đang chờ khôi phục sang <strong>{statusMeta(status).label}</strong> — Bấm{" "}
              <strong>Lưu thay đổi</strong> để hoàn tất (lịch sử hủy vẫn được giữ trong Hoạt động).
            </span>
          </div>
        ))}

      {status === "CANCELLED" && (task.status !== "CANCELLED" || isEditingCancelReason) && (
        <div className="rounded-xl border border-slate-500/35 bg-surface-2/60 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="task-cancel-reason" className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Ban className="h-3.5 w-3.5 text-slate-500" />
              Lý do hủy công việc <span className="text-rose-500">*</span>
            </Label>
            <span className={cn("text-[11px] font-mono", cancelReason.trim().length > CANCEL_REASON_MAX_LENGTH ? "text-rose-600 font-bold" : "text-muted")}>
              {cancelReason.trim().length} / {CANCEL_REASON_MAX_LENGTH}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={!canEdit}
                onClick={() => {
                  if (!cancelReason.trim()) onSetCancelReason(chip);
                  else if (!cancelReason.includes(chip)) onSetCancelReason(`${cancelReason.trim()} — ${chip}`);
                  onClearError();
                  setTimeout(() => cancelReasonInputRef.current?.focus(), 20);
                }}
                className="h-6 px-2.5 text-[11px] rounded-full border border-line bg-surface hover:bg-surface-2 text-foreground/85 inline-flex items-center transition-colors cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
          <textarea
            id="task-cancel-reason"
            ref={cancelReasonInputRef}
            rows={3}
            maxLength={1050}
            disabled={!canEdit}
            value={cancelReason}
            aria-invalid={Boolean(cancelReasonError)}
            aria-describedby={cancelReasonError ? "task-cancel-reason-error" : undefined}
            onChange={(e) => {
              onSetCancelReason(e.target.value);
              if (cancelReasonError) onClearError();
            }}
            placeholder="Nhập lý do hủy công việc (tối thiểu 3 ký tự)..."
            className={cn(
              "w-full rounded-xl border bg-surface px-3 py-2 text-xs text-foreground placeholder:text-muted focus:outline-none focus:ring-2",
              cancelReasonError
                ? "border-rose-500 ring-2 ring-rose-500/20 focus:ring-rose-500/30"
                : "border-line focus:border-accent focus:ring-accent/20"
            )}
          />
          {cancelReasonError && (
            <p id="task-cancel-reason-error" className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              {cancelReasonError}
            </p>
          )}
        </div>
      )}
    </>
  );
}
