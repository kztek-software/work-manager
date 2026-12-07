"use client";

import React, { useMemo, useState } from "react";
import { Ban, CheckSquare, Plus, Search } from "lucide-react";
import { PRIORITIES, priorityMeta } from "@/lib/constants";
import type { BoardProjectDto, MemberDto, TaskDto } from "@/lib/types";
import { cn } from "@/lib/utils";
import { KzVirtualTaskGrid } from "@/components/views/kz-virtual-task-grid";
import { KanbanSwimlanes } from "@/components/views/kanban-swimlanes";
import type { CenterViewMode } from "./desktop-project-sidebar";
import {
  DESKTOP_BOARD_COLUMNS,
  formatDesktopTaskCode,
  getSubtaskCompletion,
  groupTasksByBoardColumn,
} from "./desktop-tab-manager";

export interface DesktopCenterWorkspaceProps {
  project: BoardProjectDto | null;
  projectById: Map<string, BoardProjectDto>;
  membersByProject: Record<string, MemberDto[]>;
  tasks: TaskDto[];
  viewMode: CenterViewMode;
  activeTaskId: string | null;
  onOpenTask: (task: TaskDto, background?: boolean) => void;
  onOpenNewTask: (defaultStatus?: string) => void;
  onAssignTask: (taskId: string, userId: string | null) => void;
}

