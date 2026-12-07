"use client";

import { Ban, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCancelledAtVi } from "@/lib/date-input";
import type { MultiBoardData, TaskDto } from "@/lib/types";

export function CancelledArchiveTable({
  tasks,
  projectById,
  onOpenTask,
  onBackToBoard,
}: {
  tasks: TaskDto[];
  projectById: Map<string, MultiBoardData["projects"][number]>;
  onOpenTask: (taskId: string) => void;
  onBackToBoard: () => void;
}) {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 md:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-8 w-8 rounded-xl bg-slate-500/15 border border-slate-500/30 flex items-center justify-center text-slate-600">
            <Ban className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-foreground">
              Danh sách công việc đã hủy ({tasks.length})
            </h2>
            <p className="text-[11px] text-muted">
              Các công việc này đã bị hủy và không tính vào KPI, tiến độ hoặc quá hạn.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onBackToBoard}
          className="h-8 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Quay lại Board 5 cột</span>
        </Button>
      </div>

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/60 py-14 px-4 text-center space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-slate-500/10 border border-slate-500/20 flex items-center justify-center text-slate-500">
            <Ban className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-foreground">Không có công việc đã hủy nào</p>
            <p className="text-xs text-muted">
              Thử thay đổi bộ lọc tìm kiếm hoặc quay lại bảng Kanban 5 cột làm việc.
            </p>
          </div>
          <Button
            type="button"
            onClick={onBackToBoard}
            className="h-8.5 px-4 text-xs font-bold bg-accent hover:bg-accent/90 text-white cursor-pointer"
          >
            Quay lại Board 5 cột
          </Button>
        </div>
      ) : (
        <>
          <div className="hidden md:block rounded-2xl border border-line bg-surface overflow-hidden shadow-xs">
            <table className="w-full table-fixed border-collapse text-xs">
              <thead className="bg-surface-2/70 border-b border-line text-[11px] font-bold uppercase tracking-wider text-muted">
                <tr>
                  <th className="w-[96px] px-3 py-2.5 text-left align-middle">Mã việc</th>
                  <th className="w-[24%] px-3 py-2.5 text-left align-middle">Tiêu đề công việc</th>
                  <th className="w-[32%] px-3 py-2.5 text-left align-middle">Lý do hủy</th>
                  <th className="w-[16%] px-3 py-2.5 text-left align-middle">Người phụ trách</th>
                  <th className="w-[125px] px-3 py-2.5 text-left align-middle">Ngày hủy</th>
                  <th className="w-[110px] px-3 py-2.5 text-right align-middle">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {tasks.map((t) => {
                  const proj = projectById.get(t.projectId);
                  return (
                    <tr
                      key={t.id}
                      onClick={() => onOpenTask(t.id)}
                      className="hover:bg-surface-2/50 transition-colors cursor-pointer"
                    >
                      <td className="px-3 py-2.5 align-middle font-mono font-bold text-muted">
                        {proj ? `${proj.key}-${t.number}` : `#${t.number}`}
                      </td>
                      <td className="px-3 py-2.5 align-middle">
                        <div className="font-semibold text-foreground truncate" title={t.title}>
                          {t.title}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 align-middle">
                        <div className="text-muted line-clamp-2" title={t.cancelReason ?? ""}>
                          {t.cancelReason || "—"}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 align-middle">
                        {t.assignee ? (
                          <span className="inline-flex items-center gap-1.5 text-foreground font-medium truncate">
                            <span
                              className="h-5 w-5 rounded-full text-[9px] font-bold text-white inline-flex items-center justify-center shrink-0"
                              style={{ backgroundColor: t.assignee.avatarColor }}
                            >
                              {t.assignee.name.slice(0, 2).toUpperCase()}
                            </span>
                            <span className="truncate">{t.assignee.name}</span>
                          </span>
                        ) : (
                          <span className="text-muted">Chưa giao</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 align-middle text-muted font-mono text-[11px]">
                        {t.cancelledAt ? formatCancelledAtVi(t.cancelledAt) : "—"}
                      </td>
                      <td className="px-3 py-2.5 align-middle text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenTask(t.id);
                          }}
                          className="h-7 px-2.5 rounded-lg border border-line bg-surface hover:bg-surface-2 text-[11px] font-semibold text-foreground inline-flex items-center cursor-pointer"
                        >
                          Mở chi tiết
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-2.5">
            {tasks.map((t) => {
              const proj = projectById.get(t.projectId);
              return (
                <div
                  key={t.id}
                  onClick={() => onOpenTask(t.id)}
                  className="rounded-xl border border-line bg-surface p-3 space-y-2 cursor-pointer hover:border-line-strong"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-mono font-bold text-muted">
                        {proj ? `${proj.key}-${t.number}` : `#${t.number}`}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-500/15 text-slate-600 border border-slate-500/30">
                        <Ban className="h-2.5 w-2.5" />
                        Đã hủy
                      </span>
                    </div>
                    <span className="text-[10.5px] font-mono text-muted">
                      {t.cancelledAt ? formatCancelledAtVi(t.cancelledAt) : ""}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-foreground line-clamp-2">{t.title}</div>
                  {t.cancelReason && (
                    <div className="rounded-lg bg-slate-500/8 border border-slate-500/20 px-2.5 py-1.5 text-[11px] text-muted">
                      Lý do: {t.cancelReason}
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[11px] text-muted pt-1 border-t border-line/50">
                    <span>{t.assignee ? t.assignee.name : "Chưa giao"}</span>
                    <span className="font-semibold text-accent">Mở chi tiết →</span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
