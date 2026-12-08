"use client";

import Link from "next/link";
import { Calculator, CheckSquare, FolderKanban, KanbanSquare, Menu, Moon, Search, Sun, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { useTheme } from "@/lib/theme-context";
import type { UserLite } from "@/lib/types";
import type { ProjectInfo } from "./shell-types";
import { UserProfileMenu } from "./user-profile-menu";

export function TopHeader({
  user,
  project,
  currentPageLabel,
  isBoardPage,
  isMyWorkPage,
  isWorkspacePage,
  isCalculatorOpen,
  onOpenMobileDrawer,
  onOpenCommandPalette,
  onToggleCalculator,
  onOpenZaloLink,
  onOpenDiscordLink,
  onOpenNotificationPrefs,
  onLogout,
}: {
  user: UserLite;
  project: ProjectInfo;
  currentPageLabel: string;
  isBoardPage: boolean;
  isMyWorkPage: boolean;
  isWorkspacePage: boolean;
  isCalculatorOpen: boolean;
  onOpenMobileDrawer: () => void;
  onOpenCommandPalette: () => void;
  onToggleCalculator: () => void;
  onOpenZaloLink: () => void;
  onOpenDiscordLink: () => void;
  onOpenNotificationPrefs: () => void;
  onLogout: () => void;
}) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="h-14 shrink-0 border-b border-line bg-surface/70 backdrop-blur-md px-3 sm:px-5 flex items-center justify-between z-20 gap-2" suppressHydrationWarning>
      <div className="flex items-center gap-2 text-xs font-semibold min-w-0 flex-1" suppressHydrationWarning>
        <button type="button" onClick={onOpenMobileDrawer} className="lg:hidden min-h-[44px] min-w-[44px] h-11 w-11 rounded-xl inline-flex items-center justify-center border border-line bg-surface hover:bg-surface-2 text-muted hover:text-foreground shrink-0 cursor-pointer" title="Mở menu điều hướng" aria-label="Mở menu điều hướng" suppressHydrationWarning>
          <Menu className="h-5 w-5" />
        </button>

        {isBoardPage ? (
          <span className="text-muted flex items-center gap-1.5 shrink-0 font-bold"><KanbanSquare className="h-3.5 w-3.5 text-accent" />Công việc</span>
        ) : isMyWorkPage ? (
          <span className="text-muted flex items-center gap-1.5 shrink-0 font-bold"><CheckSquare className="h-3.5 w-3.5 text-accent" />Công việc</span>
        ) : isWorkspacePage ? (
          <span className="text-muted flex items-center gap-1.5 shrink-0 font-bold"><TrendingUp className="h-3.5 w-3.5 text-accent" />Công việc</span>
        ) : (
          <Link href={`/projects/${project.id}/dashboard`} className="text-muted hover:text-foreground flex items-center gap-1.5 transition-colors shrink-0">
            <FolderKanban className="h-3.5 w-3.5 text-accent" />
            <span className="hidden sm:inline font-bold">{project.name}</span>
            <span className="sm:hidden font-mono font-bold text-accent">{project.key}</span>
          </Link>
        )}
        <span className="text-muted/40">/</span>
        <span className="text-foreground font-bold truncate" title={currentPageLabel}>{currentPageLabel}</span>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0" suppressHydrationWarning>
        <button type="button" onClick={onOpenCommandPalette} className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-line bg-surface-2/60 hover:bg-surface-3 text-muted hover:text-foreground text-xs font-medium transition-all shadow-xs" title="Tìm kiếm và lệnh nhanh (Ctrl+K)">
          <Search className="h-3.5 w-3.5 text-accent" />
          <span className="hidden lg:inline text-[11px]">Lệnh nhanh</span>
          <kbd className="hidden lg:inline-flex px-1 py-0.2 text-[9px] font-mono bg-surface rounded border border-line">Ctrl+K</kbd>
        </button>

        <button type="button" onClick={onToggleCalculator} className={cn("hidden sm:inline-flex p-1.5 sm:px-2 sm:py-1.5 rounded-xl border text-xs font-semibold items-center gap-1.5 transition-all shadow-xs cursor-pointer", isCalculatorOpen ? "bg-orange-500/20 border-orange-500/50 text-accent" : "border-line bg-surface-2/60 hover:bg-surface-3 text-muted hover:text-foreground")} title="Mở Máy Tính Năng Suất (Alt+C)">
          <Calculator className="h-4 w-4 text-accent" />
          <span className="hidden md:inline text-[11px]">Máy tính</span>
          <kbd className="hidden xl:inline-flex px-1 py-0.2 text-[9px] font-mono bg-surface rounded border border-line text-muted">Alt+C</kbd>
        </button>

        <NotificationBell projectId={project.id} currentUserEmail={user.email} />

        <button type="button" onClick={toggleTheme} className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-1.5 sm:px-2 sm:py-1.5 rounded-xl border border-line bg-surface-2/60 hover:bg-surface-3 text-muted hover:text-foreground items-center justify-center transition-all shadow-xs cursor-pointer" title={theme === "dark" ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"}>
          {theme === "dark" ? <Sun className="h-4 w-4 text-yellow-400" /> : <Moon className="h-4 w-4 text-[#4A3F8C]" />}
        </button>

        <div className="h-4 w-[1px] bg-line/80" />

        <UserProfileMenu
          user={user}
          projectId={project.id}
          onOpenZaloLink={onOpenZaloLink}
          onOpenDiscordLink={onOpenDiscordLink}
          onOpenNotificationPrefs={onOpenNotificationPrefs}
          onLogout={onLogout}
        />
      </div>
    </header>
  );
}
