"use client";

import React, { useEffect } from "react";
import { Keyboard, X, Sparkles } from "lucide-react";
import { SYSTEM_HOTKEY_GROUPS } from "@/lib/wave3-ui-logic";

interface HotkeyCheatsheetModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Bảng tra cứu toàn bộ phím tắt hệ thống A1..A5 — kích hoạt bằng phím `?`.
 */
export function HotkeyCheatsheetModal({ isOpen, onClose }: HotkeyCheatsheetModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bảng tra cứu phím tắt toàn hệ thống"
      data-testid="hotkey-cheatsheet-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border border-line bg-surface shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2/60 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 text-accent border border-accent/30">
              <Keyboard className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-foreground">
                Bảng Tra Cứu Phím Tắt Toàn Hệ Thống (A1–A5)
              </h2>
              <p className="text-[11px] text-muted">
                Nhấn <kbd className="font-mono font-bold">?</kbd> bất kỳ lúc nào để mở •{" "}
                <kbd className="font-mono font-bold">Esc</kbd> để đóng
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng phím tắt"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-muted hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5">
          {SYSTEM_HOTKEY_GROUPS.map((group) => (
            <div key={group.title} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{group.title}</span>
                </h3>
                <span className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-[10px] font-semibold text-muted">
                  {group.surface}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {group.shortcuts.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2/50 px-3 py-2"
                  >
                    <span className="text-xs font-medium text-foreground">{item.desc}</span>
                    <div className="inline-flex items-center gap-1 shrink-0">
                      {item.keys.map((k, kIdx) => (
                        <React.Fragment key={kIdx}>
                          <kbd className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] font-bold text-foreground">
                            {k}
                          </kbd>
                          {kIdx < item.keys.length - 1 && k !== ".." && item.keys[kIdx + 1] !== ".." && (
                            <span className="text-[10px] text-muted">+</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
