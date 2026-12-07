"use client";

import * as React from "react";
import { Layers } from "lucide-react";
import type { BoardProjectDto, TaskDependencyDto, TaskDto } from "@/lib/types";
import { findBridgeCandidates, flattenWbsTree, GANTT_PX_PER_DAY, type GanttZoom } from "@/lib/plan06-ui-logic";
import { cn } from "@/lib/utils";
import { GanttToolbar } from "./gantt-toolbar";
import { GanttWbsTree } from "./gantt-wbs-tree";
import { GanttCanvasLayer } from "./gantt-canvas-layer";
import { GanttDagBridgeDialog, type BridgePair } from "./gantt-dag-bridge-dialog";
import { VerticalAgendaTimeline } from "@/components/mobile/vertical-agenda-timeline";

export interface GanttViewProps {
  projectId: string | null;
  tasks: TaskDto[];
  projectById: Map<string, BoardProjectDto>;
  onOpenTask: (taskId: string) => void;
  onReload: () => void;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const ROW_HEIGHT = 40;

export function GanttView({ projectId, tasks, projectById, onOpenTask, onReload }: GanttViewProps) {
  const [zoom, setZoom] = React.useState<GanttZoom>("week");
  const [showCriticalPath, setShowCriticalPath] = React.useState(true);
  const [showBaseline, setShowBaseline] = React.useState(true);
  const [collapsedIds, setCollapsedIds] = React.useState<Set<string>>(() => new Set());
  const [edges, setEdges] = React.useState<TaskDependencyDto[]>([]);
  const [criticalTaskIds, setCriticalTaskIds] = React.useState<Set<string>>(() => new Set());
  const [cycleFlashEdge, setCycleFlashEdge] = React.useState<{ fromId: string; toId: string } | null>(null);
  const [toastMsg, setToastMsg] = React.useState<{ text: string; tone: "err" | "ok" } | null>(null);
  const [bridgeDialog, setBridgeDialog] = React.useState<{ cancelledLabel: string; pairs: BridgePair[] } | null>(null);
  const [bridging, setBridging] = React.useState(false);
  const [isMobile, setIsMobile] = React.useState(false);

  const treeScrollRef = React.useRef<HTMLDivElement | null>(null);
  const canvasScrollRef = React.useRef<HTMLDivElement | null>(null);
  const syncingRef = React.useRef(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const loadCriticalPath = React.useCallback(async () => {
    if (!projectId) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/critical-path`);
      if (!res.ok) return;
      const json = await res.json();
      setCriticalTaskIds(new Set<string>(json.criticalPathTaskIds ?? json.criticalTaskIds ?? []));
      if (Array.isArray(json.edges)) setEdges(json.edges);
    } catch {
      // ignore transient network errors
    }
  }, [projectId]);

  React.useEffect(() => {
    void loadCriticalPath();
  }, [loadCriticalPath, tasks.length]);

  const rows = React.useMemo(() => flattenWbsTree(tasks, collapsedIds), [tasks, collapsedIds]);

  const { rangeStartMs, totalDays } = React.useMemo(() => {
    const now = Date.now();
    let minMs = now - 7 * DAY_MS;
    let maxMs = now + 45 * DAY_MS;
    for (const t of tasks) {
      const s = new Date(t.startedAt ?? t.createdAt).getTime();
      const e = t.dueDate ? new Date(t.dueDate).getTime() : s + 3 * DAY_MS;
      if (!Number.isNaN(s) && s < minMs) minMs = s - 5 * DAY_MS;
      if (!Number.isNaN(e) && e > maxMs) maxMs = e + 10 * DAY_MS;
    }
    return { rangeStartMs: minMs, totalDays: Math.max(30, Math.ceil((maxMs - minMs) / DAY_MS)) };
  }, [tasks]);

  const syncScroll = (source: "tree" | "canvas", top: number) => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    const target = source === "tree" ? canvasScrollRef.current : treeScrollRef.current;
    if (target) target.scrollTop = top;
    requestAnimationFrame(() => { syncingRef.current = false; });
  };

  const handleCreateDependency = async (blockerId: string, blockedId: string) => {
    if (!projectId) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks/${blockerId}/dependencies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blockerTaskId: blockerId, blockedTaskId: blockedId, type: "FINISH_TO_START" }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 422) {
        setCycleFlashEdge({ fromId: blockerId, toId: blockedId });
        setToastMsg({ text: json.error || "Phát hiện vòng lặp DAG (EC-03)! Không thể tạo phụ thuộc.", tone: "err" });
        setTimeout(() => setCycleFlashEdge(null), 2600);
        return;
      }
      if (!res.ok) {
        setToastMsg({ text: json.error || "Không thể tạo liên kết DAG", tone: "err" });
        return;
      }
      setToastMsg({ text: "Đã tạo liên kết phụ thuộc DAG", tone: "ok" });
      await loadCriticalPath();
    } catch {
      setToastMsg({ text: "Lỗi kết nối khi tạo liên kết DAG", tone: "err" });
    }
  };

  const openBridgeCheck = () => {
    const taskMap = new Map(tasks.map((t) => [t.id, t]));
    const cancelled = tasks.find((t) => t.status === "CANCELLED");
    if (!cancelled) {
      setToastMsg({ text: "Không có đầu việc trung gian nào bị hủy cần nối cầu.", tone: "ok" });
      return;
    }
    const pairs: BridgePair[] = findBridgeCandidates(cancelled.id, edges).map((p) => {
      const a = taskMap.get(p.blockerTaskId);
      const c = taskMap.get(p.blockedTaskId);
      return {
        ...p,
        blockerLabel: a ? `#${a.number} ${a.title}` : p.blockerTaskId,
        blockedLabel: c ? `#${c.number} ${c.title}` : p.blockedTaskId,
      };
    });
    setBridgeDialog({ cancelledLabel: `#${cancelled.number} ${cancelled.title}`, pairs });
  };

