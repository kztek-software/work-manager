"use client";

import React from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  CheckSquare,
  ChevronsUpDown,
  Clock,
  Layers,
  RefreshCw,
  User,
} from "lucide-react";
import { SearchInput } from "@/components/ui/search-input";
import { PRIORITIES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ProjectDto } from "@/lib/types";
import type { MyWorkStats } from "./my-work-types";

interface MyWorkHeaderAndFiltersProps {
  workMode: "MY_TASKS" | "UNASSIGNED";
  onWorkModeChange: (mode: "MY_TASKS" | "UNASSIGNED") => void;
  isAdmin: boolean;
  myTasksCount: number;
  unassignedCount: number;
  stats: MyWorkStats;
  cancelledCount: number;
  isFirstLoad: boolean;
  isValidating: boolean;
  onRefresh: () => void;
  search: string;
  onSearchChange: (v: string) => void;
  projects: ProjectDto[];
  selectedProjectId: string;
  onProjectChange: (v: string) => void;
  selectedStatusFilter: string;
  onStatusFilterChange: (v: string) => void;
  selectedPriorityFilter: string;
  onPriorityFilterChange: (v: string) => void;
  groupBy: "project" | "status" | "none";
  onGroupByChange: (v: "project" | "none") => void;
  showExpandToggle: boolean;
  allAreCollapsed: boolean;
  onToggleAllProjects: () => void;
}

const KPI_CARDS = [
  { id: "ALL", label: "Tổng việc", field: "total" as const, active: "border-accent bg-accent/10 ring-1 ring-accent/30", color: "text-foreground", head: "text-muted", Icon: Layers, iconClass: "text-accent" },
  { id: "TODO", label: "Cần làm", field: "todo" as const, active: "border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/30", color: "text-blue-500", head: "text-blue-500", Icon: Clock, iconClass: "" },
  { id: "IN_PROGRESS", label: "Đang làm", field: "inProgress" as const, active: "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/30", color: "text-amber-500", head: "text-amber-500", Icon: RefreshCw, iconClass: "" },
  { id: "OVERDUE", label: "Quá hạn", field: "overdue" as const, active: "border-rose-500 bg-rose-500/15 ring-1 ring-rose-500/30", color: "text-rose-500", head: "text-rose-500", Icon: AlertTriangle, iconClass: "" },
  { id: "DUE_TODAY", label: "Đến hạn hôm nay", field: "dueToday" as const, active: "border-orange-500 bg-orange-500/15 ring-1 ring-orange-500/30", color: "text-orange-500", head: "text-orange-500", Icon: Clock, iconClass: "" },
  { id: "DONE", label: "Đã xong", field: "done" as const, active: "border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/30", color: "text-emerald-500", head: "text-emerald-500", Icon: CheckCircle2, iconClass: "" },
];

