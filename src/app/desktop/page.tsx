"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Calculator,
  FileText,
  HelpCircle,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Sun,
} from "lucide-react";
import { useTheme } from "@/lib/theme-context";
import { CANCEL_REASON_MAX_LENGTH, CANCEL_REASON_MIN_LENGTH } from "@/lib/task-lifecycle";
import type { TaskDto } from "@/lib/types";
import { useKzToast } from "@/components/ui/kz-toast";
import { CommandPalette } from "@/components/desktop/command-palette";
import { ShortcutsModal } from "@/components/desktop/shortcuts-modal";
import { Desktop3PaneLayout } from "@/components/desktop/desktop-3pane-layout";
import { DesktopStatusBar } from "@/components/desktop/desktop-status-bar";
import { SmartWorkCalculator } from "@/components/desktop/smart-work-calculator";
import { DesktopScratchpad } from "@/components/desktop/desktop-scratchpad";
import { DesktopSopOfflinePanel } from "@/components/desktop/desktop-sop-offline-panel";
import { DesktopTimerBridge } from "@/components/desktop/desktop-timer-bridge";
import { useDesktopStoreSync } from "@/components/desktop/desktop-store-sync";
import {
  DesktopCancelTaskModal,
  DesktopCreateTaskModal,
} from "@/components/desktop/desktop-modals";

const ICON_BTN =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface hover:bg-surface-2 text-muted hover:text-foreground cursor-pointer";

