"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Bell, BellRing, Check, Loader2, Sparkles } from "lucide-react";
import { MobileFullSheet } from "./mobile-full-sheet";
import { useKzToast } from "@/components/ui/kz-toast";
import { subscribeWebPush } from "@/lib/pwa-register";
import { cn } from "@/lib/utils";

interface MobileNotificationItem {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  link?: string | null;
  createdAt: string;
}

export function MobileNotificationsSheet({
  open,
  onClose,
  onUnreadCountChange,
}: {
  open: boolean;
  onClose: () => void;
  onUnreadCountChange: (count: number) => void;
}) {
  const router = useRouter();
  const { pushToast } = useKzToast();
  const [items, setItems] = React.useState<MobileNotificationItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [enablingPush, setEnablingPush] = React.useState(false);

  const loadNotifications = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications?limit=30");
      if (!res.ok) return;
      const json = await res.json();
      const list = Array.isArray(json?.notifications) ? json.notifications : [];
      setItems(list);
      onUnreadCountChange(
        typeof json?.unreadCount === "number"
          ? json.unreadCount
          : list.filter((n: MobileNotificationItem) => !n.isRead).length
      );
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, [onUnreadCountChange]);

  React.useEffect(() => {
    if (open) void loadNotifications();
  }, [open, loadNotifications]);

  const markRead = async (item: MobileNotificationItem) => {
    if (!item.isRead) {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      onUnreadCountChange(Math.max(0, items.filter((n) => !n.isRead).length - 1));
      await fetch(`/api/notifications/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isRead: true }),
      }).catch(() => undefined);
    }
    if (item.link) {
      onClose();
      router.push(item.link);
    }
  };

  const handleEnablePush = async () => {
    setEnablingPush(true);
    try {
      const res = await subscribeWebPush();
      pushToast({
        title: res.ok ? "Đã bật Web Push" : "Chưa thể bật Web Push",
        description: res.ok ? "Thiết bị sẽ nhận thông báo đẩy tức thì." : res.reason,
        variant: res.ok ? "success" : "warning",
      });
    } finally {
      setEnablingPush(false);
    }
  };

  return (
    <MobileFullSheet
      open={open}
      onClose={onClose}
      title={
        <span className="inline-flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#D94814]" />
          <span>Thông báo</span>
        </span>
      }
      headerActions={
        <button
          type="button"
          onClick={handleEnablePush}
          disabled={enablingPush}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-2.5 text-xs font-semibold text-foreground hover:border-accent cursor-pointer"
          title="Bật thông báo đẩy Web Push"
        >
          <BellRing className="h-3.5 w-3.5 text-[#D94814]" />
          <span>{enablingPush ? "Đang bật..." : "Bật Push"}</span>
        </button>
      }
    >
      {loading && items.length === 0 ? (
        <div className="py-10 flex items-center justify-center text-xs text-muted gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Đang tải thông báo...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="py-12 text-center space-y-2">
          <Sparkles className="h-7 w-7 text-emerald-500 mx-auto" />
          <div className="text-sm font-bold text-foreground">Không có thông báo mới</div>
          <div className="text-xs text-muted">Bạn đã cập nhật toàn bộ hoạt động công việc.</div>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => void markRead(item)}
              className={cn(
                "w-full min-h-[52px] text-left rounded-xl border p-3 transition-colors cursor-pointer",
                item.isRead
                  ? "border-line bg-surface text-muted"
                  : "border-accent/40 bg-accent/5 text-foreground"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-bold leading-snug">{item.title}</div>
                {item.isRead ? (
                  <Check className="h-3.5 w-3.5 text-muted shrink-0 mt-0.5" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-[#DC2626] shrink-0 mt-1" />
                )}
              </div>
              <p className="mt-1 text-xs text-muted line-clamp-2">{item.message}</p>
            </button>
          ))}
        </div>
      )}
    </MobileFullSheet>
  );
}
