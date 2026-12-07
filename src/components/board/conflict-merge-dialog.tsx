"use client";

import * as React from "react";
import { AlertTriangle, Check, GitMerge } from "lucide-react";
import { KzModal } from "@/components/ui/kz-modal";
import type { FieldConflictState } from "@/lib/store/normalized-store";
import { buildMergedConflictPatch } from "@/lib/plan06-ui-logic";
import { cn } from "@/lib/utils";

export interface ConflictMergeDialogProps {
  conflict: FieldConflictState | null;
  projectId: string | null;
  onClose: () => void;
  onResolved: () => void;
}

const FIELD_LABELS: Record<string, string> = {
  title: "Tiêu đề",
  description: "Mô tả",
  status: "Trạng thái",
  priority: "Ưu tiên",
  assigneeId: "Người thực hiện",
  dueDate: "Ngày hết hạn",
  startedAt: "Ngày bắt đầu",
  storyPoints: "Story Points",
  estimatedHours: "Giờ ước lượng",
};

function formatFieldVal(val: unknown): string {
  if (val === null || val === undefined || val === "") return "(Trống)";
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

export function ConflictMergeDialog({
  conflict,
  projectId,
  onClose,
  onResolved,
}: ConflictMergeDialogProps) {
  const [choices, setChoices] = React.useState<Record<string, "client" | "server">>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!conflict) return;
    const init: Record<string, "client" | "server"> = {};
    for (const f of conflict.conflictingFields) init[f] = "client";
    setChoices(init);
    setErrorMsg(null);
  }, [conflict]);

  if (!conflict) return null;

  const pickAll = (side: "client" | "server") => {
    const next: Record<string, "client" | "server"> = {};
    for (const f of conflict.conflictingFields) next[f] = side;
    setChoices(next);
  };

  const handleApplyMerge = async () => {
    if (!projectId) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const { patch, baseVersion } = buildMergedConflictPatch(conflict, choices);
      const res = await fetch(`/api/projects/${projectId}/tasks/${conflict.taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...patch, baseVersion }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.error || "Không thể áp dụng hòa giải xung đột");
        return;
      }
      onResolved();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KzModal
      open
      onClose={onClose}
      size="lg"
      title={
        <span className="inline-flex items-center gap-2 text-[#DC2626] dark:text-red-400">
          <GitMerge className="h-4 w-4" />
          <span>Hòa giải xung đột đồng thời (HTTP 409 — EC-02)</span>
        </span>
      }
      description={`Phiên bản máy chủ hiện tại là v${conflict.serverVersion}. Chọn giá trị cần giữ cho từng trường bị trùng sửa.`}
      headerActions={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => pickAll("client")}
            className="inline-flex h-7 items-center rounded-lg border border-line bg-surface-2 px-2 text-[11px] font-semibold text-foreground hover:bg-surface-3 cursor-pointer"
          >
            Giữ tất cả của tôi
          </button>
          <button
            type="button"
            onClick={() => pickAll("server")}
            className="inline-flex h-7 items-center rounded-lg border border-line bg-surface-2 px-2 text-[11px] font-semibold text-foreground hover:bg-surface-3 cursor-pointer"
          >
            Giữ tất cả máy chủ
          </button>
        </div>
      }
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-foreground hover:bg-surface-2 cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleApplyMerge}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#D94814] px-4 text-xs font-semibold text-white hover:bg-[#B83B0E] disabled:opacity-50 cursor-pointer"
          >
            <Check className="h-4 w-4" />
            <span>{submitting ? "Đang lưu bản gộp..." : "Áp dụng bản gộp"}</span>
          </button>
        </>
      }
    >
      <div className="space-y-3">
        {errorMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-2.5 text-xs font-semibold text-[#DC2626] dark:text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3">
          {conflict.conflictingFields.map((field) => {
            const clientVal = (conflict.clientPatch as Record<string, unknown>)[field];
            const serverVal = (conflict.serverState as Record<string, unknown>)[field];
            const picked = choices[field] ?? "client";

            return (
              <div key={field} className="rounded-xl border border-line bg-surface-2/40 p-3">
                <p className="mb-2 text-xs font-bold text-foreground">
                  {FIELD_LABELS[field] ?? field}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setChoices((prev) => ({ ...prev, [field]: "client" }))}
                    className={cn(
                      "flex flex-col items-start rounded-xl border p-2.5 text-left transition-all cursor-pointer",
                      picked === "client"
                        ? "border-accent bg-accent/10 ring-1 ring-accent"
                        : "border-line bg-surface hover:bg-surface-2"
                    )}
                  >
                    <span className="text-[10px] font-bold uppercase text-accent">Giá trị của bạn</span>
                    <span className="mt-1 break-words text-xs font-medium text-foreground">
                      {formatFieldVal(clientVal)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setChoices((prev) => ({ ...prev, [field]: "server" }))}
                    className={cn(
                      "flex flex-col items-start rounded-xl border p-2.5 text-left transition-all cursor-pointer",
                      picked === "server"
                        ? "border-sky-500 bg-sky-500/10 ring-1 ring-sky-500"
                        : "border-line bg-surface hover:bg-surface-2"
                    )}
                  >
                    <span className="text-[10px] font-bold uppercase text-sky-600 dark:text-sky-400">
                      Giá trị máy chủ (v{conflict.serverVersion})
                    </span>
                    <span className="mt-1 break-words text-xs font-medium text-foreground">
                      {formatFieldVal(serverVal)}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </KzModal>
  );
}
