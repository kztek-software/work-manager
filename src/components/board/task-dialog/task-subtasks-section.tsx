"use client";

import { CheckSquare, Loader2, Plus, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SubtaskDto } from "@/lib/types";

export function TaskSubtasksSection({
  subtasks,
  newSubtask,
  subtaskFeedback,
  deletingSubtaskId,
  onNewSubtaskChange,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
}: {
  subtasks: SubtaskDto[];
  newSubtask: string;
  subtaskFeedback: string | null;
  deletingSubtaskId: string | null;
  onNewSubtaskChange: (val: string) => void;
  onAddSubtask: (e: React.FormEvent) => void;
  onToggleSubtask: (id: string, done: boolean) => void;
  onDeleteSubtask: (id: string, title: string) => void;
}) {
  const doneCount = subtasks.filter((s) => s.done).length;
  const progress = subtasks.length > 0 ? (doneCount / subtasks.length) * 100 : 0;

  return (
    <div className="space-y-1.5 rounded-xl border border-line bg-surface p-2.5 sm:p-3 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Label className="text-[11.5px] font-bold text-foreground flex items-center gap-1.5">
            <CheckSquare className="h-3.5 w-3.5 text-accent" />
            Danh sách việc con (Checklist)
          </Label>
          <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20">
            Tự động lưu
          </span>
        </div>
        <div className="flex items-center gap-2">
          {subtaskFeedback && (
            <span className="text-[10px] font-bold text-emerald-500 animate-fade-in flex items-center gap-1">
              {subtaskFeedback}
            </span>
          )}
          <span className="text-[11px] font-bold text-muted font-mono">
            {doneCount}/{subtasks.length}
          </span>
        </div>
      </div>

      {subtasks.length > 0 && (
        <div className="h-1 w-full rounded-full bg-surface-2 overflow-hidden border border-line">
          <div
            className={`h-full transition-all duration-300 ${progress === 100 ? "bg-emerald-500" : "bg-accent"}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {subtasks.length > 0 && (
        <div className="max-h-[140px] overflow-y-auto pr-0.5 space-y-0.5">
          {subtasks.map((s) => (
            <div key={s.id} className="flex items-center gap-1 rounded px-1.5 py-0.5 text-xs hover:bg-surface-2/60 transition-colors group">
              <button type="button" onClick={() => onToggleSubtask(s.id, s.done)} className="flex min-w-0 flex-1 items-center gap-2 py-0.5 text-left cursor-pointer">
                {s.done ? (
                  <CheckSquare className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <Square className="h-3.5 w-3.5 shrink-0 text-muted group-hover:text-foreground" />
                )}
                <span className={`min-w-0 flex-1 truncate ${s.done ? "text-muted line-through" : "text-foreground font-medium"}`}>
                  {s.title}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteSubtask(s.id, s.title)}
                disabled={deletingSubtaskId === s.id}
                title="Xóa việc con"
                aria-label={`Xóa việc con ${s.title}`}
                className="shrink-0 p-1 rounded text-muted hover:text-red-500 hover:bg-red-500/10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer disabled:opacity-50"
              >
                {deletingSubtaskId === s.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
              </button>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={onAddSubtask} className="flex gap-1.5 pt-0.5">
        <Input placeholder="Thêm mục việc con mới..." value={newSubtask} onChange={(e) => onNewSubtaskChange(e.target.value)} className="h-8.5 text-xs bg-surface rounded-xl" />
        <Button type="submit" size="sm" variant="secondary" className="h-8.5 text-xs font-semibold px-3 rounded-xl">
          <Plus className="h-3.5 w-3.5 mr-0.5" /> Thêm
        </Button>
      </form>
    </div>
  );
}
