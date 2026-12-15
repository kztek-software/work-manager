"use client";

import { useEffect, useState } from "react";
import { Clock, GitCommitHorizontal, GitMerge, GitPullRequest, Loader2, Users } from "lucide-react";
import type { ProjectGitActivity } from "@/lib/github/project-activity";

const STALE_OPTIONS = [3, 7, 14, 30];

/**
 * Hoạt động code 30 ngày (commit / PR có gắn task) + PR mở lâu chưa merge (Phase 3.4).
 */
export function ProjectGitActivityPanel({ projectId, projectKey }: { projectId: string; projectKey: string }) {
  const [staleDays, setStaleDays] = useState(7);
  const [data, setData] = useState<ProjectGitActivity | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/projects/${projectId}/git-activity?staleDays=${staleDays}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled) {
          setData(d);
          setLoading(false);
        }
      })
      .catch(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [projectId, staleDays]);

  if (loading && !data) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted py-3">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tải hoạt động code...
      </div>
    );
  }
  if (!data) return null;

  const max = Math.max(1, ...data.days.map((d) => d.commits + d.prMerged));
  const totals = [
    { label: "Commit", value: data.totals.commits, Icon: GitCommitHorizontal },
    { label: "PR mở mới", value: data.totals.prOpened, Icon: GitPullRequest },
    { label: "PR đã merge", value: data.totals.prMerged, Icon: GitMerge },
    { label: "Người đóng góp", value: data.totals.contributors, Icon: Users },
  ];
  const fmtDay = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

  return (
    <div className="space-y-3 pt-2 border-t border-line/60">
      <div className="text-xs font-bold text-[#251C53]">Hoạt động code 30 ngày</div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {totals.map((t) => (
          <div key={t.label} className="rounded-lg border border-line px-2.5 py-1.5 flex items-center gap-2">
            <t.Icon className="h-4 w-4 text-[#4A3F8C] shrink-0" />
            <div>
              <div className="text-base font-black leading-none text-[#251C53]">{t.value}</div>
              <div className="text-[10px] text-muted">{t.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Cột theo ngày: commit (navy nhạt) + PR merge (cam) xếp chồng */}
      <div>
        <div className="flex items-end gap-[3px] h-16" role="img" aria-label={`Biểu đồ commit và PR merge theo ngày, tổng ${data.totals.commits} commit`}>
          {data.days.map((d) => {
            const total = d.commits + d.prMerged;
            return (
              <div
                key={d.date}
                className="flex-1 flex flex-col justify-end h-full group"
                title={`${fmtDay(d.date)}: ${d.commits} commit · ${d.prOpened} PR mở · ${d.prMerged} PR merge`}
              >
                {total === 0 ? (
                  <div className="h-[2px] rounded-sm bg-[#CBCBCB]/60" />
                ) : (
                  <>
                    {d.prMerged > 0 && <div className="rounded-t-sm bg-[#F05922]" style={{ height: `${(d.prMerged / max) * 100}%` }} />}
                    {d.commits > 0 && (
                      <div className={`bg-[#4A3F8C] group-hover:bg-[#251C53] ${d.prMerged ? "" : "rounded-t-sm"}`} style={{ height: `${(d.commits / max) * 100}%` }} />
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-[10px] text-muted mt-1">
          <span>{fmtDay(data.days[0].date)}</span>
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[#4A3F8C]" /> Commit</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[#F05922]" /> PR merge</span>
          </span>
          <span>Hôm nay</span>
        </div>
        <div className="text-[10px] text-muted mt-0.5">Chỉ tính commit / PR có mã task {projectKey}-… (đã liên kết với công việc).</div>
      </div>

      {/* PR mở lâu */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold text-[#251C53] flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-accent" /> PR mở quá {staleDays} ngày ({data.stalePullRequests.length})
          </div>
          <select
            value={staleDays}
            onChange={(e) => setStaleDays(Number(e.target.value))}
            className="h-7 rounded-md border border-line bg-surface px-1.5 text-[11px]"
            aria-label="Ngưỡng số ngày PR mở"
          >
            {STALE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                &gt; {n} ngày
              </option>
            ))}
          </select>
        </div>
        {data.stalePullRequests.length === 0 ? (
          <div className="text-[11px] text-muted">Không có PR nào mở quá {staleDays} ngày.</div>
        ) : (
          <ul className="space-y-1">
            {data.stalePullRequests.map((p) => (
              <li key={p.htmlUrl} className="rounded-lg border border-line px-2.5 py-1.5">
                <div className="flex items-start gap-2">
                  <a href={p.htmlUrl} target="_blank" rel="noreferrer" className="min-w-0 flex-1 text-[11.5px] font-semibold text-foreground hover:text-accent break-words">
                    #{p.number} {p.title}
                  </a>
                  <span className={`shrink-0 rounded px-1.5 py-px text-[10px] font-bold ${p.ageDays >= staleDays * 2 ? "bg-[#F05922] text-white" : "bg-[#FFAA80]/25 text-[#F05922]"}`}>
                    {p.ageDays} ngày
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] text-muted flex flex-wrap gap-x-2">
                  <span className="font-mono">{p.repoFullName}</span>
                  {p.authorLogin && <span>@{p.authorLogin}</span>}
                  <span>{p.reviewState === "APPROVED" ? "Đã duyệt, chưa merge" : p.reviewState === "CHANGES_REQUESTED" ? "Đang cần sửa" : "Chưa review"}</span>
                  {p.tasks.map((t) => (
                    <span key={t.id} className="font-mono text-[#4A3F8C]" title={t.title}>
                      {projectKey}-{t.number}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
