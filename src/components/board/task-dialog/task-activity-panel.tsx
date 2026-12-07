"use client";

import type { ComponentType } from "react";
import { format, formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import {
  ArrowRightLeft,
  CheckCircle2,
  FileX,
  History,
  ListPlus,
  Loader2,
  MessageSquare,
  Paperclip,
  Pencil,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, initials } from "@/components/ui/avatar";
import type { ActivityDto } from "@/lib/types";

function getActivityMeta(action?: string): {
  icon: ComponentType<{ className?: string }>;
  badgeClass: string;
  label: string;
} {
  switch (action) {
    case "CREATED":
      return { icon: Sparkles, badgeClass: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 border-emerald-500/30", label: "Tạo mới" };
    case "STATUS_CHANGED":
      return { icon: ArrowRightLeft, badgeClass: "text-blue-600 dark:text-blue-400 bg-blue-500/15 border-blue-500/30", label: "Chuyển trạng thái" };
    case "ASSIGNED":
      return { icon: UserCheck, badgeClass: "text-purple-600 dark:text-purple-400 bg-purple-500/15 border-purple-500/30", label: "Giao việc" };
    case "UPDATED":
      return { icon: Pencil, badgeClass: "text-amber-600 dark:text-amber-400 bg-amber-500/15 border-amber-500/30", label: "Cập nhật" };
    case "SUBTASK_ADDED":
      return { icon: ListPlus, badgeClass: "text-cyan-600 dark:text-cyan-400 bg-cyan-500/15 border-cyan-500/30", label: "Thêm việc con" };
    case "SUBTASK_COMPLETED":
      return { icon: CheckCircle2, badgeClass: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 border-emerald-500/30", label: "Hoàn thành việc con" };
    case "SUBTASK_REOPENED":
      return { icon: RotateCcw, badgeClass: "text-orange-600 dark:text-orange-400 bg-orange-500/15 border-orange-500/30", label: "Mở lại việc con" };
    case "SUBTASK_DELETED":
      return { icon: Trash2, badgeClass: "text-red-600 dark:text-red-400 bg-red-500/15 border-red-500/30", label: "Xóa việc con" };
    case "ATTACHMENT_ADDED":
      return { icon: Paperclip, badgeClass: "text-indigo-600 dark:text-indigo-400 bg-indigo-500/15 border-indigo-500/30", label: "Đính kèm tệp" };
    case "ATTACHMENT_REMOVED":
      return { icon: FileX, badgeClass: "text-rose-600 dark:text-rose-400 bg-rose-500/15 border-rose-500/30", label: "Xóa tệp đính kèm" };
    case "COMMENTED":
      return { icon: MessageSquare, badgeClass: "text-sky-600 dark:text-sky-400 bg-sky-500/15 border-sky-500/30", label: "Bình luận" };
    default:
      return { icon: History, badgeClass: "text-muted bg-surface-2 border-line", label: "Hoạt động" };
  }
}

function formatActivityTimestamp(rawDate: string): { display: string; full: string } {
  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) return { display: "—", full: "" };
  const abs = format(date, "HH:mm dd/MM/yyyy", { locale: vi });
  const rel = formatDistanceToNow(date, { locale: vi, addSuffix: true });
  const full = format(date, "HH:mm:ss dd/MM/yyyy", { locale: vi });
  return { display: `${abs} · ${rel}`, full };
}

export function TaskActivityPanel({
  activity,
  activityTotal,
  loadingActivity,
  isLoadingActivity,
  visibleOnMobile,
  onRefresh,
}: {
  activity: ActivityDto[];
  activityTotal: number;
  loadingActivity: boolean;
  isLoadingActivity: boolean;
  visibleOnMobile: boolean;
  onRefresh: () => void;
}) {
  return (
    <div
      className={cn(
        visibleOnMobile ? "flex" : "hidden lg:flex",
        "flex-col min-w-0 min-h-0 h-full overflow-hidden bg-surface-2/20"
      )}
    >
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2.5 border-b border-line bg-surface-2/50">
        <div className="flex items-center gap-1.5 min-w-0">
          <History className="h-3.5 w-3.5 text-accent shrink-0" />
          <span className="text-xs font-bold text-foreground truncate">Lịch sử hoạt động</span>
          <span className="shrink-0 px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-surface border border-line text-muted">
            {activityTotal > activity.length ? `${activity.length}/${activityTotal}` : activityTotal || activity.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loadingActivity}
          title="Làm mới lịch sử hoạt động"
          aria-label="Làm mới lịch sử hoạt động"
          className="h-7 w-7 rounded-lg border border-line bg-surface hover:bg-surface-2 flex items-center justify-center text-muted hover:text-foreground transition-colors cursor-pointer disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loadingActivity && "animate-spin")} />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
        {isLoadingActivity && activity.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted">
            <Loader2 className="h-4 w-4 animate-spin text-accent" />
            <span>Đang tải lịch sử...</span>
          </div>
        ) : activity.length === 0 ? (
          <div className="py-8 text-center space-y-1.5">
            <History className="h-6 w-6 text-muted/40 mx-auto" />
            <p className="text-xs text-muted">Chưa có lịch sử hoạt động</p>
          </div>
        ) : (
          activity.map((a) => {
            const actorName = a.actor?.name || a.user?.name || "Thành viên";
            const avatarColor = a.actor?.avatarColor || a.user?.avatarColor;
            const detailText = a.detail || a.content || a.action || "đã cập nhật công việc";
            const meta = getActivityMeta(a.action);
            const ActionIcon = meta.icon;
            const ts = formatActivityTimestamp(a.createdAt);
            return (
              <div key={a.id} className="rounded-xl border border-line bg-surface p-2.5 space-y-1.5 hover:border-line-strong transition-colors shadow-2xs">
                <div className="flex items-start gap-2">
                  <div className="relative shrink-0 mt-0.5">
                    <Avatar className="h-6 w-6 border border-white/10">
                      <AvatarFallback color={avatarColor} className="text-[8.5px] font-bold">
                        {initials(actorName)}
                      </AvatarFallback>
                    </Avatar>
                    <span title={meta.label} className={cn("absolute -bottom-1 -right-1 h-4 w-4 rounded-full border ring-2 ring-surface flex items-center justify-center shadow-xs", meta.badgeClass)}>
                      <ActionIcon className="h-2.5 w-2.5" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 text-xs leading-relaxed break-words">
                    <span className="font-bold text-foreground">{actorName}</span>{" "}
                    <span className="text-muted-light">{detailText}</span>
                  </div>
                </div>
                <div title={ts.full} className="pl-8 text-[10.5px] text-muted font-medium">
                  {ts.display}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