  const confirmBridge = async () => {
    if (!projectId || !bridgeDialog) return;
    setBridging(true);
    try {
      for (const p of bridgeDialog.pairs) {
        await fetch(`/api/projects/${projectId}/tasks/${p.blockerTaskId}/dependencies`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ blockerTaskId: p.blockerTaskId, blockedTaskId: p.blockedTaskId }),
        });
      }
      setBridgeDialog(null);
      setToastMsg({ text: `Đã nối bắc cầu ${bridgeDialog.pairs.length} cặp phụ thuộc`, tone: "ok" });
      await loadCriticalPath();
      onReload();
    } finally {
      setBridging(false);
    }
  };

  if (isMobile) {
    return <VerticalAgendaTimeline tasks={tasks} projectById={projectById} onOpenTask={onOpenTask} onMutated={onReload} />;
  }

  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden bg-background">
      <GanttToolbar
        zoom={zoom}
        onChangeZoom={setZoom}
        showCriticalPath={showCriticalPath}
        onToggleCriticalPath={() => setShowCriticalPath((v) => !v)}
        criticalCount={criticalTaskIds.size}
        showBaseline={showBaseline}
        onToggleBaseline={() => setShowBaseline((v) => !v)}
        onOpenBridgeCheck={openBridgeCheck}
      />

      {toastMsg && (
        <div className={cn("flex items-center justify-between px-3 py-1.5 text-xs font-semibold border-b", toastMsg.tone === "err" ? "bg-red-500/10 border-red-500/30 text-[#DC2626] dark:text-red-300" : "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300")}>
          <span className="inline-flex items-center gap-1.5"><Layers className="h-3.5 w-3.5" /><span>{toastMsg.text}</span></span>
          <button type="button" onClick={() => setToastMsg(null)} className="text-[11px] underline cursor-pointer">Đóng</button>
        </div>
      )}

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <GanttWbsTree
          rows={rows}
          projectById={projectById}
          rowHeight={ROW_HEIGHT}
          width={310}
          scrollRef={treeScrollRef}
          onScrollSync={(top) => syncScroll("tree", top)}
          collapsedIds={collapsedIds}
          onToggleCollapse={(id) => setCollapsedIds((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; })}
          criticalTaskIds={criticalTaskIds}
          showBaseline={showBaseline}
          onOpenTask={onOpenTask}
        />
        <GanttCanvasLayer
          rows={rows}
          edges={edges}
          criticalTaskIds={criticalTaskIds}
          showCriticalPath={showCriticalPath}
          showBaseline={showBaseline}
          rangeStartMs={rangeStartMs}
          totalDays={totalDays}
          pxPerDay={GANTT_PX_PER_DAY[zoom]}
          rowHeight={ROW_HEIGHT}
          scrollRef={canvasScrollRef}
          onScrollSync={(top) => syncScroll("canvas", top)}
          cycleFlashEdge={cycleFlashEdge}
          onCreateDependency={handleCreateDependency}
          onOpenTask={onOpenTask}
        />
      </div>

      {bridgeDialog && (
        <GanttDagBridgeDialog
          open
          cancelledTaskLabel={bridgeDialog.cancelledLabel}
          pairs={bridgeDialog.pairs}
          submitting={bridging}
          onConfirmBridge={confirmBridge}
          onClose={() => setBridgeDialog(null)}
        />
      )}
    </div>
  );
}
