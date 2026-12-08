"use client";

import { AlertTriangle, Check, Clock, Layers, Settings2, Tag, User, UserPlus, X } from "lucide-react";
import { Dropdown } from "primereact/dropdown";
import { cn } from "@/lib/utils";
import { nowLocalDatetimeInput } from "@/lib/date-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { LabelDto, SprintDto } from "@/lib/types";

export function TaskMetadataPanel({
  visibleOnMobile,
  canEdit,
  assigneeId,
  currentUser,
  startDateLocal,
  autoFilledHint,
  dueDate,
  isOverdue,
  isStartAfterDue,
  storyPoints,
  contactName,
  contactPhone,
  sprintId,
  sprints,
  labels,
  labelIds,
  onAssignMe,
  onStartDateChange,
  onDueDateChange,
  onStoryPointsChange,
  onContactNameChange,
  onContactPhoneChange,
  onSprintChange,
  onToggleLabel,
  onOpenLabelManager,
}: {
  visibleOnMobile: boolean;
  canEdit: boolean;
  assigneeId: string | null;
  currentUser: { id: string; name: string } | null;
  startDateLocal: string;
  autoFilledHint: boolean;
  dueDate: string | null;
  isOverdue: boolean;
  isStartAfterDue: boolean;
  storyPoints: string | number;
  contactName: string;
  contactPhone: string;
  sprintId: string | null;
  sprints: SprintDto[];
  labels: LabelDto[];
  labelIds: string[];
  onAssignMe: (uid: string) => void;
  onStartDateChange: (val: string) => void;
  onDueDateChange: (val: string | null) => void;
  onStoryPointsChange: (val: string) => void;
  onContactNameChange: (val: string) => void;
  onContactPhoneChange: (val: string) => void;
  onSprintChange: (val: string | null) => void;
  onToggleLabel: (labelId: string) => void;
  onOpenLabelManager: () => void;
}) {
  return (
    <div
      className={cn(
        visibleOnMobile ? "flex" : "hidden lg:flex",
        "flex-col min-w-0 min-h-0 h-full overflow-hidden bg-surface-2/30"
      )}
    >
      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3 space-y-2">
        {!assigneeId && currentUser && (
          <button
            type="button"
            onClick={() => onAssignMe(currentUser.id)}
            className="w-full flex items-center justify-center gap-1.5 h-8 rounded-lg border border-dashed border-line-strong bg-accent-subtle text-accent text-xs font-bold hover:bg-accent/20 transition-colors cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" /> Giao việc này cho tôi
          </button>
        )}

        <div className="rounded-lg border border-line bg-surface p-2 space-y-1.5">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted">Thông số &amp; Thời hạn</div>
          <div className="space-y-0.5">
            <Label className="text-[10.5px] font-semibold text-muted flex items-center justify-between gap-1">
              <span>Ngày bắt đầu</span>
              {autoFilledHint && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300">
                  Tự động ghi nhận
                </span>
              )}
            </Label>
            <div className="flex items-center gap-1">
              <Input
                type="datetime-local"
                disabled={!canEdit}
                value={startDateLocal}
                onChange={(e) => onStartDateChange(e.target.value)}
                className={cn("h-8 text-xs bg-surface-2 px-2 flex-1 min-w-0 rounded-lg", autoFilledHint && "ring-2 ring-emerald-500/35 border-emerald-500/50")}
              />
              {canEdit && (
                <button type="button" onClick={() => onStartDateChange(nowLocalDatetimeInput())} title="Đặt thời điểm bắt đầu là hiện tại" className="h-8 w-8 shrink-0 rounded-lg border border-line bg-surface-2 hover:bg-surface-3 flex items-center justify-center text-muted hover:text-foreground transition-colors cursor-pointer">
                  <Clock className="h-3.5 w-3.5" />
                </button>
              )}
              {canEdit && startDateLocal && (
                <button type="button" onClick={() => onStartDateChange("")} title="Xóa ngày bắt đầu về trống" className="h-8 w-8 shrink-0 rounded-lg border border-line bg-surface-2 hover:bg-rose-500/10 hover:border-rose-500/30 flex items-center justify-center text-muted hover:text-rose-600 transition-colors cursor-pointer">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_88px] gap-1.5">
            <div className="space-y-0.5 min-w-0">
              <Label className="text-[10.5px] font-semibold text-muted flex items-center justify-between">
                <span>Hạn chót</span>
                {isOverdue && (
                  <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold text-accent">
                    <AlertTriangle className="h-2.5 w-2.5" /> Quá hạn
                  </span>
                )}
              </Label>
              <Input
                type="date"
                disabled={!canEdit}
                value={dueDate ?? ""}
                className={`h-8 text-xs bg-surface-2 px-2 w-full rounded-lg ${isOverdue ? "text-accent font-bold border-accent/40" : ""}`}
                onChange={(e) => onDueDateChange(e.target.value || null)}
              />
            </div>

            <div className="space-y-0.5">
              <Label className="text-[10.5px] font-semibold text-muted">Points</Label>
              <Input type="number" disabled={!canEdit} value={storyPoints} className="h-8 text-xs bg-surface-2 font-mono px-2 w-full rounded-lg" placeholder="—" onChange={(e) => onStoryPointsChange(e.target.value)} />
            </div>
          </div>

          {isStartAfterDue && (
            <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2 py-1 flex items-center gap-1.5 text-[10.5px] font-medium text-amber-700 dark:text-amber-300">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              <span>Ngày bắt đầu sau hạn chót</span>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-line bg-surface p-2 space-y-1.5">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted flex items-center gap-1.5">
            <User className="h-3 w-3 text-accent" /> Người liên hệ &amp; SĐT
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="space-y-0.5 min-w-0">
              <Label className="text-[10.5px] font-semibold text-muted">Họ tên</Label>
              <Input type="text" value={contactName} placeholder="Anh Nam..." className="h-8 text-xs bg-surface-2 px-2 w-full rounded-lg" onChange={(e) => onContactNameChange(e.target.value)} />
            </div>
            <div className="space-y-0.5 min-w-0">
              <Label className="text-[10.5px] font-semibold text-muted">Số điện thoại</Label>
              <Input type="text" value={contactPhone} placeholder="0912 345 678" className="h-8 text-xs bg-surface-2 font-mono px-2 w-full rounded-lg" onChange={(e) => onContactPhoneChange(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-surface p-2 space-y-1">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted flex items-center gap-1.5">
            <Layers className="h-3 w-3" /> Kế hoạch Sprint
          </div>
          <Dropdown
            value={sprintId ?? "none"}
            options={[
              { label: "Không thuộc sprint (Backlog)", value: "none", isBacklog: true },
              ...sprints.map((s) => ({
                label: s.name,
                value: s.id,
                statusText: s.status === "ACTIVE" ? "Đang chạy" : s.status === "COMPLETED" ? "Đã xong" : "Kế hoạch",
              })),
            ]}
            onChange={(e) => onSprintChange(e.value === "none" ? null : e.value)}
            panelClassName="border border-line bg-surface rounded-xl shadow-2xl p-1 text-xs min-w-[240px]"
            className="h-8 w-full text-xs bg-surface-2 border border-line rounded-lg"
            valueTemplate={(opt) => {
              const s = sprints.find((x) => x.id === (opt?.value || sprintId));
              if (!s || opt?.value === "none" || sprintId === "none" || !sprintId) {
                return (
                  <div className="flex items-center gap-1.5 font-normal text-muted truncate">
                    <Layers className="h-3 w-3 text-muted shrink-0" />
                    <span className="truncate">Không thuộc sprint (Backlog)</span>
                  </div>
                );
              }
              return (
                <div className="flex items-center gap-1.5 font-semibold text-foreground truncate">
                  <span className="truncate">{s.name}</span>
                </div>
              );
            }}
            itemTemplate={(opt) => {
              const isSelected = (sprintId || "none") === opt.value;
              if (opt.isBacklog) {
                return (
                  <div className="flex items-center justify-between gap-2 text-xs py-1 px-1 text-muted">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Layers className="h-3 w-3 text-muted shrink-0" />
                      <span>Không thuộc sprint (Backlog)</span>
                    </div>
                    {isSelected && <Check className="h-3.5 w-3.5 text-accent shrink-0" />}
                  </div>
                );
              }
              return (
                <div className="flex items-center justify-between gap-2 text-xs py-1 px-1">
                  <div className="min-w-0">
                    <span className={`font-semibold block truncate ${isSelected ? "text-accent" : "text-foreground"}`}>{opt.label}</span>
                    <span className="text-[10px] text-muted">{opt.statusText}</span>
                  </div>
                  {isSelected && <Check className="h-3.5 w-3.5 text-accent shrink-0 ml-1" />}
                </div>
              );
            }}
          />
        </div>

        <div className="rounded-lg border border-line bg-surface p-2 space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <Tag className="h-3 w-3 text-accent" />
              <span>Nhãn phân loại</span>
            </div>
            <button type="button" onClick={onOpenLabelManager} className="text-[10.5px] font-semibold text-muted hover:text-accent transition-colors flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-surface-2 cursor-pointer" title="Quản lý danh sách nhãn dự án">
              <Settings2 className="h-3 w-3" />
              <span>Quản lý</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-[120px] overflow-y-auto">
            {labels.map((l) => {
              const isSelected = labelIds.includes(l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => onToggleLabel(l.id)}
                  className={cn(
                    "h-6.5 px-2.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 select-none",
                    isSelected ? "shadow-sm ring-2 ring-accent/30 font-bold text-white border-transparent" : "bg-surface-2 border border-line text-muted hover:text-foreground hover:border-line-strong hover:bg-surface-3"
                  )}
                  style={{ backgroundColor: isSelected ? l.color : undefined, borderColor: isSelected ? l.color : undefined }}
                >
                  {isSelected ? <Check className="h-3 w-3 stroke-[3]" /> : <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: l.color }} />}
                  <span>{l.name}</span>
                </button>
              );
            })}
            {labels.length === 0 && <span className="text-[11px] text-muted italic">Dự án chưa có nhãn nào. Bấm &ldquo;Quản lý&rdquo; để thêm.</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
