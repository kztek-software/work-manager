"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Columns2, FileText } from "lucide-react";
import type {
  BoardProjectDto,
  CustomerTicketDto,
  LabelDto,
  MemberDto,
  SprintDto,
  TaskDto,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { DesktopProjectSidebar, type CenterViewMode } from "./desktop-project-sidebar";
import { DesktopCenterWorkspace } from "./desktop-center-workspace";
import { DesktopMultiTabStrip } from "./desktop-multi-tab-strip";
import { DesktopTaskPane } from "./desktop-task-pane";
import { DesktopTicketPane } from "./desktop-ticket-pane";
import {
  SPLIT_PRESETS,
  clampSplitPercent,
  closeDesktopTab,
  createInitialTabState,
  cycleDesktopTab,
  formatDesktopTaskCode,
  loadSavedSplitPercent,
  nearestSplitPreset,
  openDesktopTab,
  saveSplitPercent,
  togglePinDesktopTab,
  type DesktopTabState,
} from "./desktop-tab-manager";

export interface Desktop3PaneLayoutProps {
  projects: BoardProjectDto[];
  projectById: Map<string, BoardProjectDto>;
  currentProject: BoardProjectDto | null;
  tasks: TaskDto[];
  allTasksById: Record<string, TaskDto>;
  sprints: SprintDto[];
  labels: LabelDto[];
  members: MemberDto[];
  membersByProject: Record<string, MemberDto[]>;
  tickets: CustomerTicketDto[];
  onSelectProject: (projectId: string) => void;
  onPatchTask: (taskId: string, patch: Partial<TaskDto> & { labelIds?: string[] }) => Promise<TaskDto | null>;
  onRequestCancelTask: (task: TaskDto) => void;
  onToggleSubtaskDone: (taskId: string, subtaskId: string, done: boolean) => Promise<void>;
  onOpenNewTask: (defaultStatus?: string) => void;
  onOpenCalculator: () => void;
  onOpenScratchpad: () => void;
  onOpenCommandPalette: () => void;
  onSplitPresetLabelChange?: (label: string) => void;
}

export function Desktop3PaneLayout(props: Desktop3PaneLayoutProps) {
  const {
    projects, projectById, currentProject, tasks, allTasksById, sprints, labels, members, membersByProject,
    tickets, onSelectProject, onPatchTask, onRequestCancelTask, onToggleSubtaskDone, onOpenNewTask,
    onOpenCalculator, onOpenScratchpad, onOpenCommandPalette, onSplitPresetLabelChange,
  } = props;
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [viewMode, setViewMode] = useState<CenterViewMode>("GRID");
  const [tabState, setTabState] = useState<DesktopTabState>(() => createInitialTabState());
  const [splitPercent, setSplitPercent] = useState<number>(() => loadSavedSplitPercent());
  const [isDragging, setIsDragging] = useState(false);

  const splitAreaRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const presetLabel = nearestSplitPreset(splitPercent);
  useEffect(() => {
    onSplitPresetLabelChange?.(`3-Pane (${presetLabel})`);
  }, [presetLabel, onSplitPresetLabelChange]);

  const applySplitPercent = useCallback((pct: number) => {
    const clamped = clampSplitPercent(pct);
    setSplitPercent(clamped);
    saveSplitPercent(clamped);
  }, []);

  const handleOpenTask = useCallback(
    (task: TaskDto, background = false) => {
      const proj = projectById.get(task.projectId) ?? currentProject;
      const tab = {
        id: `task:${task.id}`,
        kind: "task" as const,
        entityId: task.id,
        code: formatDesktopTaskCode(proj?.key, task.number),
        title: task.title,
      };
      setTabState((prev) => openDesktopTab(prev, tab, { background }));
    },
    [projectById, currentProject]
  );

  const handleOpenTicket = useCallback((ticket: CustomerTicketDto, background = false) => {
    const tab = {
      id: `ticket:${ticket.id}`,
      kind: "ticket" as const,
      entityId: ticket.id,
      code: ticket.trackingCode.slice(-8),
      title: ticket.title,
    };
    setTabState((prev) => openDesktopTab(prev, tab, { background }));
  }, []);

  useEffect(() => {
    if (tabState.tabs.length === 0 && tasks.length > 0) handleOpenTask(tasks[0], false);
  }, [tasks, tabState.tabs.length, handleOpenTask]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Tab") {
        e.preventDefault();
        setTabState((prev) => cycleDesktopTab(prev, e.shiftKey ? -1 : 1));
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "w" && tabState.activeTabId) {
        e.preventDefault();
        setTabState((prev) => (prev.activeTabId ? closeDesktopTab(prev, prev.activeTabId) : prev));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tabState.activeTabId]);

  const handleSplitterPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
    const computePct = (x: number) => {
      const r = splitAreaRef.current?.getBoundingClientRect();
      return r && r.width > 0 ? clampSplitPercent(((x - r.left) / r.width) * 100) : null;
    };
    const onMove = (ev: PointerEvent) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const pct = computePct(ev.clientX);
        if (pct !== null) setSplitPercent(pct);
      });
    };
    const onUp = (ev: PointerEvent) => {
      setIsDragging(false);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      const pct = computePct(ev.clientX);
      if (pct !== null) saveSplitPercent(pct);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const activeTab = useMemo(() => tabState.tabs.find((t) => t.id === tabState.activeTabId) ?? null, [tabState]);
  const activeTask = activeTab?.kind === "task" ? allTasksById[activeTab.entityId] ?? null : null;
  const activeTicket = activeTab?.kind === "ticket" ? tickets.find((tk) => tk.id === activeTab.entityId) ?? null : null;

  return (
    <div className="flex flex-1 min-h-0 w-full overflow-hidden bg-background">
      <DesktopProjectSidebar
        projects={projects}
        currentProjectId={currentProject?.id ?? null}
        allTasksById={allTasksById}
        tickets={tickets}
        collapsed={sidebarCollapsed}
        viewMode={viewMode}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        onSelectProject={onSelectProject}
        onChangeViewMode={setViewMode}
        onOpenTicketTab={handleOpenTicket}
        onOpenCalculator={onOpenCalculator}
        onOpenScratchpad={onOpenScratchpad}
        onOpenCommandPalette={onOpenCommandPalette}
      />

      <div ref={splitAreaRef} className="flex flex-1 min-w-0 min-h-0 overflow-hidden">
        <div style={{ width: `${splitPercent}%` }} className="flex min-w-0 min-h-0 flex-col shrink-0 overflow-hidden">
          <DesktopCenterWorkspace
            project={currentProject}
            projectById={projectById}
            membersByProject={membersByProject}
            tasks={tasks}
            viewMode={viewMode}
            activeTaskId={activeTask?.id ?? null}
            onOpenTask={handleOpenTask}
            onOpenNewTask={onOpenNewTask}
            onAssignTask={(taskId, uid) => {
              const member = members.find((m) => m.user.id === uid)?.user ?? null;
              void onPatchTask(taskId, { assigneeId: uid, assignee: member });
            }}
          />
        </div>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Kéo thay đổi tỷ lệ khung Giữa và Khung Phải"
          onPointerDown={handleSplitterPointerDown}
          onDoubleClick={() => applySplitPercent(65)}
          title="Kéo chia tỷ lệ 65:35 ↔ 50:50 ↔ 35:65 • Double-click đặt lại 65:35"
          className={cn(
            "w-1.5 shrink-0 cursor-col-resize border-x border-line/70 transition-colors",
            isDragging ? "bg-[#D94814]" : "bg-surface-2 hover:bg-[#D94814]/60"
          )}
        />

        <div className="flex flex-1 min-w-[300px] min-h-0 flex-col bg-surface overflow-hidden">
          <div className="flex h-8 items-center justify-between border-b border-line bg-surface-2/40 px-2.5 text-[11px] text-muted shrink-0">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Columns2 className="h-3.5 w-3.5 text-[#D94814]" />
              <span>Tỷ lệ khung</span>
            </span>
            <div className="flex items-center gap-1">
              {SPLIT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applySplitPercent(preset.leftPercent)}
                  className={cn(
                    "h-5 rounded px-1.5 font-mono text-[10px] font-semibold transition-colors cursor-pointer",
                    presetLabel === preset.id
                      ? "bg-[#D94814] text-white"
                      : "bg-surface text-muted hover:text-foreground border border-line"
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <DesktopMultiTabStrip
            tabs={tabState.tabs}
            activeTabId={tabState.activeTabId}
            onSelectTab={(id) => setTabState((prev) => ({ ...prev, activeTabId: id }))}
            onCloseTab={(id) => setTabState((prev) => closeDesktopTab(prev, id))}
            onTogglePinTab={(id) => setTabState((prev) => togglePinDesktopTab(prev, id))}
            onCycleTab={(dir) => setTabState((prev) => cycleDesktopTab(prev, dir))}
          />

          {activeTask ? (
            <DesktopTaskPane
              task={activeTask}
              projectKey={projectById.get(activeTask.projectId)?.key ?? currentProject?.key ?? ""}
              members={membersByProject[activeTask.projectId] ?? members}
              sprints={sprints}
              projectLabels={labels}
              onPatchTask={onPatchTask}
              onRequestCancelTask={onRequestCancelTask}
              onToggleSubtaskDone={onToggleSubtaskDone}
            />
          ) : activeTicket ? (
            <DesktopTicketPane
              ticket={activeTicket}
              onOpenLinkedTask={(taskId) => {
                const linked = allTasksById[taskId];
                if (linked) handleOpenTask(linked, false);
              }}
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-xs text-muted">
              <FileText className="h-8 w-8 opacity-40" />
              <p>Chọn công việc hoặc phiếu Ticket để mở trong thanh Tab đa nhiệm.</p>
              <p className="text-[11px]">
                <kbd className="rounded border border-line px-1 font-mono">Middle-Click</kbd> mở tab nền •{" "}
                <kbd className="rounded border border-line px-1 font-mono">Ctrl+Tab</kbd> chuyển tab •{" "}
                <kbd className="rounded border border-line px-1 font-mono">Ctrl+W</kbd> đóng tab.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
