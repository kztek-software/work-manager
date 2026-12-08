"use client";

import * as React from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import type { BoardProjectDto, TaskDto } from "@/lib/types";
import { isVnHolidayOrWeekend } from "@/lib/plan06-ui-logic";
import { cn } from "@/lib/utils";
import { VerticalAgendaTimeline } from "@/components/mobile/vertical-agenda-timeline";

export interface CalendarViewProps {
  tasks: TaskDto[];
  projectById: Map<string, BoardProjectDto>;
  onOpenTask: (taskId: string) => void;
  onReload: () => void;
}

type CalendarMode = "month" | "week";
const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function startOfWeekMonday(d: Date): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function CalendarView({ tasks, projectById, onOpenTask, onReload }: CalendarViewProps) {
  const [mode, setMode] = React.useState<CalendarMode>("month");
  const [cursor, setCursor] = React.useState<Date>(() => new Date());
  const [dragTaskId, setDragTaskId] = React.useState<string | null>(null);
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const days = React.useMemo(() => {
    const list: Date[] = [];
    if (mode === "week") {
      const start = startOfWeekMonday(cursor);
      for (let i = 0; i < 7; i += 1) {
        const dt = new Date(start);
        dt.setDate(start.getDate() + i);
        list.push(dt);
      }
      return list;
    }
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const gridStart = startOfWeekMonday(first);
    for (let i = 0; i < 42; i += 1) {
      const dt = new Date(gridStart);
      dt.setDate(gridStart.getDate() + i);
      list.push(dt);
    }
    return list;
  }, [cursor, mode]);

  const tasksByYmd = React.useMemo(() => {
    const map = new Map<string, TaskDto[]>();
    for (const task of tasks) {
      if (task.status === "CANCELLED") continue;
      const anchor = task.dueDate ?? task.startedAt;
      if (!anchor) continue;
      const key = toYmd(new Date(anchor));
      const arr = map.get(key) ?? [];
      arr.push(task);
      map.set(key, arr);
    }
    return map;
  }, [tasks]);

  const navigate = (delta: number) => {
    setCursor((prev) => {
      const next = new Date(prev);
      if (mode === "week") next.setDate(prev.getDate() + delta * 7);
      else next.setMonth(prev.getMonth() + delta);
      return next;
    });
  };

  const handleDropOnDay = async (ymd: string) => {
    if (!dragTaskId) return;
    const task = tasks.find((t) => t.id === dragTaskId);
    setDragTaskId(null);
    if (!task) return;
    await fetch(`/api/projects/${task.projectId}/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dueDate: new Date(`${ymd}T17:00:00`).toISOString() }),
    });
    onReload();
  };

  if (isMobile) {
    return (
      <VerticalAgendaTimeline
        tasks={tasks}
        projectById={projectById}
        onOpenTask={onOpenTask}
        onMutated={onReload}
      />
    );
  }

  const todayYmd = toYmd(new Date());

  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/60 px-3 py-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Kỳ trước"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-foreground hover:bg-surface-2 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date())}
            className="inline-flex h-8 items-center justify-center rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-foreground hover:bg-surface-2 cursor-pointer"
          >
            Hôm nay
          </button>
          <button
            type="button"
            onClick={() => navigate(1)}
            aria-label="Kỳ sau"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-foreground hover:bg-surface-2 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="ml-2 inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
            <CalendarIcon className="h-4 w-4 text-accent" />
            <span>
              Tháng {cursor.getMonth() + 1} / {cursor.getFullYear()}
            </span>
          </span>
        </div>

        <div className="inline-flex items-center rounded-xl border border-line bg-surface-2/60 p-0.5">
          {(["month", "week"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                "inline-flex h-7 items-center justify-center rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer",
                mode === m
                  ? "bg-[#D94814] text-white"
                  : "text-muted hover:text-foreground hover:bg-surface"
              )}
            >
              {m === "month" ? "Tháng" : "Tuần"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-line bg-surface-2/60 text-center text-[11px] font-bold text-muted shrink-0">
        {WEEKDAYS.map((w) => (
          <div key={w} className="border-r border-line/50 py-1.5 last:border-r-0">
            {w}
          </div>
        ))}
      </div>

      <div
        className={cn(
          "grid flex-1 min-h-0 grid-cols-7 overflow-y-auto",
          mode === "month" ? "auto-rows-[minmax(108px,1fr)]" : "auto-rows-[minmax(360px,1fr)]"
        )}
      >
        {days.map((d) => {
          const ymd = toYmd(d);
          const dayTasks = tasksByYmd.get(ymd) ?? [];
          const isCurrentMonth = d.getMonth() === cursor.getMonth();
          const isToday = ymd === todayYmd;
          const isOff = isVnHolidayOrWeekend(d);

          return (
            <div
              key={ymd}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => void handleDropOnDay(ymd)}
              className={cn(
                "flex flex-col border-b border-r border-line/60 p-1.5 transition-colors",
                isOff && "bg-surface-2/40",
                !isCurrentMonth && mode === "month" && "opacity-55",
                isToday && "ring-1 ring-inset ring-accent/60 bg-accent/5"
              )}
            >
              <div className="mb-1 flex items-center justify-between">
                <span
                  className={cn(
                    "inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[11px] font-mono tabular-nums font-bold",
                    isToday ? "bg-[#D94814] text-white" : "text-muted"
                  )}
                >
                  {d.getDate()}
                </span>
                {dayTasks.length > 0 && (
                  <span className="text-[10px] font-mono tabular-nums text-muted">
                    {dayTasks.length}
                  </span>
                )}
              </div>

              <div className="space-y-1 overflow-y-auto">
                {dayTasks.slice(0, mode === "week" ? 12 : 3).map((task) => {
                  const proj = projectById.get(task.projectId);
                  return (
                    <button
                      key={task.id}
                      type="button"
                      draggable
                      onDragStart={() => setDragTaskId(task.id)}
                      onClick={() => onOpenTask(task.id)}
                      className="flex w-full items-center gap-1 rounded-md border border-line bg-surface px-1.5 py-1 text-left text-[11px] font-medium text-foreground hover:border-accent/60 cursor-pointer"
                    >
                      <span className="font-mono text-[10px] font-bold text-accent shrink-0">
                        {proj?.key ?? "KZ"}-{task.number}
                      </span>
                      <span className="truncate">{task.title}</span>
                    </button>
                  );
                })}
                {mode === "month" && dayTasks.length > 3 && (
                  <p className="px-1 text-[10px] font-semibold text-muted">
                    +{dayTasks.length - 3} việc khác
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
