"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { MobileFullSheet } from "./mobile-full-sheet";
import { MobileBottomSheetPicker, type MobilePickerOption } from "./mobile-bottom-sheet-picker";
import { useKzToast } from "@/components/ui/kz-toast";
import { invalidateTaskRelatedCaches } from "@/lib/tab-cache";
import { PRIORITIES } from "@/lib/constants";

const PRIORITY_OPTIONS: MobilePickerOption<string>[] = PRIORITIES.map((p) => ({
  value: p.id,
  label: p.label,
  color: p.color,
}));

export function MobileQuickCreateSheet({
  open,
  onClose,
  projectId,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
}) {
  const router = useRouter();
  const { pushToast } = useKzToast();
  const [title, setTitle] = React.useState("");
  const [priority, setPriority] = React.useState("MEDIUM");
  const [dueDate, setDueDate] = React.useState("");
  const [priorityPickerOpen, setPriorityPickerOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) {
      setTitle("");
      setPriority("MEDIUM");
      setDueDate("");
      setError(null);
    }
  }, [open]);

  const activePriority = PRIORITIES.find((p) => p.id === priority) ?? PRIORITIES[1];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Vui lòng nhập tiêu đề công việc.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmed,
          priority,
          status: "TODO",
          dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setError(json?.error ?? "Không thể tạo công việc mới.");
        return;
      }
      invalidateTaskRelatedCaches(projectId);
      pushToast({
        title: "Đã tạo công việc mới",
        description: trimmed,
        variant: "success",
      });
      onClose();
      router.refresh();
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <MobileFullSheet
        open={open}
        onClose={onClose}
        title={
          <span className="inline-flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#D94814]" />
            <span>Tạo nhanh công việc</span>
          </span>
        }
        subtitle="Ghi nhận tức thì ngay trên thiết bị di động"
        footer={
          <div className="flex w-full items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] h-11 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-foreground inline-flex items-center justify-center cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              form="kz-mobile-quick-create-form"
              disabled={submitting}
              className="flex-1 min-h-[44px] h-11 rounded-xl bg-[#D94814] hover:bg-[#B83B0E] px-4 text-sm font-bold text-white inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span>Tạo việc</span>
            </button>
          </div>
        }
      >
        <form id="kz-mobile-quick-create-form" onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-500">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="kz-mobile-task-title" className="text-xs font-bold text-muted">
              Tiêu đề công việc *
            </label>
            <input
              id="kz-mobile-task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Kiểm tra tiến độ giao hàng..."
              autoFocus
              className="w-full min-h-[44px] h-11 rounded-xl border border-line bg-surface-2 px-3.5 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-muted block">Độ ưu tiên</span>
              <button
                type="button"
                onClick={() => setPriorityPickerOpen(true)}
                className="w-full min-h-[44px] h-11 rounded-xl border border-line bg-surface-2 px-3.5 text-sm font-semibold text-foreground inline-flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: activePriority.color }}
                  />
                  <span>{activePriority.label}</span>
                </span>
                <span className="text-xs text-muted">Chọn</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="kz-mobile-task-due" className="text-xs font-bold text-muted block">
                Hạn chót
              </label>
              <input
                id="kz-mobile-task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[44px] h-11 rounded-xl border border-line bg-surface-2 px-3.5 text-sm text-foreground focus:border-accent focus:outline-none"
              />
            </div>
          </div>
        </form>
      </MobileFullSheet>

      <MobileBottomSheetPicker
        open={priorityPickerOpen}
        onClose={() => setPriorityPickerOpen(false)}
        title="Chọn độ ưu tiên"
        options={PRIORITY_OPTIONS}
        value={priority}
        onSelect={setPriority}
      />
    </>
  );
}
