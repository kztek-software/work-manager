"use client";

import * as React from "react";
import {
  Bookmark,
  CalendarDays,
  Columns3,
  FileSpreadsheet,
  GanttChart,
  GitBranch,
  Layers,
  Plus,
  TableProperties,
  Trash2,
  Users,
} from "lucide-react";
import { Dropdown } from "primereact/dropdown";
import { cn } from "@/lib/utils";
import { useNormalizedStore } from "@/lib/store/normalized-store";
import type { BoardFilterState } from "@/components/board/view/board-filters";

export type ProjectViewMode = "kanban" | "grid" | "wbs" | "gantt" | "calendar" | "workload";
export type SwimlaneGroupBy = "NONE" | "EPIC" | "ASSIGNEE" | "PRIORITY";

export interface SavedViewPreset {
  id: string;
  name: string;
  viewMode: ProjectViewMode;
  swimlaneBy: SwimlaneGroupBy;
  filters: Partial<BoardFilterState>;
  createdAt: number;
}

const VIEW_TABS: Array<{ id: ProjectViewMode; label: string; shortcut: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "kanban", label: "Kanban+", shortcut: "1", icon: Columns3 },
  { id: "grid", label: "List Grid", shortcut: "2", icon: TableProperties },
  { id: "wbs", label: "WBS Tree", shortcut: "3", icon: GitBranch },
  { id: "gantt", label: "Gantt", shortcut: "4", icon: GanttChart },
  { id: "calendar", label: "Lịch", shortcut: "5", icon: CalendarDays },
  { id: "workload", label: "Tải nhân sự", shortcut: "6", icon: Users },
];

const SWIMLANE_OPTIONS: Array<{ id: SwimlaneGroupBy; label: string }> = [
  { id: "NONE", label: "Không chia làn" },
  { id: "EPIC", label: "Làn theo Epic" },
  { id: "ASSIGNEE", label: "Làn theo Người làm" },
  { id: "PRIORITY", label: "Làn theo Ưu tiên" },
];

export interface UnifiedViewSwitcherProps {
  projectScopeKey: string;
  viewMode: ProjectViewMode;
  onChangeView: (mode: ProjectViewMode) => void;
  swimlaneBy: SwimlaneGroupBy;
  onChangeSwimlane: (groupBy: SwimlaneGroupBy) => void;
  currentFilters: BoardFilterState;
  onApplySavedView: (preset: SavedViewPreset) => void;
  onOpenExcelModal?: () => void;
  canExcelIo?: boolean;
}

