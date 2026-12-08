"use client";

import type { TaskDto } from "@/lib/types";
import { normalizedStore, type DeltaSyncPayload } from "./normalized-store";

export interface DeltaSyncOptions {
  since?: string;
  limit?: number;
  fetcher?: typeof fetch;
}

export async function syncProjectDelta(
  projectId: string,
  options: DeltaSyncOptions = {}
): Promise<DeltaSyncPayload | null> {
  const fetcher = options.fetcher ?? fetch;
  const state = normalizedStore.getState();
  const since =
    options.since ??
    state.syncCursorByProject[projectId] ??
    new Date(0).toISOString();
  const limit = options.limit ?? 200;

  let cursor: string | null = null;
  let lastPayload: DeltaSyncPayload | null = null;
  let safetyCounter = 0;

  while (safetyCounter < 20) {
    safetyCounter += 1;
    const params = new URLSearchParams({
      projectId,
      since,
      limit: String(limit),
    });
    if (cursor) params.set("cursor", cursor);

    const headers: Record<string, string> = {};
    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("flowboard_session")
          : null;
      if (token) headers.Authorization = `Bearer ${token}`;
    } catch {
      // Ignore storage access errors
    }

    const res = await fetcher(`/api/sync/delta?${params.toString()}`, {
      credentials: "same-origin",
      headers,
    });
    if (!res.ok) return lastPayload;

    const payload = (await res.json()) as DeltaSyncPayload;
    normalizedStore.applyDelta(payload, projectId);
    lastPayload = payload;

    if (payload.hasMore && payload.nextCursor) {
      cursor = payload.nextCursor;
    } else {
      break;
    }
  }

  return lastPayload;
}

export interface BoardSseHandle {
  close: () => void;
}

export function connectBoardSse(
  projectIds: string[],
  options: {
    onEvent?: (eventName: string, data: unknown) => void;
    onReconnected?: () => void;
  } = {}
): BoardSseHandle {
  if (typeof window === "undefined" || typeof EventSource === "undefined") {
    return { close: () => {} };
  }

  let closed = false;
  let retryDelayMs = 1000;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let source: EventSource | null = null;
  let hasConnectedOnce = false;

  const query = projectIds.length
    ? `?projects=${encodeURIComponent(projectIds.join(","))}`
    : "";
  const url = `/api/board/stream${query}`;

  const connect = () => {
    if (closed) return;
    source = new EventSource(url);

    source.onopen = () => {
      retryDelayMs = 1000;
      if (hasConnectedOnce) {
        options.onReconnected?.();
        for (const pid of projectIds) {
          void syncProjectDelta(pid);
        }
      }
      hasConnectedOnce = true;
    };

    const handleMessage = (raw: string) => {
      try {
        const parsed = JSON.parse(raw) as {
          type?: string;
          task?: TaskDto;
          taskId?: string;
          projectId?: string;
        };
        if (parsed.task) {
          normalizedStore.upsertTasks([parsed.task]);
        } else if (parsed.type === "task:deleted" && parsed.taskId) {
          normalizedStore.removeTasks([parsed.taskId]);
        } else if (parsed.projectId) {
          void syncProjectDelta(parsed.projectId);
        }
        options.onEvent?.(parsed.type ?? "message", parsed);
      } catch {
        // Ignore malformed heartbeat frames
      }
    };

    source.onmessage = (ev) => handleMessage(ev.data);
    source.addEventListener("task:updated", (ev) =>
      handleMessage((ev as MessageEvent).data)
    );
    source.addEventListener("task:created", (ev) =>
      handleMessage((ev as MessageEvent).data)
    );
    source.addEventListener("task:deleted", (ev) =>
      handleMessage((ev as MessageEvent).data)
    );

    source.onerror = () => {
      source?.close();
      source = null;
      if (closed) return;
      reconnectTimer = setTimeout(() => {
        retryDelayMs = Math.min(30000, retryDelayMs * 2);
        connect();
      }, retryDelayMs);
    };
  };

  connect();

  return {
    close: () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      source?.close();
      source = null;
    },
  };
}
