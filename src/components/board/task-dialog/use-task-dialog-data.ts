"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ActivityDto, CommentDto } from "@/lib/types";

export function useTaskDialogData(projectId: string, taskId: string, onChanged: () => void) {
  const [comments, setComments] = useState<CommentDto[]>([]);
  const [activity, setActivity] = useState<ActivityDto[]>([]);
  const [activityTotal, setActivityTotal] = useState(0);
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [loadedTaskId, setLoadedTaskId] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<{ id: string; name: string } | null>(null);
  const [, setTimeTick] = useState(0);

  const onChangedRef = useRef(onChanged);
  useEffect(() => { onChangedRef.current = onChanged; }, [onChanged]);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingIncludeCommentsRef = useRef(false);
  const commentsSeqRef = useRef(0);
  const activitySeqRef = useRef(0);

  const fetchCommentsAndActivity = useCallback(async (opts?: { onlyActivity?: boolean }) => {
    if (!projectId || !taskId) return;
    const onlyActivity = Boolean(opts?.onlyActivity);
    const activitySeq = ++activitySeqRef.current;
    const commentsSeq = onlyActivity ? commentsSeqRef.current : ++commentsSeqRef.current;
    setLoadingActivity(true);
    try {
      const url = onlyActivity
        ? `/api/projects/${projectId}/tasks/${taskId}/comments?only=activity`
        : `/api/projects/${projectId}/tasks/${taskId}/comments`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (!onlyActivity && commentsSeq === commentsSeqRef.current) {
        setComments(Array.isArray(data.comments) ? data.comments : []);
      }
      if (activitySeq === activitySeqRef.current) {
        const next = Array.isArray(data.activity) ? data.activity : [];
        setActivity(next);
        setActivityTotal(typeof data.activityTotal === "number" ? data.activityTotal : next.length);
      }
    } catch {} finally {
      if (activitySeq === activitySeqRef.current) setLoadingActivity(false);
    }
  }, [projectId, taskId]);

  const scheduleRefresh = useCallback((opts?: { includeComments?: boolean }) => {
    if (opts?.includeComments) pendingIncludeCommentsRef.current = true;
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => {
      refreshTimerRef.current = null;
      const includeComments = pendingIncludeCommentsRef.current;
      pendingIncludeCommentsRef.current = false;
      void fetchCommentsAndActivity({ onlyActivity: !includeComments });
    }, 200);
  }, [fetchCommentsAndActivity]);

  useEffect(() => {
    if (!projectId || !taskId) return;
    const controller = new AbortController();
    const activitySeq = ++activitySeqRef.current;
    const commentsSeq = ++commentsSeqRef.current;
    fetch(`/api/projects/${projectId}/tasks/${taskId}/comments`, { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || controller.signal.aborted) return;
        if (commentsSeq === commentsSeqRef.current) setComments(Array.isArray(data.comments) ? data.comments : []);
        if (activitySeq === activitySeqRef.current) {
          const next = Array.isArray(data.activity) ? data.activity : [];
          setActivity(next);
          setActivityTotal(typeof data.activityTotal === "number" ? data.activityTotal : next.length);
        }
      })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setLoadedTaskId(taskId); });
    return () => {
      controller.abort();
      pendingIncludeCommentsRef.current = false;
      if (refreshTimerRef.current) { clearTimeout(refreshTimerRef.current); refreshTimerRef.current = null; }
    };
  }, [projectId, taskId]);

  useEffect(() => {
    const t = setInterval(() => setTimeTick((n) => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!projectId || !taskId) return;
    const es = new EventSource(`/api/projects/${projectId}/stream`);
    let errorCount = 0;
    es.onopen = () => { errorCount = 0; };
    es.onerror = () => { errorCount++; if (es.readyState === EventSource.CLOSED || errorCount >= 5) es.close(); };
    es.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "TASK_CHANGED" && msg.taskId === taskId) {
          scheduleRefresh({ includeComments: true });
          onChangedRef.current();
        }
      } catch {}
    };
    return () => es.close();
  }, [projectId, taskId, scheduleRefresh]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => { if (!cancelled && d.user) setCurrentUser({ id: d.user.id, name: d.user.name }); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  return {
    comments,
    setComments,
    activity,
    setActivity,
    activityTotal,
    setActivityTotal,
    loadingActivity,
    isLoadingActivity: loadingActivity || loadedTaskId !== taskId,
    currentUser,
    fetchCommentsAndActivity,
    scheduleRefresh,
  };
}
