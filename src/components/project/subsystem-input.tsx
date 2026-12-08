"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Layers, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";

function normalizeVi(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export function SubsystemInput({
  value,
  onChange,
  suggestions: externalSuggestions,
  placeholder = "Nhập hoặc chọn phân hệ (có thể bỏ trống)",
  className = "text-xs h-9 bg-surface-2",
}: {
  value: string;
  onChange: (next: string) => void;
  suggestions?: string[];
  placeholder?: string;
  className?: string;
}) {
  const [fetchedSuggestions, setFetchedSuggestions] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (externalSuggestions !== undefined) return;
    let cancelled = false;
    fetch("/api/projects")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.projects) return;
        const set = new Set<string>();
        for (const p of data.projects as Array<{ subsystem?: string | null }>) {
          if (p.subsystem && p.subsystem.trim()) set.add(p.subsystem.trim());
        }
        setFetchedSuggestions(Array.from(set).sort((a, b) => a.localeCompare(b, "vi")));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [externalSuggestions]);

  useEffect(() => {
    const onDocMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, []);

  const allSuggestions = externalSuggestions ?? fetchedSuggestions;

  const filtered = useMemo(() => {
    const q = normalizeVi(value);
    if (!q) return allSuggestions;
    return allSuggestions.filter((item) => normalizeVi(item).includes(q));
  }, [allSuggestions, value]);

  const exactMatch = useMemo(() => {
    const q = normalizeVi(value);
    if (!q) return true;
    return allSuggestions.some((item) => normalizeVi(item) === q);
  }, [allSuggestions, value]);

  const showDropdown = open && (filtered.length > 0 || (value.trim().length > 0 && !exactMatch));

  return (
    <div ref={containerRef} className="relative">
      <Input
        value={value}
        onFocus={() => {
          setOpen(true);
          setHighlightIdx(-1);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setHighlightIdx(-1);
        }}
        onKeyDown={(e) => {
          if (!showDropdown) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setHighlightIdx((i) => Math.min(filtered.length - 1, i + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlightIdx((i) => Math.max(-1, i - 1));
          } else if (e.key === "Enter" && highlightIdx >= 0 && filtered[highlightIdx]) {
            e.preventDefault();
            onChange(filtered[highlightIdx]);
            setOpen(false);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        placeholder={placeholder}
        className={className}
        maxLength={100}
        autoComplete="off"
      />

      {showDropdown && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 rounded-xl border border-line bg-surface shadow-xl overflow-hidden max-h-48 overflow-y-auto p-1">
          {filtered.length > 0 && (
            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
              Phân hệ đang có ({filtered.length})
            </div>
          )}
          {filtered.map((item, idx) => (
            <button
              key={item}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(item);
                setOpen(false);
              }}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                idx === highlightIdx
                  ? "bg-accent/15 text-accent font-semibold"
                  : "text-foreground hover:bg-surface-2"
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-accent shrink-0" />
              <span className="truncate">{item}</span>
            </button>
          ))}
          {value.trim().length > 0 && !exactMatch && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(value.trim());
                setOpen(false);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs text-accent hover:bg-accent/10 transition-colors cursor-pointer border-t border-line/60 mt-0.5 pt-1.5"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                Tạo phân hệ mới: <strong>&ldquo;{value.trim()}&rdquo;</strong>
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
