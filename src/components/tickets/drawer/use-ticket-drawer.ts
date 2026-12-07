"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import { useConfirm } from "@/components/ui/kz-confirm-dialog";
import type { UploadedFileItem } from "@/components/ui/file-upload-zone";
import type { CustomerTicketDto } from "@/lib/types";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select" || target.isContentEditable;
}

export function useTicketDrawerState(params: {
  ticket: CustomerTicketDto | null;
  projectId: string;
  allProjects: Array<{ id: string; name: string; key: string }>;
  isOpen: boolean;
  onTicketUpdated: () => void;
  onNavigateTicket?: (direction: "next" | "prev") => void;
}) {
  const { ticket, projectId, allProjects, isOpen, onTicketUpdated, onNavigateTicket } = params;
  const confirmAction = useConfirm();

  const [status, setStatus] = useState(ticket?.status || "OPEN");
  const [priority, setPriority] = useState(ticket?.priority || "MEDIUM");
  const [internalNotes, setInternalNotes] = useState(ticket?.internalNotes || "");
  const [resolutionNotes, setResolutionNotes] = useState(ticket?.resolutionNotes || "");
  const [savingNotes, setSavingNotes] = useState(false);

  const [newComment, setNewComment] = useState("");
  const [isInternalOnly, setIsInternalOnly] = useState(false);
  const [sendingComment, setSendingComment] = useState(false);
  const commentInputRef = useRef<HTMLTextAreaElement | null>(null);

  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [targetProjectId, setTargetProjectId] = useState(ticket?.projectId || projectId);
  const [dispatching, setDispatching] = useState(false);
  const [dispatchError, setDispatchError] = useState("");

  const [convertModalOpen, setConvertModalOpen] = useState(false);
  const [convertSprintId, setConvertSprintId] = useState("");
  const [convertAssigneeId, setConvertAssigneeId] = useState("");
  const [convertStatus, setConvertStatus] = useState<"TODO" | "BACKLOG" | "IN_PROGRESS">("TODO");
  const [convertCustomTitle, setConvertCustomTitle] = useState("");
  const [converting, setConverting] = useState(false);
  const [convertError, setConvertError] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  const [prevSync, setPrevSync] = useState({ ticket, projectId });
  if (prevSync.ticket !== ticket || prevSync.projectId !== projectId) {
    setPrevSync({ ticket, projectId });
    if (ticket) {
      setStatus(ticket.status);
      setPriority(ticket.priority);
      setInternalNotes(ticket.internalNotes || "");
      setResolutionNotes(ticket.resolutionNotes || "");
      setConvertCustomTitle(`[${ticket.trackingCode}] ${ticket.title}`);
      setTargetProjectId(ticket.projectId || projectId);
    }
  }

  function copyTrackingLink() {
    if (!ticket) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    navigator.clipboard.writeText(`${origin}/portal/tickets/${ticket.trackingCode}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  async function handleQuickUpdate(nextStatus?: string, nextPriority?: string) {
    if (!ticket) return;
    const res = await fetch(`/api/projects/${projectId}/tickets/${ticket.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus || status, priority: nextPriority || priority }),
    });
    if (res.ok) {
      if (nextStatus) setStatus(nextStatus);
      if (nextPriority) setPriority(nextPriority);
      onTicketUpdated();
    }
  }

  async function handleSaveNotes() {
    if (!ticket) return;
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/tickets/${ticket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          internalNotes,
          resolutionNotes,
          status: resolutionNotes.trim() && status === "OPEN" ? "RESOLVED" : status,
        }),
      });
      if (res.ok) onTicketUpdated();
    } finally {
      setSavingNotes(false);
    }
  }

  async function handleAddComment(e: FormEvent) {
    e.preventDefault();
    if (!ticket || !newComment.trim()) return;
    setSendingComment(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/tickets/${ticket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newComment: { message: newComment.trim(), isInternalOnly } }),
      });
      if (res.ok) {
        setNewComment("");
        onTicketUpdated();
      }
    } finally {
      setSendingComment(false);
    }
  }

  async function handleConvert() {
    if (!ticket) return;
    setConverting(true);
    setConvertError("");
    try {
      const res = await fetch(`/api/projects/${projectId}/tickets/${ticket.id}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sprintId: convertSprintId || null,
          assigneeId: convertAssigneeId || null,
          status: convertStatus,
          customTitle: convertCustomTitle.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) setConvertError(data.error || "Không thể chuyển đổi ticket");
      else {
        setConvertModalOpen(false);
        onTicketUpdated();
      }
    } catch {
      setConvertError("Lỗi kết nối máy chủ");
    } finally {
      setConverting(false);
    }
  }

  async function handleDispatch() {
    if (!ticket || !targetProjectId) {
      setDispatchError("Vui lòng chọn dự án đích");
      return;
    }
    setDispatching(true);
    setDispatchError("");
    try {
      const res = await fetch(`/api/tickets/${ticket.id}/dispatch`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetProjectId }),
      });
      const data = await res.json();
      if (!res.ok) setDispatchError(data.error || "Không thể điều phối ticket");
      else {
        setDispatchModalOpen(false);
        onTicketUpdated();
      }
    } catch {
      setDispatchError("Lỗi kết nối khi điều phối ticket");
    } finally {
      setDispatching(false);
    }
  }

  async function handleDeleteAttachment(attachmentId: string) {
    const ok = await confirmAction({
      title: "Xóa tệp đính kèm",
      message: "Bạn có chắc chắn muốn xóa tệp đính kèm này?",
      confirmLabel: "Xóa tệp",
      tone: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/attachments/${attachmentId}`, { method: "DELETE" });
    if (res.ok) onTicketUpdated();
  }

  async function handleUploadFiles(newFiles: UploadedFileItem[]) {
    if (!ticket) return;
    for (const file of newFiles.filter((f) => !f.id)) {
      await fetch("/api/attachments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketId: ticket.id, ...file }),
      });
    }
    onTicketUpdated();
  }

  useEffect(() => {
    if (!isOpen || !ticket) return;
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        if (convertModalOpen && !converting) { e.preventDefault(); void handleConvert(); return; }
        if (dispatchModalOpen && !dispatching) { e.preventDefault(); void handleDispatch(); return; }
      }
      if (e.altKey && e.key.toLowerCase() === "c" && !ticket?.convertedTaskId) {
        e.preventDefault(); setConvertModalOpen(true); return;
      }
      if (e.altKey && e.key.toLowerCase() === "d" && allProjects.length > 0) {
        e.preventDefault(); setDispatchModalOpen(true); return;
      }
      if (e.altKey && e.key.toLowerCase() === "l") {
        e.preventDefault(); copyTrackingLink(); return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(e.target) && !convertModalOpen && !dispatchModalOpen) {
        if (e.key.toLowerCase() === "j") { e.preventDefault(); onNavigateTicket?.("next"); }
        else if (e.key.toLowerCase() === "k") { e.preventDefault(); onNavigateTicket?.("prev"); }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return {
    status, priority, internalNotes, setInternalNotes, resolutionNotes, setResolutionNotes, savingNotes,
    newComment, setNewComment, isInternalOnly, setIsInternalOnly, sendingComment, commentInputRef,
    dispatchModalOpen, setDispatchModalOpen, targetProjectId, setTargetProjectId, dispatching, dispatchError,
    convertModalOpen, setConvertModalOpen, convertSprintId, setConvertSprintId, convertAssigneeId,
    setConvertAssigneeId, convertStatus, setConvertStatus, convertCustomTitle, setConvertCustomTitle,
    converting, convertError, copiedLink, copyTrackingLink,
    handleQuickUpdate, handleSaveNotes, handleAddComment, handleConvert, handleDispatch,
    handleDeleteAttachment, handleUploadFiles,
  };
}
