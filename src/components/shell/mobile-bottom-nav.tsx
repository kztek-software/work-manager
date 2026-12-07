"use client";

import Link from "next/link";
import { LayoutDashboard, KanbanSquare, Rocket, LifeBuoy, Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { boardHref } from "@/lib/board-link";

export function MobileBottomNav({
  projectId,
  pathname,
  isBoardPage,
  mobileDrawerOpen,
  onOpenMenu,
}: {
  projectId: string;
  pathname: string;
  isBoardPage: boolean;
  mobileDrawerOpen: boolean;
  onOpenMenu: () => void;
}) {
  const isDashboard =
    pathname === `/projects/${projectId}/dashboard` || pathname === `/projects/${projectId}`;

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-line bg-surface/95 backdrop-blur-xl px-2 flex items-center justify-around shadow-2xl safe-bottom">
      <Link
        href={`/projects/${projectId}/dashboard`}
        className={cn(
          "flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] font-semibold transition-all duration-150 active:scale-90 cursor-pointer",
          isDashboard ? "text-accent font-bold" : "text-muted hover:text-foreground"
        )}
      >
        <LayoutDashboard className={cn("h-5 w-5 mb-0.5", isDashboard && "text-accent")} />
        <span>Tổng quan</span>
      </Link>

      <Link
        href={boardHref(projectId)}
        className={cn(
          "flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] font-semibold transition-all duration-150 active:scale-90 cursor-pointer",
          isBoardPage ? "text-accent font-bold" : "text-muted hover:text-foreground"
        )}
      >
        <KanbanSquare className={cn("h-5 w-5 mb-0.5", isBoardPage && "text-accent")} />
        <span>Board</span>
      </Link>

      <Link
        href={`/projects/${projectId}/sprints`}
        className={cn(
          "flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] font-semibold transition-all duration-150 active:scale-90 cursor-pointer",
          pathname.endsWith("/sprints") ? "text-accent font-bold" : "text-muted hover:text-foreground"
        )}
      >
        <Rocket className={cn("h-5 w-5 mb-0.5", pathname.endsWith("/sprints") && "text-accent")} />
        <span>Sprints</span>
      </Link>

      <Link
        href={`/projects/${projectId}/tickets`}
        className={cn(
          "flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] font-semibold transition-all duration-150 active:scale-90 cursor-pointer",
          pathname.endsWith("/tickets") ? "text-accent font-bold" : "text-muted hover:text-foreground"
        )}
      >
        <LifeBuoy className={cn("h-5 w-5 mb-0.5", pathname.endsWith("/tickets") && "text-accent")} />
        <span>Tickets</span>
      </Link>

      <button
        type="button"
        onClick={onOpenMenu}
        className={cn(
          "flex flex-col items-center justify-center flex-1 h-full py-1 text-[10px] font-semibold transition-all cursor-pointer",
          mobileDrawerOpen ? "text-accent font-bold" : "text-muted hover:text-foreground"
        )}
      >
        <Menu className="h-5 w-5 mb-0.5" />
        <span>Menu</span>
      </button>
    </nav>
  );
}