export function UnifiedViewSwitcher({
  projectScopeKey,
  viewMode,
  onChangeView,
  swimlaneBy,
  onChangeSwimlane,
  currentFilters,
  onApplySavedView,
  onOpenExcelModal,
  canExcelIo = false,
}: UnifiedViewSwitcherProps) {
  const storageKey = `kztek_saved_views_${projectScopeKey}`;
  const cachedTaskCount = useNormalizedStore((s) => Object.keys(s.tasksById).length);
  const [savedViews, setSavedViews] = React.useState<SavedViewPreset[]>([]);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [presetName, setPresetName] = React.useState("");
  const [lastSwitchMs, setLastSwitchMs] = React.useState<number | null>(null);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setSavedViews(Array.isArray(parsed) ? parsed : []);
    } catch {
      setSavedViews([]);
    }
  }, [storageKey]);

  const handleSelectView = React.useCallback((nextMode: ProjectViewMode) => {
    const t0 = performance.now();
    onChangeView(nextMode);
    requestAnimationFrame(() => setLastSwitchMs(Math.max(1, Math.round(performance.now() - t0))));
  }, [onChangeView]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "1") { e.preventDefault(); handleSelectView("kanban"); }
      else if (e.key === "2") { e.preventDefault(); handleSelectView("grid"); }
      else if (e.key === "3") { e.preventDefault(); handleSelectView("wbs"); }
      else if (e.key === "4") { e.preventDefault(); handleSelectView("gantt"); }
      else if (e.key === "5") { e.preventDefault(); handleSelectView("calendar"); }
      else if (e.key === "6") { e.preventDefault(); handleSelectView("workload"); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSelectView]);

  const persistViews = (next: SavedViewPreset[]) => {
    setSavedViews(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
  };

  const handleSaveCurrent = () => {
    const name = presetName.trim();
    if (!name) return;
    const next: SavedViewPreset = {
      id: `sv-${Date.now()}`,
      name,
      viewMode,
      swimlaneBy,
      filters: { ...currentFilters },
      createdAt: Date.now(),
    };
    persistViews([...savedViews, next]);
    setPresetName("");
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/65 px-3 sm:px-4 py-1.5 shrink-0">
      <div className="flex items-center gap-1.5 flex-wrap">
        <div
          role="tablist"
          aria-label="Chuyển đổi góc nhìn dự án"
          className="inline-flex items-center rounded-xl border border-line bg-surface-2/60 p-0.5 gap-0.5"
        >
          {VIEW_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectView(tab.id)}
                title={`Chuyển sang ${tab.label} (Phím ${tab.shortcut})`}
                className={cn(
                  "inline-flex h-7.5 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all cursor-pointer",
                  active
                    ? "bg-[#D94814] text-white shadow-xs"
                    : "text-muted hover:text-foreground hover:bg-surface"
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
                <kbd
                  className={cn(
                    "hidden md:inline-flex items-center justify-center rounded px-1 py-0.5 text-[9px] font-mono leading-none",
                    active ? "bg-black/20 text-white" : "border border-line bg-surface text-muted"
                  )}
                >
                  {tab.shortcut}
                </kbd>
              </button>
            );
          })}
        </div>

        {viewMode === "kanban" && (
          <Dropdown
            aria-label="Chia làn ngang Swimlanes"
            appendTo={typeof document !== "undefined" ? document.body : undefined}
            value={swimlaneBy}
            options={SWIMLANE_OPTIONS.map((opt) => ({ label: opt.label, value: opt.id }))}
            onChange={(e) => onChangeSwimlane(e.value as SwimlaneGroupBy)}
            valueTemplate={(opt) => (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                <Layers className="h-3.5 w-3.5 text-accent shrink-0" />
                <span className="truncate">{opt?.label ?? "Không chia làn"}</span>
              </span>
            )}
            className="p-inputtext-sm h-8 w-[162px] text-xs bg-surface border border-line rounded-xl"
          />
        )}

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-foreground hover:bg-surface-2 transition-colors cursor-pointer"
            title="Quản lý góc nhìn đã lưu (Saved Views)"
          >
            <Bookmark className="h-3.5 w-3.5 text-accent shrink-0" />
            <span>Saved Views</span>
            <span className="inline-flex items-center justify-center rounded-full bg-surface-2 px-1.5 text-[10px] font-mono tabular-nums text-muted">
              {savedViews.length}
            </span>
          </button>

          {menuOpen && (
            <div className="absolute left-0 top-9 z-40 w-72 rounded-xl border border-line bg-surface p-2.5 shadow-2xl">
              <div className="mb-2 flex items-center gap-1.5">
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleSaveCurrent(); }}
                  placeholder="Tên góc nhìn hiện tại..."
                  className="h-8 flex-1 rounded-lg border border-line bg-surface-2/50 px-2.5 text-xs text-foreground focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveCurrent}
                  disabled={!presetName.trim()}
                  className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-[#D94814] px-2.5 text-xs font-semibold text-white hover:bg-[#B83B0E] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Lưu</span>
                </button>
              </div>
              {savedViews.length === 0 ? (
                <p className="py-3 text-center text-[11px] text-muted">Chưa có góc nhìn nào được lưu.</p>
              ) : (
                <ul className="max-h-48 space-y-1 overflow-y-auto">
                  {savedViews.map((preset) => (
                    <li key={preset.id} className="flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 hover:bg-surface-2">
                      <button
                        type="button"
                        onClick={() => { onApplySavedView(preset); setMenuOpen(false); }}
                        className="flex-1 truncate text-left text-xs font-medium text-foreground cursor-pointer"
                      >
                        {preset.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => persistViews(savedViews.filter((v) => v.id !== preset.id))}
                        aria-label={`Xóa góc nhìn ${preset.name}`}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-muted hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {lastSwitchMs !== null && (
          <span
            className="hidden xl:inline-flex items-center gap-1 rounded-md border border-line bg-surface-2/60 px-2 py-0.5 text-[10px] font-mono tabular-nums text-muted"
            title="Thời gian chuyển góc nhìn ấm từ Normalized Store"
          >
            {cachedTaskCount} cached · {lastSwitchMs}ms
          </span>
        )}
        {canExcelIo && onOpenExcelModal && (
          <button
            type="button"
            onClick={onOpenExcelModal}
            title="Nhập / Xuất Excel & CSV"
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-foreground hover:bg-surface-2 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="hidden sm:inline">Excel / CSV</span>
          </button>
        )}
      </div>
    </div>
  );
}
