"use client";

import { useState } from "react";
import { Dialog } from "primereact/dialog";
import { Check, ExternalLink, GitBranch, RefreshCw, ShieldOff, Unlink } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type GithubStatus = {
  linked: boolean;
  login: string | null;
  verified: boolean;
  integrationEnabled: boolean;
  profileUrl: string | null;
  authorizeUrl: string | null;
};

/**
 * Tự liên kết tài khoản GitHub: commit / PR của bạn sẽ đứng tên bạn trong lịch sử task
 * (thay vì tài khoản hệ thống "GitHub").
 */
export function GithubLinkModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [status, setStatus] = useState<GithubStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [unlinking, setUnlinking] = useState(false);
  const [unlinkError, setUnlinkError] = useState<string | null>(null);

  async function fetchStatus() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/account/github?returnTo=${encodeURIComponent(window.location.pathname)}`);
      const data = await res.json();
      if (res.ok) setStatus(data);
      else setError(data.error || "Không tải được trạng thái liên kết GitHub");
    } catch {
      setError("Lỗi kết nối máy chủ");
    } finally {
      setLoading(false);
    }
  }

  function handleUnlink() {
    setUnlinkError(null);
    setConfirmUnlink(true);
  }

  async function confirmUnlinkGithub() {
    setUnlinking(true);
    setUnlinkError(null);
    try {
      const res = await fetch("/api/account/github", { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setUnlinkError(data?.error || "Không hủy được liên kết. Vui lòng thử lại.");
        return;
      }
      setConfirmUnlink(false);
      void fetchStatus();
    } catch {
      setUnlinkError("Mất kết nối tới máy chủ. Vui lòng thử lại.");
    } finally {
      setUnlinking(false);
    }
  }

  return (
    <Dialog
      header="Kết Nối GitHub Cá Nhân"
      visible={isOpen}
      onHide={onClose}
      onShow={fetchStatus}
      className="w-full max-w-md border border-line bg-surface rounded-2xl shadow-2xl"
    >
      <div className="space-y-4 pt-2 text-sm">
        {loading ? (
          <div className="flex items-center justify-center py-8 text-muted gap-2 text-xs">
            <RefreshCw className="h-4 w-4 animate-spin" /> Đang tải trạng thái...
          </div>
        ) : !status?.integrationEnabled ? (
          <div className="rounded-xl border border-dashed border-line bg-surface-2/60 p-4 text-xs text-muted text-center">
            Hệ thống chưa bật tích hợp GitHub. Vui lòng liên hệ Quản trị viên.
          </div>
        ) : status.linked ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-4 flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                <Check className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-xs min-w-0">
                <div className="font-bold text-emerald-700 flex items-center gap-1">
                  Đã liên kết:{" "}
                  {status.profileUrl ? (
                    <a href={status.profileUrl} target="_blank" rel="noreferrer" className="underline truncate">@{status.login}</a>
                  ) : (
                    <span>@{status.login}</span>
                  )}
                </div>
                <div className="text-muted mt-0.5">
                  {status.verified
                    ? "Đã xác thực qua GitHub. Commit/PR của bạn được ghi tên bạn trong lịch sử task."
                    : "Do Quản trị viên nhập tay, chưa xác thực. Bấm Kết nối GitHub để xác thực."}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              {!status.verified && status.authorizeUrl && (
                <a
                  href={status.authorizeUrl}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-accent hover:bg-accent/90 text-white text-xs font-bold h-9 px-4 transition-colors"
                >
                  <GitBranch className="h-3.5 w-3.5" /> Xác thực <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <button
                type="button"
                onClick={handleUnlink}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-accent/40 text-accent hover:bg-accent/5 text-xs font-semibold h-9 cursor-pointer"
              >
                <Unlink className="h-3.5 w-3.5" /> Hủy liên kết
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-muted leading-relaxed">
              Đăng nhập GitHub để liên kết tài khoản. Hệ thống chỉ đọc username, không truy cập repository bằng tài khoản của bạn.
            </p>
            {status.authorizeUrl ? (
              <a
                href={status.authorizeUrl}
                className="flex items-center justify-center gap-2 rounded-xl bg-accent hover:bg-accent/90 text-white text-xs font-bold h-9 px-4 transition-colors"
              >
                <GitBranch className="h-3.5 w-3.5" /> Kết Nối GitHub <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <div className="text-[11px] text-muted italic text-center">
                Hệ thống chưa cấu hình Client ID / Client secret của GitHub App — liên hệ Quản trị viên để được gán username thủ công.
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="rounded-lg bg-accent/10 border border-accent/25 p-2.5 text-[11px] text-accent font-semibold flex items-center gap-1.5">
            <ShieldOff className="h-3.5 w-3.5 shrink-0" /> {error}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmUnlink}
        icon={<Unlink />}
        title="Hủy liên kết GitHub?"
        description={
          <>
            Tài khoản <span className="font-semibold text-foreground">@{status?.login}</span> sẽ được gỡ khỏi hồ sơ của bạn.
          </>
        }
        warning="Commit/PR mới của bạn sẽ không còn được ghi tên bạn trong lịch sử task. Bạn có thể liên kết lại bất cứ lúc nào."
        confirmLabel="Hủy liên kết"
        busyLabel="Đang hủy…"
        cancelLabel="Giữ liên kết"
        busy={unlinking}
        error={unlinkError}
        onConfirm={confirmUnlinkGithub}
        onCancel={() => setConfirmUnlink(false)}
      />
    </Dialog>
  );
}