export default function DesktopWorkstationPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { pushToast } = useKzToast();
  const store = useDesktopStoreSync();

  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isScratchpadOpen, setIsScratchpadOpen] = useState(false);
  const [isSopOfflineOpen, setIsSopOfflineOpen] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createTaskStatus, setCreateTaskStatus] = useState("TODO");
  const [cancelTargetTask, setCancelTargetTask] = useState<TaskDto | null>(null);
  const [splitStatusLabel, setSplitStatusLabel] = useState("3-Pane (65:35)");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isInput = tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable;
      const key = e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && key === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((v) => !v);
      } else if (e.altKey && key === "c") {
        e.preventDefault();
        setIsCalculatorOpen((v) => !v);
      } else if (e.altKey && key === "s") {
        e.preventDefault();
        setIsScratchpadOpen((v) => !v);
      } else if (e.altKey && key === "f") {
        e.preventDefault();
        if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
        else document.exitFullscreen().catch(() => {});
      } else if (!isInput && e.key === "?") {
        e.preventDefault();
        setIsShortcutsOpen((v) => !v);
      } else if (!isInput && !e.ctrlKey && !e.metaKey && !e.altKey && key === "c") {
        e.preventDefault();
        setCreateTaskStatus("TODO");
        setCreateTaskOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleConfirmCancel = async (task: TaskDto, cancelReason: string): Promise<boolean> => {
    const trimmed = cancelReason.trim();
    if (trimmed.length < CANCEL_REASON_MIN_LENGTH || trimmed.length > CANCEL_REASON_MAX_LENGTH) {
      pushToast({
        title: `Lý do hủy phải dài từ ${CANCEL_REASON_MIN_LENGTH} đến ${CANCEL_REASON_MAX_LENGTH} ký tự`,
        variant: "error",
      });
      return false;
    }
    const updated = await store.patchTask(task.id, { status: "CANCELLED", cancelReason: trimmed });
    if (updated) {
      pushToast({ title: "Đã chuyển công việc sang trạng thái Đã hủy", variant: "success" });
      return true;
    }
    return false;
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-line bg-surface px-3 gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => router.push("/board")}
            title="Quay về bảng Kanban Web"
            className="inline-flex h-8 items-center gap-2 rounded-lg bg-[#D94814]/15 px-2.5 text-xs font-bold text-[#D94814] hover:bg-[#D94814]/25 transition-colors cursor-pointer shrink-0"
          >
            <Monitor className="h-4 w-4" />
            <span className="hidden sm:inline">KZTEK Desktop</span>
          </button>

          <div className="hidden md:flex items-center gap-2 text-xs text-muted truncate">
            <span className="font-mono font-bold text-foreground">{store.currentProject?.key ?? "..."}</span>
            <span className="truncate">{store.currentProject?.name ?? "Đang tải dự án..."}</span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                store.sseConnected
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${store.sseConnected ? "bg-emerald-500" : "bg-amber-500"}`} />
              {store.sseConnected ? "SSE Live" : "Syncing"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsCommandPaletteOpen(true)}
            title="Tìm kiếm & Bảng lệnh (Ctrl+K)"
            className="inline-flex h-8 items-center gap-2 rounded-lg border border-line bg-surface-2 px-2.5 text-xs text-muted hover:text-foreground cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Tìm nhanh...</span>
            <kbd className="rounded border border-line bg-surface px-1 font-mono text-[10px]">Ctrl+K</kbd>
          </button>

          <DesktopTimerBridge
            projectId={store.currentProject?.id ?? null}
            projectKey={store.currentProject?.key ?? "KZ"}
            defaultTaskId={store.tasks[0]?.id ?? null}
          />
          <button
            type="button"
            onClick={() => setIsSopOfflineOpen(true)}
            title="Tài liệu SOP Ngoại tuyến (IndexedDB < 30ms)"
            className={ICON_BTN}
          >
            <BookOpen className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => void store.refreshProject()} title="Đồng bộ Delta Sync ngay" className={ICON_BTN}>
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setIsCalculatorOpen((v) => !v)} title="Máy tính năng suất (Alt+C)" className={ICON_BTN}>
            <Calculator className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setIsScratchpadOpen((v) => !v)} title="Ghi chú nhanh (Alt+S)" className={ICON_BTN}>
            <FileText className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setIsShortcutsOpen(true)} title="Danh sách phím tắt (?)" className={ICON_BTN}>
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "dark" ? "Chuyển sang Light Mode" : "Chuyển sang Obsidian Dark Mode"}
            className={ICON_BTN}
          >
            {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setCreateTaskStatus("TODO");
              setCreateTaskOpen(true);
            }}
            title="Tạo công việc mới (C)"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#D94814] px-3 text-xs font-semibold text-white hover:bg-[#b83b0f] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Tạo việc</span>
          </button>
        </div>
      </header>

      <Desktop3PaneLayout
        projects={store.projects}
        projectById={store.projectById}
        currentProject={store.currentProject}
        tasks={store.tasks}
        allTasksById={store.allTasksById}
        sprints={store.sprints}
        labels={store.labels}
        members={store.members}
        membersByProject={store.membersByProject}
        tickets={store.tickets}
        onSelectProject={store.setCurrentProjectId}
        onPatchTask={store.patchTask}
        onRequestCancelTask={(task) => setCancelTargetTask(task)}
        onToggleSubtaskDone={store.toggleSubtaskDone}
        onOpenNewTask={(defaultStatus) => {
          setCreateTaskStatus(defaultStatus ?? "TODO");
          setCreateTaskOpen(true);
        }}
        onOpenCalculator={() => setIsCalculatorOpen((v) => !v)}
        onOpenScratchpad={() => setIsScratchpadOpen((v) => !v)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onSplitPresetLabelChange={setSplitStatusLabel}
      />

      <DesktopStatusBar
        currentProjectName={store.currentProject?.name ?? "KZTEK Work"}
        onToggleCalculator={() => setIsCalculatorOpen((v) => !v)}
        onToggleScratchpad={() => setIsScratchpadOpen((v) => !v)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        activeViews={splitStatusLabel}
      />

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenCalculator={() => setIsCalculatorOpen(true)}
        onOpenScratchpad={() => setIsScratchpadOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onOpenNewTask={() => setCreateTaskOpen(true)}
        projects={store.projects}
      />
      <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
      {isCalculatorOpen && <SmartWorkCalculator onClose={() => setIsCalculatorOpen(false)} />}
      {isScratchpadOpen && <DesktopScratchpad onClose={() => setIsScratchpadOpen(false)} />}

      <DesktopCreateTaskModal
        open={createTaskOpen}
        defaultStatus={createTaskStatus}
        projectName={store.currentProject?.name}
        onClose={() => setCreateTaskOpen(false)}
        onSubmit={async (payload) => {
          if (!store.currentProject) return;
          await store.createTask({ projectId: store.currentProject.id, ...payload });
        }}
      />

      <DesktopCancelTaskModal
        task={cancelTargetTask}
        onClose={() => setCancelTargetTask(null)}
        onConfirm={handleConfirmCancel}
      />

      <DesktopSopOfflinePanel
        open={isSopOfflineOpen}
        projectId={store.currentProject?.id ?? null}
        projectName={store.currentProject?.name}
        tasks={store.tasks}
        onClose={() => setIsSopOfflineOpen(false)}
      />
    </div>
  );
}
