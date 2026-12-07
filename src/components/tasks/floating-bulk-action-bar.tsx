"use client";

import * as React from "react";
import { CheckSquare, Trash2, X } from "lucide-react";
import { BOARD_COLUMN_STATUSES, PRIORITIES } from "@/lib/constants";
import type { MemberDto, TaskDto } from "@/lib/types";
import type { BulkRestoreSnapshot } from "@/contracts/bulk-and-io";
import { normalizedStore } from "@/lib/store/normalized-store";
import { useKzToast } from "@/components/ui/kz-toast";

export interface FloatingBulkActionBarProps {
  projectId: string | null;
  selectedIds: Set<string>;
  members: MemberDto[];
  canEdit: boolean;
  onClearSelection: () => void;
  onMutated: () => void;
}

export function FloatingBulkActionBar({
  projectId,
  selectedIds,
  members,
  canEdit,
  onClearSelection,
  onMutated,
}: FloatingBulkActionBarProps) {
  const { pushToast } = useKzToast();
  const [busy, setBusy] = React.useState(false);
  const count = selectedIds.size;

  React.useEffect(() => {
    if (count === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClearSelection();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [count, onClearSelection]);

  if (count === 0 || !projectId || !canEdit) return null;

  const taskIds = Array.from(selectedIds);

  const runBulkPatch = async (
    label: string,
    patch: { status?: string; priority?: string; assigneeId?: string | null }
  ) => {
    setBusy(true);
    const tx = normalizedStore.optimisticUpdateTasks(
      taskIds.map((taskId) => ({ taskId, patch: patch as Partial<TaskDto> })),
      label
    );

    try {
      const res = await fetch(`/api/projects/${projectId}/tasks/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "UPDATE", taskIds, patch }),
      });
      if (!res.ok) {
        tx.rollback();
        const err = await res.json().catch(() => ({}));
        pushToast({ title: err.error ?? "Cập nhật hàng loạt thất bại", variant: "error" });
        return;
      }

      const data = (await res.json()) as {
        affectedCount: number;
        previousSnapshots: BulkRestoreSnapshot[];
      };
      onClearSelection();
      onMutated();

      pushToast({
        title: `Đã cập nhật ${data.affectedCount} công việc`,
        description: label,
        variant: "success",
        durationMs: 8000,
        undoLabel: "Hoàn tác",
        onUndo: async () => {
          tx.rollback();
          await fetch(`/api/projects/${projectId}/tasks/bulk`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ action: "RESTORE", snapshots: data.previousSnapshots }),
          });
          onMutated();
        },
      });
    } catch {
      tx.rollback();
      pushToast({ title: "Lỗi kết nối khi cập nhật hàng loạt", variant: "error" });
    } finally {
      setBusy(false);
    }
  };

  const runBulkDelete = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "DELETE", taskIds }),
      });
      if (!res.ok) {
        pushToast({ title: "Xóa hàng loạt thất bại", variant: "error" });
        return;
      }
      normalizedStore.removeTasks(taskIds, true);
      onClearSelection();
      onMutated();
      pushToast({ title: `Đã xóa ${taskIds.length} công việc`, variant: "warning" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="region"
      aria-label="Thanh thao tác hàng loạt"
      className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface/95 px-3.5 py-2 shadow-2xl backdrop-blur-md text-xs"
    >
      <div className="inline-flex items-center gap-1.5 font-semibold text-foreground pr-2 border-r border-line">
        <CheckSquare className="h-4 w-4 text-[#D94814]" />
        <span className="tabular-nums">{count}</span>
        <span>đã chọn</span>
      </div>

      <select
        disabled={busy}
        defaultValue=""
        aria-label="Đổi trạng thái hàng loạt"
        onChange={(e) => {
          if (!e.target.value) return;
          void runBulkPatch(`Đổi trạng thái → ${e.target.value}`, { status: e.target.value });
          e.target.value = "";
        }}
        className="h-8 rounded-lg border border-line bg-surface-2 px-2 text-xs text-foreground cursor-pointer"
      >
        <option value="">Đổi trạng thái...</option>
        {BOARD_COLUMN_STATUSES.map((s) => (
          <option key={s.id} value={s.id}>{s.label}</option>
        ))}
      </select>

      <select
        disabled={busy}
        defaultValue=""
        aria-label="Đổi độ ưu tiên hàng loạt"
        onChange={(e) => {
          if (!e.target.value) return;
          void runBulkPatch(`Đổi ưu tiên → ${e.target.value}`, { priority: e.target.value });
          e.target.value = "";
        }}
        className="h-8 rounded-lg border border-line bg-surface-2 px-2 text-xs text-foreground cursor-pointer"
      >
        <option value="">Đổi ưu tiên...</option>
        {PRIORITIES.map((p) => (
          <option key={p.id} value={p.id}>{p.label}</option>
        ))}
      </select>

      <select
        disabled={busy}
        defaultValue=""
        aria-label="Gán người phụ trách hàng loạt"
        onChange={(e) => {
          if (!e.target.value) return;
          const nextId = e.target.value === "__UNASSIGN__" ? null : e.target.value;
          void runBulkPatch("Cập nhật người phụ trách", { assigneeId: nextId });
          e.target.value = "";
        }}
        className="h-8 rounded-lg border border-line bg-surface-2 px-2 text-xs text-foreground cursor-pointer max-w-[160px]"
      >
        <option value="">Gán người làm...</option>
        <option value="__UNASSIGN__">Bỏ gán</option>
        {members.map((m) => (
          <option key={m.user.id} value={m.user.id}>{m.user.name}</option>
        ))}
      </select>

      <button
        type="button"
        disabled={busy}
        onClick={() => void runBulkDelete()}
        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/20 disabled:opacity-40 cursor-pointer"
      >
        <Trash2 className="h-3.5 w-3.5" />
        <span>Xóa</span>
      </button>

      <button
        type="button"
        onClick={onClearSelection}
        title="Bỏ chọn (Esc)"
        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg px-2 text-muted hover:bg-surface-2 hover:text-foreground cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
        <kbd className="hidden sm:inline font-mono text-[9px]">Esc</kbd>
      </button>
    </div>
  );
}
