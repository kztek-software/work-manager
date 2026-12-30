"use client";

import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/utils";
import { format, formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import Link from "next/link";
import {
  Trash2,
  Copy,
  CheckSquare,
  Square,
  History,
  MessageSquare,
  AlertTriangle,
  Layers,
  Plus,
  Loader2,
  Check,
  LifeBuoy,
  ExternalLink,
  Link2,
  MoreHorizontal,
  UserPlus,
  ChevronRight,
  Pencil,
  FileText,
  X,
  User,
  Phone,
  Tag,
  Settings2,
} from "lucide-react";
import { STATUSES, PRIORITIES, TASK_TYPES } from "@/lib/constants";
import { isTaskOverdue } from "./list-view/list-model";
import { TaskAttachmentGallery } from "./task-attachment-gallery";
import { MentionCommentInput, RenderCommentContent } from "./mention-comment-input";
import { RichMarkdown } from "@/components/ui/rich-markdown";
import { WysiwygEditor } from "@/components/ui/wysiwyg-editor";
import type {
  TaskDto,
  MemberDto,
  LabelDto,
  SprintDto,
  CommentDto,
  ActivityDto,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, initials } from "@/components/ui/avatar";
import { AssigneeQuickSelect } from "./assignee-quick-select";
import { PriorityIcon } from "./priority-icon";
import { LabelManagerDialog } from "./label-manager-dialog";
import { TypeIcon } from "./type-icon";
import { TaskDevPanel } from "./task-dev-panel";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { isTicketTask } from "@/lib/ticket-status";

export function TaskDialog({
  projectId,
  projectName,
  projectKey,
  taskId,
  tasks,
  members,
  labels,
  sprints,
  onClose,
  onChanged,
}: {
  projectId: string;
  projectName?: string;
  /** Mã dự án (vd RPC) để ghép mã task RPC-66; thiếu thì hiển thị #66 */
  projectKey?: string;
  taskId: string;
  tasks: TaskDto[];
  members: MemberDto[];
  labels: LabelDto[];
  sprints: SprintDto[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const task = tasks.find((t) => t.id === taskId);
  const [comments, setComments] = useState<CommentDto[]>([]);
  const [activity, setActivity] = useState<ActivityDto[]>([]);
  const [newSubtask, setNewSubtask] = useState("");
  const [subtaskFeedback, setSubtaskFeedback] = useState<string | null>(null);
  const [subtaskToDelete, setSubtaskToDelete] = useState<{ id: string; title: string; done: boolean } | null>(null);
  const [deletingSubtask, setDeletingSubtask] = useState(false);
  const [deleteSubtaskError, setDeleteSubtaskError] = useState<string | null>(null);
  const [deleteTaskOpen, setDeleteTaskOpen] = useState(false);
  const [deletingTask, setDeletingTask] = useState(false);
  const [deleteTaskError, setDeleteTaskError] = useState<string | null>(null);
  const [tab, setTab] = useState<"comments" | "activity">("comments");
  const [saving, setSaving] = useState(false);

  // Local Form State for explicit Save
  const [title, setTitle] = useState(task?.title ?? "");
  const [descriptionValue, setDescriptionValue] = useState(task?.description ?? "");
  const [status, setStatus] = useState(task?.status ?? "TODO");
  const [priority, setPriority] = useState(task?.priority ?? "MEDIUM");
  const [assigneeId, setAssigneeId] = useState<string | null>(task?.assigneeId ?? null);
  const [type, setType] = useState(task?.type ?? "TASK");
  const [dueDate, setDueDate] = useState<string | null>(
    task?.dueDate ? task.dueDate.slice(0, 10) : null
  );
  const [storyPoints, setStoryPoints] = useState<string | number>(
    task?.storyPoints !== null && task?.storyPoints !== undefined ? String(task.storyPoints) : ""
  );
  const [sprintId, setSprintId] = useState<string | null>(task?.sprintId ?? null);
  const [contactName, setContactName] = useState<string>(task?.contactName ?? "");
  const [contactPhone, setContactPhone] = useState<string>(task?.contactPhone ?? "");
  const [labelIds, setLabelIds] = useState<string[]>(
    task?.labels ? task.labels.map((tl) => tl.label.id) : []
  );
  const [labelManagerOpen, setLabelManagerOpen] = useState(false);

  const [currentUser, setCurrentUser] = useState<{ id: string; name: string } | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const subtaskInput = useRef<HTMLInputElement>(null);
  const codeTimer = useRef<number | undefined>(undefined);
  const linkTimer = useRef<number | undefined>(undefined);
  const [codeError, setCodeError] = useState("");
  useEffect(() => () => {
    window.clearTimeout(codeTimer.current);
    window.clearTimeout(linkTimer.current);
  }, []);
  const [codeCopied, setCodeCopied] = useState(false);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [savingDescription, setSavingDescription] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Sync state whenever task prop updates or dialog opens with a task.
  // Chỉ ghi đè form khi đổi sang task khác (task.id !== prevTask.id) để không
  // làm mất nội dung đang chỉnh sửa dở khi subtask/comment re-fetch.
  const [prevTask, setPrevTask] = useState(task);
  if (task !== prevTask) {
    const isDifferentTask = !prevTask || task?.id !== prevTask.id;
    setPrevTask(task);
    if (task && isDifferentTask) {
      setTitle(task.title);
      setDescriptionValue(task.description ?? "");
      setStatus(task.status);
      setPriority(task.priority);
      setAssigneeId(task.assigneeId ?? null);
      setType(task.type);
      setDueDate(task.dueDate ? task.dueDate.slice(0, 10) : null);
      setStoryPoints(
        task.storyPoints !== null && task.storyPoints !== undefined ? String(task.storyPoints) : ""
      );
      setSprintId(task.sprintId ?? null);
      setContactName(task.contactName ?? "");
      setContactPhone(task.contactPhone ?? "");
      setLabelIds(task.labels ? task.labels.map((tl) => tl.label.id) : []);
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/projects/${projectId}/tasks/${taskId}/comments`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) {
          setComments(data.comments ?? []);
          setActivity(data.activity ?? []);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [projectId, taskId]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data.user) setCurrentUser({ id: data.user.id, name: data.user.name });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!task) return;
    function handleTaskDialogKeyDown(e: KeyboardEvent) {
      // Đang mở hộp xác nhận xóa: phím tắt của cửa sổ task không được chạy (Esc để hộp xác nhận tự xử lý)
      const confirmOpen = deleteTaskOpen || subtaskToDelete !== null;
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "Enter")) {
        e.preventDefault(); // chặn hộp "Lưu trang" của trình duyệt cả khi đang mở hộp xác nhận
        if (confirmOpen) return;
        e.stopPropagation();
        handleSave();
        return;
      }
      if (e.key === "Escape" && !confirmOpen && (isEditingDescription || previewImage)) {
        e.stopPropagation();
        if (previewImage) return setPreviewImage(null);
        setIsEditingDescription(false);
        setDescriptionValue(task?.description ?? "");
      }
    }
    window.addEventListener("keydown", handleTaskDialogKeyDown, true);
    return () => window.removeEventListener("keydown", handleTaskDialogKeyDown, true);
  }, [
    deleteTaskOpen,
    subtaskToDelete,
    isEditingDescription,
    previewImage,
    task,
    title,
    descriptionValue,
    status,
    priority,
    assigneeId,
    type,
    dueDate,
    storyPoints,
    sprintId,
    labelIds,
  ]);

  if (!task) return null;

  const currentLabelIdsSorted = [...labelIds].sort().join(",");
  const originalLabelIdsSorted = task.labels ? task.labels.map((tl) => tl.label.id).sort().join(",") : "";
  const originalStoryPoints = task.storyPoints !== null && task.storyPoints !== undefined ? String(task.storyPoints) : "";
  const originalDueDate = task.dueDate ? task.dueDate.slice(0, 10) : "";

  const hasChanges =
    title.trim() !== (task.title || "").trim() ||
    descriptionValue.trim() !== (task.description || "").trim() ||
    status !== task.status ||
    priority !== task.priority ||
    (assigneeId || null) !== (task.assigneeId || null) ||
    type !== task.type ||
    (dueDate || "") !== originalDueDate ||
    String(storyPoints).trim() !== originalStoryPoints ||
    (sprintId || null) !== (task.sprintId || null) ||
    contactName.trim() !== (task.contactName || "").trim() ||
    contactPhone.trim() !== (task.contactPhone || "").trim() ||
    currentLabelIdsSorted !== originalLabelIdsSorted;

  const doneSubtasks = task.subtasks.filter((s) => s.done).length;
  const subtaskProgress = task.subtasks.length > 0 ? (doneSubtasks / task.subtasks.length) * 100 : 0;
  const statusInfo = STATUSES.find((s) => s.id === status);
  const isOverdue = isTaskOverdue({ dueDate, status });

  // Lưu riêng phần mô tả (không đụng tới các trường khác đang sửa dở trong form)
  async function saveDescription() {
    if (!task) return;
    const next = descriptionValue.trim();
    if (next === (task.description || "").trim()) {
      setIsEditingDescription(false);
      return;
    }
    setSavingDescription(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: next || null }),
      });
      if (res.ok) {
        setIsEditingDescription(false);
        onChanged();
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Không thể lưu mô tả");
      }
    } catch {
      alert("Không thể lưu mô tả, thử lại sau");
    } finally {
      setSavingDescription(false);
    }
  }

  function cancelDescriptionEdit() {
    setDescriptionValue(task?.description ?? "");
    setIsEditingDescription(false);
  }

  async function handleSave() {
    if (!title.trim()) {
      alert("Tiêu đề công việc không được để trống");
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: descriptionValue.trim() || null,
        status,
        priority,
        assigneeId: assigneeId || null,
        type,
        dueDate: dueDate || null,
        storyPoints: storyPoints === "" ? null : Number(storyPoints),
        sprintId: sprintId || null,
        contactName: contactName.trim() || null,
        contactPhone: contactPhone.trim() || null,
        labelIds,
      };

      const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setIsEditingDescription(false);
        onChanged();
      } else {
        const data = await res.json();
        alert(data.error || "Không thể lưu thay đổi");
      }
    } catch (err) {
      console.error("Lỗi cập nhật task:", err);
      alert("Lỗi kết nối máy chủ");
    } finally {
      setSaving(false);
    }
  }

  function askDeleteTask() {
    setDeleteTaskError(null);
    setDeleteTaskOpen(true);
  }

  // Chờ API xóa xong mới đóng & làm mới danh sách (trước đây đóng ngay và nuốt lỗi -> task "biến mất" rồi hiện lại)
  async function confirmDeleteTask() {
    setDeletingTask(true);
    setDeleteTaskError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setDeleteTaskError(data?.error || "Không xóa được công việc. Vui lòng thử lại.");
        return;
      }
      setDeleteTaskOpen(false);
      onClose();
      onChanged();
    } catch (err) {
      console.error("Lỗi xóa task:", err);
      setDeleteTaskError("Mất kết nối tới máy chủ. Vui lòng thử lại.");
    } finally {
      setDeletingTask(false);
    }
  }

  // Mã task dạng {Project.key}-{Task.number} — cùng định dạng GitHub dùng để nhận diện branch/commit/PR
  const taskCode = task ? (projectKey ? `${projectKey}-${task.number}` : `#${task.number}`) : "";

  async function copyTaskCode() {
    if (!taskCode) return;
    const copied = await copyText(taskCode);
    window.clearTimeout(codeTimer.current);
    setCodeCopied(copied);
    setCodeError(copied ? "" : "Không sao chép được – hãy bôi đen mã để chép thủ công");
    codeTimer.current = window.setTimeout(() => {
      setCodeCopied(false);
      setCodeError("");
    }, copied ? 1800 : 2500);
  }

  async function copyLink() {
    const url = new URL(window.location.href);
    url.searchParams.set("taskId", taskId);
    const copied = await copyText(url.toString());
    window.clearTimeout(linkTimer.current);
    setLinkCopied(copied);
    if (!copied) {
      console.warn("Không sao chép được liên kết công việc");
      return;
    }
    linkTimer.current = window.setTimeout(() => setLinkCopied(false), 1800);
  }


  async function handleAddComment(data: { body: string; parentId?: string; mentions?: string[] }) {
    if (!data.body.trim()) return;
    const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const resData = await res.json();
      setComments((prev) => [...prev, resData.comment]);
      onChanged();
    }
  }

  async function addSubtask(e: React.FormEvent) {
    e.preventDefault();
    if (!newSubtask.trim()) return;
    const subtaskTitle = newSubtask.trim();
    setNewSubtask("");
    const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}/subtasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: subtaskTitle }),
    });
    if (res.ok) {
      setSubtaskFeedback("Đã lưu việc con ✓");
      setTimeout(() => setSubtaskFeedback(null), 2500);
      onChanged();
    }
  }

  async function toggleSubtask(subtaskId: string, done: boolean) {
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}/subtasks/${subtaskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ done: !done }),
      });
      if (res.ok) {
        setSubtaskFeedback("Đã cập nhật việc con ✓");
        setTimeout(() => setSubtaskFeedback(null), 2500);
        onChanged();
      }
    } catch (err) {
      console.error("Lỗi cập nhật subtask:", err);
    }
  }

  function askDeleteSubtask(subtask: { id: string; title: string; done: boolean }) {
    setDeleteSubtaskError(null);
    setSubtaskToDelete(subtask);
  }

  async function confirmDeleteSubtask() {
    if (!subtaskToDelete) return;
    setDeletingSubtask(true);
    setDeleteSubtaskError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}/subtasks/${subtaskToDelete.id}`, {
        method: "DELETE",
      });
      if (!res.ok && res.status !== 404) {
        const data = await res.json().catch(() => null);
        setDeleteSubtaskError(data?.error || "Không xóa được việc con. Vui lòng thử lại.");
        return;
      }
      setSubtaskToDelete(null);
      // PrimeReact trả focus về nút thùng rác sau hiệu ứng đóng (~150ms) -> focus ô nhập sau mốc đó
      setTimeout(() => subtaskInput.current?.focus(), 200);
      setSubtaskFeedback(res.status === 404 ? "Việc con đã bị xóa trước đó" : "Đã xóa việc con ✓");
      setTimeout(() => setSubtaskFeedback(null), 2500);
      onChanged();
    } catch (err) {
      console.error("Lỗi xóa subtask:", err);
      setDeleteSubtaskError("Mất kết nối tới máy chủ. Vui lòng thử lại.");
    } finally {
      setDeletingSubtask(false);
    }
  }

  return (
    <>
    <Dialog
      visible={true}
      onHide={onClose}
      closable={true}
      dismissableMask={true}
      closeOnEscape={true}
      className="w-[96vw] max-w-[1400px] p-0 overflow-hidden border border-line bg-surface shadow-2xl rounded-2xl flex flex-col h-[90vh] max-h-[90vh]"
      contentClassName="p-0 overflow-hidden flex flex-col h-full bg-surface"
      header={null}
      showHeader={false}
    >
      <div className="w-full h-full flex flex-col overflow-hidden bg-surface">
        <div className="shrink-0 border-b border-line bg-surface-2/70">
          <div className="flex items-center gap-1.5 px-3.5 sm:px-4 pt-2 text-[10.5px] font-semibold text-muted">
            {projectName && (
              <>
                <span className="truncate max-w-[120px]">{projectName}</span>
                <ChevronRight className="h-3 w-3 shrink-0 opacity-60" />
              </>
            )}
            <span className="text-foreground">{statusInfo?.label ?? status}</span>
          </div>

          <div className="flex items-start justify-between gap-2.5 px-3.5 sm:px-4 py-1.5">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <button
                type="button"
                onClick={copyTaskCode}
                title={codeError || (codeCopied ? "Đã sao chép mã task" : `Sao chép mã task ${taskCode}`)}
                aria-label={`Sao chép mã task ${taskCode}`}
                className="group/code shrink-0 flex items-center gap-1.5 font-bold font-mono text-accent bg-kz-orange/15 px-2 py-1 sm:py-0.5 rounded-md border border-kz-orange/30 text-xs cursor-pointer transition-colors hover:bg-kz-orange/25 hover:border-kz-orange/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kz-orange/50"
              >
                <TypeIcon type={type} size="md" />
                {taskCode}
                {codeCopied ? (
                  <Check className="h-3.5 w-3.5 text-current" />
                ) : (
                  <Copy className="h-3 w-3 opacity-50 transition-opacity group-hover/code:opacity-100" />
                )}
              </button>
              <span role="status" aria-live="polite" className="sr-only">
                {codeCopied ? `Đã sao chép ${taskCode}` : codeError}
              </span>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="min-w-0 flex-1 text-sm sm:text-base font-bold bg-transparent border-transparent hover:border-line focus:border-accent px-2 py-0.5 h-auto text-foreground"
                placeholder="Tiêu đề công việc..."
              />
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                onClick={handleSave}
                disabled={saving || !hasChanges}
                className={`h-9 sm:h-10 px-4 sm:px-5 text-xs sm:text-sm font-bold transition-all cursor-pointer gap-2 rounded-xl shadow-md ${
                  hasChanges
                    ? "bg-accent hover:bg-accent/90 text-white shadow-accent/25 ring-2 ring-accent/30"
                    : "bg-surface-2 text-muted border border-line opacity-60 cursor-not-allowed shadow-none"
                }`}
                title={hasChanges ? "Lưu thay đổi công việc (Ctrl+S)" : "Chưa có thay đổi mới"}
              >
                {saving ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin mr-0.5" />
                ) : (
                  <Check className="h-4.5 w-4.5 mr-0.5" />
                )}
                <span>{saving ? "Đang lưu..." : "Lưu thay đổi"}</span>
                {hasChanges && (
                  <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-bold bg-white/20 text-white rounded">
                    Ctrl+S
                  </kbd>
                )}
              </Button>
              <button
                onClick={copyLink}
                title="Sao chép liên kết task (Alt+L)"
                className="h-9 sm:h-10 w-9 sm:w-10 rounded-xl border border-line bg-surface flex items-center justify-center text-muted hover:text-foreground hover:border-line-strong transition-colors cursor-pointer"
              >
                {linkCopied ? <Check className="h-4 w-4 text-emerald-400" /> : <Link2 className="h-4 w-4" />}
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    title="Thêm thao tác"
                    className="h-9 sm:h-10 w-9 sm:w-10 rounded-xl border border-line bg-surface flex items-center justify-center text-muted hover:text-foreground hover:border-line-strong transition-colors cursor-pointer"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={copyTaskCode}>
                    <Copy className="h-3.5 w-3.5" /> Sao chép mã task ({taskCode})
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={copyLink}>
                    <Link2 className="h-3.5 w-3.5" /> Sao chép liên kết (Alt+L)
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onClick={askDeleteTask}>
                    <Trash2 className="h-3.5 w-3.5" /> Xóa công việc
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <button
                onClick={onClose}
                title="Đóng (Esc)"
                className="h-9 sm:h-10 w-9 sm:w-10 rounded-xl border border-line bg-surface hover:bg-surface-2 flex items-center justify-center text-muted hover:text-foreground hover:border-line-strong transition-colors cursor-pointer ml-0.5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 px-3.5 sm:px-4 pb-2">
            <Dropdown
              value={status}
              options={STATUSES.map((s) => ({ label: s.label, value: s.id, color: s.color }))}
              onChange={(e) => setStatus(e.value)}
              className="p-dropdown-pill p-dropdown-status shadow-sm"
              style={{ backgroundColor: statusInfo?.color || "#6B7280" }}
              valueTemplate={(opt) => {
                const s = STATUSES.find((x) => x.id === (opt?.value || status));
                return (
                  <span className="font-bold text-white tracking-wide">
                    {s?.label || opt?.label || "Trạng thái"}
                  </span>
                );
              }}
              itemTemplate={(opt) => (
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: opt.color }} />
                  <span>{opt.label}</span>
                </div>
              )}
            />

            <Dropdown
              value={priority}
              options={PRIORITIES.map((p) => ({ label: p.label, value: p.id, color: p.color }))}
              onChange={(e) => setPriority(e.value)}
              panelClassName="border border-line bg-surface rounded-xl shadow-2xl p-1 text-xs min-w-[180px]"
              className="p-dropdown-pill bg-surface border border-line"
              valueTemplate={(opt) => {
                const p = PRIORITIES.find((x) => x.id === (opt?.value || priority));
                return (
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <PriorityIcon priority={opt?.value || priority} />
                    <span>{p?.label || opt?.label}</span>
                  </div>
                );
              }}
              itemTemplate={(opt) => {
                const isSelected = priority === opt.value;
                return (
                  <div className="flex items-center justify-between gap-2 text-xs py-1 px-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <PriorityIcon priority={opt.value} />
                      <span className={`font-semibold ${isSelected ? "text-accent" : "text-foreground"}`}>{opt.label}</span>
                    </div>
                    {isSelected && <Check className="h-3.5 w-3.5 text-accent shrink-0" />}
                  </div>
                );
              }}
            />

            <AssigneeQuickSelect
              variant="field"
              className="h-7 sm:h-7.5 max-w-[190px] bg-surface rounded-full px-2.5 text-xs font-semibold shadow-2xs"
              currentAssigneeId={assigneeId}
              members={members}
              onAssign={(_, userId) => setAssigneeId(userId)}
            />

            <Dropdown
              value={type}
              options={TASK_TYPES.map((t) => ({ label: t.label, value: t.id }))}
              onChange={(e) => setType(e.value)}
              className="p-dropdown-pill bg-surface border border-line"
              valueTemplate={(opt) => {
                const t = TASK_TYPES.find((x) => x.id === (opt?.value || type));
                return (
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <TypeIcon type={t?.id || type} />
                    <span>{t?.label || opt?.label}</span>
                  </div>
                );
              }}
              itemTemplate={(opt) => (
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <TypeIcon type={opt.value} />
                  <span>{opt.label}</span>
                </div>
              )}
            />

            {isTicketTask({ title, customerTicket: task?.customerTicket }) && (
              <span className="text-[10px] font-mono font-bold text-accent bg-accent/15 border border-accent/30 rounded-full px-2 py-0.5">
                Ticket KH
              </span>
            )}
          </div>
        </div>

        {/* ============ Body: Responsive 3 Columns (Nội dung | Thuộc tính | Bình luận) ============ */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px_380px] divide-y lg:divide-y-0 lg:divide-x divide-line overflow-y-auto lg:overflow-hidden">
          {/* Cột 1: Mô tả, Checklist, Tệp đính kèm */}
          <div className="flex flex-col min-w-0 h-full overflow-hidden bg-surface">
            <div className="flex-1 min-h-0 p-3 sm:p-3.5 flex flex-col gap-2.5 overflow-y-auto no-scrollbar">
              {/* Customer Ticket Origin Banner */}
              {(isTicketTask({ title, customerTicket: task?.customerTicket }) || descriptionValue.includes("🎫 Nguồn: Báo lỗi từ khách hàng")) && (
                <div className="shrink-0 p-2 rounded-lg border border-accent/40 bg-accent/10 flex items-center justify-between gap-2 text-xs text-accent">
                  <div className="flex items-center gap-2">
                    <LifeBuoy className="w-3.5 h-3.5 text-accent shrink-0" />
                    <span className="font-semibold text-foreground text-[11.5px]">
                      Công việc này được tạo từ <strong>Ticket Báo lỗi Khách hàng</strong>
                    </span>
                  </div>
                  <Link
                    href={
                      task?.customerTicket?.id
                        ? `/tickets?ticketId=${task.customerTicket.id}`
                        : `/tickets?projectId=${projectId}`
                    }
                    // Không prefetch: mở /tickets?ticketId= sẽ tự "tiếp nhận" ticket phía server
                    prefetch={false}
                    className="text-xs font-bold text-accent hover:underline flex items-center gap-1 shrink-0"
                  >
                    <span>Mở Hộp Thư Ticket</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              )}

              {/* 1. Description Section — xem là xem; muốn sửa phải bấm nút "Chỉnh sửa" */}
              <div className="shrink-0 space-y-2 rounded-xl border border-line bg-surface p-2.5 sm:p-3 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-[11.5px] font-bold text-foreground flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-accent" />
                    Mô tả chi tiết
                    {isEditingDescription && (
                      <span className="ml-1 rounded bg-accent-subtle px-1.5 py-0.5 text-[10px] font-semibold text-accent">Đang sửa</span>
                    )}
                  </Label>
                  {!isEditingDescription && descriptionValue?.trim() && (
                    <button
                      type="button"
                      onClick={() => setIsEditingDescription(true)}
                      className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-line-strong bg-surface-2 px-2.5 text-[11.5px] font-semibold text-foreground hover:border-kz-orange/60 hover:text-accent cursor-pointer transition-colors"
                    >
                      <Pencil className="h-3 w-3" />
                      Chỉnh sửa
                    </button>
                  )}
                </div>

                {isEditingDescription ? (
                  <div className="space-y-2">
                    <WysiwygEditor
                      value={descriptionValue}
                      onChange={setDescriptionValue}
                      placeholder="Mô tả yêu cầu, bước thực hiện, tiêu chí hoàn thành... (dán ảnh trực tiếp vào đây)"
                      minHeight="220px"
                      autoFocus
                      onSave={saveDescription}
                      onCancel={cancelDescriptionEdit}
                      className="[&>div:last-child>div:last-child]:max-h-[55vh]"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="hidden sm:inline text-[10.5px] text-muted">
                        <kbd className="rounded border border-line bg-surface-2 px-1 font-mono">Ctrl</kbd>+
                        <kbd className="rounded border border-line bg-surface-2 px-1 font-mono">Enter</kbd> để lưu ·{" "}
                        <kbd className="rounded border border-line bg-surface-2 px-1 font-mono">Esc</kbd> để hủy
                      </span>
                      <div className="ml-auto flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={cancelDescriptionEdit}
                          disabled={savingDescription}
                          className="h-8 px-3 text-xs font-semibold border-line bg-surface hover:bg-surface-2 cursor-pointer rounded-lg"
                        >
                          Hủy
                        </Button>
                        <Button
                          type="button"
                          onClick={saveDescription}
                          disabled={savingDescription}
                          className="h-8 px-4 text-xs font-bold bg-accent hover:bg-accent/90 text-white cursor-pointer gap-1.5 rounded-lg"
                        >
                          {savingDescription ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                          Lưu mô tả
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : descriptionValue?.trim() ? (
                  <div
                    onClick={(e) => {
                      // Bấm ảnh để phóng to — không chuyển sang chế độ sửa
                      const img = (e.target as HTMLElement).closest("img");
                      if (img?.src) setPreviewImage(img.src);
                    }}
                    className="rounded-lg bg-surface-2/60 border border-line px-3 py-2.5 max-h-[360px] overflow-y-auto text-xs [&_img]:cursor-zoom-in [&_img]:max-h-72 [&_img]:w-auto"
                  >
                    <RichMarkdown content={descriptionValue} members={members} />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingDescription(true)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-strong px-3 py-5 text-xs text-muted hover:border-kz-orange/60 hover:text-accent cursor-pointer transition-colors"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Thêm mô tả
                  </button>
                )}
              </div>

              {previewImage && <ImagePreview src={previewImage} onClose={() => setPreviewImage(null)} />}

              {/* 2. Danh sách việc con (Checklist) */}
              <div className="shrink-0 space-y-1.5 rounded-xl border border-line bg-surface p-2.5 sm:p-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Label className="text-[11.5px] font-bold text-foreground flex items-center gap-1.5">
                      <CheckSquare className="h-3.5 w-3.5 text-accent" />
                      Danh sách việc con (Checklist)
                    </Label>
                    <span className="text-[9px] text-emerald-400 [[data-theme=light]_&]:text-emerald-700 font-semibold bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20">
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
                      {doneSubtasks}/{task.subtasks.length}
                    </span>
                  </div>
                </div>
                {task.subtasks.length > 0 && (
                  <div className="h-1 w-full rounded-full bg-surface-2 overflow-hidden border border-line">
                    <div
                      className={`h-full transition-all duration-300 ${subtaskProgress === 100 ? "bg-emerald-500" : "bg-accent"}`}
                      style={{ width: `${subtaskProgress}%` }}
                    />
                  </div>
                )}
                {task.subtasks.length > 0 && (
                  <div className="max-h-[85px] overflow-y-auto no-scrollbar space-y-0.5">
                    {task.subtasks.map((s) => (
                      <div
                        key={s.id}
                        className="flex w-full items-center gap-1 rounded text-xs hover:bg-surface-3 transition-colors group"
                      >
                        <button
                          type="button"
                          onClick={() => toggleSubtask(s.id, s.done)}
                          className="flex min-w-0 flex-1 items-center gap-2 px-2 py-0.5 text-left cursor-pointer"
                        >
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
                          onClick={() => askDeleteSubtask(s)}
                          title="Xóa việc con"
                          aria-label={`Xóa việc con ${s.title}`}
                          className="mr-1 h-7 w-7 sm:h-6 sm:w-6 shrink-0 flex items-center justify-center rounded-md text-muted hover:text-accent hover:bg-kz-orange/10 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kz-orange/60 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <form onSubmit={addSubtask} className="flex gap-1.5 pt-0.5">
                  <Input
                    ref={subtaskInput}
                    placeholder="Thêm mục việc con mới..."
                    value={newSubtask}
                    onChange={(e) => setNewSubtask(e.target.value)}
                    className="h-8.5 text-xs bg-surface rounded-xl"
                  />
                  <Button type="submit" size="sm" variant="secondary" className="h-8.5 text-xs font-semibold px-3 rounded-xl">
                    <Plus className="h-3.5 w-3.5 mr-0.5" /> Thêm
                  </Button>
                </form>
              </div>

              {/* 3. Tệp, Ảnh & Video Quay Lỗi */}
              <div className="shrink-0">
                <TaskAttachmentGallery
                  projectId={projectId}
                  taskId={taskId}
                  attachments={task.attachments || []}
                  onAttachmentChanged={onChanged}
                />
              </div>
            </div>
          </div>

          {/* Cột 2: Thuộc tính */}
          <div className="h-full flex flex-col min-w-0 overflow-hidden bg-surface-2/30">
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-3 sm:p-3.5 space-y-2.5">
              {!assigneeId && currentUser && (
                <button
                  type="button"
                  onClick={() => setAssigneeId(currentUser.id)}
                  className="w-full flex items-center justify-center gap-1.5 h-8 rounded-lg border border-dashed border-line-strong bg-accent-subtle text-accent text-xs font-bold hover:bg-accent/20 transition-colors cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Giao việc này cho tôi
                </button>
              )}

              {/* Thông số & Thời hạn */}
              <div className="rounded-lg border border-line bg-surface p-2.5 space-y-2">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted">Thông số &amp; Thời hạn</div>
                <div className="space-y-0.5">
                  <Label className="text-[10.5px] font-semibold text-muted flex items-center justify-between">
                    <span>Hạn chót hoàn thành</span>
                    {isOverdue && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-accent">
                        <AlertTriangle className="h-3 w-3" /> Quá hạn
                      </span>
                    )}
                  </Label>
                  <Input
                    type="date"
                    value={dueDate ?? ""}
                    className={`h-8.5 text-xs bg-surface-2 px-3 w-full rounded-xl ${isOverdue ? "text-accent font-bold border-accent/40" : ""}`}
                    onChange={(e) => setDueDate(e.target.value || null)}
                  />
                </div>
                <div className="space-y-0.5">
                  <Label className="text-[10.5px] font-semibold text-muted">Điểm ước lượng (Story points)</Label>
                  <Input
                    type="number"
                    value={storyPoints}
                    className="h-8.5 text-xs bg-surface-2 font-mono px-3 w-full rounded-xl"
                    placeholder="Chưa ước lượng (—)"
                    onChange={(e) => setStoryPoints(e.target.value)}
                  />
                </div>
              </div>

              {/* Phát triển: branch / PR / commit GitHub (ẩn khi dự án chưa gắn repo) */}
              <TaskDevPanel projectId={projectId} taskId={taskId} refreshKey={`${task.status}|${task.updatedAt}`} />

              {/* Người liên hệ & SĐT (Tùy chọn) */}
              <div className="rounded-lg border border-line bg-surface p-2.5 space-y-2">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted flex items-center gap-1.5">
                  <User className="h-3 w-3 text-accent" /> Người liên hệ &amp; SĐT
                </div>
                <div className="space-y-0.5">
                  <Label className="text-[10.5px] font-semibold text-muted">Họ tên người liên hệ</Label>
                  <Input
                    type="text"
                    value={contactName}
                    placeholder="VD: Anh Nam, Khách hàng..."
                    className="h-8.5 text-xs bg-surface-2 px-3 w-full rounded-xl"
                    onChange={(e) => setContactName(e.target.value)}
                  />
                </div>
                <div className="space-y-0.5">
                  <Label className="text-[10.5px] font-semibold text-muted">Số điện thoại liên hệ</Label>
                  <Input
                    type="text"
                    value={contactPhone}
                    placeholder="VD: 0912 345 678"
                    className="h-8.5 text-xs bg-surface-2 font-mono px-3 w-full rounded-xl"
                    onChange={(e) => setContactPhone(e.target.value)}
                  />
                </div>
              </div>

              {/* Sprint */}
              <div className="rounded-lg border border-line bg-surface p-2.5 space-y-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted flex items-center gap-1.5">
                  <Layers className="h-3 w-3" /> Kế hoạch Sprint
                </div>
                <Dropdown
                  value={sprintId ?? "none"}
                  options={[
                    { label: "Không thuộc sprint (Backlog)", value: "none", isBacklog: true },
                    ...sprints.map((s) => ({
                      label: s.name,
                      value: s.id,
                      statusText: s.status === "ACTIVE" ? "Đang chạy" : s.status === "COMPLETED" ? "Đã xong" : "Kế hoạch",
                    })),
                  ]}
                  onChange={(e) => setSprintId(e.value === "none" ? null : e.value)}
                  panelClassName="border border-line bg-surface rounded-xl shadow-2xl p-1 text-xs min-w-[240px]"
                  className="h-8.5 w-full text-xs bg-surface-2 border border-line rounded-xl"
                  valueTemplate={(opt) => {
                    const s = sprints.find((x) => x.id === (opt?.value || sprintId));
                    if (!s || (opt?.value === "none" || sprintId === "none" || !sprintId)) {
                      return (
                        <div className="flex items-center gap-1.5 font-normal text-muted truncate">
                          <Layers className="h-3 w-3 text-muted shrink-0" />
                          <span className="truncate">Không thuộc sprint (Backlog)</span>
                        </div>
                      );
                    }
                    return (
                      <div className="flex items-center gap-1.5 font-semibold text-foreground truncate">
                        <span className="text-xs">🚀</span>
                        <span className="truncate">{s.name}</span>
                      </div>
                    );
                  }}
                  itemTemplate={(opt) => {
                    const isSelected = (sprintId || "none") === opt.value;
                    if (opt.isBacklog) {
                      return (
                        <div className="flex items-center justify-between gap-2 text-xs py-1 px-1 text-muted">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Layers className="h-3 w-3 text-muted shrink-0" />
                            <span>Không thuộc sprint (Backlog)</span>
                          </div>
                          {isSelected && <Check className="h-3.5 w-3.5 text-accent shrink-0" />}
                        </div>
                      );
                    }
                    return (
                      <div className="flex items-center justify-between gap-2 text-xs py-1 px-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs">🚀</span>
                          <div className="min-w-0">
                            <span className={`font-semibold block truncate ${isSelected ? "text-accent" : "text-foreground"}`}>{opt.label}</span>
                            <span className="text-[10px] text-muted">{opt.statusText}</span>
                          </div>
                        </div>
                        {isSelected && <Check className="h-3.5 w-3.5 text-accent shrink-0 ml-1" />}
                      </div>
                    );
                  }}
                />
              </div>

              {/* Nhãn phân loại (Đồng bộ kích thước chuẩn, nhãn chọn cực nổi bật) */}
              <div className="rounded-lg border border-line bg-surface p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted flex items-center gap-1.5">
                    <Tag className="h-3 w-3 text-accent" />
                    <span>Nhãn phân loại</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLabelManagerOpen(true)}
                    className="text-[10.5px] font-semibold text-muted hover:text-accent transition-colors flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-surface-2 cursor-pointer"
                    title="Quản lý danh sách nhãn dự án"
                  >
                    <Settings2 className="h-3 w-3" />
                    <span>Quản lý</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {labels.map((l) => {
                    const isSelected = labelIds.includes(l.id);
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setLabelIds((prev) => isSelected ? prev.filter((id) => id !== l.id) : [...prev, l.id])}
                        className={cn(
                          "h-6.5 px-2.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 select-none",
                          isSelected
                            ? "shadow-sm ring-2 ring-accent/30 font-bold text-white border-transparent"
                            : "bg-surface-2 border border-line text-muted hover:text-foreground hover:border-line-strong hover:bg-surface-3"
                        )}
                        style={{
                          backgroundColor: isSelected ? l.color : undefined,
                          borderColor: isSelected ? l.color : undefined,
                        }}
                      >
                        {isSelected ? (
                          <Check className="h-3 w-3 stroke-[3]" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: l.color }} />
                        )}
                        <span>{l.name}</span>
                      </button>
                    );
                  })}
                  {labels.length === 0 && (
                    <span className="text-[11px] text-muted italic">Dự án chưa có nhãn nào. Bấm &quot;Quản lý&quot; để thêm.</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Cột 3: Bình luận & Lịch sử hoạt động + ô viết bình luận */}
          <div className="h-full min-h-[420px] lg:min-h-0 flex flex-col min-w-0 overflow-hidden bg-surface">
            <div className="flex-1 min-h-0 flex flex-col gap-1.5 p-3 sm:p-3.5 pb-2 overflow-hidden">
              <div className="shrink-0 flex gap-1.5 border-b border-line pb-1">
                <button
                  onClick={() => setTab("comments")}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                    tab === "comments" ? "bg-surface-2 text-accent shadow-sm" : "text-muted hover:text-foreground"
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5" /> Bình luận ({comments.length})
                </button>
                <button
                  onClick={() => setTab("activity")}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                    tab === "activity" ? "bg-surface-2 text-accent shadow-sm" : "text-muted hover:text-foreground"
                  }`}
                >
                  <History className="h-3.5 w-3.5" /> Lịch sử hoạt động
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-2 pr-0.5">
                {tab === "comments" ? (
                  <>
                    {comments.map((c) => (
                      <div key={c.id} className="flex gap-2">
                        <Avatar className="h-6 w-6 shrink-0 border border-white/10 mt-0.5">
                          <AvatarFallback color={c.author.avatarColor} className="text-[8.5px] font-bold">
                            {initials(c.author.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1 rounded-lg bg-[#B8B3D6]/25 dark:bg-[#B8B3D6]/10 p-2 border border-[#B8B3D6]/60 dark:border-[#B8B3D6]/20">
                          <div className="mb-0.5 flex items-center justify-between">
                            <span className="text-xs font-bold text-foreground">{c.author.name}</span>
                            <span className="text-[10px] text-muted">{formatDistanceToNow(new Date(c.createdAt), { locale: vi, addSuffix: true })}</span>
                          </div>
                          <RenderCommentContent body={c.body} members={members} />
                        </div>
                      </div>
                    ))}
                    {comments.length === 0 && (
                      <p className="text-xs text-muted py-2 text-center">Chưa có bình luận nào</p>
                    )}
                  </>
                ) : (
                  <>
                    {activity.map((a) => {
                      const actorName = a.actor?.name || a.user?.name || "Thành viên";
                      const avatarColor = a.actor?.avatarColor || a.user?.avatarColor;
                      const detailText = a.detail || a.content || a.action || "đã cập nhật công việc";
                      return (
                        <div
                          key={a.id}
                          className="flex items-start gap-2 text-xs hover:bg-surface-2/40 px-1 py-1 rounded transition-colors"
                        >
                          <Avatar className="h-5 w-5 shrink-0 border border-white/10 mt-0.5">
                            <AvatarFallback color={avatarColor} className="text-[8px] font-bold">
                              {initials(actorName)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <div className="break-words whitespace-pre-wrap leading-relaxed">
                              <span className="font-semibold text-foreground">{actorName}</span>{" "}
                              <span className="text-muted">{detailText}</span>
                            </div>
                            <div className="mt-0.5 text-[10px] text-muted/80 font-medium">
                              {format(new Date(a.createdAt), "HH:mm dd/MM/yyyy")} ·{" "}
                              {formatDistanceToNow(new Date(a.createdAt), { locale: vi, addSuffix: true })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {activity.length === 0 && (
                      <p className="text-xs text-muted py-2 text-center">Chưa có lịch sử hoạt động</p>
                    )}
                  </>
                )}
              </div>
            </div>
            <div className="shrink-0 border-t border-line bg-surface-2/30 p-3 sm:p-3.5 pt-2.5 space-y-1">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <MessageSquare className="h-3 w-3 text-accent" /> Viết bình luận trao đổi
              </div>
              <MentionCommentInput
                members={members}
                onSubmit={handleAddComment}
                placeholder="Viết bình luận... Gõ '@' để gắn thẻ"
              />
            </div>
          </div>
        </div>
      </div>
    </Dialog>

      {task && (
        <LabelManagerDialog
          projectId={task.projectId}
          labels={labels}
          open={labelManagerOpen}
          onOpenChange={setLabelManagerOpen}
          onLabelsChanged={onChanged}
        />
      )}

      <ConfirmDialog
        open={deleteTaskOpen}
        title="Xóa vĩnh viễn công việc này?"
        description="Công việc sẽ bị xóa khỏi dự án, sprint và mọi báo cáo liên quan."
        warning={
          <>
            Toàn bộ việc con, bình luận, tệp đính kèm và lịch sử của công việc cũng bị xóa.{" "}
            <strong>Thao tác này không thể hoàn tác.</strong>
          </>
        }
        confirmLabel="Xóa công việc"
        busyLabel="Đang xóa…"
        busy={deletingTask}
        error={deleteTaskError}
        onConfirm={confirmDeleteTask}
        onCancel={() => setDeleteTaskOpen(false)}
      >
        <div className="rounded-xl border border-line bg-surface-2 px-3 py-2.5 space-y-2">
          <div className="flex items-start gap-2">
            <span className="mt-px flex shrink-0 items-center gap-1 font-mono text-[11px] font-bold text-muted">
              <TypeIcon type={type} size="sm" />{taskCode}
            </span>
            <span className="min-w-0 flex-1 break-words text-[13px] font-semibold text-foreground">{task.title}</span>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-muted">
            <span className="flex items-center gap-1 rounded-md bg-surface-3 px-1.5 py-0.5">
              <CheckSquare className="h-3 w-3" /> {task.subtasks.length} việc con
            </span>
            <span className="flex items-center gap-1 rounded-md bg-surface-3 px-1.5 py-0.5">
              <MessageSquare className="h-3 w-3" /> {comments.length} bình luận
            </span>
            <span className="flex items-center gap-1 rounded-md bg-surface-3 px-1.5 py-0.5">
              <FileText className="h-3 w-3" /> {(task.attachments || []).length} tệp đính kèm
            </span>
          </div>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={subtaskToDelete !== null}
        title="Xóa việc con này?"
        description={
          <>
            Việc con sẽ bị xóa khỏi công việc <span className="font-semibold text-foreground">{task.title}</span>.
          </>
        }
        warning="Thao tác này không thể hoàn tác."
        confirmLabel="Xóa việc con"
        busyLabel="Đang xóa…"
        busy={deletingSubtask}
        error={deleteSubtaskError}
        onConfirm={confirmDeleteSubtask}
        onCancel={() => setSubtaskToDelete(null)}
      >
        {subtaskToDelete && (
          <div className="flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2">
            {subtaskToDelete.done ? (
              <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <Square className="h-4 w-4 shrink-0 text-muted" />
            )}
            <span
              className={`min-w-0 flex-1 break-words text-[13px] ${subtaskToDelete.done ? "text-muted line-through" : "font-semibold text-foreground"}`}
            >
              {subtaskToDelete.title}
            </span>
            <span
              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${subtaskToDelete.done ? "bg-emerald-500/10 text-emerald-400 [[data-theme=light]_&]:text-emerald-700" : "bg-surface-3 text-muted"}`}
            >
              {subtaskToDelete.done ? "Đã xong" : "Chưa xong"}
            </span>
          </div>
        )}
      </ConfirmDialog>
    </>
  );
}

/** Xem ảnh trong mô tả cỡ lớn (portal ra body để nằm trên Dialog). Esc / bấm nền để đóng. */
function ImagePreview({ src, onClose }: { src: string; onClose: () => void }) {
  return createPortal(
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/85 p-4 cursor-zoom-out"
      // PrimeReact tự tăng z-index của Dialog theo từng lớp mở -> dùng giá trị rất cao để luôn nằm trên
      style={{ zIndex: 2147483000 }}
      onClick={onClose}
      role="dialog"
      aria-label="Xem ảnh"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh người dùng chèn vào mô tả */}
      <img src={src} alt="" className="max-h-full max-w-full rounded-lg object-contain shadow-2xl" />
      <div className="absolute right-4 top-4 flex gap-2" onClick={(e) => e.stopPropagation()}>
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
        >
          <ExternalLink className="h-3.5 w-3.5" /> Mở tab mới
        </a>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          aria-label="Đóng"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>,
    document.body,
  );
}