export function MyWorkHeaderAndFilters(props: MyWorkHeaderAndFiltersProps) {
  const {
    workMode, onWorkModeChange, isAdmin, myTasksCount, unassignedCount,
    stats, cancelledCount, isFirstLoad, isValidating, onRefresh,
    search, onSearchChange, projects, selectedProjectId, onProjectChange,
    selectedStatusFilter, onStatusFilterChange, selectedPriorityFilter, onPriorityFilterChange,
    groupBy, onGroupByChange, showExpandToggle, allAreCollapsed, onToggleAllProjects,
  } = props;

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-line pb-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-white shadow-md shadow-accent/25">
            <CheckSquare className="h-5 w-5 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight flex items-center gap-2 flex-wrap">
              <span>{workMode === "UNASSIGNED" ? "Việc Chưa Phân Công" : "Việc Của Tôi"}</span>
              <span className="inline-flex items-center text-xs font-bold text-accent bg-accent/15 px-2 py-0.5 rounded-full">
                {isFirstLoad ? "..." : `${stats.total} nhiệm vụ`}
              </span>
            </h1>
            <p className="text-xs text-muted mt-0.5">
              {workMode === "UNASSIGNED"
                ? "Danh sách các nhiệm vụ chưa giao người phụ trách — dành cho Quản trị viên"
                : "Tổng hợp công việc của bạn trên mọi dự án • Vuốt phải hoàn thành, vuốt trái hẹn lại hạn / giao người"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-auto flex-wrap">
          {isAdmin && (
            <div className="flex items-center gap-1 p-1 bg-surface-2 border border-line rounded-xl">
              <button
                type="button"
                onClick={() => {
                  onWorkModeChange("MY_TASKS");
                  onStatusFilterChange("ALL");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                  workMode === "MY_TASKS"
                    ? "bg-accent text-white shadow-sm shadow-accent/25"
                    : "text-muted hover:text-foreground"
                )}
              >
                <User className={cn("h-3.5 w-3.5", workMode === "MY_TASKS" ? "text-white" : "text-accent")} />
                <span>Việc của tôi</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[10px] font-mono font-bold",
                    workMode === "MY_TASKS" ? "bg-white/20 text-white" : "bg-surface-3 text-foreground"
                  )}
                >
                  {myTasksCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onWorkModeChange("UNASSIGNED");
                  onStatusFilterChange("ALL");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                  workMode === "UNASSIGNED"
                    ? "bg-accent text-white shadow-sm shadow-accent/25"
                    : "text-muted hover:text-foreground"
                )}
              >
                <AlertTriangle className={cn("h-3.5 w-3.5", workMode === "UNASSIGNED" ? "text-white" : "text-amber-500")} />
                <span>Chưa phân công</span>
                <span className={cn("rounded-full px-1.5 text-[10px] font-mono font-bold", workMode === "UNASSIGNED" ? "bg-white/20 text-white" : "bg-amber-500/15 text-amber-500")}>
                  {unassignedCount}
                </span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={isValidating}
            className="inline-flex min-h-[40px] items-center gap-1.5 px-3 py-1.5 rounded-xl border border-line bg-surface hover:bg-surface-2 text-xs font-semibold text-foreground transition-all shadow-xs disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={cn("h-3.5 w-3.5 text-accent", isValidating && "animate-spin")} />
            <span>{isValidating ? "Đang đồng bộ..." : "Làm mới"}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {KPI_CARDS.map(({ id, label, field, active, color, head, Icon, iconClass }) => (
          <button
            key={id}
            type="button"
            onClick={() => onStatusFilterChange(id)}
            className={cn(
              "flex flex-col rounded-2xl border p-3.5 text-left transition-all cursor-pointer shadow-xs",
              selectedStatusFilter === id ? active : "border-line bg-surface hover:bg-surface-2"
            )}
          >
            <div className={cn("flex items-center justify-between text-xs font-semibold", head)}>
              <span className="truncate">{label}</span>
              <Icon className={cn("h-4 w-4 shrink-0", iconClass)} />
            </div>
            {isFirstLoad ? (
              <div className="mt-2 h-7 w-12 rounded-lg bg-surface-3 animate-pulse" />
            ) : (
              <div className={cn("mt-2 text-2xl font-black font-mono", color)}>{stats[field]}</div>
            )}
          </button>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-surface p-3.5 rounded-2xl border border-line shadow-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
          <div className="min-w-0 w-full sm:min-w-[260px] sm:w-auto flex-1 max-w-xl">
            <SearchInput
              value={search}
              onChange={onSearchChange}
              placeholder="Tìm theo tên task, mã task, dự án, người liên hệ..."
              size="md"
            />
          </div>

          <select
            aria-label="Lọc theo dự án"
            value={selectedProjectId}
            onChange={(e) => onProjectChange(e.target.value)}
            className="min-h-[44px] sm:min-h-0 h-11 sm:h-10 w-full sm:w-[200px] max-w-full rounded-xl border border-line bg-surface px-3 text-xs text-foreground focus:outline-none focus:border-accent font-semibold cursor-pointer"
          >
            <option value="ALL">Tất cả dự án ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.key})
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo độ ưu tiên"
            value={selectedPriorityFilter}
            onChange={(e) => onPriorityFilterChange(e.target.value)}
            className="min-h-[44px] sm:min-h-0 h-11 sm:h-10 w-[160px] sm:w-[148px] max-w-full rounded-xl border border-line bg-surface px-3 text-xs text-foreground focus:outline-none focus:border-accent font-semibold cursor-pointer"
          >
            <option value="ALL">Tất cả ưu tiên</option>
            {PRIORITIES.map((pr) => (
              <option key={pr.id} value={pr.id}>
                {pr.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() =>
              onStatusFilterChange(selectedStatusFilter === "CANCELLED" ? "ALL" : "CANCELLED")
            }
            className={cn(
              "min-h-[44px] sm:min-h-0 h-11 sm:h-10 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer",
              selectedStatusFilter === "CANCELLED"
                ? "bg-slate-600 text-white border-slate-600 shadow-xs"
                : "bg-surface-2 border-line text-muted hover:text-foreground"
            )}
          >
            <Ban className="h-3.5 w-3.5 shrink-0" />
            <span>Đã hủy</span>
            <span className={cn("px-1.5 py-0.5 rounded-full text-[10px] font-mono", selectedStatusFilter === "CANCELLED" ? "bg-white/20 text-white" : "bg-surface text-muted")}>
              {cancelledCount}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0 border-t lg:border-t-0 pt-2 lg:pt-0 border-line/60">
          <div className="flex h-10 items-center rounded-xl border border-line bg-surface-2 p-1 text-xs">
            <button
              type="button"
              onClick={() => onGroupByChange("project")}
              className={cn(
                "h-8 px-3 rounded-lg font-bold transition-all cursor-pointer inline-flex items-center",
                groupBy === "project" ? "bg-accent text-white shadow-xs" : "text-muted hover:text-foreground"
              )}
            >
              Theo Dự Án
            </button>
            <button
              type="button"
              onClick={() => onGroupByChange("none")}
              className={cn(
                "h-8 px-3 rounded-lg font-bold transition-all cursor-pointer inline-flex items-center",
                groupBy === "none" ? "bg-accent text-white shadow-xs" : "text-muted hover:text-foreground"
              )}
            >
              Phẳng
            </button>
          </div>

          {showExpandToggle && (
            <button
              type="button"
              onClick={onToggleAllProjects}
              className="h-10 px-3 rounded-xl border border-line bg-surface hover:bg-surface-2 text-xs font-semibold text-muted hover:text-foreground transition-all cursor-pointer inline-flex items-center gap-1.5"
              title={allAreCollapsed ? "Mở rộng hết" : "Thu gọn hết"}
            >
              <ChevronsUpDown className="h-3.5 w-3.5 text-accent" />
              <span className="hidden sm:inline">{allAreCollapsed ? "Mở hết" : "Thu hết"}</span>
            </button>
          )}
        </div>
      </div>
    </>
  );
}