export function DesktopCenterWorkspace({
  project,
  projectById,
  membersByProject,
  tasks,
  viewMode,
  activeTaskId,
  onOpenTask,
  onOpenNewTask,
  onAssignTask,
}: DesktopCenterWorkspaceProps) {
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [showCancelled, setShowCancelled] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [swimlaneBy, setSwimlaneBy] = useState<"ASSIGNEE" | "PRIORITY" | "EPIC">("PRIORITY");

  const projectKey = project?.key ?? "";

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (!showCancelled && t.status === "CANCELLED") return false;
      if (priorityFilter !== "ALL" && t.priority !== priorityFilter) return false;
      if (!q) return true;
      const code = formatDesktopTaskCode(projectKey, t.number).toLowerCase();
      return t.title.toLowerCase().includes(q) || code.includes(q);
    });
  }, [tasks, showCancelled, priorityFilter, search, projectKey]);

  const grouped = useMemo(() => groupTasksByBoardColumn(filteredTasks), [filteredTasks]);
  const taskById = useMemo(() => new Map(filteredTasks.map((t) => [t.id, t])), [filteredTasks]);

  const handleToggleSelect = (taskId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  };

  const handleToggleSelectAll = (allIds: string[]) => {
    setSelectedIds((prev) =>
      prev.size === allIds.length && allIds.length > 0 ? new Set() : new Set(allIds)
    );
  };

  // Bắt Middle-Click trên dòng KzVirtualTaskGrid để mở tab nền mới mà không cần sửa component gốc
  const handleGridAuxClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 1) return;
    const rowEl = (e.target as HTMLElement).closest("[data-index]");
    if (!rowEl) return;
    const idx = Number(rowEl.getAttribute("data-index"));
    const target = filteredTasks[idx];
    if (target) {
      e.preventDefault();
      onOpenTask(target, true);
    }
  };

  return (
    <section
      aria-label="Không gian danh sách và Kanban công việc"
      className="flex flex-1 min-w-0 min-h-0 flex-col bg-background overflow-hidden"
    >
      {/* Thanh công cụ lọc nhanh (Rule R14.1: căn giữa dọc) */}
      <div className="flex h-10 items-center justify-between gap-2 border-b border-line bg-surface/60 px-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Tìm mã ${projectKey || "KZ"}-... hoặc tiêu đề`}
              className="h-7 w-full rounded-lg border border-line bg-surface pl-8 pr-2.5 text-xs text-foreground focus:border-[#D94814] focus:outline-none"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Lọc độ ưu tiên"
            className="h-7 rounded-lg border border-line bg-surface px-2 text-xs text-foreground focus:border-[#D94814] focus:outline-none"
          >
            <option value="ALL">Mọi ưu tiên</option>
            {PRIORITIES.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowCancelled((v) => !v)}
            className={cn(
              "inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-medium transition-colors cursor-pointer shrink-0",
              showCancelled
                ? "border-slate-500/50 bg-slate-500/15 text-foreground"
                : "border-line bg-surface text-muted hover:text-foreground"
            )}
          >
            <Ban className="h-3 w-3" />
            <span className="hidden lg:inline">Đã hủy</span>
          </button>

          {viewMode === "SWIMLANES" && (
            <select
              value={swimlaneBy}
              onChange={(e) => setSwimlaneBy(e.target.value as "ASSIGNEE" | "PRIORITY" | "EPIC")}
              aria-label="Nhóm làn ngang"
              className="h-7 rounded-lg border border-line bg-surface px-2 text-xs text-foreground focus:border-[#D94814] focus:outline-none"
            >
              <option value="PRIORITY">Làn: Ưu tiên</option>
              <option value="ASSIGNEE">Làn: Phụ trách</option>
              <option value="EPIC">Làn: Epic</option>
            </select>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenNewTask("TODO")}
          title="Tạo công việc mới (C)"
          className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#D94814] px-2.5 text-xs font-semibold text-white hover:bg-[#b83b0f] transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Tạo việc</span>
        </button>
      </div>

      {/* Nội dung Khung Giữa: KzVirtualTaskGrid Auto-Size * | Kanban+ 5 cột | Kanban+ Swimlanes */}
      {viewMode === "GRID" && (
        <div className="flex flex-1 min-h-0 flex-col" onAuxClick={handleGridAuxClick}>
          <KzVirtualTaskGrid
            tasks={filteredTasks}
            projectById={projectById}
            wbsMode={false}
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            onToggleSelectAll={handleToggleSelectAll}
            onOpenTask={(id) => {
              const found = taskById.get(id);
              if (found) onOpenTask(found, false);
            }}
          />
        </div>
      )}

      {viewMode === "KANBAN" && (
        <div className="flex flex-1 min-h-0 overflow-x-auto p-3 gap-3">
          {DESKTOP_BOARD_COLUMNS.map((col) => {
            const colTasks = grouped.columns[col.id];
            return (
              <div
                key={col.id}
                className="flex w-64 shrink-0 flex-col rounded-xl border border-line bg-surface/50 overflow-hidden"
              >
                <div className="flex h-9 items-center justify-between border-b border-line px-3 text-xs font-semibold shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: col.color }} />
                    <span className="truncate text-foreground">{col.label}</span>
                  </div>
                  <span className="rounded-full bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-muted tabular-nums">
                    {colTasks.length}
                  </span>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-2">
                  {colTasks.map((task) => {
                    const code = formatDesktopTaskCode(projectKey, task.number);
                    const pMeta = priorityMeta(task.priority);
                    const sub = getSubtaskCompletion(task.subtasks);
                    const isActive = task.id === activeTaskId;
                    return (
                      <div
                        key={task.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onOpenTask(task, false)}
                        onAuxClick={(e) => {
                          if (e.button === 1) {
                            e.preventDefault();
                            onOpenTask(task, true);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") onOpenTask(task, false);
                        }}
                        title="Click mở tab • Chuột giữa mở tab nền mới"
                        className={cn(
                          "rounded-xl border p-2.5 text-left transition-colors cursor-pointer bg-surface",
                          isActive
                            ? "border-[#D94814] ring-1 ring-[#D94814]/40"
                            : "border-line hover:border-[#D94814]/50"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono text-[10px] font-bold text-muted">{code}</span>
                          <span className="text-[10px] font-semibold" style={{ color: pMeta.color }}>
                            {pMeta.label}
                          </span>
                        </div>
                        <div className="text-xs font-medium text-foreground line-clamp-2 leading-snug">
                          {task.title}
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[10px] text-muted">
                          <span className="truncate max-w-[120px]">
                            {task.assignee?.name ?? "Chưa giao"}
                          </span>
                          {sub.total > 0 && (
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <CheckSquare className="h-3 w-3" />
                              {sub.done}/{sub.total}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === "SWIMLANES" && (
        <KanbanSwimlanes
          tasks={filteredTasks}
          groupBy={swimlaneBy}
          projectById={projectById}
          membersByProject={membersByProject}
          onOpenTask={(id) => {
            const found = taskById.get(id);
            if (found) onOpenTask(found, false);
          }}
          onAddTask={(statusId) => onOpenNewTask(statusId)}
          onAssign={onAssignTask}
        />
      )}
    </section>
  );
}
