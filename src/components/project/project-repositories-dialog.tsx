"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Dialog } from "primereact/dialog";
import { AlertCircle, ExternalLink, GitBranch, GitPullRequest, Loader2, Lock, Plus, RefreshCw, Trash2, Unlink } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProjectGitActivityPanel } from "./project-git-activity";

type LinkedRepo = {
  repositoryId: string;
  fullName: string;
  htmlUrl: string;
  defaultBranch: string;
  isPrivate: boolean;
  isActive: boolean;
  autoTransition: boolean;
  lastSyncedAt: string | null;
  openPullRequests: number;
};
type AvailableRepo = { fullName: string; isPrivate: boolean };
type State = {
  enabled: boolean;
  ready: boolean;
  canManage: boolean;
  canLink: boolean;
  repositories: LinkedRepo[];
  available?: AvailableRepo[];
  availableError?: string;
};

/**
 * Gắn repository GitHub vào dự án. Branch / commit / PR có mã task của dự án (vd IPK-12)
 * trong các repo này sẽ tự liên kết vào task.
 */
export function ProjectRepositoriesDialog({
  projectId,
  projectKey,
  open,
  onOpenChange,
}: {
  projectId: string;
  projectKey: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [state, setState] = useState<State | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [query, setQuery] = useState("");
  const [repoToUnlink, setRepoToUnlink] = useState<LinkedRepo | null>(null);
  const [unlinkError, setUnlinkError] = useState<string | null>(null);

  const api = `/api/projects/${projectId}/repositories`;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await fetch(`${api}?available=1`);
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) return setError(data.error || "Không tải được danh sách repository");
    setState(data);
  }, [api]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) void load();
  }, [open, load]);

  async function call(method: string, body?: unknown, qs = "", key = "x") {
    setBusy(key);
    setError("");
    setInfo("");
    const res = await fetch(`${api}${qs}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) {
      setError(data.error || "Thao tác thất bại");
      return false;
    }
    setState((s) => (s ? { ...s, repositories: data.repositories } : s));
    return true;
  }

  async function link(fullName: string) {
    if (await call("POST", { fullName }, "", `link:${fullName}`)) {
      setQuery("");
      setInfo(`Đã gắn ${fullName}. Hệ thống đang lấy dữ liệu 90 ngày gần nhất ở nền.`);
    }
  }

  function unlink(r: LinkedRepo) {
    setUnlinkError(null);
    setRepoToUnlink(r);
  }

  // Gọi API riêng (không qua call()) để lỗi hiện ngay trong hộp xác nhận thay vì dưới hộp thoại chính
  async function confirmUnlinkRepo() {
    if (!repoToUnlink) return;
    const r = repoToUnlink;
    setBusy(`del:${r.repositoryId}`);
    setUnlinkError(null);
    setError("");
    setInfo("");
    try {
      const res = await fetch(`${api}?repositoryId=${encodeURIComponent(r.repositoryId)}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUnlinkError(data.error || "Không gỡ được repository. Vui lòng thử lại.");
        return;
      }
      setState((s) => (s ? { ...s, repositories: data.repositories } : s));
      setRepoToUnlink(null);
      setInfo(`Đã gỡ ${r.fullName} khỏi dự án.`);
    } catch {
      setUnlinkError("Mất kết nối tới máy chủ. Vui lòng thử lại.");
    } finally {
      setBusy(null);
    }
  }

  async function resync(r: LinkedRepo) {
    if (await call("PATCH", { repositoryId: r.repositoryId, resync: true }, "", `sync:${r.repositoryId}`)) {
      setInfo(`Đang đồng bộ lại ${r.fullName} ở nền.`);
    }
  }

  const linkedNames = useMemo(() => new Set(state?.repositories.map((r) => r.fullName.toLowerCase())), [state]);
  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (state?.available ?? [])
      .filter((r) => !linkedNames.has(r.fullName.toLowerCase()))
      .filter((r) => !q || r.fullName.toLowerCase().includes(q))
      .slice(0, 8);
  }, [state, query, linkedNames]);

  const canManage = !!state?.canManage && !!state?.ready;
  const canLink = !!state?.canLink && !!state?.ready;

  return (
    <Dialog
      visible={open}
      onHide={() => onOpenChange(false)}
      header={
        <div className="flex items-center gap-2 text-base font-bold text-foreground">
          <GitBranch className="h-5 w-5 text-accent" />
          <span>Repository GitHub của dự án</span>
        </div>
      }
      className="w-full max-w-2xl border border-line bg-surface rounded-2xl shadow-2xl overflow-hidden"
      contentClassName="p-5 max-h-[80vh] overflow-y-auto"
    >
      <div className="space-y-4 text-sm">
        {loading && !state && (
          <div className="flex items-center justify-center py-8 text-muted gap-2 text-xs">
            <Loader2 className="h-4 w-4 animate-spin" /> Đang tải...
          </div>
        )}

        {state && !state.enabled && (
          <div className="rounded-xl border border-dashed border-line bg-surface-2/60 p-4 text-xs text-muted text-center">
            Hệ thống chưa bật tích hợp GitHub. Quản trị viên bật tại Cấu hình &amp; Cài đặt → GitHub.
          </div>
        )}

        {state?.enabled && (
          <>
            <div className="text-xs text-muted leading-relaxed">
              Đặt mã task trong tên branch, commit hoặc PR để tự liên kết — ví dụ branch{" "}
              <code className="font-mono text-kz-ink">feature/{projectKey}-12-mo-ta</code>, PR có{" "}
              <code className="font-mono text-kz-ink">fixes {projectKey}-12</code> sẽ chuyển task sang Hoàn thành khi merge.
            </div>

            {/* Danh sách repo đã gắn */}
            <div className="space-y-2">
              {state.repositories.length === 0 && (
                <div className="rounded-xl border border-dashed border-line p-4 text-xs text-muted text-center">Chưa gắn repository nào.</div>
              )}
              {state.repositories.map((r) => (
                <div key={r.repositoryId} className="rounded-xl border border-line p-3 space-y-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {r.isPrivate && <Lock className="h-3.5 w-3.5 text-muted shrink-0" />}
                    <a href={r.htmlUrl} target="_blank" rel="noreferrer" className="font-mono text-xs font-bold text-foreground hover:text-accent truncate">
                      {r.fullName}
                    </a>
                    <ExternalLink className="h-3 w-3 text-muted shrink-0" />
                    {!r.isActive && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-accent/10 text-accent border border-accent/25">
                        App mất quyền
                      </span>
                    )}
                    <span className="ml-auto flex items-center gap-1 text-[11px] text-muted shrink-0">
                      <GitPullRequest className="h-3.5 w-3.5" /> {r.openPullRequests} PR mở
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted">
                    <span>Nhánh chính: <code className="font-mono">{r.defaultBranch}</code></span>
                    <span>Đồng bộ: {r.lastSyncedAt ? new Date(r.lastSyncedAt).toLocaleString("vi-VN") : "đang chờ"}</span>
                    <label className={`flex items-center gap-1.5 ${canManage ? "cursor-pointer" : ""}`}>
                      <input
                        type="checkbox"
                        className="accent-[#F05922]"
                        checked={r.autoTransition}
                        disabled={!canManage || !!busy}
                        onChange={(e) => call("PATCH", { repositoryId: r.repositoryId, autoTransition: e.target.checked }, "", `auto:${r.repositoryId}`)}
                      />
                      Tự chuyển trạng thái task
                    </label>
                    {(canManage || canLink) && (
                      <span className="ml-auto flex gap-1">
                        {canManage && (
                          <Button size="sm" variant="outline" disabled={!!busy} onClick={() => resync(r)} className="h-7 text-[11px] gap-1">
                            <RefreshCw className={`h-3 w-3 ${busy === `sync:${r.repositoryId}` ? "animate-spin" : ""}`} /> Đồng bộ
                          </Button>
                        )}
                        {canLink && (
                          <Button size="sm" variant="outline" disabled={!!busy} onClick={() => unlink(r)} className="h-7 text-[11px] gap-1 text-accent hover:text-accent">
                            <Trash2 className="h-3 w-3" /> Gỡ
                          </Button>
                        )}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Hoạt động code 30 ngày + PR mở lâu */}
            {state.repositories.length > 0 && <ProjectGitActivityPanel projectId={projectId} projectKey={projectKey} />}

            {/* Gắn repo mới */}
            {(state.canManage || state.canLink) && !state.ready && (
              <div className="text-xs text-muted">GitHub App chưa cấu hình đủ nên chưa gắn được repository.</div>
            )}
            {canLink && (
              <div className="space-y-2 pt-2 border-t border-line/60">
                <div className="text-xs font-bold text-foreground">Gắn repository</div>
                <Input
                  placeholder="Tìm trong các repo GitHub App được cấp quyền, hoặc nhập owner/repo"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="text-xs"
                />
                {state.availableError && <div className="text-[11px] text-accent">{state.availableError}</div>}
                <div className="space-y-1">
                  {candidates.map((r) => (
                    <button
                      key={r.fullName}
                      type="button"
                      disabled={!!busy}
                      onClick={() => link(r.fullName)}
                      className="w-full flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-xs hover:border-accent hover:bg-accent/5 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {r.isPrivate && <Lock className="h-3 w-3 text-muted" />}
                      <span className="font-mono">{r.fullName}</span>
                      {busy === `link:${r.fullName}` ? <Loader2 className="h-3.5 w-3.5 animate-spin ml-auto" /> : <Plus className="h-3.5 w-3.5 ml-auto text-accent" />}
                    </button>
                  ))}
                  {candidates.length === 0 && /^[\w.-]+\/[\w.-]+$/.test(query.trim()) && (
                    <Button size="sm" disabled={!!busy} onClick={() => link(query.trim())} className="text-xs gap-1.5">
                      <Plus className="h-3.5 w-3.5" /> Gắn {query.trim()}
                    </Button>
                  )}
                </div>
              </div>
            )}
            {!state.canLink && (
              <div className="text-[11px] text-muted">
                Gắn / gỡ repository cần quyền Tích hợp GitHub (quản trị hệ thống).
                {!state.canManage && " Bật/tắt tự chuyển trạng thái và đồng bộ lại cần quyền Chỉnh sửa thông tin dự án."}
              </div>
            )}
          </>
        )}

        {info && <div className="text-xs font-medium text-emerald-600">{info}</div>}
        {error && (
          <div className="rounded-lg bg-accent/10 border border-accent/25 p-2.5 text-[11px] text-accent font-semibold flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {error}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={repoToUnlink !== null}
        icon={<Unlink />}
        title="Gỡ repository khỏi dự án?"
        description={
          <>
            Các liên kết branch/commit/PR của repo này với task sẽ bị xóa; commit mới có mã{" "}
            <span className="font-mono font-semibold text-foreground">{projectKey}-…</span> sẽ không còn tự liên kết.
          </>
        }
        warning="Gắn lại repo sẽ đồng bộ lại dữ liệu 90 ngày gần nhất."
        confirmLabel="Gỡ repository"
        busyLabel="Đang gỡ…"
        busy={!!repoToUnlink && busy === `del:${repoToUnlink.repositoryId}`}
        error={unlinkError}
        onConfirm={confirmUnlinkRepo}
        onCancel={() => setRepoToUnlink(null)}
      >
        {repoToUnlink && (
          <div className="flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2">
            <GitBranch className="h-4 w-4 shrink-0 text-muted" />
            <span className="min-w-0 flex-1 break-all font-mono text-[12.5px] font-semibold text-foreground">{repoToUnlink.fullName}</span>
            {repoToUnlink.isPrivate && <Lock className="h-3.5 w-3.5 shrink-0 text-muted" aria-label="Riêng tư" />}
            {repoToUnlink.openPullRequests > 0 && (
              <span className="flex shrink-0 items-center gap-1 rounded-md bg-surface-3 px-1.5 py-0.5 text-[10px] font-bold text-muted">
                <GitPullRequest className="h-3 w-3" /> {repoToUnlink.openPullRequests} PR mở
              </span>
            )}
          </div>
        )}
      </ConfirmDialog>
    </Dialog>
  );
}
