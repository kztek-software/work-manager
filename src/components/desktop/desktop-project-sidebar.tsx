"use client";

import React from "react";
import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  Command,
  FileText,
  FolderKanban,
  KanbanSquare,
  LayoutGrid,
  Layers,
  Ticket,
} from "lucide-react";
import type { BoardProjectDto, CustomerTicketDto, TaskDto } from "@/lib/types";
import { cn } from "@/lib/utils";

export type CenterViewMode = "GRID" | "KANBAN" | "SWIMLANES";

export interface DesktopProjectSidebarProps {
  projects: BoardProjectDto[];
  currentProjectId: string | null;
  allTasksById: Record<string, TaskDto>;
  tickets: CustomerTicketDto[];
  collapsed: boolean;
  viewMode: CenterViewMode;
  onToggleCollapse: () => void;
  onSelectProject: (projectId: string) => void;
  onChangeViewMode: (mode: CenterViewMode) => void;
  onOpenTicketTab: (ticket: CustomerTicketDto, background?: boolean) => void;
  onOpenCalculator: () => void;
  onOpenScratchpad: () => void;
  onOpenCommandPalette: () => void;
}

export function DesktopProjectSidebar({
  projects,
  currentProjectId,
  allTasksById,
  tickets,
  collapsed,
  viewMode,
  onToggleCollapse,
  onSelectProject,
  onChangeViewMode,
  onOpenTicketTab,
  onOpenCalculator,
  onOpenScratchpad,
  onOpenCommandPalette,
}: DesktopProjectSidebarProps) {
  const openCountByProject = React.useMemo(() => {
    const counts: Record<string, number> = {};
    for (const task of Object.values(allTasksById)) {
      if (task.status !== "DONE" && task.status !== "CANCELLED") {
        counts[task.projectId] = (counts[task.projectId] ?? 0) + 1;
      }
    }
    return counts;
  }, [allTasksById]);

  const openTickets = React.useMemo(
    () => tickets.filter((t) => t.status !== "CLOSED" && t.status !== "REJECTED").slice(0, 5),
    [tickets]
  );

  return (
    <aside
      aria-label="Điều hướng dự án Desktop"
      className={cn(
        "flex flex-col border-r border-line bg-surface shrink-0 transition-[width] duration-150 select-none overflow-hidden",
        collapsed ? "w-14" : "w-60"
      )}
    >
      {/* Header thu gọn */}
      <div className="flex h-10 items-center justify-between border-b border-line px-2.5 shrink-0">
        {!collapsed && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted truncate">
            <FolderKanban className="h-3.5 w-3.5 text-[#D94814] shrink-0" />
            <span>Dự án ({projects.length})</span>
          </span>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-foreground transition-colors cursor-pointer mx-auto"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Chế độ hiển thị Khung Giữa */}
      <div className="border-b border-line p-2 space-y-1 shrink-0">
        {!collapsed && (
          <div className="px-1.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
            Chế độ hiển thị
          </div>
        )}
        {(
          [
            { id: "GRID", label: "Lưới Ảo Auto-Size *", icon: LayoutGrid },
            { id: "KANBAN", label: "Kanban+ 5 Cột", icon: KanbanSquare },
            { id: "SWIMLANES", label: "Kanban+ Swimlanes", icon: Layers },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = viewMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeViewMode(item.id)}
              title={item.label}
              className={cn(
                "flex w-full h-8 items-center rounded-lg px-2 text-xs font-medium transition-colors cursor-pointer",
                collapsed ? "justify-center" : "gap-2",
                active
                  ? "bg-[#D94814] text-white shadow-xs"
                  : "text-muted hover:bg-surface-2 hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </div>

      {/* Danh sách dự án */}
      <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
        {projects.map((proj) => {
          const active = proj.id === currentProjectId;
          const openCount = openCountByProject[proj.id] ?? 0;
          return (
            <button
              key={proj.id}
              type="button"
              onClick={() => onSelectProject(proj.id)}
              title={`${proj.key} — ${proj.name} (${openCount} việc đang mở)`}
              className={cn(
                "flex w-full h-9 items-center rounded-lg px-2 text-left text-xs transition-colors cursor-pointer",
                collapsed ? "justify-center" : "justify-between gap-2",
                active
                  ? "bg-accent/15 text-foreground font-semibold border border-accent/30"
                  : "text-muted hover:bg-surface-2 hover:text-foreground border border-transparent"
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={cn(
                    "inline-flex h-6 min-w-[28px] items-center justify-center rounded-md px-1 font-mono text-[10px] font-bold shrink-0",
                    active ? "bg-[#D94814] text-white" : "bg-surface-2 text-foreground"
                  )}
                >
                  {proj.key.slice(0, 4)}
                </span>
                {!collapsed && <span className="truncate">{proj.name}</span>}
              </div>
              {!collapsed && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-surface-2 px-1.5 font-mono text-[10px] font-semibold text-muted tabular-nums shrink-0">
                  {openCount}
                </span>
              )}
            </button>
          );
        })}

        {/* Danh sách nhanh Ticket để mở tab song song */}
        {!collapsed && openTickets.length > 0 && (
          <div className="pt-3 mt-2 border-t border-line space-y-1">
            <div className="flex items-center justify-between px-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
              <span className="inline-flex items-center gap-1">
                <Ticket className="h-3 w-3 text-[#D94814]" />
                <span>Phiếu Ticket ({openTickets.length})</span>
              </span>
              <span className="text-[9px] font-normal">Middle-Click: Tab nền</span>
            </div>
            {openTickets.map((tk) => (
              <button
                key={tk.id}
                type="button"
                onClick={() => onOpenTicketTab(tk, false)}
                onAuxClick={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    onOpenTicketTab(tk, true);
                  }
                }}
                title={`${tk.trackingCode}: ${tk.title} (Chuột giữa mở tab nền)`}
                className="flex w-full h-8 items-center gap-2 rounded-lg px-2 text-left text-[11px] text-muted hover:bg-surface-2 hover:text-foreground transition-colors cursor-pointer"
              >
                <span className="font-mono text-[10px] font-semibold text-[#D94814] shrink-0">
                  {tk.trackingCode.slice(-6)}
                </span>
                <span className="truncate">{tk.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Cụm tiện ích Desktop (Rule R14.2: Tooltip + <kbd>) */}
      <div className="border-t border-line p-2 space-y-1 shrink-0 bg-surface-2/40">
        <button
          type="button"
          onClick={onOpenCalculator}
          title="Mở Máy Tính Năng Suất (Alt+C)"
          className={cn(
            "flex w-full h-8 items-center rounded-lg px-2 text-xs text-muted hover:bg-surface-2 hover:text-foreground transition-colors cursor-pointer",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <Calculator className="h-3.5 w-3.5 text-[#D94814] shrink-0" />
            {!collapsed && <span className="truncate">Máy tính</span>}
          </span>
          {!collapsed && (
            <kbd className="rounded border border-line bg-surface px-1 py-0.5 font-mono text-[9px] text-muted">
              Alt+C
            </kbd>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenScratchpad}
          title="Mở Ghi Chú Nhanh (Alt+S)"
          className={cn(
            "flex w-full h-8 items-center rounded-lg px-2 text-xs text-muted hover:bg-surface-2 hover:text-foreground transition-colors cursor-pointer",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <FileText className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            {!collapsed && <span className="truncate">Ghi chú</span>}
          </span>
          {!collapsed && (
            <kbd className="rounded border border-line bg-surface px-1 py-0.5 font-mono text-[9px] text-muted">
              Alt+S
            </kbd>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenCommandPalette}
          title="Mở Bảng Lệnh Nhanh (Ctrl+K)"
          className={cn(
            "flex w-full h-8 items-center rounded-lg px-2 text-xs text-muted hover:bg-surface-2 hover:text-foreground transition-colors cursor-pointer",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <Command className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            {!collapsed && <span className="truncate">Bảng lệnh</span>}
          </span>
          {!collapsed && (
            <kbd className="rounded border border-line bg-surface px-1 py-0.5 font-mono text-[9px] text-muted">
              Ctrl+K
            </kbd>
          )}
        </button>
      </div>
    </aside>
  );
}
