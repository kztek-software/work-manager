"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, CheckSquare, KanbanSquare, Menu, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { boardHref } from "@/lib/board-link";
import { MobileQuickCreateSheet } from "./mobile-quick-create-sheet";
import { MobileNotificationsSheet } from "./mobile-notifications-sheet";

export interface MobileBottomNavProps {
  projectId: string;
  pathname: string;
  isBoardPage: boolean;
  isMyWorkPage?: boolean;
  mobileDrawerOpen: boolean;
  onOpenMenu: () => void;
  onQuickCreate?: () => void;
}

/**
 * Persistent Bottom Bar 5 nút vàng (A2-UI-02):
 * Cao 64px kèm đệm tai thỏ .safe-bottom, vùng chạm >= 44×44px, căn giữa dọc (Rule R14.1):
 * 1. Việc của tôi (/my-work)
 * 2. Bảng việc (/board)
 * 3. Nút nổi (+) Tạo nhanh màu Cam #D94814
 * 4. Thông báo kèm badge đỏ
 * 5. Menu & Dự án
 */
export function MobileBottomNav({
  projectId,
  pathname,
  isBoardPage,
  isMyWorkPage,
  mobileDrawerOpen,
  onOpenMenu,
  onQuickCreate,
}: MobileBottomNavProps) {
  const [quickCreateOpen, setQuickCreateOpen] = React.useState(false);
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);
  const [unreadCount, setUnreadCount] = React.useState(0);

  const isMyWork = isMyWorkPage ?? pathname.startsWith("/my-work");

  React.useEffect(() => {
    let active = true;
    const fetchUnread = async () => {
      try {
        const res = await fetch("/api/notifications?limit=1");
        if (!res.ok || !active) return;
        const json = await res.json();
        if (typeof json?.unreadCount === "number") {
          setUnreadCount(json.unreadCount);
        }
      } catch {
        // ignore offline
      }
    };
    void fetchUnread();
    const timer = window.setInterval(fetchUnread, 45000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const handleQuickCreateClick = () => {
    if (onQuickCreate) {
      onQuickCreate();
      return;
    }
    setQuickCreateOpen(true);
  };

  return (
    <>
      <nav
        aria-label="Điều hướng di động"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-line bg-surface/95 backdrop-blur-xl px-1.5 flex items-center justify-around shadow-2xl safe-bottom"
      >
        {/* 1. Việc của tôi */}
        <Link
          href={`/my-work?projectId=${projectId}`}
          aria-current={isMyWork ? "page" : undefined}
          className={cn(
            "inline-flex flex-col items-center justify-center flex-1 min-h-[44px] min-w-[44px] h-full py-1 text-[10px] font-semibold transition-all duration-150 active:scale-95 cursor-pointer",
            isMyWork ? "text-[#D94814] font-bold" : "text-muted hover:text-foreground"
          )}
        >
          <CheckSquare className={cn("h-5 w-5 mb-0.5 shrink-0", isMyWork && "text-[#D94814]")} />
          <span className="truncate max-w-full leading-tight">Việc của tôi</span>
        </Link>

        {/* 2. Bảng việc */}
        <Link
          href={boardHref(projectId)}
          aria-current={isBoardPage ? "page" : undefined}
          className={cn(
            "inline-flex flex-col items-center justify-center flex-1 min-h-[44px] min-w-[44px] h-full py-1 text-[10px] font-semibold transition-all duration-150 active:scale-95 cursor-pointer",
            isBoardPage ? "text-[#D94814] font-bold" : "text-muted hover:text-foreground"
          )}
        >
          <KanbanSquare className={cn("h-5 w-5 mb-0.5 shrink-0", isBoardPage && "text-[#D94814]")} />
          <span className="truncate max-w-full leading-tight">Bảng việc</span>
        </Link>

        {/* 3. Nút nổi (+) Tạo nhanh màu Cam #D94814 */}
        <div className="flex-1 inline-flex items-center justify-center h-full">
          <button
            type="button"
            onClick={handleQuickCreateClick}
            aria-label="Tạo nhanh công việc"
            title="Tạo nhanh công việc"
            className="inline-flex h-12 w-12 min-h-[48px] min-w-[48px] -mt-4 items-center justify-center rounded-2xl bg-[#D94814] hover:bg-[#B83B0E] text-white shadow-lg shadow-[#D94814]/35 ring-4 ring-surface transition-transform active:scale-90 cursor-pointer"
          >
            <Plus className="h-6 w-6 stroke-[2.6]" />
          </button>
        </div>

        {/* 4. Thông báo kèm badge đỏ */}
        <button
          type="button"
          onClick={() => setNotificationsOpen(true)}
          aria-label={unreadCount > 0 ? `Thông báo (${unreadCount} chưa đọc)` : "Thông báo"}
          className={cn(
            "relative inline-flex flex-col items-center justify-center flex-1 min-h-[44px] min-w-[44px] h-full py-1 text-[10px] font-semibold transition-all duration-150 active:scale-95 cursor-pointer",
            notificationsOpen ? "text-[#D94814] font-bold" : "text-muted hover:text-foreground"
          )}
        >
          <span className="relative inline-flex items-center justify-center mb-0.5">
            <Bell className={cn("h-5 w-5 shrink-0", notificationsOpen && "text-[#D94814]")} />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#DC2626] text-white text-[9px] font-bold inline-flex items-center justify-center leading-none tabular-nums shadow-xs">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </span>
          <span className="truncate max-w-full leading-tight">Thông báo</span>
        </button>

        {/* 5. Menu & Dự án */}
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Menu và Dự án"
          className={cn(
            "inline-flex flex-col items-center justify-center flex-1 min-h-[44px] min-w-[44px] h-full py-1 text-[10px] font-semibold transition-all duration-150 active:scale-95 cursor-pointer",
            mobileDrawerOpen ? "text-[#D94814] font-bold" : "text-muted hover:text-foreground"
          )}
        >
          <Menu className={cn("h-5 w-5 mb-0.5 shrink-0", mobileDrawerOpen && "text-[#D94814]")} />
          <span className="truncate max-w-full leading-tight">Menu</span>
        </button>
      </nav>

      <MobileQuickCreateSheet
        open={quickCreateOpen}
        onClose={() => setQuickCreateOpen(false)}
        projectId={projectId}
      />
      <MobileNotificationsSheet
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        onUnreadCountChange={setUnreadCount}
      />
    </>
  );
}
