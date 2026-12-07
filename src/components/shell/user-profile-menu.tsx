"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell, Bot, ChevronDown, LogOut, MessageCircle, Settings, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, initials } from "@/components/ui/avatar";
import type { UserLite } from "@/lib/types";

export function UserProfileMenu({
  user,
  projectId,
  onOpenZaloLink,
  onOpenDiscordLink,
  onOpenNotificationPrefs,
  onLogout,
}: {
  user: UserLite;
  projectId: string;
  onOpenZaloLink: () => void;
  onOpenDiscordLink: () => void;
  onOpenNotificationPrefs: () => void;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex items-center gap-2 sm:gap-2.5 rounded-xl border py-1.5 px-2 sm:px-2.5 transition-all cursor-pointer shadow-sm group",
          open ? "bg-surface-3 border-accent ring-2 ring-accent/30 shadow-md" : "bg-surface-2/80 border-line hover:border-line-strong hover:bg-surface-3"
        )}
      >
        <Avatar className="h-7 w-7 shrink-0 border border-white/15 shadow-sm">
          <AvatarFallback color={user.avatarColor} className="font-bold text-[11px] text-white">
            {initials(user.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 text-left hidden md:block">
          <div className="truncate text-xs font-bold text-foreground group-hover:text-accent flex items-center gap-1.5">
            <span>{user.name}</span>
            {user.role === "ADMIN" ? (
              <span className="px-1.5 py-0.1 rounded text-[8px] font-black bg-accent/20 text-accent border border-accent/30 font-mono">ADMIN</span>
            ) : (
              <span className="px-1.5 py-0.1 rounded text-[8px] font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/25 font-mono">{user.role}</span>
            )}
          </div>
          <div className="truncate text-[10px] text-muted font-mono">{user.email}</div>
        </div>
        <ChevronDown className={cn("h-3.5 w-3.5 text-muted transition-transform ml-0.5 group-hover:text-foreground", open && "rotate-180 text-accent")} />
      </button>

      {open && (
        <div className="fixed inset-x-3 top-14 sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+6px)] z-50 w-auto sm:w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-line bg-surface p-3 shadow-2xl backdrop-blur-2xl animate-fade-in-up ring-1 ring-line space-y-3">
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-surface-2/80 border border-line">
            <Avatar className="h-10 w-10 shrink-0 border border-line/50 shadow-md">
              <AvatarFallback color={user.avatarColor} className="font-bold text-sm text-white">{initials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="font-bold text-sm text-foreground truncate">{user.name}</div>
              <div className="text-[11px] text-muted font-mono truncate">{user.email}</div>
              {user.title && <div className="text-[10px] text-accent font-semibold truncate mt-0.5">{user.title}</div>}
            </div>
          </div>

          <div className="space-y-1">
            <Link href={`/projects/${projectId}/users`} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-2 transition-colors">
              <Users className="h-4 w-4 text-accent" /><span>Quản trị Cơ cấu &amp; Phân quyền</span>
            </Link>
            <Link href={`/projects/${projectId}/settings`} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-2 transition-colors">
              <Settings className="h-4 w-4 text-blue-500 dark:text-blue-400" /><span>Cài đặt Dự án &amp; Cấu hình</span>
            </Link>
            <button type="button" onClick={() => { setOpen(false); onOpenZaloLink(); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-2 cursor-pointer">
              <MessageCircle className="h-4 w-4 text-emerald-500" /><span>Kết nối Zalo (nhận thông báo)</span>
            </button>
            <button type="button" onClick={() => { setOpen(false); onOpenDiscordLink(); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-2 cursor-pointer">
              <Bot className="h-4 w-4 text-[#5865F2]" /><span>Kết nối Discord (nhận thông báo)</span>
            </button>
            <button type="button" onClick={() => { setOpen(false); onOpenNotificationPrefs(); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-2 cursor-pointer">
              <Bell className="h-4 w-4 text-accent" /><span>Tùy chọn kênh nhận thông báo</span>
            </button>
          </div>

          <div className="border-t border-line/60 pt-2">
            <button type="button" onClick={onLogout} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-accent hover:bg-accent/10 cursor-pointer">
              <LogOut className="h-4 w-4" /><span>Đăng xuất khỏi hệ thống</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
