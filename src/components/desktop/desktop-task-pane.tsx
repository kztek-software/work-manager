"use client";

import React, { useMemo, useState } from "react";
import { Ban, CheckCircle2, Circle, Paperclip, Save, Tag } from "lucide-react";
import { statusMeta } from "@/lib/constants";
import type { LabelDto, MemberDto, SprintDto, TaskDto } from "@/lib/types";
import { cn } from "@/lib/utils";
import { KzBadge } from "@/components/ui/kz-badge";
import { DesktopTaskMetadataGrid } from "./desktop-task-metadata-grid";
import {
  extractDesktopDetailFields,
  formatDesktopTaskCode,
  getSubtaskCompletion,
} from "./desktop-tab-manager";

export interface DesktopTaskPaneProps {
  task: TaskDto;
  projectKey: string;
  members: MemberDto[];
  sprints: SprintDto[];
  projectLabels: LabelDto[];
  onPatchTask: (taskId: string, patch: Partial<TaskDto> & { labelIds?: string[] }) => Promise<TaskDto | null>;
  onRequestCancelTask: (task: TaskDto) => void;
  onToggleSubtaskDone: (taskId: string, subtaskId: string, done: boolean) => Promise<void>;
}

export function DesktopTaskPane({
  task,
  projectKey,
  members,
  sprints,
  projectLabels,
  onPatchTask,
  onRequestCancelTask,
  onToggleSubtaskDone,
}: DesktopTaskPaneProps) {
  const code = formatDesktopTaskCode(projectKey, task.number);
  const fields = useMemo(() => extractDesktopDetailFields(task), [task]);
  const subtaskStats = useMemo(() => getSubtaskCompletion(task.subtasks), [task.subtasks]);

  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [contactName, setContactName] = useState(fields.contactName ?? "");
  const [contactPhone, setContactPhone] = useState(fields.contactPhone ?? "");
  const [savingText, setSavingText] = useState(false);

  const [prevTaskKey, setPrevTaskKey] = useState(`${task.id}:${task.updatedAt}`);
  const currentTaskKey = `${task.id}:${task.updatedAt}`;
  if (currentTaskKey !== prevTaskKey) {
    setPrevTaskKey(currentTaskKey);
    setTitle(task.title);
    setDescription(task.description ?? "");
    setContactName(task.contactName ?? "");
    setContactPhone(task.contactPhone ?? "");
  }

  const activeLabelIds = useMemo(() => new Set(fields.labels.map((l) => l.id)), [fields.labels]);

  const handleStatusChange = (nextStatus: string) => {
    if (nextStatus === "CANCELLED") {
      onRequestCancelTask(task);
      return;
    }
    void onPatchTask(task.id, { status: nextStatus, cancelReason: null, cancelledAt: null });
  };

  const handleToggleLabel = (labelId: string) => {
    const nextIds = new Set(activeLabelIds);
    if (nextIds.has(labelId)) nextIds.delete(labelId);
    else nextIds.add(labelId);
    const nextLabelDtos = projectLabels
      .filter((l) => nextIds.has(l.id))
      .map((label) => ({ label }));
    void onPatchTask(task.id, { labels: nextLabelDtos, labelIds: Array.from(nextIds) });
  };

  const handleSaveTextFields = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;
    setSavingText(true);
    try {
      await onPatchTask(task.id, {
        title: trimmedTitle,
        description: description.trim() || null,
        contactName: contactName.trim() || null,
        contactPhone: contactPhone.trim() || null,
      });
    } finally {
      setSavingText(false);
    }
  };

  const stMeta = statusMeta(task.status);
  const hasUnsavedText =
    title !== task.title ||
    description !== (task.description ?? "") ||
    contactName !== (task.contactName ?? "") ||
    contactPhone !== (task.contactPhone ?? "");

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-line pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="rounded-md bg-[#D94814]/15 px-2 py-0.5 font-mono text-xs font-bold text-[#D94814]">
            {code}
          </span>
          <KzBadge size="xs" dot dotColor={stMeta.color}>{stMeta.label}</KzBadge>
        </div>

        <button
          type="button"
          onClick={() => void handleSaveTextFields()}
          disabled={savingText || !hasUnsavedText}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer",
            hasUnsavedText
              ? "bg-[#D94814] text-white hover:bg-[#b83b0f]"
              : "bg-surface-2 text-muted opacity-60 cursor-not-allowed"
          )}
        >
          <Save className="h-3.5 w-3.5" />
          <span>{savingText ? "Đang lưu..." : "Lưu nội dung"}</span>
        </button>
      </div>

      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        aria-label="Tiêu đề công việc"
        className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm font-bold text-foreground focus:border-[#D94814] focus:outline-none"
      />

      {task.status === "CANCELLED" && task.cancelReason && (
        <div className="flex items-start gap-2 rounded-xl border border-slate-500/30 bg-slate-500/10 p-2.5 text-xs text-foreground">
          <Ban className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Lý do hủy công việc:</div>
            <div className="text-muted">{task.cancelReason}</div>
          </div>
        </div>
      )}

      <DesktopTaskMetadataGrid
        task={task}
        fields={fields}
        members={members}
        sprints={sprints}
        contactName={contactName}
        contactPhone={contactPhone}
        onContactNameChange={setContactName}
        onContactPhoneChange={setContactPhone}
        onStatusChange={handleStatusChange}
        onPatchTask={onPatchTask}
      />

      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
          <Tag className="h-3 w-3" /> Nhãn phân loại ({fields.labels.length})
        </div>
        <div className="flex flex-wrap gap-1.5">
          {projectLabels.length === 0 ? (
            <span className="text-[11px] text-muted">Dự án chưa cấu hình nhãn.</span>
          ) : (
            projectLabels.map((lb) => {
              const selected = activeLabelIds.has(lb.id);
              return (
                <button
                  key={lb.id}
                  type="button"
                  onClick={() => handleToggleLabel(lb.id)}
                  className={cn(
                    "inline-flex h-6 items-center gap-1.5 rounded-full border px-2 text-[11px] font-medium transition-colors cursor-pointer",
                    selected
                      ? "border-[#D94814] bg-[#D94814]/15 text-foreground"
                      : "border-line bg-surface-2/50 text-muted hover:text-foreground"
                  )}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: lb.color }} />
                  <span>{lb.name}</span>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-semibold uppercase tracking-wider text-muted">Mô tả công việc</label>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Nhập mô tả chi tiết công việc..."
          className="w-full rounded-xl border border-line bg-surface p-2.5 text-xs leading-relaxed text-foreground focus:border-[#D94814] focus:outline-none resize-y"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted">
          <span>Việc con ({subtaskStats.done}/{subtaskStats.total})</span>
          <span className="font-mono tabular-nums">{subtaskStats.percent}%</span>
        </div>
        {(task.subtasks ?? []).length === 0 ? (
          <div className="text-[11px] text-muted">Chưa có việc con.</div>
        ) : (
          <div className="space-y-1">
            {task.subtasks.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => void onToggleSubtaskDone(task.id, st.id, !st.done)}
                className="flex w-full items-center gap-2 rounded-lg border border-line/70 bg-surface-2/40 px-2.5 py-1.5 text-left text-xs hover:bg-surface-2 transition-colors cursor-pointer"
              >
                {st.done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-muted shrink-0" />
                )}
                <span className={cn("truncate", st.done && "line-through text-muted")}>{st.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
          <Paperclip className="h-3 w-3" /> Tệp đính kèm ({fields.attachments.length})
        </div>
        {fields.attachments.length === 0 ? (
          <div className="text-[11px] text-muted">Chưa có tệp đính kèm.</div>
        ) : (
          <div className="space-y-1">
            {fields.attachments.map((att) => (
              <a
                key={att.id}
                href={att.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface-2/40 px-2.5 py-1.5 text-xs text-foreground hover:border-[#D94814]/50 transition-colors"
              >
                <span className="truncate font-medium">{att.fileName}</span>
                <span className="font-mono text-[10px] text-muted shrink-0">{att.fileType}</span>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
