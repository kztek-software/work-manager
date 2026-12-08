"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ExternalLink, Eye, History, LifeBuoy, MessageSquare, Settings2, X } from "lucide-react";
import { Dialog } from "primereact/dialog";
import { cn } from "@/lib/utils";
import { invalidateTaskRelatedCaches } from "@/lib/tab-cache";
import { isoToLocalDatetimeInput } from "@/lib/date-input";
import { CANCEL_REASON_MAX_LENGTH, CANCEL_REASON_MIN_LENGTH } from "@/lib/task-lifecycle";
import { TaskAttachmentGallery } from "./task-attachment-gallery";
import { LabelManagerDialog } from "./label-manager-dialog";
import { useConfirm, useNotify } from "@/components/ui/kz-confirm-dialog";
import type { LabelDto, MemberDto, SprintDto, TaskDto } from "@/lib/types";
import { TaskDialogHeader } from "./task-dialog/task-dialog-header";
import { TaskCancelBanner } from "./task-dialog/task-cancel-banner";
import { TaskDescriptionSection } from "./task-dialog/task-description-section";
import { TaskSubtasksSection } from "./task-dialog/task-subtasks-section";
import { TaskCommentsSection } from "./task-dialog/task-comments-section";
import { TaskMetadataPanel } from "./task-dialog/task-metadata-panel";
import { TaskActivityPanel } from "./task-dialog/task-activity-panel";
import { useTaskDialogData } from "./task-dialog/use-task-dialog-data";

