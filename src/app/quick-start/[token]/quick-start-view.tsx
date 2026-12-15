"use client";

import { useState } from "react";
import { AlertCircle, ArrowRight, Check, CheckCircle2, Copy, ExternalLink, GitBranch, Loader2, Play } from "lucide-react";
import type { QuickStartInfo, QuickStartProblem, QuickStartResult } from "@/lib/github/quick-start";

const PROBLEM_TEXT: Record<QuickStartProblem, { title: string; detail: string }> = {
  INVALID: { title: "Link không hợp lệ", detail: "Link có thể bị sai hoặc đã bị xóa. Hãy mở công việc trực tiếp trên hệ thống." },
  EXPIRED: { title: "Link đã hết hạn", detail: "Link bắt đầu làm chỉ dùng được trong 7 ngày. Bạn vẫn có thể bắt đầu công việc trên Board." },
  USED: { title: "Link đã được dùng", detail: "Công việc này đã được bắt đầu từ link này trước đó." },
  NOT_YOURS: { title: "Link không dành cho bạn", detail: "Chỉ người được giao việc mới dùng được link này. Kiểm tra bạn đang đăng nhập đúng tài khoản." },
  REASSIGNED: { title: "Việc đã được giao cho người khác", detail: "Người phụ trách công việc đã thay đổi sau khi gửi thông báo." },
  UNAVAILABLE: { title: "Dự án chưa gắn repository GitHub", detail: "Quản trị dự án cần gắn repository trước khi dùng tính năng tạo branch." },
};

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="px-5 py-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo gốc, giữ nguyên tỉ lệ */}
        <img src="/Kztek_Logo.png" alt="KZTEK" className="h-8 w-auto" />
      </header>
      <main className="flex justify-center px-4 pb-10 pt-4 sm:pt-10">
        <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-sm space-y-5">{children}</div>
      </main>
    </div>
  );
}

export function QuickStartView({ token, info, userName }: { token: string; info: QuickStartInfo; userName: string }) {
  const [repositoryId, setRepositoryId] = useState(info.ok ? info.repositories[0]?.id ?? "" : "");
  const [branchName, setBranchName] = useState(info.ok ? info.suggestedBranch : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<QuickStartResult | null>(null);
  const [copied, setCopied] = useState(false);

  if (!info.ok) {
    const p = PROBLEM_TEXT[info.problem];
    return (
      <Shell>
        <div className="flex items-start gap-3">
          <AlertCircle className="h-6 w-6 text-[#F05922] shrink-0" />
          <div>
            <h1 className="text-base font-bold text-[#251C53]">{p.title}</h1>
            <p className="text-xs text-muted mt-1 leading-relaxed">{p.detail}</p>
          </div>
        </div>
        <a href={info.taskUrl ?? "/"} className="flex items-center justify-center gap-1.5 rounded-xl border border-line h-10 text-xs font-bold text-[#251C53] hover:bg-surface-2">
          {info.taskUrl ? "Mở công việc" : "Về trang chủ"} <ArrowRight className="h-3.5 w-3.5" />
        </a>
      </Shell>
    );
  }

  const { task } = info;
  const taskCode = `${task.key}-${task.number}`;

  async function start() {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/tasks/${task.id}/quick-start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, repositoryId, branchName }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error || "Không thực hiện được, thử lại sau");
    setResult(data.result);
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* trình duyệt trong app Zalo có thể chặn clipboard — người dùng tự chọn & sao chép */
    }
  }

  if (result) {
    return (
      <Shell>
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
          <div>
            <h1 className="text-base font-bold text-[#251C53]">Đã bắt đầu {taskCode}</h1>
            <p className="text-xs text-muted mt-1">
              {result.statusChanged ? "Công việc chuyển sang Đang thực hiện. " : ""}
              {result.alreadyExisted ? "Branch đã có sẵn trên GitHub, đã liên kết vào công việc." : "Đã tạo branch trên GitHub."}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold text-muted">Lấy branch về máy</div>
          <div className="flex items-stretch gap-2">
            <code className="flex-1 min-w-0 rounded-lg bg-[#251C53] text-white text-[11px] font-mono px-3 py-2.5 break-all select-all">
              {result.checkoutCommand}
            </code>
            <button
              type="button"
              onClick={() => copy(result.checkoutCommand)}
              className="shrink-0 w-10 flex items-center justify-center rounded-lg border border-line hover:border-[#F05922] cursor-pointer"
              aria-label="Sao chép lệnh"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4 text-[#4A3F8C]" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <a href={result.branchUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 rounded-xl border border-line h-10 text-xs font-bold text-[#251C53] hover:bg-surface-2">
            <GitBranch className="h-3.5 w-3.5" /> Xem branch <ExternalLink className="h-3 w-3" />
          </a>
          <a href={result.taskUrl} className="flex items-center justify-center gap-1.5 rounded-xl bg-[#F05922] hover:bg-[#F05922]/90 h-10 text-xs font-bold text-white">
            Mở công việc <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div>
        <div className="text-[11px] font-semibold text-[#4A3F8C]">{task.projectName} · {taskCode}</div>
        <h1 className="text-base font-bold text-[#251C53] mt-0.5 leading-snug">{task.title}</h1>
        <p className="text-xs text-muted mt-2">
          Xin chào {userName}. Bấm nút dưới đây để chuyển công việc sang <strong>Đang thực hiện</strong> và tạo branch trên GitHub.
        </p>
      </div>

      {info.repositories.length > 1 ? (
        <div className="space-y-1.5">
          <label htmlFor="qsRepo" className="text-[11px] font-semibold text-muted">Repository</label>
          <select
            id="qsRepo"
            value={repositoryId}
            onChange={(e) => setRepositoryId(e.target.value)}
            className="w-full h-10 rounded-lg border border-line bg-surface-2 px-3 text-xs font-mono"
          >
            {info.repositories.map((r) => (
              <option key={r.id} value={r.id}>{r.fullName} (từ {r.defaultBranch})</option>
            ))}
          </select>
        </div>
      ) : (
        <div className="text-xs text-muted">
          Repository: <span className="font-mono text-[#251C53]">{info.repositories[0].fullName}</span> · tạo từ{" "}
          <span className="font-mono">{info.repositories[0].defaultBranch}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="qsBranch" className="text-[11px] font-semibold text-muted">Tên branch</label>
        <input
          id="qsBranch"
          value={branchName}
          onChange={(e) => setBranchName(e.target.value)}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className="w-full h-10 rounded-lg border border-line bg-surface-2 px-3 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#F05922]/30"
        />
        <div className="text-[10px] text-muted">Giữ mã {taskCode} trong tên để commit / PR tự liên kết vào công việc.</div>
      </div>

      {error && (
        <div className="rounded-lg bg-[#F05922]/10 border border-[#F05922]/25 p-2.5 text-[11px] text-[#F05922] font-semibold flex items-start gap-1.5">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-px" /> {error}
        </div>
      )}

      <button
        type="button"
        onClick={start}
        disabled={busy || !repositoryId || !branchName.trim()}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#F05922] hover:bg-[#F05922]/90 disabled:opacity-60 h-11 text-sm font-bold text-white cursor-pointer"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />} Bắt đầu làm &amp; tạo branch
      </button>
      <a href={info.taskUrl} className="block text-center text-[11px] text-[#4A3F8C] hover:text-[#F05922]">Chỉ xem công việc</a>
    </Shell>
  );
}
