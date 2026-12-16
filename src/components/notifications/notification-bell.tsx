"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  Mail,
  AtSign,
  ClipboardList,
  MessageSquare,
  ArrowRightLeft,
  Trash2,
  FileSpreadsheet,
} from "lucide-react";
import { Avatar, AvatarFallback, initials } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmailLogModal } from "@/components/notifications/email-log-modal";
import { MobilePortal } from "@/components/ui/mobile-portal";

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  link: string | null;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    avatarColor: string;
  } | null;
};

type FilterCategory = "ALL" | "ASSIGNED" | "MENTIONED" | "COMMENTED" | "STATUS_CHANGED";

export function NotificationBell({
  projectId,
  currentUserEmail,
  placement = "bottom",
}: {
  projectId?: string;
  currentUserEmail?: string;
  placement?: "top" | "bottom";
}) {
  const [open, setOpen] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeTab, setActiveTab] = useState<FilterCategory>("ALL");
  const [onlyUnread, setOnlyUnread] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  // Panel nằm trong portal khi mobile -> click-outside phải xét cả panel
  const panelRef = useRef<HTMLDivElement | null>(null);

  async function fetchNotifications() {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount: setState chỉ chạy sau await, rule không phân tích được biên async
    fetchNotifications();
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        fetchNotifications();
      }
    }, 15000); // 15s poll when tab is visible
    return () => clearInterval(interval);
  }, []);

  // Close when click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (popoverRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  async function markAsRead(id: string) {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  }

  async function markAllAsRead() {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "read_all" }),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  }

  async function clearReadNotifications() {
    try {
      await fetch("/api/notifications", { method: "DELETE" });
      setNotifications((prev) => prev.filter((n) => !n.read));
    } catch {
      // ignore
    }
  }

  function formatTime(dateStr: string) {
    const d = new Date(dateStr);
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);
    if (diffSec < 60) return "Vừa xong";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
    return `${d.getDate()}/${d.getMonth() + 1}`;
  }

  // Loại thông báo: nhãn + icon + màu huy hiệu (gắn ở góc avatar, kiểu Jira)
  function getTypeBadge(type: string) {
    switch (type) {
      case "MENTIONED":
        return { label: "Nhắc đến bạn", Icon: AtSign, bg: "#F59E0B" };
      case "ASSIGNED":
        return { label: "Giao việc", Icon: ClipboardList, bg: "#10B981" };
      case "TASK_ASSIGNED_BULK":
        return { label: "Giao nhiều việc", Icon: ClipboardList, bg: "#10B981" };
      case "IMPORT_RESULT":
        return { label: "Kết quả import", Icon: FileSpreadsheet, bg: "#F05922" };
      case "COMMENTED":
        return { label: "Bình luận", Icon: MessageSquare, bg: "#3B82F6" };
      case "TASK_STATUS_BULK":
      case "STATUS_CHANGED":
        return { label: "Đổi trạng thái", Icon: ArrowRightLeft, bg: "#8B5CF6" };
      default:
        return { label: "Thông báo", Icon: Bell, bg: "#4A3F8C" };
    }
  }

  // Nhóm theo ngày như Jira: Hôm nay / Hôm qua / Cũ hơn
  function dayGroup(dateStr: string) {
    const d = new Date(dateStr);
    const startToday = new Date();
    startToday.setHours(0, 0, 0, 0);
    if (d >= startToday) return "Hôm nay";
    if (d.getTime() >= startToday.getTime() - 86400000) return "Hôm qua";
    return "Cũ hơn";
  }

  // Filter notifications
  const filteredNotifications = notifications.filter((n) => {
    if (onlyUnread && n.read) return false;
    if (activeTab === "ALL") return true;
    if (activeTab === "ASSIGNED") return n.type === "ASSIGNED" || n.type === "TASK_ASSIGNED_BULK";
    if (activeTab === "MENTIONED") return n.type === "MENTIONED";
    if (activeTab === "COMMENTED") return n.type === "COMMENTED";
    if (activeTab === "STATUS_CHANGED") return n.type === "STATUS_CHANGED" || n.type === "TASK_STATUS_BULK";
    return true;
  });

  // Calculate counts per tab
  const assignedCount = notifications.filter((n) => (n.type === "ASSIGNED" || n.type === "TASK_ASSIGNED_BULK") && !n.read).length;
  const mentionCount = notifications.filter((n) => n.type === "MENTIONED" && !n.read).length;
  const commentCount = notifications.filter((n) => n.type === "COMMENTED" && !n.read).length;
  const statusCount = notifications.filter((n) => (n.type === "STATUS_CHANGED" || n.type === "TASK_STATUS_BULK") && !n.read).length;

  const tabs: { id: FilterCategory; label: string; count: number }[] = [
    { id: "ALL", label: "Tất cả", count: unreadCount },
    { id: "ASSIGNED", label: "Giao việc", count: assignedCount },
    { id: "MENTIONED", label: "Nhắc đến", count: mentionCount },
    { id: "COMMENTED", label: "Bình luận", count: commentCount },
    { id: "STATUS_CHANGED", label: "Trạng thái", count: statusCount },
  ];

  const groups: { label: string; items: NotificationItem[] }[] = [];
  for (const n of filteredNotifications) {
    const label = dayGroup(n.createdAt);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.items.push(n);
    else groups.push({ label, items: [n] });
  }

  return (
    <>
      <div className="relative" ref={popoverRef}>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            setOpen((v) => !v);
            if (!open) fetchNotifications();
          }}
          className="relative h-8 w-8 text-muted hover:text-foreground cursor-pointer"
          title="Trung tâm thông báo"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-white shadow-sm animate-pulse">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>

        {/* Mobile: portal ra body để `fixed` định vị theo viewport (header có backdrop-filter) */}
        {open && (
          <MobilePortal>
          <div
            ref={panelRef}
            className={`fixed inset-x-3 top-14 sm:absolute sm:inset-x-auto sm:right-0 ${
              placement === "bottom" ? "sm:top-[calc(100%+8px)]" : "sm:bottom-full sm:mb-2"
            } w-auto sm:w-[440px] max-w-[calc(100vw-1.5rem)] rounded-lg border border-line-strong bg-surface-2 p-0 shadow-2xl z-50 animate-fade-in-up overflow-hidden`}
          >
            {/* Header */}
            <div className="px-4 pt-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-foreground">Thông báo</h2>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-[12px] text-muted cursor-pointer select-none">
                    Chỉ chưa đọc
                    <button
                      type="button"
                      role="switch"
                      aria-checked={onlyUnread}
                      onClick={() => setOnlyUnread((v) => !v)}
                      className={`relative h-4 w-7 rounded-full transition-colors cursor-pointer ${onlyUnread ? "bg-accent" : "bg-surface-3 border border-line-strong"}`}
                    >
                      <span
                        className={`absolute top-1/2 -translate-y-1/2 h-3 w-3 rounded-full bg-white shadow transition-all ${onlyUnread ? "left-[14px]" : "left-[2px]"}`}
                      />
                    </button>
                  </label>
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    disabled={unreadCount === 0}
                    className="h-7 w-7 flex items-center justify-center rounded-md text-muted hover:text-foreground hover:bg-surface-3 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    title="Đánh dấu tất cả đã đọc"
                  >
                    <CheckCheck className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Tabs gạch chân */}
              <div className="mt-2 flex items-center gap-4 overflow-x-auto no-scrollbar border-b border-line">
                {tabs.map((t) => {
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`relative flex shrink-0 items-center gap-1.5 pb-2 pt-1 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                        active ? "text-accent" : "text-muted hover:text-foreground"
                      }`}
                    >
                      {t.label}
                      {t.count > 0 && (
                        <span
                          className={`rounded-full px-1.5 text-[10px] font-bold leading-4 ${
                            active ? "bg-accent text-white" : "bg-surface-3 text-muted-light"
                          }`}
                        >
                          {t.count > 99 ? "99+" : t.count}
                        </span>
                      )}
                      {active && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-accent" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* List */}
            <div className="max-h-[min(65vh,520px)] overflow-y-auto pb-1">
              {filteredNotifications.length === 0 ? (
                <div className="px-6 py-12 text-center space-y-1.5">
                  <Bell className="h-8 w-8 mx-auto text-muted/40 mb-2" />
                  <p className="text-[13px] font-semibold text-foreground">
                    {onlyUnread ? "Bạn đã đọc hết thông báo" : "Chưa có thông báo nào"}
                  </p>
                  <p className="text-[12px] text-muted max-w-xs mx-auto">
                    Giao việc, nhắc tên (@), bình luận và đổi trạng thái sẽ hiển thị ở đây.
                  </p>
                </div>
              ) : (
                groups.map((g) => (
                  <section key={g.label}>
                    <div className="px-4 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">{g.label}</div>
                    {g.items.map((n) => {
                      const badge = getTypeBadge(n.type);
                      const body = (
                        <>
                          <div className="relative shrink-0">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback color={n.actor?.avatarColor || "#4A3F8C"} className="text-[10px] font-bold">
                                {n.actor ? initials(n.actor.name) : "KZ"}
                              </AvatarFallback>
                            </Avatar>
                            <span
                              className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full ring-2 ring-surface-2"
                              style={{ backgroundColor: badge.bg }}
                              title={badge.label}
                            >
                              <badge.Icon className="h-2.5 w-2.5 text-white" strokeWidth={2.5} />
                            </span>
                          </div>

                          <div className="min-w-0 flex-1 pr-5">
                            <div className={`text-[13px] leading-snug text-foreground ${n.read ? "font-normal" : "font-semibold"}`}>
                              {n.title}
                            </div>
                            <p
                              className={`mt-0.5 text-[12px] leading-relaxed text-muted-light break-words whitespace-pre-line ${
                                n.type === "IMPORT_RESULT" ? "" : n.type === "TASK_ASSIGNED_BULK" || n.type === "TASK_STATUS_BULK" ? "line-clamp-6" : "line-clamp-2"
                              }`}
                            >
                              {n.message}
                            </p>
                            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
                              <span>{badge.label}</span>
                              <span>·</span>
                              <span>{formatTime(n.createdAt)}</span>
                            </div>
                          </div>
                        </>
                      );
                      const rowCls = `flex items-start gap-3 px-4 py-2.5 ${n.read ? "" : "bg-accent/[0.04]"}`;
                      return (
                        <div key={n.id} className="group relative hover:bg-surface-3/60 transition-colors">
                          {n.link ? (
                            <Link
                              href={n.link}
                              onClick={() => {
                                if (!n.read) markAsRead(n.id);
                                setOpen(false);
                              }}
                              className={rowCls}
                            >
                              {body}
                            </Link>
                          ) : (
                            <div className={rowCls}>{body}</div>
                          )}
                          {/* Chấm chưa đọc kiểu Jira — bấm để đánh dấu đã đọc */}
                          {!n.read && (
                            <button
                              type="button"
                              onClick={() => markAsRead(n.id)}
                              className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full hover:bg-surface-3 cursor-pointer"
                              title="Đánh dấu đã đọc"
                              aria-label="Đánh dấu đã đọc"
                            >
                              <span className="h-2 w-2 rounded-full bg-accent" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </section>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-2 border-t border-line px-2 py-1.5">
              <button
                type="button"
                onClick={clearReadNotifications}
                className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[12px] text-muted hover:text-foreground hover:bg-surface-3 cursor-pointer transition-colors"
                title="Xóa các thông báo đã đọc"
              >
                <Trash2 className="h-3.5 w-3.5" /> Dọn đã đọc
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmailModalOpen(true);
                  setOpen(false);
                }}
                className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[12px] font-semibold text-muted hover:text-accent hover:bg-surface-3 cursor-pointer transition-colors"
              >
                <Mail className="h-3.5 w-3.5" /> Hộp thư email
              </button>
            </div>
          </div>
          </MobilePortal>
        )}
      </div>

      <EmailLogModal
        visible={emailModalOpen}
        onHide={() => setEmailModalOpen(false)}
        currentUserEmail={currentUserEmail}
      />
    </>
  );
}
