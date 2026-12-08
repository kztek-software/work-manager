"use client";

import { FolderKanban, X } from "lucide-react";
import type { MultiBoardData } from "@/lib/types";

export function BoardProjectChooser({
  open,
  projects,
  onSelect,
  onClose,
}: {
  open: boolean;
  projects: MultiBoardData["projects"];
  onSelect: (projectId: string) => void;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm rounded-2xl border border-line bg-surface p-3 shadow-2xl animate-fade-in-up space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
            <FolderKanban className="h-4 w-4 text-accent" />
            Tạo task trong dự án
          </h3>
          <button
            onClick={onClose}
            className="h-7 w-7 rounded-lg flex items-center justify-center text-muted hover:bg-surface-2 hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-1 max-h-72 overflow-y-auto">
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelect(p.id)}
              className="flex w-full items-center gap-2.5 rounded-xl border border-transparent px-2.5 py-2 text-left hover:bg-surface-2 hover:border-line transition-colors cursor-pointer group"
            >
              <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-mono font-bold bg-surface-3 border border-line-strong text-muted-light">
                {p.key}
              </span>
              <span className="truncate text-xs font-semibold text-foreground group-hover:text-accent transition-colors">
                {p.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
