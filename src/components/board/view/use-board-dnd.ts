"use client";

import { useCallback, useState } from "react";
import {
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { BOARD_COLUMN_STATUSES } from "@/lib/constants";
import { invalidateTaskRelatedCaches } from "@/lib/tab-cache";
import type { MultiBoardData, TaskDto } from "@/lib/types";

export function useBoardDnd({
  data,
  boardApiUrl,
  isReadOnlyTask,
  setData,
  loadBoard,
  onAutoFillStartedAt,
}: {
  data: MultiBoardData | null;
  boardApiUrl: string;
  isReadOnlyTask: (task: TaskDto | undefined | null) => boolean;
  setData: (updater: MultiBoardData | null | ((prev: MultiBoardData | null) => MultiBoardData | null)) => void;
  loadBoard: () => Promise<MultiBoardData | null>;
  onAutoFillStartedAt: (taskNumber: number) => void;
}) {
  const [activeTask, setActiveTask] = useState<TaskDto | null>(null);

  const touchSensor = useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } });
  const pointerSensor = useSensor(PointerSensor, { activationConstraint: { distance: 4 } });
  const keyboardSensor = useSensor(KeyboardSensor);
  const sensors = useSensors(touchSensor, pointerSensor, keyboardSensor);

  const collisionDetectionStrategy: CollisionDetection = useCallback((args) => {
    const pointerCollisions = pointerWithin(args);
    return pointerCollisions.length > 0 ? pointerCollisions : closestCorners(args);
  }, []);

  const handleDragStart = (event: DragStartEvent) => {
    const task = data?.tasks.find((t) => t.id === event.active.id);
    if (isReadOnlyTask(task)) return;
    setActiveTask(task ?? null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over || !data) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    const activeTaskItem = data.tasks.find((t) => t.id === activeId);
    const overTaskItem = data.tasks.find((t) => t.id === overId);
    if (!activeTaskItem || isReadOnlyTask(activeTaskItem)) return;

    const targetStatus = overTaskItem
      ? overTaskItem.status
      : BOARD_COLUMN_STATUSES.some((s) => s.id === overId)
      ? overId
      : null;

    if (!targetStatus) return;

    if (activeTaskItem.status === targetStatus) {
      if (!overTaskItem || overTaskItem.projectId !== activeTaskItem.projectId) return;
      setData((prev) => {
        if (!prev) return prev;
        const activeIndex = prev.tasks.findIndex((t) => t.id === activeId);
        const overIndex = prev.tasks.findIndex((t) => t.id === overId);
        if (activeIndex < 0 || overIndex < 0 || activeIndex === overIndex) return prev;
        return {
          ...prev,
          tasks: arrayMove(prev.tasks, activeIndex, overIndex),
        };
      });
      return;
    }

    setData((prev) => {
      if (!prev) return prev;
      const activeIndex = prev.tasks.findIndex((t) => t.id === activeId);
      const overIndex = overTaskItem ? prev.tasks.findIndex((t) => t.id === overId) : prev.tasks.length;
      const newTasks = [...prev.tasks];
      newTasks[activeIndex] = { ...newTasks[activeIndex], status: targetStatus };
      return {
        ...prev,
        tasks: arrayMove(newTasks, activeIndex, overIndex < 0 ? activeIndex : overIndex),
      };
    });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over || !data) return;

    const taskId = String(active.id);
    const overId = String(over.id);
    const task = data.tasks.find((t) => t.id === taskId);
    if (!task || isReadOnlyTask(task)) return;

    const overTask = data.tasks.find((t) => t.id === overId);
    const newStatus = overTask
      ? overTask.status
      : BOARD_COLUMN_STATUSES.some((s) => s.id === overId)
      ? overId
      : null;
    if (!newStatus) return;

    const sameProjectOverTask = overTask && overTask.projectId === task.projectId ? overTask : null;
    const columnTasks = data.tasks
      .filter((t) => t.projectId === task.projectId && t.status === newStatus && t.id !== taskId)
      .sort((a, b) => a.position - b.position);

    let newPosition = task.position;
    if (sameProjectOverTask && sameProjectOverTask.id !== task.id) {
      const overIndex = columnTasks.findIndex((t) => t.id === sameProjectOverTask.id);
      if (overIndex >= 0) {
        const isMovingDown = task.status === newStatus && task.position < sameProjectOverTask.position;
        if (isMovingDown) {
          const nextTask = columnTasks[overIndex + 1];
          const nextPos = nextTask ? nextTask.position : sameProjectOverTask.position + 1000;
          newPosition = (sameProjectOverTask.position + nextPos) / 2;
          if (newPosition <= sameProjectOverTask.position) {
            newPosition = sameProjectOverTask.position + 1;
          }
        } else {
          const prevTask = columnTasks[overIndex - 1];
          const prevPos = prevTask ? prevTask.position : sameProjectOverTask.position - 1000;
          newPosition = (prevPos + sameProjectOverTask.position) / 2;
          if (newPosition >= sameProjectOverTask.position) {
            newPosition = sameProjectOverTask.position - 1;
          }
        }
      } else {
        newPosition = sameProjectOverTask.position + 500;
      }
    } else if (!sameProjectOverTask) {
      const lastTask = columnTasks[columnTasks.length - 1];
      newPosition = lastTask ? lastTask.position + 1000 : 1000;
    }

    setData((prev) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === taskId ? { ...t, status: newStatus, position: newPosition } : t
            ),
          }
        : prev
    );

    try {
      const res = await fetch(`/api/projects/${task.projectId}/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ status: newStatus, position: newPosition }),
      });
      if (!res.ok) {
        await loadBoard();
      } else {
        const json = await res.json().catch(() => null);
        const serverTask = json?.task as TaskDto | undefined;
        if (serverTask) {
          setData((prev) =>
            prev ? { ...prev, tasks: prev.tasks.map((t) => (t.id === taskId ? serverTask : t)) } : prev
          );
          if (!task.startedAt && serverTask.startedAt && newStatus === "IN_PROGRESS") {
            onAutoFillStartedAt(task.number);
          }
        }
        invalidateTaskRelatedCaches(task.projectId, { keepKey: boardApiUrl });
      }
    } catch (err) {
      console.error("Lỗi cập nhật task:", err);
      await loadBoard();
    }
  };

  return {
    activeTask,
    sensors,
    collisionDetectionStrategy,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
  };
}
