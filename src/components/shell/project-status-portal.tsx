"use client";

import type { RefObject } from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { PROJECT_STATUSES } from "@/lib/constants";

export function ProjectStatusPortal({
  open,
  pos,
  projectKey,
  currentStatus,
  updating,
  pickerRef,
  onSelect,
}: {
  open: boolean;
  pos: { top: number; left: number; width: number } | null;
  projectKey: string;
  currentStatus: string;
  updating: boolean;
  pickerRef: RefObject<HTMLDivElement | null>;
  onSelect: (statusId: string) => void;
}) {
  if (!open || !pos || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={pickerRef}
      style={{ position: "fixed", top: `${pos.top}px`, left: `${pos.left}px`, width: `${pos.width}px`, zIndex: 99999 }}
      className="rounded-2xl border border-line bg-surface p-2 shadow-2xl ring-1 ring-line animate-fade-in-up"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted border-b border-line/50 pb-1.5 mb-1 flex items-center justify-between">
        <span>Đổi trạng thái dự án</span>
        <span className="text-[9px] font-mono text-muted/70">{projectKey}</span>
      </div>
      <div className="space-y-0.5">
        {PROJECT_STATUSES.map((st) => {
          const isCurrent = st.id === currentStatus;
          return (
            <button
              key={st.id}
              type="button"
              disabled={updating}
              onClick={() => onSelect(st.id)}
              className={cn(
                "w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer",
                isCurrent ? "bg-accent/15 text-accent font-bold" : "text-foreground hover:bg-surface-2"
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: st.color }} />
                <span className="truncate">{st.label}</span>
              </div>
              {isCurrent && <Check className="h-3.5 w-3.5 text-accent shrink-0 stroke-[3]" />}
            </button>
          );
        })}
      </div>
    </div>,
    document.body
  );
}
