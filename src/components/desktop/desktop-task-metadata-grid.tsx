"use client";

import React from "react";
import { Phone, User } from "lucide-react";
import { PRIORITIES, TASK_STATUSES, TASK_TYPES } from "@/lib/constants";
import { isoToLocalDatetimeInput } from "@/lib/date-input";
import type { MemberDto, SprintDto, TaskDto } from "@/lib/types";
import type { DesktopTaskParityFields } from "./desktop-tab-manager";

export interface DesktopTaskMetadataGridProps {
  task: TaskDto;
  fields: DesktopTaskParityFields;
  members: MemberDto[];
  sprints: SprintDto[];
  contactName: string;
  contactPhone: string;
  onContactNameChange: (v: string) => void;
  onContactPhoneChange: (v: string) => void;
  onStatusChange: (nextStatus: string) => void;
  onPatchTask: (taskId: string, patch: Partial<TaskDto>) => Promise<TaskDto | null>;
}

const SELECT_CLS =
  "w-full h-8 rounded-lg border border-line bg-surface px-2 text-xs text-foreground focus:border-[#D94814] focus:outline-none";

export function DesktopTaskMetadataGrid({
  task,
  fields,
  members,
  sprints,
  contactName,
  contactPhone,
  onContactNameChange,
  onContactPhoneChange,
  onStatusChange,
  onPatchTask,
}: DesktopTaskMetadataGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
      <label className="space-y-1">
        <span className="text-[11px] font-medium text-muted">Trạng thái</span>
        <select value={task.status} onChange={(e) => onStatusChange(e.target.value)} className={SELECT_CLS}>
          {TASK_STATUSES.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </label>

      <label className="space-y-1">
        <span className="text-[11px] font-medium text-muted">Độ ưu tiên</span>
        <select
          value={task.priority}
          onChange={(e) => void onPatchTask(task.id, { priority: e.target.value })}
          className={SELECT_CLS}
        >
          {PRIORITIES.map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
        </select>
      </label>

      <label className="space-y-1">
        <span className="text-[11px] font-medium text-muted">Loại công việc (Type)</span>
        <select
          value={fields.type}
          onChange={(e) => void onPatchTask(task.id, { type: e.target.value })}
          className={SELECT_CLS}
        >
          {TASK_TYPES.map((t) => (
            <option key={t.id} value={t.id}>{t.label}</option>
          ))}
        </select>
      </label>

      <label className="space-y-1">
        <span className="text-[11px] font-medium text-muted">Người phụ trách</span>
        <select
          value={fields.assigneeId ?? ""}
          onChange={(e) => {
            const uid = e.target.value || null;
            const member = members.find((m) => m.user.id === uid)?.user ?? null;
            void onPatchTask(task.id, { assigneeId: uid, assignee: member });
          }}
          className={SELECT_CLS}
        >
          <option value="">Chưa giao việc</option>
          {members.map((m) => (
            <option key={m.user.id} value={m.user.id}>{m.user.name}</option>
          ))}
        </select>
      </label>

      <label className="space-y-1">
        <span className="text-[11px] font-medium text-muted">Sprint</span>
        <select
          value={fields.sprintId ?? ""}
          onChange={(e) => void onPatchTask(task.id, { sprintId: e.target.value || null })}
          className={SELECT_CLS}
        >
          <option value="">Không thuộc Sprint</option>
          {sprints.map((sp) => (
            <option key={sp.id} value={sp.id}>{sp.name}</option>
          ))}
        </select>
      </label>

      <label className="space-y-1">
        <span className="text-[11px] font-medium text-muted">Ngày bắt đầu</span>
        <input
          type="datetime-local"
          value={isoToLocalDatetimeInput(fields.startedAt)}
          onChange={(e) =>
            void onPatchTask(task.id, {
              startedAt: e.target.value ? new Date(e.target.value).toISOString() : null,
            })
          }
          className={SELECT_CLS}
        />
      </label>

      <label className="space-y-1">
        <span className="text-[11px] font-medium text-muted">Hạn chót (Due Date)</span>
        <input
          type="datetime-local"
          value={isoToLocalDatetimeInput(fields.dueDate)}
          onChange={(e) =>
            void onPatchTask(task.id, {
              dueDate: e.target.value ? new Date(e.target.value).toISOString() : null,
            })
          }
          className={SELECT_CLS}
        />
      </label>

      <label className="space-y-1">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
          <User className="h-3 w-3" /> Người liên hệ
        </span>
        <input
          type="text"
          value={contactName}
          onChange={(e) => onContactNameChange(e.target.value)}
          placeholder="Tên khách hàng / đầu mối..."
          className={SELECT_CLS}
        />
      </label>

      <label className="space-y-1 sm:col-span-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
          <Phone className="h-3 w-3" /> Số điện thoại liên hệ
        </span>
        <input
          type="text"
          value={contactPhone}
          onChange={(e) => onContactPhoneChange(e.target.value)}
          placeholder="09xx xxx xxx"
          className={`${SELECT_CLS} font-mono`}
        />
      </label>
    </div>
  );
}
