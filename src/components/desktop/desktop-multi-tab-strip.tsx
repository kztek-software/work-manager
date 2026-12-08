"use client";

import React from "react";
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileText,
  Pin,
  Ticket,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { DesktopTab } from "./desktop-tab-manager";

export interface DesktopMultiTabStripProps {
  tabs: DesktopTab[];
  activeTabId: string | null;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onTogglePinTab: (tabId: string) => void;
  onCycleTab: (direction: 1 | -1) => void;
}

function TabIcon({ kind }: { kind: DesktopTab["kind"] }) {
  if (kind === "ticket") {
    return <Ticket className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />;
  }
  if (kind === "scratchpad") {
    return <FileText className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />;
  }
  return <CheckSquare className="h-3.5 w-3.5 text-[#D94814] shrink-0" />;
}

export function DesktopMultiTabStrip({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onTogglePinTab,
  onCycleTab,
}: DesktopMultiTabStripProps) {
  return (
    <div
      role="tablist"
      aria-label="Thanh tab đa nhiệm Desktop"
      className="flex h-10 items-center border-b border-line bg-surface-2/70 px-1.5 gap-1 shrink-0 select-none"
    >
      {/* Danh sách tab cuộn ngang mượt 60 FPS */}
      <div className="flex flex-1 min-w-0 items-center gap-1 overflow-x-auto no-scrollbar py-1">
        {tabs.length === 0 ? (
          <div className="flex items-center gap-2 px-2 text-[11px] text-muted">
            <span>Chưa mở tab nào — Click hoặc Chuột giữa vào công việc để mở tab</span>
          </div>
        ) : (
          tabs.map((tab) => {
            const isActive = tab.id === activeTabId;
            return (
              <div
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                onClick={() => onSelectTab(tab.id)}
                onAuxClick={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    onCloseTab(tab.id);
                  }
                }}
                title={`${tab.code} — ${tab.title} (Chuột giữa hoặc Ctrl+W để đóng)`}
                className={cn(
                  "group inline-flex h-7 max-w-[200px] shrink-0 items-center gap-1.5 rounded-lg border px-2 text-xs transition-colors cursor-pointer",
                  isActive
                    ? "border-[#D94814]/40 bg-surface text-foreground shadow-xs font-semibold"
                    : "border-transparent bg-transparent text-muted hover:bg-surface/70 hover:text-foreground"
                )}
              >
                <TabIcon kind={tab.kind} />
                <span className="font-mono text-[10px] font-bold text-[#D94814] shrink-0">
                  {tab.code}
                </span>
                <span className="truncate max-w-[96px]">{tab.title}</span>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePinTab(tab.id);
                  }}
                  title={tab.pinned ? "Bỏ ghim tab" : "Ghim tab"}
                  className={cn(
                    "inline-flex h-4 w-4 items-center justify-center rounded hover:bg-surface-2 transition-opacity cursor-pointer",
                    tab.pinned
                      ? "text-[#D94814] opacity-100"
                      : "text-muted opacity-0 group-hover:opacity-100"
                  )}
                >
                  <Pin className="h-2.5 w-2.5" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.id);
                  }}
                  aria-label={`Đóng tab ${tab.code}`}
                  title="Đóng tab (Ctrl+W)"
                  className="inline-flex h-4 w-4 items-center justify-center rounded text-muted hover:bg-red-500/15 hover:text-[#DC2626] transition-colors cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Bộ điều khiển chuyển tab bằng phím tắt (Rule R14.2: Tooltip + <kbd>) */}
      <div className="flex items-center gap-0.5 border-l border-line pl-1.5 shrink-0">
        <span className="hidden xl:inline-flex items-center rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted tabular-nums">
          {tabs.length} tab
        </span>
        <button
          type="button"
          onClick={() => onCycleTab(-1)}
          disabled={tabs.length <= 1}
          title="Chuyển về tab trước (Ctrl+Shift+Tab)"
          className="inline-flex h-6 w-6 items-center justify-center rounded text-muted hover:bg-surface hover:text-foreground disabled:opacity-40 cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onCycleTab(1)}
          disabled={tabs.length <= 1}
          title="Chuyển sang tab kế (Ctrl+Tab)"
          className="inline-flex h-6 w-6 items-center justify-center rounded text-muted hover:bg-surface hover:text-foreground disabled:opacity-40 cursor-pointer"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        {activeTabId && (
          <button
            type="button"
            onClick={() => onCloseTab(activeTabId)}
            title="Đóng tab đang mở (Ctrl+W)"
            className="hidden sm:inline-flex h-6 items-center gap-1 rounded border border-line bg-surface px-1.5 text-[10px] text-muted hover:text-[#DC2626] cursor-pointer"
          >
            <kbd className="font-mono text-[9px]">Ctrl+W</kbd>
          </button>
        )}
      </div>
    </div>
  );
}
