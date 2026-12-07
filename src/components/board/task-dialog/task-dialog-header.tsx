"use client";

import { Ban, Check, ChevronRight, Eye, Link2, Loader2, MoreHorizontal, Trash2, X } from "lucide-react";
import { Dropdown } from "primereact/dropdown";
import { PRIORITIES, STATUSES, TASK_TYPES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AssigneeQuickSelect } from "../assignee-quick-select";
import { PriorityIcon } from "../priority-icon";
import { TypeIcon } from "../type-icon";
import type { MemberDto } from "@/lib/types";

export function TaskDialogHeader({
  projectName,
  taskNumber,
  title,
  status,
  priority,
  assigneeId,
  type,
  members,
  canEdit,
  saving,
  hasChanges,
  linkCopied,
  onTitleChange,
  onStatusChange,
  onPriorityChange,
  onAssigneeChange,
  onTypeChange,
  onSave,
  onCopyLink,
  onDelete,
  onClose,
}: {
  projectName?: string;
  taskNumber: number;
  title: string;
  status: string;
  priority: string;
  assigneeId: string | null;
  type: string;
  members: MemberDto[];
  canEdit: boolean;
  saving: boolean;
  hasChanges: boolean;
  linkCopied: boolean;
  onTitleChange: (v: string) => void;
  onStatusChange: (v: string) => void;
  onPriorityChange: (v: string) => void;
  onAssigneeChange: (uid: string | null) => void;
  onTypeChange: (v: string) => void;
  onSave: () => void;
  onCopyLink: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const statusInfo = STATUSES.find((s) => s.id === status);

  return (
    <div className="shrink-0 border-b border-line bg-surface-2/70">
      <div className="flex items-center gap-1.5 px-3.5 sm:px-4 pt-2 text-[10.5px] font-semibold text-muted">
        {projectName && (
          <>
            <span className="truncate max-w-[120px]">{projectName}</span>
            <ChevronRight className="h-3 w-3 shrink-0 opacity-60" />
          </>
        )}
        <span className="text-foreground">{statusInfo?.label ?? status}</span>
      </div>

      <div className="flex items-start justify-between gap-2.5 px-3.5 sm:px-4 py-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="shrink-0 flex items-center gap-1.5 font-bold font-mono text-accent bg-accent/15 px-2 py-0.5 rounded-md border border-accent/30 text-xs">
            <TypeIcon type={type} />#{taskNumber}
          </span>
          <Input
            value={title}
            disabled={!canEdit}
            onChange={(e) => onTitleChange(e.target.value)}
            className="min-w-0 flex-1 text-sm sm:text-base font-bold bg-transparent border-transparent hover:border-line focus:border-accent px-2 py-0.5 h-auto text-foreground"
            placeholder="Tiêu đề công việc..."
          />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!canEdit && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-2 border border-line text-[11px] font-semibold text-muted">
              <Eye className="h-3 w-3" /> Chế độ chỉ xem
            </span>
          )}
          <Button
            type="button"
            onClick={onSave}
            disabled={saving || !hasChanges || !canEdit}
            className={`h-9 sm:h-10 px-4 sm:px-5 text-xs sm:text-sm font-bold transition-all cursor-pointer gap-2 rounded-xl shadow-md ${
              hasChanges
                ? "bg-accent hover:bg-accent/90 text-white shadow-accent/25 ring-2 ring-accent/30"
                : "bg-surface-2 text-muted border border-line opacity-60 cursor-not-allowed shadow-none"
            }`}
            title={hasChanges ? "Lưu thay đổi công việc (Ctrl+S)" : "Chưa có thay đổi mới"}
          >
            {saving ? <Loader2 className="h-4.5 w-4.5 animate-spin mr-0.5" /> : <Check className="h-4.5 w-4.5 mr-0.5" />}
            <span>{saving ? "Đang lưu..." : "Lưu thay đổi"}</span>
            {hasChanges && (
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-bold bg-white/20 text-white rounded">
                Ctrl+S
              </kbd>
            )}
          </Button>
          <button
            onClick={onCopyLink}
            title="Sao chép liên kết task (Alt+L)"
            className="h-9 sm:h-10 w-9 sm:w-10 rounded-xl border border-line bg-surface flex items-center justify-center text-muted hover:text-foreground hover:border-line-strong transition-colors cursor-pointer"
          >
            {linkCopied ? <Check className="h-4 w-4 text-emerald-400" /> : <Link2 className="h-4 w-4" />}
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                title="Thêm thao tác"
                className="h-9 sm:h-10 w-9 sm:w-10 rounded-xl border border-line bg-surface flex items-center justify-center text-muted hover:text-foreground hover:border-line-strong transition-colors cursor-pointer"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={onCopyLink}>
                <Link2 className="h-3.5 w-3.5" /> Sao chép liên kết (Alt+L)
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem destructive onClick={onDelete}>
                <Trash2 className="h-3.5 w-3.5" /> Xóa công việc
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            onClick={onClose}
            title="Đóng (Esc)"
            className="h-9 sm:h-10 w-9 sm:w-10 rounded-xl border border-line bg-surface hover:bg-surface-2 flex items-center justify-center text-muted hover:text-foreground hover:border-line-strong transition-colors cursor-pointer ml-0.5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 px-3.5 sm:px-4 pb-2">
        <Dropdown
          value={status}
          disabled={!canEdit}
          options={STATUSES.map((s) => ({ label: s.label, value: s.id, color: s.color }))}
          onChange={(e) => onStatusChange(e.value)}
          className="p-dropdown-pill p-dropdown-status shadow-sm"
          style={{ backgroundColor: statusInfo?.color || "#6B7280" }}
          valueTemplate={(opt) => {
            const s = STATUSES.find((x) => x.id === (opt?.value || status));
            return (
              <span className="inline-flex items-center gap-1.5 font-bold text-white tracking-wide">
                {s?.id === "CANCELLED" && <Ban className="h-3 w-3 shrink-0" />}
                <span>{s?.label || opt?.label || "Trạng thái"}</span>
              </span>
            );
          }}
          itemTemplate={(opt) => (
            <div className="flex items-center justify-between gap-2 w-full py-0.5 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: opt.color }} />
                <span>{opt.label}</span>
              </span>
              {status === opt.value && <Check className="h-3.5 w-3.5 text-accent shrink-0" />}
            </div>
          )}
        />

        <Dropdown
          value={priority}
          options={PRIORITIES.map((p) => ({ label: p.label, value: p.id, color: p.color }))}
          onChange={(e) => onPriorityChange(e.value)}
          panelClassName="border border-line bg-surface rounded-xl shadow-2xl p-1 text-xs min-w-[180px]"
          className="p-dropdown-pill bg-surface border border-line"
          valueTemplate={(opt) => {
            const p = PRIORITIES.find((x) => x.id === (opt?.value || priority));
            return (
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <PriorityIcon priority={opt?.value || priority} />
                <span>{p?.label || opt?.label}</span>
              </div>
            );
          }}
          itemTemplate={(opt) => {
            const isSelected = priority === opt.value;
            return (
              <div className="flex items-center justify-between gap-2 text-xs py-1 px-1">
                <div className="flex items-center gap-2 min-w-0">
                  <PriorityIcon priority={opt.value} />
                  <span className={`font-semibold ${isSelected ? "text-accent" : "text-foreground"}`}>{opt.label}</span>
                </div>
                {isSelected && <Check className="h-3.5 w-3.5 text-accent shrink-0" />}
              </div>
            );
          }}
        />

        <AssigneeQuickSelect
          variant="field"
          className="h-7 sm:h-7.5 max-w-[220px] overflow-hidden min-w-0 bg-surface rounded-full px-2.5 text-xs font-semibold shadow-2xs"
          currentAssigneeId={assigneeId}
          members={members}
          onAssign={(_, uid) => onAssigneeChange(uid)}
        />

        <Dropdown
          value={type}
          options={TASK_TYPES.map((t) => ({ label: t.label, value: t.id }))}
          onChange={(e) => onTypeChange(e.value)}
          className="p-dropdown-pill bg-surface border border-line"
          valueTemplate={(opt) => {
            const t = TASK_TYPES.find((x) => x.id === (opt?.value || type));
            return (
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <TypeIcon type={t?.id || type} />
                <span>{t?.label || opt?.label}</span>
              </div>
            );
          }}
          itemTemplate={(opt) => (
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <TypeIcon type={opt.value} />
              <span>{opt.label}</span>
            </div>
          )}
        />

        {title.startsWith("[TK-") && (
          <span className="text-[10px] font-mono font-bold text-accent bg-accent/15 border border-accent/30 rounded-full px-2 py-0.5">
            Ticket KH
          </span>
        )}
      </div>
    </div>
  );
}
