"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowRight, Check, CheckCircle2, ChevronDown, Copy, ExternalLink, GitBranch, Loader2, Play, Search } from "lucide-react";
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
  // Nhiều repository → bắt buộc người dùng tự chọn (không chọn sẵn để tránh tạo nhầm repo)
  const [repositoryId, setRepositoryId] = useState(info.ok && info.repositories.length === 1 ? info.repositories[0].id : "");
  const [branchName, setBranchName] = useState(info.ok ? info.suggestedBranch : "");
  const [baseBranch, setBaseBranch] = useState(info.ok && info.repositories.length === 1 ? info.repositories[0].defaultBranch : "");
  const [branches, setBranches] = useState<{ repositoryId: string; names: string[]; truncated: boolean; error?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<QuickStartResult | null>(null);
  const [copied, setCopied] = useState(false);

  // Tải danh sách nhánh của repo đang chọn để gợi ý nhánh gốc
  useEffect(() => {
    if (!info.ok || !repositoryId) return;
    let cancelled = false;
    fetch(`/api/tasks/${info.task.id}/quick-start/branches`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, repositoryId }),
    })
      .then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => ({})) }))
      .then(({ ok, data }) => {
        if (cancelled) return;
        setBranches(
          ok
            ? { repositoryId, names: data.branches ?? [], truncated: !!data.truncated }
            : { repositoryId, names: [], truncated: false, error: data.error || "Không tải được danh sách nhánh" },
        );
      })
      .catch(() => !cancelled && setBranches({ repositoryId, names: [], truncated: false, error: "Không tải được danh sách nhánh" }));
    return () => {
      cancelled = true;
    };
  }, [info, repositoryId, token]);

  if (!info.ok) {
    const p = PROBLEM_TEXT[info.problem];
    return (
      <Shell>
        <div className="flex items-start gap-3">
          <AlertCircle className="h-6 w-6 text-accent shrink-0" />
          <div>
            <h1 className="text-base font-bold text-foreground">{p.title}</h1>
            <p className="text-xs text-muted mt-1 leading-relaxed">{p.detail}</p>
          </div>
        </div>
        <a href={info.taskUrl ?? "/"} className="flex items-center justify-center gap-1.5 rounded-xl border border-line h-10 text-xs font-bold text-foreground hover:bg-surface-2">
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
      body: JSON.stringify({ token, repositoryId, branchName, baseBranch }),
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
            <h1 className="text-base font-bold text-foreground">Đã bắt đầu {taskCode}</h1>
            <p className="text-xs text-muted mt-1">
              {result.statusChanged ? "Công việc chuyển sang Đang thực hiện. " : ""}
              {result.alreadyExisted
                ? "Branch đã có sẵn trên GitHub (giữ nguyên, không tạo lại), đã liên kết vào công việc."
                : <>Đã tạo branch trên {result.repoFullName} từ nhánh <span className="font-mono">{result.baseBranch}</span>.</>}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold text-muted">Lấy branch về máy</div>
          <div className="flex items-stretch gap-2">
            <code className="flex-1 min-w-0 rounded-lg bg-surface-3 text-foreground border border-line text-[12px] font-mono px-3 py-2.5 break-all select-all">
              {result.checkoutCommand}
            </code>
            <button
              type="button"
              onClick={() => copy(result.checkoutCommand)}
              className="shrink-0 w-10 flex items-center justify-center rounded-lg border border-line hover:border-accent cursor-pointer"
              aria-label="Sao chép lệnh"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4 text-kz-ink" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <a href={result.branchUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 rounded-xl border border-line h-10 text-xs font-bold text-foreground hover:bg-surface-2">
            <GitBranch className="h-3.5 w-3.5" /> Xem branch <ExternalLink className="h-3 w-3" />
          </a>
          <a href={result.taskUrl} className="flex items-center justify-center gap-1.5 rounded-xl bg-accent hover:bg-accent-hover h-10 text-xs font-bold text-white">
            Mở công việc <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </Shell>
    );
  }

  const branchNames = branches?.repositoryId === repositoryId ? branches.names : [];
  const branchesLoading = !!repositoryId && branches?.repositoryId !== repositoryId;
  const canStart = !busy && !!repositoryId && !!branchName.trim() && !!baseBranch.trim();

  return (
    <Shell>
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-accent-subtle px-2.5 py-1 text-[11px] font-semibold text-accent">
          <span className="font-mono">{taskCode}</span>
          <span className="opacity-60">·</span>
          <span className="truncate max-w-[14rem]">{task.projectName}</span>
        </div>
        <h1 className="text-lg font-bold text-foreground leading-snug">{task.title}</h1>
        <p className="text-[13px] text-muted-light leading-relaxed">
          Xin chào <span className="font-semibold text-foreground">{userName}</span>. Bấm nút bên dưới để chuyển công việc sang{" "}
          <span className="font-semibold text-foreground">Đang thực hiện</span> và tạo branch trên GitHub.
        </p>
      </div>

      <div className="h-px bg-line" />

      {info.repositories.length > 1 ? (
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold text-foreground mb-2">
            <StepNo n={1} /> Chọn repository <span className="text-accent">*</span>
          </legend>
          {info.repositories.map((r) => {
            const selected = r.id === repositoryId;
            return (
              <label
                key={r.id}
                className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 cursor-pointer transition-colors ${
                  selected ? "border-accent bg-accent-subtle" : "border-line-strong bg-surface-2 hover:border-kz-orange/60"
                }`}
              >
                <input
                  type="radio"
                  name="qsRepo"
                  value={r.id}
                  checked={selected}
                  onChange={() => {
                    setRepositoryId(r.id);
                    setBaseBranch(r.defaultBranch);
                    setError("");
                  }}
                  className="sr-only"
                />
                <span
                  className={`h-4 w-4 shrink-0 rounded-full border-2 flex items-center justify-center ${
                    selected ? "border-accent" : "border-muted"
                  }`}
                >
                  {selected && <span className="h-2 w-2 rounded-full bg-accent" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-mono font-semibold text-foreground truncate">{r.fullName}</span>
                  <span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                    <GitBranch className="h-3 w-3" /> Nhánh chính: <span className="font-mono">{r.defaultBranch}</span>
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-line-strong bg-surface-2 px-3.5 py-3 text-[13px]">
          <span className="text-muted">Repository</span>
          <span className="font-mono font-semibold text-foreground truncate">{info.repositories[0].fullName}</span>
        </div>
      )}

      <div className={`space-y-4 ${repositoryId ? "" : "opacity-50 pointer-events-none"}`} aria-disabled={!repositoryId}>
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-foreground">
            {info.repositories.length > 1 && <StepNo n={2} />} Tạo từ nhánh
          </div>
          <BranchPicker
            value={baseBranch}
            onChange={setBaseBranch}
            options={branchNames}
            loading={branchesLoading}
            defaultBranch={info.repositories.find((r) => r.id === repositoryId)?.defaultBranch ?? ""}
            disabled={!repositoryId}
          />
          <div className="text-[11px] text-muted flex items-center gap-1">
            {!repositoryId ? (
              "Chọn repository trước."
            ) : branchesLoading ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" /> Đang tải danh sách nhánh...
              </>
            ) : branches?.error ? (
              <span className="text-accent">{branches.error} — vẫn có thể gõ tên nhánh.</span>
            ) : (
              <>
                Mặc định là nhánh chính · {branchNames.length}
                {branches?.truncated ? "+" : ""} nhánh
              </>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="qsBranch" className="block text-xs font-semibold text-foreground">
            {info.repositories.length > 1 && <StepNo n={3} />} Tên branch mới
          </label>
          <input
            id="qsBranch"
            value={branchName}
            onChange={(e) => setBranchName(e.target.value)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="w-full h-11 rounded-xl border border-line-strong bg-surface-2 px-3.5 text-[13px] font-mono text-foreground focus:outline-none focus:border-accent focus:ring-2 focus:ring-kz-orange/25"
          />
          <div className="text-[11px] text-muted">
            Giữ mã <span className="font-mono text-foreground">{taskCode}</span> trong tên để commit / PR tự liên kết vào công việc.
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-kz-orange/10 border border-kz-orange/30 p-3 text-xs text-accent font-semibold flex items-start gap-1.5">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={start}
          disabled={!canStart}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent hover:bg-accent-hover disabled:bg-surface-3 disabled:text-muted disabled:cursor-not-allowed h-12 text-sm font-bold text-white cursor-pointer transition-colors"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />} Bắt đầu làm &amp; tạo branch
        </button>
        {!repositoryId && <div className="text-center text-xs text-accent">Chọn repository để tiếp tục</div>}
        <a href={info.taskUrl} className="block text-center text-xs text-muted hover:text-accent underline-offset-2 hover:underline">
          Chỉ xem công việc
        </a>
      </div>
    </Shell>
  );
}

function StepNo({ n }: { n: number }) {
  return (
    <span className="mr-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-surface-3 text-[10px] font-bold text-muted-light align-[1px]">
      {n}
    </span>
  );
}

/**
 * Ô chọn nhánh gốc: mở ra luôn hiện TẤT CẢ nhánh (không lọc theo giá trị đang chọn như <datalist>);
 * chỉ lọc khi người dùng gõ vào ô tìm. Vẫn cho phép dùng tên nhánh gõ tay không có trong danh sách.
 */
function BranchPicker({
  value,
  onChange,
  options,
  loading,
  defaultBranch,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  loading: boolean;
  defaultBranch: string;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Nhánh chính luôn đứng đầu
  const sorted = useMemo(
    () => [...options].sort((a, b) => (a === defaultBranch ? -1 : b === defaultBranch ? 1 : 0)),
    [options, defaultBranch],
  );
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? sorted.filter((o) => o.toLowerCase().includes(q)) : sorted;
  }, [sorted, query]);
  const custom = query.trim() && !options.includes(query.trim()) ? query.trim() : "";
  const items = custom ? [...filtered, custom] : filtered;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function openList() {
    if (disabled) return;
    setQuery("");
    setActive(Math.max(0, sorted.indexOf(value)));
    setOpen(true);
    setTimeout(() => searchRef.current?.focus(), 0);
  }

  function pick(v: string) {
    onChange(v);
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openList())}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full h-11 flex items-center gap-2 rounded-xl border bg-surface-2 px-3.5 text-left cursor-pointer transition-colors ${
          open ? "border-accent ring-2 ring-kz-orange/25" : "border-line-strong hover:border-kz-orange/60"
        }`}
      >
        <GitBranch className="h-4 w-4 text-muted shrink-0" />
        <span className="flex-1 min-w-0 truncate text-[13px] font-mono text-foreground">{value || defaultBranch}</span>
        {value === defaultBranch && (
          <span className="shrink-0 rounded-md bg-surface-3 px-1.5 py-0.5 text-[10px] font-semibold text-muted-light">mặc định</span>
        )}
        <ChevronDown className={`h-4 w-4 text-muted shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-xl border border-line-strong bg-surface-2 shadow-xl">
          <div className="flex items-center gap-2 border-b border-line px-3">
            <Search className="h-3.5 w-3.5 text-muted shrink-0" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActive((i) => Math.min(i + 1, items.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((i) => Math.max(i - 1, 0));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  if (items[active]) pick(items[active]);
                } else if (e.key === "Escape") {
                  setOpen(false);
                }
              }}
              placeholder="Tìm nhánh..."
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              className="h-10 flex-1 min-w-0 bg-transparent text-[13px] font-mono text-foreground placeholder:text-muted focus:outline-none"
            />
          </div>
          <ul ref={listRef} role="listbox" className="max-h-64 overflow-y-auto py-1">
            {loading && (
              <li className="flex items-center gap-1.5 px-3.5 py-2.5 text-xs text-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tải...
              </li>
            )}
            {!loading && items.length === 0 && <li className="px-3.5 py-2.5 text-xs text-muted">Không có nhánh nào.</li>}
            {items.map((n, i) => {
              const isCustom = custom && i === items.length - 1;
              const selected = n === value;
              return (
                <li
                  key={isCustom ? `__custom_${n}` : n}
                  data-idx={i}
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(n);
                  }}
                  className={`mx-1 flex items-center gap-2 rounded-lg px-2.5 py-2 cursor-pointer ${i === active ? "bg-surface-3" : ""}`}
                >
                  <Check className={`h-3.5 w-3.5 shrink-0 ${selected ? "text-accent" : "invisible"}`} />
                  <span className="flex-1 min-w-0 truncate text-[13px] font-mono text-foreground" title={n}>
                    {isCustom ? (
                      <>
                        <span className="font-sans text-muted">Dùng nhánh </span>
                        {n}
                      </>
                    ) : (
                      n
                    )}
                  </span>
                  {n === defaultBranch && !isCustom && (
                    <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-muted-light">mặc định</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
