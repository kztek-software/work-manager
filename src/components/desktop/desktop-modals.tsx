"use client";

import React, { useState } from "react";
import { Ban, Plus } from "lucide-react";
import { PRIORITIES } from "@/lib/constants";
import { CANCEL_REASON_MAX_LENGTH, CANCEL_REASON_MIN_LENGTH } from "@/lib/task-lifecycle";
import type { TaskDto } from "@/lib/types";
import { KzModal } from "@/components/ui/kz-modal";

const DESKTOP_CANCEL_REASON_PRESETS = [
  "Trùng lặp đầu việc khác",
  "Khách hàng thay đổi yêu cầu",
  "Tạm hoãn sang giai đoạn sau",
  "Không còn thuộc phạm vi Sprint hiện tại",
];

export interface DesktopCreateTaskModalProps {
  open: boolean;
  defaultStatus?: string;
  projectName?: string;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    description: string;
    priority: string;
    status: string;
  }) => Promise<void>;
}

export function DesktopCreateTaskModal({
  open,
  defaultStatus = "TODO",
  projectName,
  onClose,
  onSubmit,
}: DesktopCreateTaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        priority,
        status: defaultStatus,
      });
      setTitle("");
      setDescription("");
      setPriority("MEDIUM");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KzModal
      open={open}
      onClose={onClose}
      title="Tạo công việc mới"
      description={projectName ? `Dự án: ${projectName}` : undefined}
      size="md"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 text-xs">
        <label className="block space-y-1">
          <span className="font-semibold text-foreground">Tiêu đề công việc *</span>
          <input
            type="text"
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nhập tiêu đề công việc..."
            className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-xs text-foreground focus:border-[#D94814] focus:outline-none"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold text-foreground">Độ ưu tiên</span>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-xs text-foreground focus:border-[#D94814] focus:outline-none"
          >
            {PRIORITIES.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-semibold text-foreground">Mô tả chi tiết</span>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả yêu cầu, ngữ cảnh..."
            className="w-full rounded-lg border border-line bg-surface p-2.5 text-xs text-foreground focus:border-[#D94814] focus:outline-none"
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 items-center rounded-lg border border-line bg-surface px-3 font-medium text-muted hover:text-foreground cursor-pointer"
          >
            Hủy (Esc)
          </button>
          <button
            type="submit"
            disabled={submitting || !title.trim()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#D94814] px-3.5 font-semibold text-white hover:bg-[#b83b0f] disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{submitting ? "Đang tạo..." : "Tạo công việc"}</span>
          </button>
        </div>
      </form>
    </KzModal>
  );
}

export interface DesktopCancelTaskModalProps {
  task: TaskDto | null;
  onClose: () => void;
  onConfirm: (task: TaskDto, cancelReason: string) => Promise<boolean>;
}

export function DesktopCancelTaskModal({
  task,
  onClose,
  onConfirm,
}: DesktopCancelTaskModalProps) {
  const [reason, setReason] = useState(task?.cancelReason ?? "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [prevId, setPrevId] = useState<string | null>(task?.id ?? null);
  if ((task?.id ?? null) !== prevId) {
    setPrevId(task?.id ?? null);
    setReason(task?.cancelReason ?? "");
    setError("");
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task) return;
    const trimmed = reason.trim();
    if (trimmed.length < CANCEL_REASON_MIN_LENGTH) {
      setError(`Vui lòng nhập lý do hủy tối thiểu ${CANCEL_REASON_MIN_LENGTH} ký tự.`);
      return;
    }
    if (trimmed.length > CANCEL_REASON_MAX_LENGTH) {
      setError(`Lý do hủy không được vượt quá ${CANCEL_REASON_MAX_LENGTH} ký tự.`);
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const ok = await onConfirm(task, trimmed);
      if (ok) onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KzModal
      open={Boolean(task)}
      onClose={onClose}
      title="Xác nhận hủy công việc"
      description={task ? `#${task.number} — ${task.title}` : undefined}
      size="md"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {DESKTOP_CANCEL_REASON_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setReason(preset);
                setError("");
              }}
              className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] text-foreground hover:border-[#D94814] cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>

        <label className="block space-y-1">
          <span className="font-semibold text-foreground">
            Lý do hủy bắt buộc ({CANCEL_REASON_MIN_LENGTH}–{CANCEL_REASON_MAX_LENGTH} ký tự) *
          </span>
          <textarea
            rows={3}
            required
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError("");
            }}
            placeholder="Nhập lý do hủy công việc..."
            className="w-full rounded-lg border border-line bg-surface p-2.5 text-xs text-foreground focus:border-[#D94814] focus:outline-none"
          />
        </label>

        {error && <p className="text-[11px] font-medium text-[#DC2626]">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 items-center rounded-lg border border-line bg-surface px-3 font-medium text-muted hover:text-foreground cursor-pointer"
          >
            Quay lại
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#DC2626] px-3.5 font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
          >
            <Ban className="h-3.5 w-3.5" />
            <span>{submitting ? "Đang hủy..." : "Xác nhận hủy"}</span>
          </button>
        </div>
      </form>
    </KzModal>
  );
}
