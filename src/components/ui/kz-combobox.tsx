"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface KzComboboxOption {
  value: string;
  label: string;
  description?: string;
  keywords?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface KzComboboxProps {
  options: KzComboboxOption[];
  value: string | null | undefined;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  clearable?: boolean;
  searchable?: boolean;
  className?: string;
  triggerClassName?: string;
  ariaLabel?: string;
}

export function KzCombobox({
  options,
  value,
  onChange,
  placeholder = "Chọn giá trị...",
  searchPlaceholder = "Tìm kiếm...",
  emptyText = "Không tìm thấy kết quả",
  disabled = false,
  clearable = false,
  searchable = true,
  className,
  triggerClassName,
  ariaLabel,
}: KzComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [coords, setCoords] = React.useState({ top: 0, left: 0, width: 220 });
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const selected = React.useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const hay = `${opt.label} ${opt.description ?? ""} ${opt.keywords ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query]);

  const updateCoords = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const panelHeight = 280;
    const top = spaceBelow < panelHeight && rect.top > panelHeight
      ? Math.max(8, rect.top - panelHeight - 4)
      : rect.bottom + 4;
    setCoords({
      top,
      left: Math.min(rect.left, Math.max(8, window.innerWidth - Math.max(rect.width, 220) - 8)),
      width: Math.max(rect.width, 220),
    });
  }, []);

  React.useEffect(() => {
    if (!open) return;
    updateCoords();
    setActiveIndex(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 10);
    const onScrollOrResize = () => updateCoords();
    const onOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        panelRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    document.addEventListener("mousedown", onOutsideClick);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
      document.removeEventListener("mousedown", onOutsideClick);
    };
  }, [open, updateCoords]);

  const selectOption = (opt: KzComboboxOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
    setQuery("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(filtered.length - 1, prev + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = filtered[activeIndex];
      if (item) selectOption(item);
    }
  };

  return (
    <div className={cn("relative inline-flex w-full", className)}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={cn(
          "inline-flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] transition-colors hover:border-[#D94814]/60 focus:outline-none focus:ring-2 focus:ring-[#D94814]/25 disabled:cursor-not-allowed disabled:opacity-50",
          triggerClassName
        )}
      >
        <span className="inline-flex min-w-0 flex-1 items-center gap-2 truncate">
          {selected?.icon && (
            <span className="inline-flex shrink-0 items-center justify-center">
              {selected.icon}
            </span>
          )}
          <span className={cn("truncate", !selected && "text-[var(--text-muted)]")}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1">
          {clearable && selected && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="inline-flex h-4 w-4 items-center justify-center rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)]"
            >
              <X className="h-3 w-3" />
            </span>
          )}
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 text-[var(--text-muted)] transition-transform",
              open && "rotate-180"
            )}
          />
        </span>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panelRef}
            role="listbox"
            style={{ top: coords.top, left: coords.left, width: coords.width }}
            onKeyDown={handleKeyDown}
            className="fixed z-[70] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
          >
            {searchable && (
              <div className="flex items-center gap-2 border-b border-[var(--border)] px-2.5 py-2">
                <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  placeholder={searchPlaceholder}
                  className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                />
              </div>
            )}
            <div className="max-h-60 overflow-y-auto p-1">
              {filtered.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-[var(--text-muted)]">
                  {emptyText}
                </div>
              ) : (
                filtered.map((opt, idx) => {
                  const isSelected = opt.value === value;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={opt.disabled}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectOption(opt)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                        isActive && "bg-[var(--bg-hover)]",
                        isSelected && "font-semibold text-[#D94814]",
                        opt.disabled && "cursor-not-allowed opacity-45"
                      )}
                    >
                      <span className="inline-flex min-w-0 flex-1 items-center gap-2">
                        {opt.icon && (
                          <span className="inline-flex shrink-0 items-center justify-center">
                            {opt.icon}
                          </span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{opt.label}</span>
                          {opt.description && (
                            <span className="block truncate text-[11px] font-normal text-[var(--text-muted)]">
                              {opt.description}
                            </span>
                          )}
                        </span>
                      </span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[#D94814]" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
