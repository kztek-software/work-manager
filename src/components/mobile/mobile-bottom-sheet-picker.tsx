"use client";

import * as React from "react";
import { Check, Search } from "lucide-react";
import { KzDrawer } from "@/components/ui/kz-drawer";
import { cn } from "@/lib/utils";

export interface MobilePickerOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  badge?: string;
  color?: string;
  icon?: React.ReactNode;
}

export interface MobileBottomSheetPickerProps<T extends string = string> {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  options: MobilePickerOption<T>[];
  value?: T | null;
  onSelect: (value: T) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
}

/**
 * MobileBottomSheetPicker (A2-UI-02):
 * Hộp chọn di động chuẩn vùng ngón cái (Thumb-Zone), mọi tùy chọn có chiều cao >= 48px
 * và căn giữa dọc tuyệt đối (Rule R14.1), không bao giờ bị tràn khung trên 360×800 / 390×844.
 */
export function MobileBottomSheetPicker<T extends string = string>({
  open,
  onClose,
  title,
  subtitle,
  options,
  value,
  onSelect,
  searchable = false,
  searchPlaceholder = "Tìm nhanh...",
  emptyText = "Không có lựa chọn phù hợp",
}: MobileBottomSheetPickerProps<T>) {
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.description && opt.description.toLowerCase().includes(q)) ||
        (opt.badge && opt.badge.toLowerCase().includes(q))
    );
  }, [options, query]);

  return (
    <KzDrawer
      open={open}
      onClose={onClose}
      variant="sheet"
      title={title}
      subtitle={subtitle}
      className="w-screen max-w-none max-h-[80dvh] sm:max-w-md sm:mx-auto rounded-t-2xl safe-bottom"
      bodyClassName="px-3.5 py-3 space-y-2.5 overflow-x-hidden"
    >
      {searchable && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full min-h-[44px] h-11 rounded-xl border border-line bg-surface-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="py-8 text-center text-xs text-muted">{emptyText}</div>
      ) : (
        <div className="space-y-1.5" role="listbox" aria-label={title}>
          {filtered.map((opt) => {
            const isSelected = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onSelect(opt.value);
                  onClose();
                }}
                className={cn(
                  "w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left inline-flex items-center justify-between gap-3 transition-colors active:scale-[0.99] cursor-pointer",
                  isSelected
                    ? "border-accent bg-accent/10 text-foreground"
                    : "border-line bg-surface hover:bg-surface-2 text-foreground"
                )}
              >
                <div className="min-w-0 flex-1 inline-flex items-center gap-2.5">
                  {opt.icon && (
                    <span className="inline-flex shrink-0 items-center justify-center">
                      {opt.icon}
                    </span>
                  )}
                  {!opt.icon && opt.color && (
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: opt.color }}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{opt.label}</div>
                    {opt.description && (
                      <div className="text-xs text-muted truncate">{opt.description}</div>
                    )}
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 shrink-0">
                  {opt.badge && (
                    <span className="inline-flex items-center rounded-md border border-line bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-muted">
                      {opt.badge}
                    </span>
                  )}
                  {isSelected && (
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </KzDrawer>
  );
}
