"use client";

import type React from "react";
import { invalidateTaskRelatedCaches } from "@/lib/tab-cache";
import { useKzToast } from "@/components/ui/kz-toast";
import type { TaskDto } from "@/lib/types";
import {
  resolveRescheduleDueDate,
  type MyWorkData,
  type MyWorkTask,
  type ReschedulePreset,
} from "./my-work-types";

export function useMyWorkActions({
  mutateMyWork,
  refreshMyWork,
}: {
  mutateMyWork: (updater: (prev: MyWorkData | null) => MyWorkData | null) => void;
  refreshMyWork: () => void;
}) {
  const { pushToast } = useKzToast();

  const patchTaskStatus = async (task: TaskDto, nextStatus: string) => {
    mutateMyWork((prev) => {
      if (!prev) return prev;
      const updated = prev.tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              status: nextStatus,
              completedAt: nextStatus === "DONE" ? new Date().toISOString() : null,
            }
          : t
      );
      return {
        ...prev,
        tasks: updated,
        stats: {
          ...prev.stats,
          done: updated.filter((t) => t.status === "DONE").length,
          inProgress: updated.filter((t) => t.status === "IN_PROGRESS").length,
          todo: updated.filter((t) => t.status === "TODO" || t.status === "BACKLOG").length,
        },
      };
    });
    try {
      const res = await fetch(`/api/projects/${task.projectId}/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) invalidateTaskRelatedCaches(task.projectId, { keepKey: "/api/my-work" });
    } finally {
      refreshMyWork();
    }
  };

  const toggleTaskStatus = async (task: TaskDto, e: React.MouseEvent) => {
    e.stopPropagation();
    if (task.status === "CANCELLED") return;
    await patchTaskStatus(task, task.status === "DONE" ? "IN_PROGRESS" : "DONE");
  };

  const handleSwipeComplete = (task: MyWorkTask) => {
    if (task.status === "DONE" || task.status === "CANCELLED") return;
    const prevStatus = task.status;
    void patchTaskStatus(task, "DONE");
    pushToast({
      title: `Đã hoàn thành ${task.project.key}-${task.number}`,
      description: task.title,
      variant: "success",
      durationMs: 5000,
      undoLabel: "Hoàn tác",
      onUndo: () => patchTaskStatus(task, prevStatus),
    });
  };

  const handleReschedule = async (task: MyWorkTask, preset: ReschedulePreset) => {
    const nextDue = resolveRescheduleDueDate(preset);
    mutateMyWork((prev) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.map((t) => (t.id === task.id ? { ...t, dueDate: nextDue } : t)),
          }
        : prev
    );
    try {
      await fetch(`/api/projects/${task.projectId}/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dueDate: nextDue }),
      });
      invalidateTaskRelatedCaches(task.projectId, { keepKey: "/api/my-work" });
      pushToast({ title: `Đã cập nhật hạn ${task.project.key}-${task.number}`, variant: "info" });
    } finally {
      refreshMyWork();
    }
  };

  const handleQuickAssign = async (task: TaskDto, newAssigneeId: string) => {
    mutateMyWork((prev) => {
      if (!prev) return prev;
      const updatedUnassigned = (prev.unassignedTasks ?? []).filter((t) => t.id !== task.id);
      return {
        ...prev,
        unassignedTasks: updatedUnassigned,
        stats: { ...prev.stats, unassigned: updatedUnassigned.length },
      };
    });
    try {
      await fetch(`/api/projects/${task.projectId}/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assigneeId: newAssigneeId }),
      });
      invalidateTaskRelatedCaches(task.projectId, { keepKey: "/api/my-work" });
      pushToast({ title: "Đã giao lại người phụ trách", variant: "success" });
    } finally {
      refreshMyWork();
    }
  };

  return {
    toggleTaskStatus,
    handleSwipeComplete,
    handleReschedule,
    handleQuickAssign,
  };
}
