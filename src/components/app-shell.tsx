"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  KanbanSquare,
  BarChart3,
  Rocket,
  ArrowRightLeft,
  Users,
  FolderKanban,
  Settings,
  LifeBuoy,
  TrendingUp,
  CheckSquare,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNotify } from "@/components/ui/kz-confirm-dialog";
import { CommandPalette } from "@/components/desktop/command-palette";
import { ZaloLinkModal } from "@/components/account/zalo-link-modal";
import { DiscordLinkModal } from "@/components/account/discord-link-modal";
import { NotificationPreferencesModal } from "@/components/account/notification-preferences-modal";
import { ShortcutsModal } from "@/components/desktop/shortcuts-modal";
import { SmartWorkCalculator } from "@/components/desktop/smart-work-calculator";
import { DesktopScratchpad } from "@/components/desktop/desktop-scratchpad";
import { usePermissions } from "@/lib/permissions-context";
import { useLocalStorageRaw, writeLocalStorage } from "@/lib/client-store";
import { boardHref } from "@/lib/board-link";
import type { UserLite } from "@/lib/types";
import {
  getCurrentPageLabel,
  LEGACY_BOARD_HREF,
  pinKeyOf,
  type NavItemDef,
  type ProjectInfo,
  type ProjectLite,
} from "@/components/shell/shell-types";
import { useShellShortcuts, useSidebarWidth } from "@/components/shell/use-shell-shortcuts";
import { SidebarNav } from "@/components/shell/sidebar-nav";
import { TopHeader } from "@/components/shell/top-header";
import { MobileBottomNav } from "@/components/mobile/mobile-bottom-nav";
import { PwaRegisterClient } from "@/components/mobile/pwa-register-client";
import { CreateProjectModal } from "@/components/shell/create-project-modal";

