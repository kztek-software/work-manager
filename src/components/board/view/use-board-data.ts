"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { canCreateTask, isViewer } from "@/lib/permissions";
import { useTabCache } from "@/lib/tab-cache";
import type { MemberDto, MultiBoardData, TaskDto, TaskProjectTag } from "@/lib/types";

export function useBoardData(isClient: boolean, projectsParam: string) {
  const [connected, setConnected] = useState(false);
  const [prevProjectsParam, setPrevProjectsParam] = useState(projectsParam);
  if (projectsParam !== prevProjectsParam) {
    setPrevProjectsParam(projectsParam);
    setConnected(false);
  }

  const boardApiUrl = `/api/board?projects=${encodeURIComponent(projectsParam)}`;
  const fetchBoard = useCallback(async (): Promise<MultiBoardData> => {
    const headers: Record<string, string> = {};
    try {
      const token = localStorage.getItem("flowboard_session");
      if (token) headers.Authorization = `Bearer ${token}`;
    } catch {}
    const res = await fetch(boardApiUrl, { credentials: "same-origin", headers });
    if (!res.ok) throw new Error("Failed to load board tasks");
    return await res.json();
  }, [boardApiUrl]);

  const { data, loading, mutate: setData, revalidate: loadBoard } = useTabCache<MultiBoardData>(
    isClient ? boardApiUrl : null,
    fetchBoard,
    { staleTime: 15000 }
  );

  useEffect(() => {
    if (!isClient) return;
    const es = new EventSource(`/api/board/stream?projects=${encodeURIComponent(projectsParam)}`);
    let errorCount = 0;
    let reloadTimer: ReturnType<typeof setTimeout> | null = null;
    es.onopen = () => { errorCount = 0; setConnected(true); };
    es.onerror = () => { setConnected(false); errorCount++; if (es.readyState === EventSource.CLOSED || errorCount >= 5) es.close(); };
    es.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "CONNECTED") { setConnected(true); return; }
        if (typeof msg.type === "string" && msg.type.startsWith("TICKET_")) return;
        if (reloadTimer) clearTimeout(reloadTimer);
        reloadTimer = setTimeout(() => { reloadTimer = null; void loadBoard(); }, 400);
      } catch {}
    };
    return () => { if (reloadTimer) clearTimeout(reloadTimer); es.close(); };
  }, [isClient, projectsParam, loadBoard]);

  const isMulti = (data?.projects.length ?? 0) > 1;
  const singleProject = !isMulti ? data?.projects[0] ?? null : null;
  const projectById = useMemo(() => new Map((data?.projects ?? []).map((p) => [p.id, p])), [data?.projects]);
  const projectTags = useMemo<Record<string, TaskProjectTag> | undefined>(
    () => (data && data.projects.length > 1 ? Object.fromEntries(data.projects.map((p) => [p.id, { key: p.key, name: p.name }])) : undefined),
    [data]
  );
  const membersByProject = useMemo(() => {
    const map: Record<string, MemberDto[]> = {};
    for (const m of data?.members ?? []) (map[m.projectId] ??= []).push(m);
    return map;
  }, [data?.members]);

  const readOnlyProjectIds = useMemo(
    () => new Set((data?.projects ?? []).filter((p) => isViewer(p.currentRole)).map((p) => p.id)),
    [data?.projects]
  );
  const creatableProjects = useMemo(
    () => (data?.projects ?? []).filter((p) => canCreateTask(p.currentRole)),
    [data?.projects]
  );
  const isReadOnlyTask = useCallback(
    (task: TaskDto | undefined | null) => !task || readOnlyProjectIds.has(task.projectId),
    [readOnlyProjectIds]
  );

  const quickAssign = useCallback(async (taskId: string, uid: string | null) => {
    const task = data?.tasks.find((t) => t.id === taskId);
    if (!task || isReadOnlyTask(task)) return;
    const targetMember = (membersByProject[task.projectId] ?? []).find((m) => m.user.id === uid)?.user || null;
    setData((prev) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === taskId
                ? { ...t, assigneeId: uid, assignee: targetMember ? { id: targetMember.id, name: targetMember.name, avatarColor: targetMember.avatarColor } : null }
                : t
            ),
          }
        : prev
    );
    try {
      const res = await fetch(`/api/projects/${task.projectId}/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ assigneeId: uid }),
      });
      if (!res.ok) await loadBoard();
    } catch {
      await loadBoard();
    }
  }, [data?.tasks, membersByProject, isReadOnlyTask, loadBoard, setData]);

  return {
    data,
    loading,
    connected,
    boardApiUrl,
    setData,
    loadBoard,
    isMulti,
    singleProject,
    projectById,
    projectTags,
    membersByProject,
    readOnlyProjectIds,
    creatableProjects,
    isReadOnlyTask,
    quickAssign,
  };
}
