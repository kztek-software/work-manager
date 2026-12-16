"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import {
  Check,
  Copy,
  GitBranch,
  GitCommitHorizontal,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  GitPullRequestDraft,
  Link2,
  Loader2,
  Plus,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { TaskDevInfo } from "@/lib/github/task-links";

type PullRequest = TaskDevInfo["pullRequests"][number];

/** Nhãn + màu trạng thái PR theo bộ màu KZTEK (không dùng đỏ). */
function prBadge(pr: PullRequest) {
  if (pr.state === "MERGED") return { label: "Đã merge", Icon: GitMerge, cls: "bg-[#251C53] text-white" };
  if (pr.state === "CLOSED") return { label: "Đã đóng", Icon: GitPullRequestClosed, cls: "bg-[#CBCBCB] text-[#251C53]" };
  if (pr.draft) return { label: "Nháp", Icon: GitPullRequestDraft, cls: "bg-surface-2 text-muted border border-line" };
  return { label: "Đang mở", Icon: GitPullRequest, cls: "bg-[#4A3F8C] text-white" };
}

function reviewBadge(state: string | null) {
  if (state === "APPROVED") return { label: "Đã duyệt", cls: "text-emerald-600 bg-emerald-500/10 border-emerald-500/30" };
  if (state === "CHANGES_REQUESTED") return { label: "Cần sửa", cls: "text-[#F05922] bg-[#FFAA80]/20 border-[#FFAA80]" };
  return null;
}

const ago = (iso: string) => formatDistanceToNow(new Date(iso), { addSuffix: true, locale: vi });

function RemoveButton({ show, busy, onClick }: { show: boolean; busy: boolean; onClick: () => void }) {
  if (!show) return null;
  return (
    <button
      type="button"
      title="Gỡ liên kết thủ công"
      disabled={busy}
      onClick={onClick}
      className="shrink-0 rounded p-0.5 text-muted hover:text-accent hover:bg-accent/10 cursor-pointer disabled:opacity-50"
    >
      <X className="h-3 w-3" />
    </button>
  );
}

/**
 * Khối "Phát triển" trong task: branch / pull request / commit GitHub đã liên kết,
 * sao chép tên branch gợi ý, liên kết tay bằng mã commit hoặc link GitHub.
 * Ẩn hoàn toàn khi dự án chưa gắn repository và task chưa có liên kết nào.
 */
