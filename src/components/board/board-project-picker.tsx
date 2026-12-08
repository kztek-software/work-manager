"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronsUpDown, FolderKanban, Layers, Minus } from "lucide-react";
import { SearchInput } from "@/components/ui/search-input";
import { projectStatusMeta } from "@/lib/constants";
import { cn } from "@/lib/utils";

export type BoardProjectOption = {
  id: string;
  name: string;
  key: string;
  status?: string;
  subsystem?: string | null;
};

// "ALL" = mọi dự án user là thành viên (kể cả dự án được thêm sau này); mảng = chọn tường minh
export type BoardProjectSelection = string[] | "ALL";
type PickerGroupMode = "NONE" | "SUBSYSTEM" | "STATUS";

/**
 * Bộ chọn dự án ở header Board Công Việc:
 * - Bấm vào tên dự án => chỉ xem dự án đó (chuyển nhanh)
 * - Bấm ô tick => thêm/bớt dự án (xem nhiều dự án cùng lúc)
 * - Nhóm theo Phân hệ / Trạng thái + checkbox chọn nhanh cả nhóm
 * - "Tất cả dự án" => xem toàn bộ dự án user là thành viên. ADMIN vẫn thấy mọi dự án
 *   trong danh sách nhưng dự án không tham gia phải tick tường minh.
 */
