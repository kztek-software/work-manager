"use client";

import { Activity, BellRing, Radio, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SystemConfigState } from "./settings-types";

export function NotificationsSettingsTab({
  config,
  saving,
  onChange,
  onSave,
}: {
  config: SystemConfigState;
  saving: boolean;
  onChange: (updater: (prev: SystemConfigState) => SystemConfigState) => void;
  onSave: () => void;
}) {
  const setNotif = (patch: Partial<SystemConfigState["notifications"]>) =>
    onChange((prev) => ({ ...prev, notifications: { ...prev.notifications, ...patch } }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4 shadow-sm flex flex-col justify-between">
        <div className="space-y-4">
          <div className="font-bold text-xs text-foreground flex items-center gap-2 border-b border-line/60 pb-3">
            <BellRing className="h-4 w-4 text-accent" /> Quy Tắc Kích Hoạt Email Tự Động
          </div>
          <div className="space-y-3">
            {([
              ["notifyOnAssign", "Gửi email khi giao việc (Task Assignment)", "Tự động gửi email thông báo chi tiết đến người được chỉ định phụ trách công việc mới hoặc nhận bàn giao."],
              ["notifyOnStatusChange", "Gửi email khi thay đổi trạng thái (Status Changed)", "Thông báo cho người tạo và người phụ trách khi task chuyển cột (TODO, IN_PROGRESS, DONE)."],
              ["notifyOnComment", "Gửi email khi có bình luận mới (Task Comments)", "Thông báo cho những người liên quan khi có thành viên trao đổi, thảo luận trong công việc."],
            ] as const).map(([key, title, desc]) => (
              <label key={key} className="flex items-start gap-3 p-3.5 rounded-xl border border-line bg-surface-2/60 hover:bg-surface-2 transition-colors cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.notifications[key]}
                  onChange={(e) => setNotif({ [key]: e.target.checked })}
                  className="rounded border-line text-accent h-4.5 w-4.5 mt-0.5 cursor-pointer"
                />
                <div>
                  <div className="text-xs font-bold text-foreground">{title}</div>
                  <div className="text-[11px] text-muted mt-0.5 leading-relaxed">{desc}</div>
                </div>
              </label>
            ))}
          </div>
        </div>
        <div className="pt-4 border-t border-line flex justify-end">
          <Button type="button" onClick={onSave} disabled={saving} className="font-bold text-xs gap-1.5 bg-accent hover:bg-accent/90 text-white cursor-pointer h-9">
            <Save className="h-3.5 w-3.5" /> {saving ? "Đang lưu..." : "Lưu Quy Tắc Thông Báo"}
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4 shadow-sm flex flex-col justify-between">
        <div className="space-y-4">
          <div className="font-bold text-xs text-foreground flex items-center gap-2 border-b border-line/60 pb-3">
            <Radio className="h-4 w-4 text-accent" /> Cơ Chế Cập Nhật Thời Gian Thực (Real-Time)
          </div>
          <label className="flex items-start gap-3 p-3.5 rounded-xl border border-line bg-surface-2/60 hover:bg-surface-2 transition-colors cursor-pointer">
            <input
              type="checkbox"
              checked={config.notifications.enableRealtimeSse}
              onChange={(e) => setNotif({ enableRealtimeSse: e.target.checked })}
              className="rounded border-line text-accent h-4.5 w-4.5 mt-0.5 cursor-pointer"
            />
            <div>
              <div className="text-xs font-bold text-foreground flex items-center gap-2">
                <span>Kích hoạt Server-Sent Events (SSE)</span>
                <span className="px-1.5 py-0.2 text-[9px] font-bold rounded bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">Khuyến nghị</span>
              </div>
              <div className="text-[11px] text-muted mt-0.5 leading-relaxed">
                Tự động làm mới bảng Kanban và nhận thông báo In-App trong thời gian thực khi có thay đổi từ đồng nghiệp mà không cần nhấn F5.
              </div>
            </div>
          </label>
          <div className="rounded-xl border border-line bg-surface-2/70 p-4 space-y-2 text-xs">
            <div className="font-bold text-foreground flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-accent" /> Trạng thái kênh truyền tải:
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
              <div className="p-2.5 rounded-lg bg-surface border border-line">
                <div className="text-muted text-[10px]">Kênh In-App:</div>
                <div className="font-bold text-emerald-600 font-mono mt-0.5 flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> Hoạt động</div>
              </div>
              <div className="p-2.5 rounded-lg bg-surface border border-line">
                <div className="text-muted text-[10px]">Kênh Email SMTP:</div>
                <div className="font-bold text-emerald-600 font-mono mt-0.5 flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> Sẵn sàng</div>
              </div>
            </div>
          </div>
        </div>
        <div className="p-3 rounded-xl bg-accent/5 border border-accent/20 text-[11px] text-muted">
          Thiết lập thông báo được áp dụng trên phạm vi toàn hệ thống cho tất cả các dự án.
        </div>
      </div>
    </div>
  );
}
