"use client";

import { Eye, FileSpreadsheet, Plus, Shield, Sparkles, Users, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MultiBoardData } from "@/lib/types";

export function BoardLoadingSkeleton({ projectPicker }: { projectPicker: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-background">
      <div className="flex h-11 sm:h-14 shrink-0 items-center justify-between border-b border-line px-2.5 sm:px-5 gap-2 bg-surface/40">
        <div className="flex items-center gap-2 min-w-0">
          {projectPicker}
          <div className="h-4 w-24 rounded bg-surface-2 animate-pulse" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-7 w-20 rounded-lg bg-surface-2 animate-pulse" />
          <div className="h-7 w-24 rounded-lg bg-surface-2 animate-pulse" />
        </div>
      </div>

      <div className="flex items-center border-b border-line bg-surface/50 px-2.5 sm:px-5 py-2 gap-2 overflow-x-auto no-scrollbar">
        <div className="h-8 w-48 rounded-lg bg-surface-2 animate-pulse shrink-0" />
        <div className="h-8 w-32 rounded-lg bg-surface-2 animate-pulse shrink-0" />
        <div className="h-8 w-28 rounded-lg bg-surface-2 animate-pulse shrink-0" />
        <div className="h-8 w-28 rounded-lg bg-surface-2 animate-pulse shrink-0" />
      </div>

      <div className="flex flex-1 gap-4 p-4 overflow-hidden">
        {[1, 2, 3, 4].map((col) => (
          <div key={col} className="w-80 shrink-0 rounded-2xl border border-line bg-surface/40 p-2.5 space-y-3">
            <div className="flex items-center justify-between px-2 py-1">
              <div className="h-4 w-24 rounded bg-surface-2 animate-pulse" />
              <div className="h-4 w-6 rounded-full bg-surface-2 animate-pulse" />
            </div>
            <div className="space-y-2.5">
              {[1, 2, 3].map((card) => (
                <div key={card} className="rounded-xl border border-line bg-surface/80 p-3.5 space-y-2.5">
                  <div className="flex justify-between">
                    <div className="h-3 w-16 rounded bg-surface-2 animate-pulse" />
                    <div className="h-3 w-8 rounded bg-surface-2 animate-pulse" />
                  </div>
                  <div className="h-4 w-full rounded bg-surface-2 animate-pulse" />
                  <div className="h-3 w-3/4 rounded bg-surface-2 animate-pulse" />
                  <div className="flex justify-between pt-2 border-t border-line/40">
                    <div className="h-3 w-12 rounded bg-surface-2 animate-pulse" />
                    <div className="h-5 w-5 rounded-full bg-surface-2 animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BoardHeader({
  projectPicker,
  singleProject,
  readOnlyProjects,
  activeSprint,
  connected,
  membersCount,
  canCreateAny,
  onOpenMembers,
  onOpenNotion,
  onOpenImport,
  onNewTask,
}: {
  projectPicker: React.ReactNode;
  singleProject: MultiBoardData["projects"][number] | null;
  readOnlyProjects: MultiBoardData["projects"];
  activeSprint: MultiBoardData["sprints"][number] | null;
  connected: boolean;
  membersCount: number;
  canCreateAny: boolean;
  onOpenMembers: () => void;
  onOpenNotion: () => void;
  onOpenImport?: () => void;
  onNewTask: () => void;
}) {
  return (
    <>
      {readOnlyProjects.length > 0 && (
        <div className="flex items-center justify-center gap-2 bg-amber-500/15 border-b border-amber-500/30 py-1.5 px-4 text-xs text-amber-700">
          <Eye className="h-3.5 w-3.5 text-amber-600 shrink-0" />
          {singleProject ? (
            <span>
              Bạn đang xem dự án ở chế độ <strong>Người xem (Viewer)</strong> — không thể tạo, chỉnh sửa hoặc kéo thả công việc.
            </span>
          ) : (
            <span className="truncate">
              Chế độ <strong>Người xem (Viewer)</strong> ở dự án{" "}
              <strong>{readOnlyProjects.map((p) => p.key).join(", ")}</strong> — không thể chỉnh sửa hoặc kéo thả task của các dự án này.
            </span>
          )}
        </div>
      )}

      <div className="flex h-10 sm:h-12 shrink-0 items-center justify-between border-b border-line px-2.5 sm:px-4 gap-2 sm:gap-2.5 bg-surface/40 backdrop-blur-md">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          {projectPicker}

          {activeSprint && (
            <span
              className="hidden sm:flex rounded-full bg-accent/15 border border-accent/30 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-accent items-center gap-1.5 shrink-0 max-w-[200px] md:max-w-[320px] lg:max-w-[420px]"
              title={`Sprint đang chạy: ${activeSprint.name}`}
            >
              <Sparkles className="h-3 w-3 shrink-0 text-accent" />
              <span className="truncate">{activeSprint.name}</span>
            </span>
          )}

          {singleProject?.currentRole && (
            <span className="hidden md:flex rounded-md bg-surface-2 border border-line px-2 py-0.5 text-[10px] font-bold text-muted font-mono items-center gap-1 shrink-0">
              <Shield className="h-3 w-3 text-accent" />
              {singleProject.currentRole}
            </span>
          )}

          <div
            className={`hidden sm:flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 ${
              connected
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-600/25 dark:border-emerald-500/20"
                : "bg-surface-2 text-muted border border-line"
            }`}
          >
            {connected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            <span>{connected ? "Realtime Live" : "Mất kết nối"}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {singleProject && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={onOpenMembers}
                className="h-8.5 sm:h-9 px-2.5 sm:px-3 text-xs font-semibold border-line bg-surface hover:bg-surface-2 shadow-sm rounded-xl flex items-center gap-1.5"
                title="Quản lý thành viên"
              >
                <Users className="h-3.5 w-3.5 text-accent" />
                <span className="hidden sm:inline">Thành viên ({membersCount})</span>
                <span className="sm:hidden">{membersCount}</span>
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={onOpenNotion}
                className="h-8.5 sm:h-9 px-2.5 sm:px-3 text-xs font-semibold border-neutral-700 bg-neutral-900 hover:bg-neutral-800 shadow-sm rounded-xl flex items-center gap-1.5 text-white"
                title="Notion Hub"
              >
                <span className="flex h-3.5 w-3.5 sm:h-4 sm:w-4 items-center justify-center rounded bg-neutral-800 text-[9px] sm:text-[10px] font-bold text-white border border-neutral-700">
                  N
                </span>
                <span className="hidden sm:inline">Notion Hub</span>
              </Button>
            </>
          )}

          {canCreateAny && onOpenImport && (
            <Button
              size="sm"
              variant="outline"
              onClick={onOpenImport}
              className="h-8.5 sm:h-9 px-2.5 sm:px-3 text-xs font-semibold border-line bg-surface hover:bg-surface-2 shadow-sm rounded-xl flex items-center gap-1.5"
              title="Import Task/Sprint từ Excel (.xlsx)"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Import Excel</span>
            </Button>
          )}

          {canCreateAny ? (
            <Button
              size="sm"
              onClick={onNewTask}
              className="h-8.5 sm:h-9 px-3 sm:px-3.5 text-xs font-bold bg-accent hover:bg-accent/90 text-white shadow-md shadow-accent/25 rounded-xl"
            >
              <Plus className="h-3.5 w-3.5 sm:mr-1" />
              <span className="hidden sm:inline">Task mới</span>
              <span className="sm:hidden">Tạo</span>
            </Button>
          ) : (
            <span className="rounded-lg bg-surface-2 px-2 py-1 text-xs text-muted font-medium flex items-center gap-1 border border-line">
              <Eye className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Chỉ xem</span>
            </span>
          )}
        </div>
      </div>
    </>
  );
}