export function BoardProjectPicker({
  projects,
  memberProjectIds,
  selection,
  onChange,
}: {
  projects: BoardProjectOption[];
  memberProjectIds: string[];
  selection: BoardProjectSelection;
  onChange: (next: BoardProjectSelection) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [groupMode, setGroupMode] = useState<PickerGroupMode>("NONE");
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelPos, setPanelPos] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (!open) return;
    function updatePosition() {
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;
      const panelWidth = Math.min(360, window.innerWidth - 24);
      const left = Math.max(12, Math.min(rect.left, window.innerWidth - panelWidth - 12));
      setPanelPos({ top: rect.bottom + 6, left });
    }
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const isAll = selection === "ALL";
  const selectedIds = isAll ? memberProjectIds : selection;
  const selectedSet = new Set(selectedIds);
  const selectedProjects = projects.filter((p) => selectedSet.has(p.id));

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.key.toLowerCase().includes(q) ||
        (p.subsystem ?? "").toLowerCase().includes(q)
    );
  }, [projects, q]);

  const groupedList = useMemo(() => {
    if (groupMode === "NONE") return null;
    const map = new Map<string, { key: string; label: string; color?: string; items: BoardProjectOption[] }>();
    for (const p of filtered) {
      if (groupMode === "SUBSYSTEM") {
        const sub = p.subsystem?.trim() || "";
        const gKey = sub || "__UNGROUPED__";
        const gLabel = sub || "Chưa gán phân hệ";
        if (!map.has(gKey)) map.set(gKey, { key: gKey, label: gLabel, items: [] });
        map.get(gKey)!.items.push(p);
      } else {
        const st = p.status || "PLANNING";
        const meta = projectStatusMeta(st);
        if (!map.has(st)) map.set(st, { key: st, label: meta.label, color: meta.color, items: [] });
        map.get(st)!.items.push(p);
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.key === "__UNGROUPED__") return 1;
      if (b.key === "__UNGROUPED__") return -1;
      return a.label.localeCompare(b.label, "vi");
    });
  }, [filtered, groupMode]);

  function toggleProject(id: string) {
    const next = selectedSet.has(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id];
    if (next.length === 0) return;
    onChange(next);
  }

  function toggleGroup(items: BoardProjectOption[]) {
    const itemIds = items.map((p) => p.id);
    const allInGroupSelected = itemIds.every((id) => selectedSet.has(id));
    if (allInGroupSelected) {
      const next = selectedIds.filter((id) => !itemIds.includes(id));
      if (next.length === 0) return;
      onChange(next);
    } else {
      const merged = Array.from(new Set([...selectedIds, ...itemIds]));
      onChange(merged);
    }
  }

  function selectOnly(id: string) {
    onChange([id]);
    setOpen(false);
  }

  const triggerLabel = isAll
    ? `Tất cả dự án (${memberProjectIds.length})`
    : selectedProjects.length === 1
    ? selectedProjects[0].name
    : `${selectedProjects.length} dự án`;

  const renderProjectRow = (p: BoardProjectOption) => {
    const checked = selectedSet.has(p.id);
    return (
      <div
        key={p.id}
        className={cn(
          "group/item flex items-center gap-2 rounded-xl px-1.5 py-1 transition-colors",
          checked ? "bg-surface-2/70" : "hover:bg-surface-2/90"
        )}
      >
        <button
          type="button"
          onClick={() => toggleProject(p.id)}
          className={cn(
            "h-[18px] w-[18px] shrink-0 rounded-md border flex items-center justify-center transition-colors cursor-pointer",
            checked ? "bg-accent border-accent text-white" : "border-line-strong bg-surface text-transparent"
          )}
          title={checked ? "Bỏ dự án khỏi Board" : "Thêm dự án vào Board"}
        >
          <Check className="h-3 w-3 stroke-[3]" />
        </button>
        <button
          type="button"
          onClick={() => selectOnly(p.id)}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left cursor-pointer py-0.5"
          title="Chỉ xem dự án này"
        >
          <span className="shrink-0 font-mono text-[10px] font-bold text-muted-light">{p.key}</span>
          <span className="truncate text-xs font-semibold text-foreground group-hover/item:text-accent transition-colors">
            {p.name}
          </span>
          {groupMode !== "SUBSYSTEM" && p.subsystem && (
            <span className="ml-auto shrink-0 rounded px-1.5 py-0.2 text-[9px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              {p.subsystem}
            </span>
          )}
        </button>
      </div>
    );
  };

  return (
    <div className="relative shrink-0" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex items-center gap-1.5 rounded-xl border px-2 sm:px-2.5 h-8 sm:h-8.5 text-xs font-bold transition-all cursor-pointer min-w-0 max-w-[140px] sm:max-w-[280px]",
          open
            ? "bg-surface-3 border-accent ring-2 ring-accent/30 text-foreground"
            : "bg-surface border-line hover:border-line-strong hover:bg-surface-2 text-foreground"
        )}
        title={
          isAll
            ? `Tất cả dự án (${memberProjectIds.length}) — Bấm để chọn dự án`
            : selectedProjects.length === 1
            ? `[${selectedProjects[0].key}] ${selectedProjects[0].name} — Bấm để đổi dự án`
            : `Đang chọn ${selectedProjects.length} dự án: ${selectedProjects.map((p) => `[${p.key}] ${p.name}`).join(", ")}`
        }
      >
        {isAll || selectedProjects.length > 1 ? (
          <Layers className="h-3.5 w-3.5 shrink-0 text-accent" />
        ) : (
          <FolderKanban className="h-3.5 w-3.5 shrink-0 text-accent" />
        )}
        {!isAll && selectedProjects.length === 1 && (
          <span className="shrink-0 font-mono text-[10px] text-accent">{selectedProjects[0].key}</span>
        )}
        <span className="truncate" title={selectedProjects.length === 1 ? selectedProjects[0].name : triggerLabel}>
          {triggerLabel}
        </span>
        <ChevronsUpDown className={cn("h-3.5 w-3.5 shrink-0 text-muted", open && "text-accent")} />
      </button>

      {open && panelPos && createPortal(
        <div
          ref={panelRef}
          style={{ top: panelPos.top, left: panelPos.left }}
          className="fixed z-[100] w-80 sm:w-[360px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-line bg-surface p-2.5 shadow-2xl animate-fade-in-up ring-1 ring-line"
        >
          <div className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted flex items-center justify-between border-b border-line/50 pb-2">
            <span>Dự án trên Board</span>
            <span className="rounded bg-surface-2 px-1.5 py-0.2 text-[9px] font-mono text-muted-light">
              {selectedProjects.length}/{projects.length}
            </span>
          </div>

          {/* Ô tìm kiếm luôn hiển thị */}
          <div className="mt-2 px-0.5">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Tìm tên, mã key, phân hệ..."
              size="sm"
              autoFocus
            />
          </div>

          {/* Nhóm theo phân hệ / trạng thái */}
          <div className="mt-2 flex items-center gap-1 rounded-xl border border-line bg-surface-2 p-0.5 text-[10.5px]">
            {(
              [
                { id: "NONE", label: "Mặc định" },
                { id: "SUBSYSTEM", label: "Theo phân hệ" },
                { id: "STATUS", label: "Theo trạng thái" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setGroupMode(opt.id)}
                className={cn(
                  "flex-1 h-6.5 rounded-lg font-bold transition-all cursor-pointer",
                  groupMode === opt.id
                    ? "bg-accent text-white shadow-xs"
                    : "text-muted hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Tất cả dự án */}
          <button
            type="button"
            onClick={() => {
              onChange("ALL");
              setOpen(false);
            }}
            className={cn(
              "mt-1.5 flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer border",
              isAll
                ? "bg-accent/15 border-accent/40 text-accent"
                : "border-transparent text-foreground hover:bg-surface-2/90 hover:text-accent"
            )}
          >
            <span className="flex items-center gap-2">
              <Layers className="h-3.5 w-3.5" />
              Tất cả dự án của tôi ({memberProjectIds.length})
            </span>
            {isAll && <Check className="h-3.5 w-3.5 stroke-[3]" />}
          </button>

          {/* Danh sách dự án (phẳng hoặc theo nhóm có checkbox nhóm) */}
          <div className="space-y-1 max-h-64 overflow-y-auto py-1 pr-0.5 border-t border-line/50 mt-1.5">
            {groupedList ? (
              groupedList.map((group) => {
                const selectedInGroup = group.items.filter((p) => selectedSet.has(p.id)).length;
                const allChecked = selectedInGroup === group.items.length && group.items.length > 0;
                const someChecked = selectedInGroup > 0 && !allChecked;
                return (
                  <div key={group.key} className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.items)}
                      className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-muted hover:bg-surface-2 hover:text-foreground transition-colors cursor-pointer"
                      title={allChecked ? "Bỏ chọn cả nhóm" : "Chọn tất cả dự án trong nhóm"}
                    >
                      <span
                        className={cn(
                          "h-4 w-4 shrink-0 rounded border flex items-center justify-center transition-colors",
                          allChecked || someChecked
                            ? "bg-accent border-accent text-white"
                            : "border-line-strong bg-surface text-transparent"
                        )}
                      >
                        {allChecked ? (
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        ) : someChecked ? (
                          <Minus className="h-2.5 w-2.5 stroke-[3]" />
                        ) : null}
                      </span>
                      {group.color && (
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: group.color }}
                        />
                      )}
                      <span className="truncate">{group.label}</span>
                      <span className="ml-auto font-mono text-[9.5px] text-muted">
                        {selectedInGroup}/{group.items.length}
                      </span>
                    </button>
                    <div className="pl-3 space-y-0.5">
                      {group.items.map(renderProjectRow)}
                    </div>
                  </div>
                );
              })
            ) : (
              filtered.map(renderProjectRow)
            )}

            {filtered.length === 0 && (
              <div className="p-3 text-center text-xs text-muted">Không tìm thấy dự án phù hợp</div>
            )}
          </div>

          <div className="border-t border-line/60 pt-1.5 mt-1 px-2 text-[10px] text-muted">
            Bấm tên để chỉ xem 1 dự án, bấm ô tick để chọn nhiều dự án hoặc cả nhóm.
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
