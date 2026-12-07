"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, RefreshCw, Search, WifiOff, X } from "lucide-react";
import {
  getOfflineSyncedAt,
  readOfflineSopDocs,
  saveDesktopOfflineCache,
  searchOfflineSopDocs,
  type CachedDesktopTaskItem,
  type CachedSopDocItem,
} from "@/lib/desktop-sop-cache";
import type { TaskDto } from "@/lib/types";

interface DesktopSopOfflinePanelProps {
  open: boolean;
  projectId: string | null;
  projectName?: string;
  tasks: TaskDto[];
  onClose: () => void;
}

export function DesktopSopOfflinePanel({
  open,
  projectId,
  projectName,
  tasks,
  onClose,
}: DesktopSopOfflinePanelProps) {
  const [docs, setDocs] = useState<CachedSopDocItem[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  const syncNow = useCallback(async () => {
    if (!projectId) return;
    setSyncing(true);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}/docs?sopOnly=true`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { docs?: Array<Record<string, unknown>> };
        const cachedTasks: CachedDesktopTaskItem[] = tasks.map((t) => ({
          id: t.id,
          projectId: t.projectId,
          number: t.number,
          title: t.title,
          status: t.status,
          priority: t.priority,
          subtasks: (t.subtasks ?? []).map((s) => ({ id: s.id, title: s.title, isDone: s.done })),
          updatedAt: t.updatedAt ?? new Date().toISOString(),
        }));
        const snapshot = await saveDesktopOfflineCache(projectId, data.docs ?? [], cachedTasks);
        setDocs(snapshot.sopDocs);
        setSyncedAt(snapshot.syncedAt);
        setIsOffline(false);
        return;
      }
    } catch {
      setIsOffline(true);
    } finally {
      setSyncing(false);
    }

    // Fallback đọc tức thì < 30ms từ IndexedDB Offline SOP Cache
    const offlineDocs = await readOfflineSopDocs(projectId);
    setDocs(offlineDocs);
    setSyncedAt(getOfflineSyncedAt(projectId));
  }, [projectId, tasks]);

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    void (async () => {
      const cached = await readOfflineSopDocs(projectId);
      if (!cancelled) {
        setDocs(cached);
        setSyncedAt(getOfflineSyncedAt(projectId));
      }
      if (!cancelled && typeof navigator !== "undefined" && navigator.onLine !== false) {
        await syncNow();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectId, syncNow]);

  const filteredDocs = useMemo(() => searchOfflineSopDocs(docs, query), [docs, query]);
  const selectedDoc = useMemo(
    () => filteredDocs.find((d) => d.id === selectedDocId) ?? filteredDocs[0] ?? null,
    [filteredDocs, selectedDocId]
  );

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex h-[78vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="h-4 w-4 text-[#D94814] shrink-0" />
            <h2 className="text-sm font-bold text-foreground truncate">
              Tài liệu SOP Ngoại tuyến — {projectName ?? "Dự án"}
            </h2>
            {isOffline && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                <WifiOff className="h-3 w-3" /> Đọc từ IndexedDB
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {syncedAt && (
              <span className="hidden sm:inline text-[11px] text-muted">
                Đồng bộ: {new Date(syncedAt).toLocaleTimeString("vi-VN")}
              </span>
            )}
            <button
              type="button"
              onClick={() => void syncNow()}
              disabled={syncing}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-2.5 text-xs font-medium text-foreground hover:bg-surface cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              Đồng bộ SOP
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng SOP ngoại tuyến"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-2 text-muted hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid flex-1 grid-cols-1 md:grid-cols-12 overflow-hidden">
          <div className="flex flex-col border-b md:border-b-0 md:border-r border-line md:col-span-4 overflow-hidden">
            <div className="p-2.5 border-b border-line">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm nhanh SOP ngoại tuyến..."
                  className="w-full rounded-lg border border-line bg-background py-1.5 pl-8 pr-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-[#D94814]"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredDocs.length === 0 ? (
                <p className="p-3 text-xs text-muted">
                  Chưa có tài liệu nào gắn cờ SOP trong dự án này.
                </p>
              ) : (
                filteredDocs.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setSelectedDocId(doc.id)}
                    className={`w-full rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                      selectedDoc?.id === doc.id
                        ? "bg-[#D94814]/15 text-[#D94814] font-semibold"
                        : "hover:bg-surface-2 text-foreground"
                    }`}
                  >
                    <div className="truncate text-xs">{doc.title}</div>
                    <div className="mt-0.5 text-[10px] text-muted">v{doc.version} • SOP Hiện trường</div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="md:col-span-8 overflow-y-auto p-4 bg-background">
            {selectedDoc ? (
              <article className="space-y-3">
                <div className="border-b border-line pb-2">
                  <h3 className="text-base font-bold text-foreground">{selectedDoc.title}</h3>
                  <p className="text-[11px] text-muted">
                    Phiên bản v{selectedDoc.version} • Lưu sẵn ngoại tuyến IndexedDB
                  </p>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs leading-6 text-foreground">
                  {selectedDoc.contentMarkdown || "(Tài liệu trống)"}
                </pre>
              </article>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-muted">
                Chọn một tài liệu SOP ở cột trái để đọc ngoại tuyến.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
