"use client";

import { useMemo } from "react";
import { AlertTriangle, GitMerge, GitPullRequest, GitPullRequestDraft } from "lucide-react";
import type { TaskDto } from "@/lib/types";
import { summarizeSprintGit } from "@/lib/github/task-git-summary";

/**
 * Khối GitHub của sprint (Phase 3.3): số PR mở / chờ review / đã merge
 * và cảnh báo task lệch trạng thái so với PR. Ẩn khi sprint chưa có PR nào.
 */
export function SprintGitSummary({
  tasks,
  projectKey,
  onSelectTask,
}: {
  tasks: TaskDto[];
  projectKey: string;
  onSelectTask: (taskId: string) => void;
}) {
  const s = useMemo(() => summarizeSprintGit(tasks), [tasks]);
  if (s.tasksWithPr === 0) return null;

  const stats = [
    { label: "PR đang mở", value: s.prOpen, Icon: GitPullRequest, cls: "text-[#4A3F8C]" },
    {
      label: "Chờ review",
      value: s.prAwaitingReview,
      Icon: GitPullRequest,
      cls: s.prAwaitingReview ? "text-[#F05922]" : "text-[#4A3F8C]",
      hint: s.prChangesRequested ? `${s.prChangesRequested} cần sửa` : undefined,
    },
    { label: "Nháp", value: s.prDraft, Icon: GitPullRequestDraft, cls: "text-muted" },
    { label: "Đã merge", value: s.prMerged, Icon: GitMerge, cls: "text-[#251C53]" },
  ];

  const warnings = [
    { key: "done-open", title: "Đã hoàn thành nhưng còn PR mở", items: s.doneWithOpenPr },
    { key: "merged-not-done", title: "PR đã merge nhưng task chưa hoàn thành", items: s.mergedNotDone },
  ].filter((w) => w.items.length > 0);

  return (
    <div className="rounded-xl border border-line bg-surface-2/30 p-2.5 space-y-2">
      <div className="flex items-center justify-between text-[11px] font-bold text-muted uppercase tracking-wider">
        <span className="flex items-center gap-1.5">
          <GitPullRequest className="h-3.5 w-3.5 text-accent" />
          GitHub ({s.tasksWithPr} việc có PR)
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {stats.map((st) => (
          <div key={st.label} className="rounded-lg bg-surface border border-line px-2.5 py-1.5 flex items-center gap-2">
            <st.Icon className={`h-4 w-4 shrink-0 ${st.cls}`} />
            <div className="min-w-0">
              <div className={`text-base font-black leading-none ${st.cls}`}>{st.value}</div>
              <div className="text-[10px] text-muted truncate">
                {st.label}
                {st.hint ? ` · ${st.hint}` : ""}
              </div>
            </div>
          </div>
        ))}
      </div>
      {warnings.map((w) => (
        <div key={w.key} className="rounded-lg border border-[#FFAA80] bg-[#FFAA80]/10 px-2.5 py-1.5 space-y-1">
          <div className="text-[11px] font-bold text-[#F05922] flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" /> {w.title} ({w.items.length})
          </div>
          <div className="flex flex-wrap gap-1">
            {w.items.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTask(t.id)}
                title={t.title}
                className="max-w-[260px] truncate rounded-md border border-line bg-surface px-1.5 py-0.5 text-[10.5px] font-semibold text-foreground hover:border-[#F05922] hover:text-[#F05922] cursor-pointer"
              >
                <span className="font-mono text-[#4A3F8C]">{projectKey}-{t.number}</span> {t.title}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
