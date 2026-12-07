"use client";

import * as React from "react";
import { AlertTriangle, Send } from "lucide-react";
import { PRIORITIES, TASK_STATUSES } from "@/lib/constants";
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
  return (
    <div className="space-y-4 text-xs">
      {draftWarning && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{draftWarning}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-surface-2/40 p-3">
        <label className="space-y-1">
          <span className="text-[11px] font-semibold text-muted">Trạng thái (tự động lưu)</span>
          <select
            disabled={!canEdit}
            value={task.status}
            onChange={(e) => onAutoSaveField("status", { status: e.target.value })}
            className="h-8 w-full rounded-lg border border-line bg-surface px-2 text-xs text-foreground"
          >
            {TASK_STATUSES.filter((s) => s.id !== "CANCELLED").map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-semibold text-muted">Độ ưu tiên (tự động lưu)</span>
          <select
            disabled={!canEdit}
            value={task.priority}
            onChange={(e) => onAutoSaveField("priority", { priority: e.target.value })}
            className="h-8 w-full rounded-lg border border-line bg-surface px-2 text-xs text-foreground"
          >
            {PRIORITIES.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-semibold text-muted">Người phụ trách</span>
          <select
            disabled={!canEdit}
            value={task.assigneeId ?? ""}
            onChange={(e) => onAutoSaveField("assigneeId", { assigneeId: e.target.value || null })}
            className="h-8 w-full rounded-lg border border-line bg-surface px-2 text-xs text-foreground"
          >
            <option value="">Chưa giao</option>
            {members.map((m) => (
              <option key={m.user.id} value={m.user.id}>{m.user.name}</option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-semibold text-muted">Hạn chót</span>
          <input
            type="date"
            disabled={!canEdit}
            value={task.dueDate ? task.dueDate.slice(0, 10) : ""}
            onChange={(e) => onAutoSaveField("dueDate", { dueDate: e.target.value || null })}
            className="h-8 w-full rounded-lg border border-line bg-surface px-2 font-mono text-xs tabular-nums text-foreground"
          />
        </label>
      </div>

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
    </div>
  );
}