export function TaskDevPanel({ projectId, taskId, refreshKey }: { projectId: string; taskId: string; refreshKey?: string }) {
  const api = `/api/projects/${projectId}/tasks/${taskId}/git`;
  const [info, setInfo] = useState<TaskDevInfo | null>(null);
  const [copied, setCopied] = useState(false);
  const [adding, setAdding] = useState(false);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(api).catch(() => null);
    if (res?.ok) setInfo(await res.json());
  }, [api]);

  useEffect(() => {
    let cancelled = false;
    fetch(api)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d) setInfo(d);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [api, refreshKey]);

  if (!info) return null;
  const hasLinks = info.branches.length + info.pullRequests.length + info.commits.length > 0;
  if (!info.enabled && !hasLinks) return null;

  async function copyBranch() {
    if (!info) return;
    await navigator.clipboard?.writeText(info.suggestedBranch).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function addLink(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setBusy(true);
    setMsg(null);
    const res = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setUrl("");
      setAdding(false);
      setMsg({ ok: true, text: data.message });
      await load();
    } else {
      setMsg({ ok: false, text: data.error || "Không liên kết được" });
    }
  }

  async function removeLink(linkId: string) {
    setBusy(true);
    setMsg(null);
    const res = await fetch(`${api}?linkId=${encodeURIComponent(linkId)}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) await load();
    else setMsg({ ok: false, text: data.error || "Không gỡ được liên kết" });
  }

  const multiRepo = info.repositories.length > 1;

  return (
    <div className="rounded-lg border border-line bg-surface p-2.5 space-y-2">
      <div className="flex items-center justify-between">
        <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted flex items-center gap-1.5">
          <GitBranch className="h-3 w-3 text-accent" /> Phát triển (GitHub)
        </div>
        {info.enabled && (
          <button
            type="button"
            onClick={() => {
              setAdding((v) => !v);
              setMsg(null);
            }}
            className="text-[10.5px] font-bold text-[#4A3F8C] hover:text-accent flex items-center gap-0.5 cursor-pointer"
          >
            <Plus className="h-3 w-3" /> Liên kết
          </button>
        )}
      </div>

      {/* Tên branch gợi ý */}
      {info.enabled && info.branches.every((b) => b.deleted) && (
        <button
          type="button"
          onClick={copyBranch}
          title="Sao chép tên branch gợi ý — commit/PR có mã task sẽ tự liên kết"
          className="w-full flex items-center gap-1.5 rounded-md border border-dashed border-line-strong bg-surface-2/60 px-2 py-1 text-left cursor-pointer hover:border-[#4A3F8C]"
        >
          <span className="min-w-0 flex-1 truncate font-mono text-[10.5px] text-foreground">{info.suggestedBranch}</span>
          {copied ? <Check className="h-3 w-3 text-emerald-600 shrink-0" /> : <Copy className="h-3 w-3 text-muted shrink-0" />}
        </button>
      )}

      {adding && (
        <form onSubmit={addLink} className="flex gap-1">
          <Input
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Dán mã commit (SHA) hoặc link PR / commit / branch"
            className="h-7.5 text-[11px] bg-surface-2 px-2 rounded-md"
          />
          <Button type="submit" size="sm" disabled={busy || !url.trim()} className="h-7.5 px-2 text-[11px] bg-accent hover:bg-accent/90 text-white rounded-md">
            {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Link2 className="h-3 w-3" />}
          </Button>
        </form>
      )}
      {msg && <div className={`text-[10.5px] font-medium ${msg.ok ? "text-emerald-600" : "text-accent"}`}>{msg.text}</div>}

      {/* Pull request */}
      {info.pullRequests.length > 0 && (
        <ul className="space-y-1">
          {info.pullRequests.map((pr) => {
            const b = prBadge(pr);
            const r = reviewBadge(pr.reviewState);
            return (
              <li key={pr.linkId} className="rounded-md border border-line/70 px-2 py-1.5">
                <div className="flex items-start gap-1.5">
                  <b.Icon className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#4A3F8C]" />
                  <a href={pr.htmlUrl} target="_blank" rel="noreferrer" className="min-w-0 flex-1 text-[11px] font-semibold text-foreground hover:text-accent leading-snug break-words">
                    #{pr.number} {pr.title}
                  </a>
                  <RemoveButton show={pr.source === "MANUAL"} busy={busy} onClick={() => removeLink(pr.linkId)} />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1 pl-5 text-[9.5px]">
                  <span className={`rounded px-1.5 py-px font-bold ${b.cls}`}>{b.label}</span>
                  {r && <span className={`rounded border px-1.5 py-px font-bold ${r.cls}`}>{r.label}</span>}
                  {pr.closing && <span className="rounded border border-line px-1.5 py-px font-semibold text-muted" title="Merge vào nhánh chính sẽ chuyển task sang Hoàn thành">đóng task khi merge</span>}
                  {(pr.additions != null || pr.deletions != null) && (
                    <span className="font-mono">
                      <span className="text-emerald-600">+{pr.additions ?? 0}</span> <span className="text-accent">−{pr.deletions ?? 0}</span>
                    </span>
                  )}
                  <span className="text-muted">
                    {pr.authorLogin ? `@${pr.authorLogin} · ` : ""}
                    {pr.mergedAt ? `merge ${ago(pr.mergedAt)}` : `mở ${ago(pr.openedAt)}`}
                    {multiRepo ? ` · ${pr.repoFullName}` : ""}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Branch */}
      {info.branches.length > 0 && (
        <ul className="space-y-0.5">
          {info.branches.map((br) => (
            <li key={br.linkId} className="flex items-center gap-1.5 text-[11px]">
              <GitBranch className="h-3 w-3 shrink-0 text-muted" />
              <a
                href={br.htmlUrl}
                target="_blank"
                rel="noreferrer"
                title={br.deleted ? "Branch đã bị xóa trên GitHub" : br.repoFullName}
                className={`min-w-0 flex-1 truncate font-mono hover:text-accent ${br.deleted ? "text-muted line-through" : "text-foreground"}`}
              >
                {br.name}
              </a>
              {multiRepo && <span className="shrink-0 text-[9.5px] text-muted truncate max-w-[90px]">{br.repoFullName.split("/")[1]}</span>}
              <RemoveButton show={br.source === "MANUAL"} busy={busy} onClick={() => removeLink(br.linkId)} />
            </li>
          ))}
        </ul>
      )}

      {/* Commit gần nhất */}
      {info.commits.length > 0 && (
        <div className="space-y-0.5 border-t border-line/60 pt-1.5">
          <div className="text-[10px] font-semibold text-muted">Commit ({info.totalCommits})</div>
          <ul className="space-y-0.5 max-h-[130px] overflow-y-auto no-scrollbar">
            {info.commits.map((c) => (
              <li key={c.linkId} className="flex items-center gap-1.5 text-[11px]" title={`${c.authorName ?? c.authorLogin ?? ""} · ${ago(c.committedAt)}`}>
                <GitCommitHorizontal className="h-3 w-3 shrink-0 text-muted" />
                <a href={c.htmlUrl} target="_blank" rel="noreferrer" className="shrink-0 font-mono text-[#4A3F8C] hover:text-accent">
                  {c.sha.slice(0, 7)}
                </a>
                <span className="min-w-0 flex-1 truncate text-foreground">{c.message}</span>
                <RemoveButton show={c.source === "MANUAL"} busy={busy} onClick={() => removeLink(c.linkId)} />
              </li>
            ))}
          </ul>
          {info.totalCommits > info.commits.length && (
            <div className="text-[10px] text-muted">và {info.totalCommits - info.commits.length} commit cũ hơn</div>
          )}
        </div>
      )}

      {!hasLinks && (
        <div className="text-[10.5px] text-muted leading-snug">
          Chưa có branch / PR. Đặt mã task vào tên branch, commit hoặc tiêu đề PR để tự liên kết.
        </div>
      )}
    </div>
  );
}
