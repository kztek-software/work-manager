"use client";

import * as React from "react";
import { AlertTriangle, Ban, RotateCcw, Send } from "lucide-react";
import { Dropdown } from "primereact/dropdown";
import { PRIORITIES, TASK_STATUSES } from "@/lib/constants";
import { AssigneeQuickSelect } from "@/components/board/assignee-quick-select";
import type { MemberDto, TaskDto } from "@/lib/types";

export interface TaskInspectorFieldsProps {
  task: TaskDto;
  members: MemberDto[];
  canEdit: boolean;
  draftDescription: string;
  draftComment: string;
  draftWarning: string | null;
  savingField: string | null;
  onChangeDescription: (val: string) => void;
  onChangeComment: (val: string) => void;
  onAutoSaveField: (field: string, patch: Record<string, unknown>) => void;
  onSaveDescription: () => void;
  onSendComment: () => void;
}

export function TaskInspectorFields({
  task,
  members,
  canEdit,
  draftDescription,
  draftComment,
  draftWarning,
  savingField,
  onChangeDescription,
  onChangeComment,
  onAutoSaveField,
  onSaveDescription,
  onSendComment,
}: TaskInspectorFieldsProps) {
  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [cancelReason, setCancelReason] = React.useState("");
  const isCancelled = task.status === "CANCELLED";

  React.useEffect(() => {
    setCancelOpen(false);
    setCancelReason("");
  }, [task.id]);

  const handleConfirmCancel = () => {
    const reason = cancelReason.trim();
    if (!reason) return;
    onAutoSaveField("status", { status: "CANCELLED", cancelReason: reason });
    setCancelOpen(false);
    setCancelReason("");
  };

  return (
    <div className="space-y-4 text-xs">
      {isCancelled && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2.5 text-rose-700 dark:text-rose-300">
          <div className="min-w-0">
            <div className="font-bold flex items-center gap-1.5">
              <Ban className="h-3.5 w-3.5 shrink-0" />
              <span>Công việc đã bị hủy</span>
            </div>
            {task.cancelReason && (
              <div className="text-[11px] opacity-90 mt-0.5 break-words">
                Lý do: {task.cancelReason}
              </div>
            )}
          </div>
          {canEdit && (
            <button
              type="button"
              disabled={savingField === "status"}
              onClick={() => onAutoSaveField("status", { status: "TODO", cancelReason: null })}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-rose-500/40 bg-surface px-2.5 text-[11px] font-bold text-foreground hover:bg-surface-2 cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Khôi phục</span>
            </button>
          )}
        </div>
      )}

      {draftWarning && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{draftWarning}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-surface-2/40 p-3">
        <div className="space-y-1">
          <span className="block text-[11px] font-semibold text-muted">Trạng thái (tự động lưu)</span>
          <Dropdown
            disabled={!canEdit}
            appendTo={typeof document !== "undefined" ? document.body : undefined}
            value={task.status}
            options={TASK_STATUSES.map((s) => ({ label: s.label, value: s.id }))}
            onChange={(e) => {
              const next = String(e.value);
              if (next === "CANCELLED") {
                setCancelOpen(true);
                return;
              }
              setCancelOpen(false);
              onAutoSaveField("status", { status: next });
            }}
            className="p-inputtext-sm h-8 w-full text-xs bg-surface border border-line rounded-lg"
          />
        </div>

        <div className="space-y-1">
          <span className="block text-[11px] font-semibold text-muted">Độ ưu tiên (tự động lưu)</span>
          <Dropdown
            disabled={!canEdit}
            appendTo={typeof document !== "undefined" ? document.body : undefined}
            value={task.priority}
            options={PRIORITIES.map((p) => ({ label: p.label, value: p.id }))}
            onChange={(e) => onAutoSaveField("priority", { priority: e.value })}
            className="p-inputtext-sm h-8 w-full text-xs bg-surface border border-line rounded-lg"
          />
        </div>

        <div className="space-y-1">
          <span className="block text-[11px] font-semibold text-muted">Người phụ trách</span>
          {canEdit ? (
            <AssigneeQuickSelect
              taskId={task.id}
              currentAssigneeId={task.assigneeId ?? null}
              currentAssignee={task.assignee}
              members={members}
              variant="field"
              className="h-8 bg-surface border-line rounded-lg"
              onAssign={(_tid, userId) => onAutoSaveField("assigneeId", { assigneeId: userId || null })}
            />
          ) : (
            <div className="flex h-8 items-center rounded-lg border border-line bg-surface px-2.5 text-xs text-muted">
              {task.assignee?.name ?? "Chưa giao"}
            </div>
          )}
        </div>

        <label className="space-y-1">
          <span className="block text-[11px] font-semibold text-muted">Hạn chót</span>
          <input
            type="date"
            disabled={!canEdit}
            value={task.dueDate ? task.dueDate.slice(0, 10) : ""}
            onChange={(e) => onAutoSaveField("dueDate", { dueDate: e.target.value || null })}
            className="h-8 w-full rounded-lg border border-line bg-surface px-2 font-mono text-xs tabular-nums text-foreground"
          />
        </label>
      </div>

      {cancelOpen && !isCancelled && canEdit && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/5 p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
            <Ban className="h-3.5 w-3.5 shrink-0" />
            <span>Xác nhận hủy công việc</span>
          </div>
          <textarea
            rows={2}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Nhập lý do hủy công việc (bắt buộc)..."
            className="w-full rounded-lg border border-rose-500/30 bg-surface p-2 text-xs text-foreground focus:border-rose-500 focus:outline-none"
            autoFocus
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setCancelOpen(false);
                setCancelReason("");
              }}
              className="h-7 px-2.5 rounded-lg border border-line bg-surface text-[11px] font-semibold text-muted hover:text-foreground cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={!cancelReason.trim() || savingField === "status"}
              onClick={handleConfirmCancel}
              className="h-7 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
            >
              <Ban className="h-3 w-3" />
              <span>Xác nhận hủy</span>
            </button>
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-foreground">Mô tả công việc</span>
          {draftDescription !== (task.description ?? "") && canEdit && (
            <button
              type="button"
              onClick={onSaveDescription}
              className="inline-flex h-6 items-center rounded-md bg-[#D94814] px-2 text-[11px] font-semibold text-white hover:bg-[#B83B0E] cursor-pointer"
            >
              Lưu mô tả
            </button>
          )}
        </div>
        <textarea
          rows={5}
          disabled={!canEdit}
          value={draftDescription}
          onChange={(e) => onChangeDescription(e.target.value)}
          placeholder="Nhập mô tả chi tiết..."
          className="w-full rounded-xl border border-line bg-surface p-2.5 text-xs text-foreground focus:border-accent focus:outline-none"
        />
      </div>

      <div className="space-y-1.5 border-t border-line pt-3">
        <span className="font-semibold text-foreground">Bình luận nhanh</span>
        <div className="flex items-start gap-2">
          <textarea
            rows={2}
            value={draftComment}
            onChange={(e) => onChangeComment(e.target.value)}
            placeholder="Viết bình luận nhanh..."
            className="flex-1 rounded-xl border border-line bg-surface p-2 text-xs text-foreground focus:border-accent focus:outline-none"
          />
          <button
            type="button"
            disabled={!draftComment.trim() || savingField === "comment"}
            onClick={onSendComment}
            className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-[#D94814] px-3 text-xs font-semibold text-white hover:bg-[#B83B0E] disabled:opacity-40 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Gửi</span>
          </button>
        </div>
      </div>
      {canEdit && !isCancelled && !cancelOpen && (
        <div className="border-t border-line pt-3 flex items-center justify-end">
          <button
            type="button"
            onClick={() => setCancelOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
          >
            <Ban className="h-3.5 w-3.5" />
            <span>Hủy công việc</span>
          </button>
        </div>
      )}
    </div>
  );
}
