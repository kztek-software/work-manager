"use client";

import * as React from "react";
import { AlertTriangle, GripVertical, RefreshCw, Users } from "lucide-react";
import type { BoardProjectDto, TaskDto } from "@/lib/types";
import { classifyWorkloadPercent } from "@/lib/plan06-ui-logic";
import { cn } from "@/lib/utils";

interface WorkloadCell {
  weekStart: string;
  estimatedHours: number;
  loggedHours: number;
  capacityHours: number;
  utilizationPercent: number;
  taskCount: number;
}

interface WorkloadRow {
  user: { id: string; name: string; email?: string; avatarColor?: string };
  role: string;
  cells: WorkloadCell[];
}

export interface WorkloadHeatmapProps {
  projectId: string | null;
  tasks: TaskDto[];
  projectById: Map<string, BoardProjectDto>;
  onOpenTask: (taskId: string) => void;
  onReload: () => void;
}

export function WorkloadHeatmap({
  projectId,
  tasks,
  projectById,
  onOpenTask,
  onReload,
}: WorkloadHeatmapProps) {
  const [weeks, setWeeks] = React.useState<string[]>([]);
  const [rows, setRows] = React.useState<WorkloadRow[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [dragTaskId, setDragTaskId] = React.useState<string | null>(null);
  const [dropUserId, setDropUserId] = React.useState<string | null>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);

  const loadWorkload = React.useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/workload?weeks=4`);
      if (!res.ok) return;
      const json = await res.json();
      setWeeks(json.weeks ?? []);
      setRows(json.rows ?? []);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  React.useEffect(() => {
    void loadWorkload();
  }, [loadWorkload, tasks.length]);

  const handleDropToMember = async (targetUserId: string, targetName: string) => {
    setDropUserId(null);
    if (!dragTaskId || !projectId) return;
    const task = tasks.find((t) => t.id === dragTaskId);
    setDragTaskId(null);
    if (!task || task.assigneeId === targetUserId) return;

    const res = await fetch(`/api/projects/${projectId}/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assigneeId: targetUserId }),
    });
    if (res.ok) {
      setStatusMsg(`Đã điều phối #${task.number} sang ${targetName}`);
      await loadWorkload();
      onReload();
    }
  };

  if (!projectId) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-xs text-muted">
        Vui lòng chọn 1 dự án cụ thể để xem biểu đồ phân bổ tải trọng nhân sự (Workload Heatmap).
      </div>
    );
  }

  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/60 px-4 py-2 shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Users className="h-4 w-4 text-accent" />
            <span>Cân bằng tải nhân sự (kéo-thả việc để san tải)</span>
          </span>
          <div className="flex items-center gap-1.5 text-[10px] font-semibold">
            <span className="inline-flex items-center rounded px-1.5 py-0.5 bg-slate-500/15 text-slate-600 dark:text-slate-300">&lt;50% Trống</span>
            <span className="inline-flex items-center rounded px-1.5 py-0.5 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">50–95% Chuẩn</span>
            <span className="inline-flex items-center rounded px-1.5 py-0.5 bg-amber-500/15 text-amber-800 dark:text-amber-300">96–110% Căng</span>
            <span className="inline-flex items-center rounded px-1.5 py-0.5 bg-red-500/15 text-[#DC2626] dark:text-red-300">&gt;110% Quá tải</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadWorkload()}
          disabled={loading}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-foreground hover:bg-surface-2 cursor-pointer"
        >
          <RefreshCw className={cn("h-3.5 w-3.5 text-accent", loading && "animate-spin")} />
          <span>Làm mới</span>
        </button>
      </div>

      {statusMsg && (
        <div className="border-b border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      <div className="flex-1 overflow-auto p-4">
        <table className="w-full table-auto border-collapse rounded-xl border border-line bg-surface text-xs">
          <thead>
            <tr className="border-b border-line bg-surface-2/70 text-left text-[11px] font-bold uppercase text-muted">
              <th className="px-3 py-2.5 w-[240px]">Nhân sự</th>
              {weeks.map((w) => (
                <th key={w} className="px-3 py-2.5 text-center font-mono tabular-nums">
                  Tuần {w}
                </th>
              ))}
              <th className="px-3 py-2.5">Công việc đang giữ (kéo để san tải)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const memberTasks = tasks.filter(
                (t) => t.assigneeId === row.user.id && t.status !== "CANCELLED" && t.status !== "DONE"
              );
              const isOverloaded = row.cells.some((c) => c.utilizationPercent > 110);

              return (
                <tr
                  key={row.user.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDropUserId(row.user.id);
                  }}
                  onDragLeave={() => setDropUserId((cur) => (cur === row.user.id ? null : cur))}
                  onDrop={() => void handleDropToMember(row.user.id, row.user.name)}
                  className={cn(
                    "border-b border-line/70 transition-colors",
                    dropUserId === row.user.id && "bg-accent/10 ring-1 ring-inset ring-accent"
                  )}
                >
                  <td className="px-3 py-2.5 align-top">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                        style={{ backgroundColor: row.user.avatarColor || "#D94814" }}
                      >
                        {row.user.name.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="truncate font-semibold text-foreground">{row.user.name}</span>
                          {isOverloaded && (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                          )}
                        </div>
                        <span className="text-[10px] text-muted">{row.role}</span>
                      </div>
                    </div>
                  </td>

                  {row.cells.map((cell) => {
                    const cls = classifyWorkloadPercent(cell.utilizationPercent);
                    return (
                      <td key={cell.weekStart} className="px-2 py-2 text-center align-middle">
                        <div
                          className={cn(
                            "mx-auto flex flex-col items-center justify-center rounded-lg border px-2 py-1.5 font-mono tabular-nums",
                            cls.cellClass
                          )}
                          title={`${cls.label} • Ước lượng ${cell.estimatedHours}h / Đã log ${cell.loggedHours}h / Năng lực ${cell.capacityHours}h`}
                        >
                          <span className="text-xs font-bold">{cell.utilizationPercent}%</span>
                          <span className="text-[10px] opacity-85">
                            {cell.estimatedHours}h/{cell.capacityHours}h
                          </span>
                        </div>
                      </td>
                    );
                  })}

                  <td className="px-3 py-2 align-top">
                    <div className="flex flex-wrap gap-1.5">
                      {memberTasks.slice(0, 6).map((task) => {
                        const proj = projectById.get(task.projectId);
                        return (
                          <button
                            key={task.id}
                            type="button"
                            draggable
                            onDragStart={() => setDragTaskId(task.id)}
                            onClick={() => onOpenTask(task.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-2 px-2 py-1 text-[11px] font-medium text-foreground hover:border-accent cursor-grab active:cursor-grabbing"
                          >
                            <GripVertical className="h-3 w-3 text-muted shrink-0" />
                            <span className="font-mono font-bold text-accent">
                              {proj?.key ?? "KZ"}-{task.number}
                            </span>
                            <span className="max-w-[140px] truncate">{task.title}</span>
                          </button>
                        );
                      })}
                      {memberTasks.length === 0 && (
                        <span className="text-[11px] text-muted">Thả công việc vào dòng này để giao</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