export function AppShell({
  user,
  project,
  projects,
  children,
}: {
  user: UserLite;
  project: ProjectInfo;
  projects: ProjectLite[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const notifyToast = useNotify();
  const { can, canCreateProject, isAdmin, isOwner } = usePermissions();
  const { sidebarWidth, startResizingSidebar, resetSidebarWidth } = useSidebarWidth();

  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isZaloLinkOpen, setIsZaloLinkOpen] = useState(false);
  const [isDiscordLinkOpen, setIsDiscordLinkOpen] = useState(false);
  const [isNotificationPrefsOpen, setIsNotificationPrefsOpen] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isScratchpadOpen, setIsScratchpadOpen] = useState(false);

  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = localStorage.getItem("kztek_sidebar_collapsed_sections");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const toggleSection = (sectionKey: string) => {
    setCollapsedSections((prev) => {
      const next = { ...prev, [sectionKey]: !prev[sectionKey] };
      try {
        localStorage.setItem("kztek_sidebar_collapsed_sections", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    if (project?.id && typeof document !== "undefined") {
      document.cookie = `flowboard_active_project=${project.id}; path=/; max-age=2592000; SameSite=Lax`;
    }
  }, [project?.id]);

  const pinnedStorageKey = `kztek_pinned_nav_items_${user.id}`;
  const pinnedRaw = useLocalStorageRaw(pinnedStorageKey);
  const persistedPinned = useMemo<string[]>(() => {
    if (!pinnedRaw) return [];
    try {
      const parsed = JSON.parse(pinnedRaw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [pinnedRaw]);

  const [pinnedOverride, setPinnedOverride] = useState<string[] | null>(null);
  const pinnedHrefs = [...new Set((pinnedOverride ?? persistedPinned).map(pinKeyOf))];

  useEffect(() => {
    if (!persistedPinned.some((h) => LEGACY_BOARD_HREF.test(h))) return;
    writeLocalStorage(pinnedStorageKey, JSON.stringify([...new Set(persistedPinned.map(pinKeyOf))]));
  }, [persistedPinned, pinnedStorageKey]);

  const togglePinnedNav = (href: string) => {
    const key = pinKeyOf(href);
    const next = pinnedHrefs.includes(key)
      ? pinnedHrefs.filter((h) => h !== key)
      : [...pinnedHrefs, key];
    setPinnedOverride(next);
    writeLocalStorage(pinnedStorageKey, JSON.stringify(next));
  };

  useShellShortcuts({
    onToggleCommandPalette: () => setIsCommandPaletteOpen((v) => !v),
    onToggleCalculator: () => setIsCalculatorOpen((v) => !v),
    onToggleScratchpad: () => setIsScratchpadOpen((v) => !v),
    onToggleShortcuts: () => setIsShortcutsOpen((v) => !v),
  });

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileDrawerOpen(false);
  }

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const discordStatus = searchParams.get("discord_oauth");
    if (!discordStatus) return;
    if (discordStatus === "error") {
      notifyToast(searchParams.get("discord_oauth_message") || "Kết nối Discord thất bại");
    }
    setIsDiscordLinkOpen(true);
    window.history.replaceState({}, "", window.location.pathname);
  }, [notifyToast]);

  const mainNav: NavItemDef[] = [
    { href: `/projects/${project.id}/dashboard`, label: "Dashboard Dự Án", icon: LayoutDashboard },
    { href: `/projects/${project.id}/tickets`, label: "Hộp Thư Ticket KH", icon: LifeBuoy },
    { href: `/projects/${project.id}/sprints`, label: "Sprints & Kế Hoạch", icon: Rocket },
    { href: `/projects/${project.id}/reports`, label: "Báo Cáo & KPI", icon: BarChart3 },
  ];

  const workspaceNav: NavItemDef[] = [
    { href: boardHref(project.id), label: "Board Công Việc", icon: KanbanSquare },
    { href: `/my-work?projectId=${project.id}`, label: "Việc Của Tôi", icon: CheckSquare },
    { href: `/projects/${project.id}/my-stats`, label: "Thống Kê Công Việc", icon: TrendingUp },
  ];

  const systemNav: NavItemDef[] = [
    { href: `/projects/${project.id}/all-projects`, label: "Tất Cả Dự Án", icon: FolderKanban, visible: isAdmin || can("projects.view_all") },
    { href: `/projects/${project.id}/users`, label: "Người Dùng & Phân Quyền", icon: Users, visible: isAdmin || isOwner || can("users.manage") || can("roles.manage") },
    { href: `/projects/${project.id}/settings`, label: "Cấu hình & Cài đặt", icon: Settings, visible: isAdmin || isOwner || can("projects.edit") || can("email.config") },
    { href: `/projects/${project.id}/notion`, label: "Tích Hợp Notion Hub", icon: ArrowRightLeft, visible: isAdmin || isOwner || can("notion.migrate") },
  ];

  const allVisibleNavItems = [...workspaceNav, ...mainNav, ...systemNav.filter((i) => i.visible)];
  const pinnedNavItems = pinnedHrefs
    .map((h) => allVisibleNavItems.find((i) => pinKeyOf(i.href) === h))
    .filter((i): i is NavItemDef => Boolean(i));

  const isBoardPage = pathname === "/board" || pathname.startsWith("/board");
  const isMyWorkPage = pathname === "/my-work" || pathname.startsWith("/my-work");
  const isWorkspacePage = isBoardPage || isMyWorkPage || pathname.endsWith("/my-stats");
  const currentPageLabel = getCurrentPageLabel(pathname, project.id);

  const hasActiveInWork = workspaceNav.some((item) =>
    item.href.startsWith("/my-work") ? isMyWorkPage : item.href.startsWith("/board") ? isBoardPage : pathname === item.href
  );
  const hasActiveInProject = mainNav.some(
    (item) => pathname === item.href || (item.href.endsWith("/dashboard") && pathname === `/projects/${project.id}`)
  );
  const hasActiveInSystem = systemNav.some((item) => item.visible && pathname === item.href);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const sidebarSharedProps = {
    project,
    projects,
    pathname,
    isAdmin,
    canViewAllProjects: isAdmin || can("projects.view_all"),
    canCreateProject,
    canEditProject: isAdmin || isOwner || can("projects.edit"),
    workspaceNav,
    mainNav,
    systemNav,
    pinnedNavItems,
    pinnedHrefs,
    collapsedSections,
    hasActiveInWork,
    hasActiveInProject,
    hasActiveInSystem,
    onToggleSection: toggleSection,
    onTogglePinnedNav: togglePinnedNav,
    onCloseMobileDrawer: () => setMobileDrawerOpen(false),
    onOpenCreateProject: () => setCreateProjectOpen(true),
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground" suppressHydrationWarning>
      <aside style={{ width: `${sidebarWidth}px` }} className="relative hidden lg:flex shrink-0 flex-col border-r border-line bg-surface/95 backdrop-blur-md z-30 select-none" suppressHydrationWarning>
        <SidebarNav {...sidebarSharedProps} isMobile={false} />
        <div
          role="separator"
          aria-orientation="vertical"
          onMouseDown={startResizingSidebar}
          onDoubleClick={resetSidebarWidth}
          className="absolute top-0 right-0 bottom-0 w-2 cursor-col-resize hover:bg-accent/40 active:bg-accent transition-all z-40 group flex items-center justify-center select-none"
          title="Kéo sang phải/trái để co giãn thanh bên (Double-click để khôi phục mặc định 260px)"
        >
          <div className="w-0.5 h-8 bg-line-strong/60 group-hover:bg-accent rounded-full transition-colors" />
        </div>
      </aside>

      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" suppressHydrationWarning>
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm animate-fade-in transition-opacity" onClick={() => setMobileDrawerOpen(false)} />
          <aside className="relative z-50 flex w-72 max-w-[85vw] flex-col border-r border-line bg-surface shadow-2xl animate-fade-in-up" suppressHydrationWarning>
            <SidebarNav {...sidebarSharedProps} isMobile />
          </aside>
        </div>
      )}

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-background pb-16 lg:pb-0" suppressHydrationWarning>
        <TopHeader
          user={user}
          project={project}
          currentPageLabel={currentPageLabel}
          isBoardPage={isBoardPage}
          isMyWorkPage={isMyWorkPage}
          isWorkspacePage={isWorkspacePage}
          isCalculatorOpen={isCalculatorOpen}
          onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onToggleCalculator={() => setIsCalculatorOpen((v) => !v)}
          onOpenZaloLink={() => setIsZaloLinkOpen(true)}
          onOpenDiscordLink={() => setIsDiscordLinkOpen(true)}
          onOpenNotificationPrefs={() => setIsNotificationPrefsOpen(true)}
          onLogout={logout}
        />
        <div key={pathname} className="flex-1 overflow-hidden flex flex-col animate-page-enter">
          {children}
        </div>
      </main>

      <PwaRegisterClient />
      <MobileBottomNav projectId={project.id} pathname={pathname} isBoardPage={isBoardPage} isMyWorkPage={isMyWorkPage} mobileDrawerOpen={mobileDrawerOpen} onOpenMenu={() => setMobileDrawerOpen(true)} />
      <CreateProjectModal open={createProjectOpen} user={user} onClose={() => setCreateProjectOpen(false)} />
      <CommandPalette isOpen={isCommandPaletteOpen} onClose={() => setIsCommandPaletteOpen(false)} onOpenCalculator={() => setIsCalculatorOpen(true)} onOpenScratchpad={() => setIsScratchpadOpen(true)} onOpenShortcuts={() => setIsShortcutsOpen(true)} projects={projects} />
      <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
      <ZaloLinkModal isOpen={isZaloLinkOpen} onClose={() => setIsZaloLinkOpen(false)} />
      <DiscordLinkModal isOpen={isDiscordLinkOpen} onClose={() => setIsDiscordLinkOpen(false)} />
      <NotificationPreferencesModal isOpen={isNotificationPrefsOpen} onClose={() => setIsNotificationPrefsOpen(false)} />
      {isCalculatorOpen && <SmartWorkCalculator onClose={() => setIsCalculatorOpen(false)} />}
      {isScratchpadOpen && <DesktopScratchpad onClose={() => setIsScratchpadOpen(false)} />}
    </div>
  );
}