export function TaskDialog({
  projectId,
  projectName,
  taskId,
  tasks,
  members,
  labels,
  sprints,
  canEdit = true,
  onClose,
  onChanged,
}: {
  projectId: string;
  projectName?: string;
  taskId: string;
  tasks: TaskDto[];
  members: MemberDto[];
  labels: LabelDto[];
  sprints: SprintDto[];
  canEdit?: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const task = tasks.find((t) => t.id === taskId);
  const confirmAction = useConfirm();
  const notifyToast = useNotify();
  const {
    comments, setComments, activity, setActivity, activityTotal, setActivityTotal,
    loadingActivity, isLoadingActivity, currentUser, fetchCommentsAndActivity, scheduleRefresh,
  } = useTaskDialogData(projectId, taskId, onChanged);

  const [newSubtask, setNewSubtask] = useState("");
  const [subtaskFeedback, setSubtaskFeedback] = useState<string | null>(null);
  const [deletingSubtaskId, setDeletingSubtaskId] = useState<string | null>(null);
  const [mobileSection, setMobileSection] = useState<"content" | "details" | "activity">("content");
  const [saving, setSaving] = useState(false);

  const handleSaveRef = useRef<() => void>(() => {});
  const leftScrollRef = useRef<HTMLDivElement | null>(null);
  const cancelReasonInputRef = useRef<HTMLTextAreaElement | null>(null);
  const autoFilledTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [title, setTitle] = useState(task?.title ?? "");
  const [descriptionValue, setDescriptionValue] = useState(task?.description ?? "");
  const [status, setStatus] = useState(task?.status ?? "TODO");
  const [priority, setPriority] = useState(task?.priority ?? "MEDIUM");
  const [assigneeId, setAssigneeId] = useState<string | null>(task?.assigneeId ?? null);
  const [type, setType] = useState(task?.type ?? "TASK");
  const [dueDate, setDueDate] = useState<string | null>(task?.dueDate ? task.dueDate.slice(0, 10) : null);
  const [startDateLocal, setStartDateLocal] = useState(() => isoToLocalDatetimeInput(task?.startedAt));
  const [cancelReason, setCancelReason] = useState(task?.cancelReason ?? "");
  const [cancelReasonError, setCancelReasonError] = useState<string | null>(null);
  const [isEditingCancelReason, setIsEditingCancelReason] = useState(false);
  const [autoFilledHint, setAutoFilledHint] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [storyPoints, setStoryPoints] = useState<string | number>(task?.storyPoints !== null && task?.storyPoints !== undefined ? String(task.storyPoints) : "");
  const [sprintId, setSprintId] = useState<string | null>(task?.sprintId ?? null);
  const [contactName, setContactName] = useState(task?.contactName ?? "");
  const [contactPhone, setContactPhone] = useState(task?.contactPhone ?? "");
  const [labelIds, setLabelIds] = useState<string[]>(task?.labels ? task.labels.map((tl) => tl.label.id) : []);
  const [labelManagerOpen, setLabelManagerOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [isEditingDescription, setIsEditingDescription] = useState(false);

  const [prevTask, setPrevTask] = useState(task);
  if (task !== prevTask) {
    const isDifferent = !prevTask || task?.id !== prevTask.id;
    setPrevTask(task);
    if (task && isDifferent) {
      setTitle(task.title); setDescriptionValue(task.description ?? ""); setStatus(task.status);
      setPriority(task.priority); setAssigneeId(task.assigneeId ?? null); setType(task.type);
      setDueDate(task.dueDate ? task.dueDate.slice(0, 10) : null); setStartDateLocal(isoToLocalDatetimeInput(task.startedAt));
      setCancelReason(task.cancelReason ?? ""); setCancelReasonError(null); setIsEditingCancelReason(false);
      setAutoFilledHint(false); setSaveError(null);
      setStoryPoints(task.storyPoints !== null && task.storyPoints !== undefined ? String(task.storyPoints) : "");
      setSprintId(task.sprintId ?? null); setContactName(task.contactName ?? ""); setContactPhone(task.contactPhone ?? "");
      setLabelIds(task.labels ? task.labels.map((tl) => tl.label.id) : []); setMobileSection("content");
      setComments([]); setActivity([]); setActivityTotal(0);
    } else if (task && !isDifferent) {
      if (startDateLocal === isoToLocalDatetimeInput(prevTask?.startedAt)) setStartDateLocal(isoToLocalDatetimeInput(task.startedAt));
      if ((cancelReason ?? "").trim() === (prevTask?.cancelReason ?? "").trim()) setCancelReason(task.cancelReason ?? "");
      if (status === prevTask?.status) setStatus(task.status);
    }
  }

  useEffect(() => {
    if (!task) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "Enter")) { e.preventDefault(); e.stopPropagation(); if (canEdit) handleSaveRef.current(); return; }
      if (e.key === "Escape" && isEditingDescription) { e.stopPropagation(); setIsEditingDescription(false); setDescriptionValue(task?.description ?? ""); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [isEditingDescription, task, canEdit]);

  useEffect(() => () => { if (autoFilledTimerRef.current) clearTimeout(autoFilledTimerRef.current); }, []);
  useEffect(() => { handleSaveRef.current = handleSave; });

  if (!task) return null;

  const hasChanges =
    title.trim() !== (task.title || "").trim() || descriptionValue.trim() !== (task.description || "").trim() ||
    status !== task.status || priority !== task.priority || (assigneeId || null) !== (task.assigneeId || null) ||
    type !== task.type || (dueDate || "") !== (task.dueDate ? task.dueDate.slice(0, 10) : "") ||
    startDateLocal !== isoToLocalDatetimeInput(task.startedAt) || (cancelReason ?? "").trim() !== (task.cancelReason ?? "").trim() ||
    String(storyPoints).trim() !== (task.storyPoints !== null && task.storyPoints !== undefined ? String(task.storyPoints) : "") ||
    (sprintId || null) !== (task.sprintId || null) || contactName.trim() !== (task.contactName || "").trim() ||
    contactPhone.trim() !== (task.contactPhone || "").trim() ||
    [...labelIds].sort().join(",") !== (task.labels ? task.labels.map((tl) => tl.label.id).sort().join(",") : "");

  const isOverdue = Boolean(dueDate && status !== "DONE" && status !== "CANCELLED" && new Date(dueDate) < new Date());
  const isStartAfterDue = Boolean(startDateLocal && dueDate && startDateLocal.slice(0, 10) > dueDate);

  async function handleSave() {
    if (!canEdit) return;
    setSaveError(null);
    if (!title.trim()) { setSaveError("Tiêu đề công việc không được để trống"); return; }
    if (status === "CANCELLED") {
      const trimmed = cancelReason.trim();
      if (trimmed.length < CANCEL_REASON_MIN_LENGTH || trimmed.length > CANCEL_REASON_MAX_LENGTH) {
        setCancelReasonError(trimmed.length < CANCEL_REASON_MIN_LENGTH ? `Vui lòng nhập lý do hủy tối thiểu ${CANCEL_REASON_MIN_LENGTH} ký tự.` : `Lý do hủy không được vượt quá ${CANCEL_REASON_MAX_LENGTH} ký tự.`);
        leftScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
        setTimeout(() => cancelReasonInputRef.current?.focus(), 50);
        return;
      }
      setCancelReasonError(null);
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(), description: descriptionValue.trim() || null, status, priority, assigneeId: assigneeId || null,
          type, dueDate: dueDate || null, startedAt: startDateLocal ? new Date(startDateLocal).toISOString() : null,
          cancelReason: status === "CANCELLED" ? cancelReason.trim() : undefined,
          storyPoints: storyPoints === "" ? null : Number(storyPoints), sprintId: sprintId || null,
          contactName: contactName.trim() || null, contactPhone: contactPhone.trim() || null, labelIds,
        }),
      });
      if (res.ok) {
        const updated = (await res.json().catch(() => null))?.task as TaskDto | undefined;
        if (updated) { setStartDateLocal(isoToLocalDatetimeInput(updated.startedAt)); setCancelReason(updated.cancelReason ?? ""); setIsEditingCancelReason(false); setCancelReasonError(null); }
        if (!task?.startedAt && updated?.startedAt && status === "IN_PROGRESS") {
          setAutoFilledHint(true);
          if (autoFilledTimerRef.current) clearTimeout(autoFilledTimerRef.current);
          autoFilledTimerRef.current = setTimeout(() => setAutoFilledHint(false), 4000);
        }
        setIsEditingDescription(false); invalidateTaskRelatedCaches(projectId); scheduleRefresh(); onChanged();
      } else { setSaveError((await res.json().catch(() => ({}))).error || "Không thể lưu thay đổi"); }
    } catch { setSaveError("Lỗi kết nối máy chủ"); } finally { setSaving(false); }
  }

  async function deleteTask() {
    if (!(await confirmAction({ title: "Xóa vĩnh viễn công việc", message: "Bạn có chắc chắn muốn xóa vĩnh viễn task này?", confirmLabel: "Xóa vĩnh viễn", tone: "danger" }))) return;
    onClose(); onChanged();
    try { await fetch(`/api/projects/${projectId}/tasks/${taskId}`, { method: "DELETE" }); } catch {}
  }

  const copyLink = () => {
    const u = new URL(window.location.href); u.searchParams.set("taskId", taskId);
    navigator.clipboard.writeText(u.toString()).then(() => { setLinkCopied(true); setTimeout(() => setLinkCopied(false), 1800); });
  };

  async function handleAddComment(data: { body: string; parentId?: string; mentionedUserIds?: string[]; mentions?: string[] }) {
    if (!data.body.trim()) return;
    const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    if (res.ok) {
      const json = await res.json();
      setComments((prev) => [...prev, json.comment]);
      scheduleRefresh();
      onChanged();
    }
  }

  async function addSubtask(e: React.FormEvent) {
    e.preventDefault(); if (!newSubtask.trim()) return;
    const t = newSubtask.trim(); setNewSubtask("");
    const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}/subtasks`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: t }) });
    if (res.ok) { setSubtaskFeedback("Đã lưu việc con ✓"); setTimeout(() => setSubtaskFeedback(null), 2500); scheduleRefresh(); onChanged(); }
  }

  async function toggleSubtask(subtaskId: string, done: boolean) {
    const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}/subtasks/${subtaskId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ done: !done }) });
    if (res.ok) { setSubtaskFeedback("Đã cập nhật việc con ✓"); setTimeout(() => setSubtaskFeedback(null), 2500); scheduleRefresh(); onChanged(); }
  }

  async function deleteSubtask(subtaskId: string, subtaskTitle: string) {
    if (!(await confirmAction({ title: "Xóa việc con", message: `Bạn có chắc chắn muốn xóa việc con "${subtaskTitle}"?`, confirmLabel: "Xóa việc con", tone: "danger" }))) return;
    setDeletingSubtaskId(subtaskId);
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}/subtasks/${subtaskId}`, { method: "DELETE" });
      if (res.ok) { setSubtaskFeedback("Đã xóa việc con ✓"); setTimeout(() => setSubtaskFeedback(null), 2500); scheduleRefresh(); onChanged(); }
      else notifyToast((await res.json().catch(() => null))?.error || "Không thể xóa việc con");
    } catch { notifyToast("Lỗi kết nối máy chủ"); } finally { setDeletingSubtaskId((prev) => (prev === subtaskId ? null : prev)); }
  }

  return (
    <>
      <Dialog visible onHide={onClose} closable dismissableMask closeOnEscape className="w-[96vw] max-w-[1400px] p-0 overflow-hidden border border-line bg-surface shadow-2xl rounded-2xl flex flex-col h-[90vh] max-h-[90vh]" contentClassName="p-0 overflow-hidden flex flex-col h-full bg-surface" header={null} showHeader={false}>
        <div className="w-full h-full flex flex-col overflow-hidden bg-surface">
          <TaskDialogHeader projectName={projectName} taskNumber={task.number} title={title} status={status} priority={priority} assigneeId={assigneeId} type={type} members={members} canEdit={canEdit} saving={saving} hasChanges={hasChanges} linkCopied={linkCopied} onTitleChange={setTitle} onStatusChange={(v) => { setStatus(v); if (v === "CANCELLED") { setCancelReasonError(null); setTimeout(() => cancelReasonInputRef.current?.focus(), 40); } }} onPriorityChange={setPriority} onAssigneeChange={setAssigneeId} onTypeChange={setType} onSave={handleSave} onCopyLink={copyLink} onDelete={deleteTask} onClose={onClose} />
          <div className="lg:hidden shrink-0 grid grid-cols-3 gap-1 px-3 py-1.5 border-b border-line bg-surface-2/40">
            {([["content", MessageSquare, `Nội dung (${comments.length})`], ["details", Settings2, "Thuộc tính"], ["activity", History, `Lịch sử (${activityTotal || activity.length})`]] as const).map(([key, Icon, label]) => (
              <button key={key} type="button" onClick={() => setMobileSection(key)} className={cn("flex items-center justify-center gap-1.5 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer px-2", mobileSection === key ? "bg-surface text-accent shadow-xs border border-line" : "text-muted hover:text-foreground")}>
                <Icon className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{label}</span>
              </button>
            ))}
          </div>
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px_280px] xl:grid-cols-[minmax(0,1fr)_320px_310px] lg:divide-x divide-line overflow-hidden">
            <div className={cn(mobileSection === "content" ? "flex" : "hidden lg:flex", "flex-col min-w-0 min-h-0 h-full overflow-y-auto lg:overflow-hidden bg-surface")}>
              <div ref={leftScrollRef} className="flex-1 min-h-0 flex flex-col p-3 gap-2 lg:overflow-hidden">
                <div className="shrink-0 space-y-2">
                  {!canEdit && <div className="p-2 rounded-xl border border-line bg-surface-2/70 flex items-center gap-2 text-xs text-muted"><Eye className="h-3.5 w-3.5 shrink-0 text-accent" /><span>Bạn đang xem ở chế độ <strong>Chỉ xem (Viewer)</strong>.</span></div>}
                  {saveError && (
                    <div className="p-2 rounded-xl border border-rose-500/40 bg-rose-500/10 flex items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300">
                      <div className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 shrink-0" /><span className="font-semibold">{saveError}</span></div>
                      <button type="button" onClick={() => setSaveError(null)} className="text-rose-500 hover:text-rose-700 cursor-pointer"><X className="h-3.5 w-3.5" /></button>
                    </div>
                  )}
                  <TaskCancelBanner task={task} status={status} canEdit={canEdit} cancelReason={cancelReason} cancelReasonError={cancelReasonError} isEditingCancelReason={isEditingCancelReason} cancelReasonInputRef={cancelReasonInputRef} onSetCancelReason={setCancelReason} onClearError={() => setCancelReasonError(null)} onStartEditReason={() => { setIsEditingCancelReason(true); setTimeout(() => cancelReasonInputRef.current?.focus(), 40); }} />
                  {(title.startsWith("[TK-") || descriptionValue.includes("Nguồn: Báo lỗi từ khách hàng")) && (
                    <div className="p-2 rounded-lg border border-accent/40 bg-accent/10 flex items-center justify-between gap-2 text-xs text-accent">
                      <div className="flex items-center gap-2"><LifeBuoy className="w-3.5 h-3.5 text-accent shrink-0" /><span className="font-semibold text-foreground text-[11.5px]">Công việc tạo từ <strong>Ticket Báo lỗi Khách hàng</strong></span></div>
                      <Link href={task?.customerTicket?.id ? `/tickets?ticketId=${task.customerTicket.id}` : `/tickets?projectId=${projectId}`} prefetch={false} className="text-xs font-bold text-accent hover:underline flex items-center gap-1 shrink-0"><span>Mở Hộp Thư Ticket</span><ExternalLink className="w-3 h-3" /></Link>
                    </div>
                  )}
                  <TaskDescriptionSection descriptionValue={descriptionValue} originalDescription={task.description ?? ""} isEditing={isEditingDescription} members={members} onChange={setDescriptionValue} onToggleEdit={() => setIsEditingDescription((v) => !v)} onDoneEdit={() => setIsEditingDescription(false)} onCancelEdit={() => setIsEditingDescription(false)} />
                  <TaskSubtasksSection subtasks={task.subtasks} newSubtask={newSubtask} subtaskFeedback={subtaskFeedback} deletingSubtaskId={deletingSubtaskId} onNewSubtaskChange={setNewSubtask} onAddSubtask={addSubtask} onToggleSubtask={toggleSubtask} onDeleteSubtask={deleteSubtask} />
                  <TaskAttachmentGallery projectId={projectId} taskId={taskId} attachments={task.attachments || []} onAttachmentChanged={() => { scheduleRefresh(); onChanged(); }} />
                </div>
                <TaskCommentsSection comments={comments} members={members} onAddComment={handleAddComment} />
              </div>
            </div>
            <TaskMetadataPanel visibleOnMobile={mobileSection === "details"} canEdit={canEdit} assigneeId={assigneeId} currentUser={currentUser} startDateLocal={startDateLocal} autoFilledHint={autoFilledHint} dueDate={dueDate} isOverdue={isOverdue} isStartAfterDue={isStartAfterDue} storyPoints={storyPoints} contactName={contactName} contactPhone={contactPhone} sprintId={sprintId} sprints={sprints} labels={labels} labelIds={labelIds} onAssignMe={setAssigneeId} onStartDateChange={setStartDateLocal} onDueDateChange={setDueDate} onStoryPointsChange={setStoryPoints} onContactNameChange={setContactName} onContactPhoneChange={setContactPhone} onSprintChange={setSprintId} onToggleLabel={(lid) => setLabelIds((prev) => (prev.includes(lid) ? prev.filter((id) => id !== lid) : [...prev, lid]))} onOpenLabelManager={() => setLabelManagerOpen(true)} />
            <TaskActivityPanel activity={activity} activityTotal={activityTotal} loadingActivity={loadingActivity} isLoadingActivity={isLoadingActivity} visibleOnMobile={mobileSection === "activity"} onRefresh={() => void fetchCommentsAndActivity({ onlyActivity: true })} />
          </div>
        </div>
      </Dialog>
      <LabelManagerDialog projectId={task.projectId} labels={labels} open={labelManagerOpen} onOpenChange={setLabelManagerOpen} onLabelsChanged={onChanged} />
    </>
  );
}
