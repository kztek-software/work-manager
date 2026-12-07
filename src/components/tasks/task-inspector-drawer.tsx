"use client";

import * as React from "react";
import { AlertOctagon, ArrowDown, ArrowUp, CheckCircle2, Maximize2 } from "lucide-react";
import type { BoardProjectDto, MemberDto, TaskDto } from "@/lib/types";
import { normalizedStore } from "@/lib/store/normalized-store";
import { KzDrawer } from "@/components/ui/kz-drawer";
import { KzBadge } from "@/components/ui/kz-badge";
import { useKzToast } from "@/components/ui/kz-toast";
import { isTaskBlocked } from "@/components/views/wbs-tree-utils";
import { TaskInspectorFields } from "./task-inspector-fields";

export interface TaskInspectorDrawerProps {
  open: boolean;
  task: TaskDto | null;
  orderedTaskIds: string[];
  project: BoardProjectDto | null;
  members: MemberDto[];
  canEdit: boolean;
  onSelectTaskId: (taskId: string | null) => void;
  onExpandFullDialog: (taskId: string) => void;
  onChanged: () => void;
}

export function TaskInspectorDrawer({
  open,
  task,
  orderedTaskIds,
  project,
  members,
  canEdit,
  onSelectTaskId,
  onExpandFullDialog,
  onChanged,
}: TaskInspectorDrawerProps) {
  const { pushToast } = useKzToast();
  const [draftDescription, setDraftDescription] = React.useState("");
  const [draftComment, setDraftComment] = React.useState("");
  const [savingField, setSavingField] = React.useState<string | null>(null);
  const [draftWarning, setDraftWarning] = React.useState<string | null>(null);

  const hasUnsavedDraft = Boolean(
    task && (draftDescription !== (task.description ?? "") || draftComment.trim().length > 0)
  );

  React.useEffect(() => {
    setDraftDescription(task?.description ?? "");
    setDraftComment("");
    setDraftWarning(null);
  }, [task?.id, task?.description]);

  const currentIdx = task ? orderedTaskIds.indexOf(task.id) : -1;

  const trySwitchOrClose = React.useCallback(
    (nextTaskId: string | null) => {
      if (hasUnsavedDraft && !draftWarning) {
        setDraftWarning("Bạn đang có nội dung nháp chưa lưu ở Mô tả/Bình luận. Bấm lần nữa để bỏ nháp.");
        return;
      }
      setDraftWarning(null);
      onSelectTaskId(nextTaskId);
    },
    [hasUnsavedDraft, draftWarning, onSelectTaskId]
  );

  const navigateRelative = React.useCallback(
    (delta: number) => {
      if (currentIdx < 0 || orderedTaskIds.length === 0) return;
      const nextIdx = currentIdx + delta;
      if (nextIdx >= 0 && nextIdx < orderedTaskIds.length) {
        trySwitchOrClose(orderedTaskIds[nextIdx]);
      }
    },
    [currentIdx, orderedTaskIds, trySwitchOrClose]
  );

  React.useEffect(() => {
    if (!open || !task) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key === "Enter") {
        e.preventDefault();
        onExpandFullDialog(task.id);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target as HTMLElement | null)?.isContentEditable) {
        return;
      }
      if (e.key === "j" || e.key === "J") { e.preventDefault(); navigateRelative(1); }
      else if (e.key === "k" || e.key === "K") { e.preventDefault(); navigateRelative(-1); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, task, navigateRelative, onExpandFullDialog]);

  const autoSaveField = async (field: string, patch: Record<string, unknown>) => {
    if (!task || !canEdit) return;
    setSavingField(field);
    const tx = normalizedStore.optimisticUpdateTasks(
      [{ taskId: task.id, patch: patch as Partial<TaskDto> }],
      `Cập nhật ${field}`
    );
    try {
      const res = await fetch(`/api/projects/${task.projectId}/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        tx.rollback();
        pushToast({ title: "Lưu thất bại", variant: "error" });
        return;
      }
      const updated = await res.json();
      if (updated?.id) tx.commit([updated]);
      onChanged();
    } catch {
      tx.rollback();
      pushToast({ title: "Lỗi kết nối khi tự động lưu", variant: "error" });
    } finally {
      setSavingField(null);
    }
  };

  const handleSaveDescription = async () => {
    if (!task || !canEdit) return;
    await autoSaveField("description", { description: draftDescription });
    setDraftWarning(null);
    pushToast({ title: "Đã lưu mô tả công việc", variant: "success" });
  };

  const handleSendComment = async () => {
    if (!task || !draftComment.trim()) return;
    setSavingField("comment");
    try {
      const res = await fetch(`/api/projects/${task.projectId}/tasks/${task.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ body: draftComment.trim() }),
      });
      if (res.ok) {
        setDraftComment("");
        setDraftWarning(null);
        pushToast({ title: "Đã gửi bình luận", variant: "success" });
        onChanged();
      } else {
        pushToast({ title: "Không thể gửi bình luận", variant: "error" });
      }
    } finally {
      setSavingField(null);
    }
  };

  const code = task && project ? `${project.key}-${task.number}` : task ? `#${task.number}` : "";
  const blocked = task ? isTaskBlocked(task) : false;

  return (
    <KzDrawer
      open={open && Boolean(task)}
      onClose={() => trySwitchOrClose(null)}
      width={560}
      minWidth={460}
      maxWidth={780}
      resizable
      title={
        task ? (
          <span className="inline-flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs font-bold text-accent">{code}</span>
            {blocked && (
              <KzBadge variant="blocked" size="xs" className="bg-[#E11D48]" icon={<AlertOctagon className="h-2.5 w-2.5" />}>
                Blocked
              </KzBadge>
            )}
            {savingField && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-500">
                <CheckCircle2 className="h-3 w-3" /> Đang lưu...
              </span>
            )}
          </span>
        ) : undefined
      }
      subtitle={task?.title}
      headerActions={
        task ? (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              disabled={currentIdx <= 0}
              onClick={() => navigateRelative(-1)}
              title="Công việc trước (K)"
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-line px-1.5 text-[11px] text-muted hover:text-foreground disabled:opacity-35 cursor-pointer"
            >
              <ArrowUp className="h-3 w-3" />
              <kbd className="font-mono text-[9px]">K</kbd>
            </button>
            <button
              type="button"
              disabled={currentIdx < 0 || currentIdx >= orderedTaskIds.length - 1}
              onClick={() => navigateRelative(1)}
              title="Công việc tiếp theo (J)"
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-line px-1.5 text-[11px] text-muted hover:text-foreground disabled:opacity-35 cursor-pointer"
            >
              <ArrowDown className="h-3 w-3" />
              <kbd className="font-mono text-[9px]">J</kbd>
            </button>
            <button
              type="button"
              onClick={() => onExpandFullDialog(task.id)}
              title="Phóng toàn trang chi tiết (Alt+Enter)"
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-line px-2 text-[11px] font-medium text-foreground hover:bg-surface-2 cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
              <kbd className="hidden sm:inline font-mono text-[9px] text-muted">Alt+Enter</kbd>
            </button>
          </div>
        ) : undefined
      }
    >
      {task && (
        <TaskInspectorFields
          task={task}
          members={members}
          canEdit={canEdit}
          draftDescription={draftDescription}
          draftComment={draftComment}
          draftWarning={draftWarning}
          savingField={savingField}
          onChangeDescription={(v) => { setDraftDescription(v); setDraftWarning(null); }}
          onChangeComment={(v) => { setDraftComment(v); setDraftWarning(null); }}
          onAutoSaveField={(f, p) => void autoSaveField(f, p)}
          onSaveDescription={() => void handleSaveDescription()}
          onSendComment={() => void handleSendComment()}
        />
      )}
    </KzDrawer>
  );
}
