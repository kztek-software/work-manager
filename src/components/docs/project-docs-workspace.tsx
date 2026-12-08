"use client";

import * as React from "react";
import { BookOpen, Download, FileText, History, Plus, Save, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/lib/permissions-context";
import { SlashEditor, type DocTaskSummary } from "./slash-editor";

interface ProjectDocItem {
  id: string;
  parentDocId: string | null;
  title: string;
  slug: string;
  contentMarkdown: string;
  isSop: boolean;
  version: number;
  updatedAt: string;
  revisions?: Array<{ id: string; version: number; changeSummary: string | null; createdAt: string }>;
}

export interface ProjectDocsWorkspaceProps {
  projectId: string;
  projectKey: string;
  initialTasks: DocTaskSummary[];
}

export function ProjectDocsWorkspace({
  projectId,
  projectKey,
  initialTasks,
}: ProjectDocsWorkspaceProps) {
  const { can } = usePermissions();
  const canEdit = can("docs.edit");
  const [docs, setDocs] = React.useState<ProjectDocItem[]>([]);
  const [tasks, setTasks] = React.useState<DocTaskSummary[]>(initialTasks);
  const [activeDocId, setActiveDocId] = React.useState<string | null>(null);
  const [title, setTitle] = React.useState("");
  const [markdown, setMarkdown] = React.useState("");
  const [isSop, setIsSop] = React.useState(false);
  const [revisions, setRevisions] = React.useState<ProjectDocItem["revisions"]>([]);
  const [showHistory, setShowHistory] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);

  const loadDocs = React.useCallback(async () => {
    const res = await fetch(`/api/projects/${projectId}/docs`);
    if (!res.ok) return;
    const json = await res.json();
    const list: ProjectDocItem[] = json.docs ?? [];
    setDocs(list);
    if (!activeDocId && list.length > 0) {
      setActiveDocId(list[0].id);
    }
  }, [projectId, activeDocId]);

  React.useEffect(() => {
    void loadDocs();
  }, [loadDocs]);

  React.useEffect(() => {
    if (!activeDocId) return;
    fetch(`/api/projects/${projectId}/docs/${activeDocId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!json?.doc) return;
        setTitle(json.doc.title);
        setMarkdown(json.doc.contentMarkdown ?? "");
        setIsSop(Boolean(json.doc.isSop));
        setRevisions(json.doc.revisions ?? []);
      })
      .catch(() => {});
  }, [projectId, activeDocId]);

  const handleCreateDoc = async () => {
    const res = await fetch(`/api/projects/${projectId}/docs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `Tài liệu mới ${docs.length + 1}`,
        contentMarkdown: "# Tài liệu dự án\n\nGõ `/task` để nhúng đầu việc sống.",
        isSop: false,
      }),
    });
    if (!res.ok) return;
    const json = await res.json();
    await loadDocs();
    if (json.doc?.id) setActiveDocId(json.doc.id);
  };

  const handleSave = async () => {
    if (!activeDocId) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/docs/${activeDocId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim() || "Không tiêu đề", contentMarkdown: markdown, isSop }),
      });
      if (res.ok) {
        setStatusMsg("Đã lưu tài liệu & ghi nhận phiên bản mới");
        await loadDocs();
      }
    } finally {
      setSaving(false);
    }
  };

  const exportUrl = (format: "docx" | "pdf") =>
    activeDocId ? `/api/projects/${projectId}/docs/${activeDocId}/export?format=${format}` : "#";

  return (
    <div className="flex h-full w-full min-w-0 flex-1 overflow-hidden bg-background">
      <aside className="flex w-60 shrink-0 flex-col border-r border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-bold text-foreground">
            <BookOpen className="h-4 w-4 shrink-0 text-accent" />
            <span className="truncate">Tài liệu dự án ({docs.length})</span>
          </span>
          {canEdit && (
            <button
              type="button"
              onClick={() => void handleCreateDoc()}
              title="Tạo trang tài liệu mới"
              className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-[#D94814] px-2 text-[11px] font-semibold text-white hover:bg-[#B83B0E] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Mới</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {docs.map((doc) => (
            <button
              key={doc.id}
              type="button"
              onClick={() => setActiveDocId(doc.id)}
              className={cn(
                "flex w-full items-center justify-between gap-1.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                activeDocId === doc.id
                  ? "bg-accent/15 font-bold text-accent"
                  : "text-foreground hover:bg-surface-2"
              )}
            >
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{doc.title}</span>
              </span>
              {doc.isSop && (
                <span className="shrink-0 rounded bg-emerald-500/15 px-1 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                  SOP
                </span>
              )}
            </button>
          ))}
          {docs.length === 0 && (
            <p className="p-4 text-center text-xs text-muted">
              Chưa có tài liệu nào. Nhấn &ldquo;Mới&rdquo; để khởi tạo.
            </p>
          )}
        </div>
      </aside>

      <main className="flex flex-1 min-w-0 flex-col overflow-hidden p-4 gap-3">
        {!activeDocId ? (
          <div className="flex flex-1 items-center justify-center text-xs text-muted">
            Chọn hoặc tạo một tài liệu để bắt đầu soạn thảo với Slash Editor.
          </div>
        ) : (
          <>
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                readOnly={!canEdit}
                className="min-w-[160px] flex-1 basis-48 rounded-xl border border-line bg-surface px-3 py-2 text-sm font-bold text-foreground focus:border-accent focus:outline-none"
                placeholder="Tiêu đề tài liệu..."
              />

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <label className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isSop}
                    disabled={!canEdit}
                    onChange={(e) => setIsSop(e.target.checked)}
                    className="accent-[#D94814]"
                  />
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>SOP Offline</span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowHistory((v) => !v)}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-foreground hover:bg-surface-2 cursor-pointer"
                >
                  <History className="h-3.5 w-3.5 text-accent" />
                  <span>Lịch sử ({revisions?.length ?? 0})</span>
                </button>

                <a
                  href={exportUrl("docx")}
                  className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-foreground hover:bg-surface-2"
                >
                  <Download className="h-3.5 w-3.5 text-sky-600" />
                  <span>.DOCX</span>
                </a>

                <a
                  href={exportUrl("pdf")}
                  className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-foreground hover:bg-surface-2"
                >
                  <Download className="h-3.5 w-3.5 text-[#DC2626]" />
                  <span>.PDF</span>
                </a>

                {canEdit && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSave()}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D94814] px-3 text-xs font-semibold text-white hover:bg-[#B83B0E] disabled:opacity-50 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{saving ? "Đang lưu..." : "Lưu"}</span>
                  </button>
                )}
              </div>
            </div>

            {statusMsg && (
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{statusMsg}</p>
            )}

            <div className="flex flex-1 min-h-0 min-w-0 gap-3 overflow-hidden">
              <SlashEditor
                projectId={projectId}
                projectKey={projectKey}
                docId={activeDocId}
                value={markdown}
                tasks={tasks}
                onChange={setMarkdown}
                onTaskCreatedAndLinked={(t) => setTasks((prev) => [t, ...prev])}
              />

              {showHistory && (
                <div className="w-64 shrink-0 overflow-y-auto rounded-xl border border-line bg-surface p-3 space-y-2">
                  <p className="text-xs font-bold text-foreground">Lịch sử phiên bản</p>
                  {(revisions ?? []).map((rev) => (
                    <div key={rev.id} className="rounded-lg border border-line/70 bg-surface-2/50 p-2 text-[11px]">
                      <div className="flex items-center justify-between font-mono font-bold text-accent">
                        <span>v{rev.version}</span>
                        <span className="text-[10px] text-muted">
                          {new Date(rev.createdAt).toLocaleDateString("vi-VN")}
                        </span>
                      </div>
                      <p className="mt-1 text-muted">{rev.changeSummary || "Cập nhật nội dung"}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
