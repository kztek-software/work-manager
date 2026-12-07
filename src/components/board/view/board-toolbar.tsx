"use client";

import type { RefObject } from "react";
import { ArrowUpDown, Ban, Filter, RotateCcw, Search, X } from "lucide-react";
import { Dropdown } from "primereact/dropdown";
import { PRIORITIES, TASK_STATUSES, TASK_TYPES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { BoardFilterState } from "./board-filters";

const TIME_OPTIONS = [
  { label: "Thời hạn", value: "ALL" },
  { label: "Hôm nay", value: "TODAY" },
  { label: "Tuần này", value: "THIS_WEEK" },
  { label: "Quá hạn", value: "OVERDUE" },
  { label: "Không hạn", value: "NO_DUE_DATE" },
];

const SORT_OPTIONS = [
  { label: "SX: Thủ công", value: "MANUAL" },
  { label: "SX: Ưu tiên", value: "PRIORITY" },
  { label: "SX: Hạn chót", value: "DUE_DATE" },
  { label: "SX: Mới nhất", value: "CREATED_AT" },
  { label: "SX: Points", value: "STORY_POINTS" },
  { label: "SX: Tên A-Z", value: "TITLE" },
];

const STATUS_OPTIONS = [
  { label: "Trạng thái", value: "ALL" },
  ...TASK_STATUSES.map((s) => ({ label: s.label, value: s.id })),
];

const PRIORITY_OPTIONS = [
  { label: "Ưu tiên", value: "ALL" },
  ...PRIORITIES.map((p) => ({ label: p.label, value: p.id })),
];

const TYPE_OPTIONS = [
  { label: "Loại task", value: "ALL" },
  ...TASK_TYPES.map((t) => ({ label: t.label, value: t.id })),
];

export function BoardToolbar({
  filters,
  onChange,
  onReset,
  activeFilterCount,
  totalCancelledCount,
  sprintOptions,
  assigneeOptions,
  isMulti,
  searchInputRef,
  mobileFilterOpen,
  onSetMobileFilterOpen,
}: {
  filters: BoardFilterState;
  onChange: <K extends keyof BoardFilterState>(key: K, value: BoardFilterState[K]) => void;
  onReset: () => void;
  activeFilterCount: number;
  totalCancelledCount: number;
  sprintOptions: { label: string; value: string }[];
  assigneeOptions: { label: string; value: string }[];
  isMulti: boolean;
  searchInputRef: RefObject<HTMLInputElement | null>;
  mobileFilterOpen: boolean;
  onSetMobileFilterOpen: (open: boolean) => void;
}) {
  const toggleCancelled = () =>
    onChange("statusFilter", filters.statusFilter === "CANCELLED" ? "ALL" : "CANCELLED");

  return (
    <>
      <div className="hidden sm:flex items-center justify-between border-b border-line bg-surface/50 px-3 sm:px-4 py-1.5 text-xs gap-1.5 overflow-x-auto no-scrollbar shrink-0">
        <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted pointer-events-none z-10" />
            <Input
              ref={searchInputRef}
              placeholder="Tìm task... (/)"
              value={filters.search}
              onChange={(e) => onChange("search", e.target.value)}
              className="h-8 w-32 xl:w-40 pl-8 text-xs bg-surface border-line focus:border-accent rounded-xl"
            />
          </div>

          <Dropdown appendTo={typeof document !== "undefined" ? document.body : undefined} value={filters.sprintFilter} options={sprintOptions} onChange={(e) => onChange("sprintFilter", e.value)} filter={isMulti} className="p-inputtext-sm h-8 w-[132px] text-xs bg-surface border border-line rounded-xl" />
          <Dropdown appendTo={typeof document !== "undefined" ? document.body : undefined} value={filters.assigneeFilter} options={assigneeOptions} onChange={(e) => onChange("assigneeFilter", e.value)} filter={isMulti} className="p-inputtext-sm h-8 w-[138px] text-xs bg-surface border border-line rounded-xl" />
          <Dropdown appendTo={typeof document !== "undefined" ? document.body : undefined} value={filters.statusFilter} options={STATUS_OPTIONS} onChange={(e) => onChange("statusFilter", e.value)} className="p-inputtext-sm h-8 w-[112px] text-xs bg-surface border border-line rounded-xl" />
          <Dropdown appendTo={typeof document !== "undefined" ? document.body : undefined} value={filters.priorityFilter} options={PRIORITY_OPTIONS} onChange={(e) => onChange("priorityFilter", e.value)} className="p-inputtext-sm h-8 w-[104px] text-xs bg-surface border border-line rounded-xl" />
          <Dropdown appendTo={typeof document !== "undefined" ? document.body : undefined} value={filters.timeFilter} options={TIME_OPTIONS} onChange={(e) => onChange("timeFilter", e.value)} className="p-inputtext-sm h-8 w-[108px] text-xs bg-surface border border-line rounded-xl" />
          <Dropdown appendTo={typeof document !== "undefined" ? document.body : undefined} value={filters.typeFilter} options={TYPE_OPTIONS} onChange={(e) => onChange("typeFilter", e.value)} className="p-inputtext-sm h-8 w-[108px] text-xs bg-surface border border-line rounded-xl" />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleCancelled}
            title="Xem / Ẩn công việc đã hủy (Alt+H)"
            className={cn(
              "hidden sm:inline-flex h-8 px-2 rounded-xl border text-xs font-semibold items-center gap-1 shrink-0 transition-all cursor-pointer whitespace-nowrap",
              filters.statusFilter === "CANCELLED"
                ? "bg-slate-600 text-white border-slate-600 shadow-sm"
                : "bg-surface border-line text-muted hover:text-foreground hover:border-line-strong"
            )}
          >
            <Ban className="h-3.5 w-3.5 shrink-0" />
            <span>Đã hủy</span>
            <span className={cn("px-1.5 py-0.2 rounded-full text-[10px] font-mono", filters.statusFilter === "CANCELLED" ? "bg-white/20 text-white" : "bg-surface-2 text-muted")}>
              {totalCancelledCount}
            </span>
          </button>

          <div className="flex items-center gap-1 shrink-0" title="Sắp xếp thứ tự công việc trong mỗi cột (Thủ công = kéo thả tự do)">
            {filters.sortBy !== "MANUAL" && (
              <button
                type="button"
                onClick={() => onChange("sortOrder", filters.sortOrder === "asc" ? "desc" : "asc")}
                className="h-8 w-8 rounded-xl border border-line bg-surface hover:bg-surface-2 text-muted hover:text-foreground cursor-pointer flex items-center justify-center shrink-0"
                title={filters.sortOrder === "asc" ? "Đang xếp: Tăng dần (bấm để đảo)" : "Đang xếp: Giảm dần (bấm để đảo)"}
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
              </button>
            )}
            <Dropdown appendTo={typeof document !== "undefined" ? document.body : undefined} value={filters.sortBy} options={SORT_OPTIONS} onChange={(e) => onChange("sortBy", e.value)} className="p-inputtext-sm h-8 w-[134px] text-xs bg-surface border border-line rounded-xl" />
          </div>

          {activeFilterCount > 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={onReset}
              title={`Xóa bộ lọc (${activeFilterCount})`}
              aria-label={`Xóa bộ lọc (${activeFilterCount})`}
              className="relative h-8 w-8 p-0 text-amber-600 hover:text-amber-700 hover:bg-amber-500/15 flex items-center justify-center rounded-xl shrink-0 border border-amber-500/30"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-amber-600 text-[9px] font-bold text-white flex items-center justify-center leading-none">
                {activeFilterCount}
              </span>
            </Button>
          )}
        </div>
      </div>

      <div className="flex sm:hidden items-center gap-2 border-b border-line bg-surface/50 px-2.5 py-1.5 shrink-0">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted pointer-events-none z-10" />
          <Input placeholder="Tìm task..." value={filters.search} onChange={(e) => onChange("search", e.target.value)} className="min-h-[44px] h-11 w-full pl-9 text-xs bg-surface border-line focus:border-accent rounded-xl" />
        </div>
        <button
          type="button"
          onClick={() => onSetMobileFilterOpen(true)}
          className="relative min-h-[44px] min-w-[44px] h-11 w-11 shrink-0 inline-flex items-center justify-center rounded-xl border border-line bg-surface hover:bg-surface-2 text-muted hover:text-foreground cursor-pointer transition-colors"
          title="Bộ lọc & sắp xếp"
          aria-label="Bộ lọc và sắp xếp"
        >
          <Filter className="h-4 w-4" />
          {activeFilterCount > 0 && (
            <span className="absolute -top-1 -right-1 h-4.5 w-4.5 rounded-full bg-accent text-[9px] font-bold text-white inline-flex items-center justify-center ring-2 ring-background">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {mobileFilterOpen && (
        <div className="sm:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => onSetMobileFilterOpen(false)} />
          <div className="relative bg-surface border-t border-line rounded-t-2xl p-4 max-h-[85vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                <Filter className="h-4 w-4 text-accent" />
                Bộ lọc &amp; Sắp xếp
              </h3>
              <button onClick={() => onSetMobileFilterOpen(false)} className="min-h-[44px] min-w-[44px] h-11 w-11 rounded-xl inline-flex items-center justify-center text-muted hover:bg-surface-2 hover:text-foreground cursor-pointer" title="Đóng bộ lọc" aria-label="Đóng bộ lọc">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Dropdown value={filters.sprintFilter} options={sprintOptions} onChange={(e) => onChange("sprintFilter", e.value)} className="col-span-2 h-10 text-xs bg-surface border border-line rounded-lg" />
              <Dropdown value={filters.assigneeFilter} options={assigneeOptions} onChange={(e) => onChange("assigneeFilter", e.value)} className="h-10 text-xs bg-surface border border-line rounded-lg" />
              <Dropdown value={filters.statusFilter} options={STATUS_OPTIONS} onChange={(e) => onChange("statusFilter", e.value)} className="h-10 text-xs bg-surface border border-line rounded-lg" />
              <button
                type="button"
                onClick={toggleCancelled}
                className={cn(
                  "h-10 px-3 rounded-lg border text-xs font-semibold inline-flex items-center justify-between gap-2 transition-all cursor-pointer",
                  filters.statusFilter === "CANCELLED" ? "bg-slate-600 text-white border-slate-600" : "bg-surface border-line text-foreground"
                )}
              >
                <span className="inline-flex items-center gap-1.5"><Ban className="h-3.5 w-3.5 shrink-0" /><span>Đã hủy (Alt+H)</span></span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-black/10">{totalCancelledCount}</span>
              </button>
              <Dropdown value={filters.priorityFilter} options={PRIORITY_OPTIONS} onChange={(e) => onChange("priorityFilter", e.value)} className="h-10 text-xs bg-surface border border-line rounded-lg" />
              <Dropdown value={filters.timeFilter} options={TIME_OPTIONS} onChange={(e) => onChange("timeFilter", e.value)} className="h-10 text-xs bg-surface border border-line rounded-lg" />
              <Dropdown value={filters.typeFilter} options={TYPE_OPTIONS} onChange={(e) => onChange("typeFilter", e.value)} className="h-10 text-xs bg-surface border border-line rounded-lg" />
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-muted">Sắp xếp theo</span>
              <div className="flex items-center gap-2">
                <Dropdown value={filters.sortBy} options={SORT_OPTIONS} onChange={(e) => onChange("sortBy", e.value)} className="h-10 flex-1 text-xs bg-surface border border-line rounded-lg" />
                {filters.sortBy !== "MANUAL" && (
                  <button onClick={() => onChange("sortOrder", filters.sortOrder === "asc" ? "desc" : "asc")} className="h-10 w-10 shrink-0 rounded-lg border border-line bg-surface hover:bg-surface-2 text-muted hover:text-foreground cursor-pointer flex items-center justify-center">
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              {activeFilterCount > 0 && (
                <Button variant="outline" onClick={onReset} className="flex-1 h-10 text-xs font-semibold text-amber-600 border-amber-500/30 hover:bg-amber-500/15 flex items-center justify-center gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5" />
                  Xóa lọc ({activeFilterCount})
                </Button>
              )}
              <Button onClick={() => onSetMobileFilterOpen(false)} className="flex-1 h-10 text-xs font-bold bg-accent hover:bg-accent/90 text-white">
                Áp dụng
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
