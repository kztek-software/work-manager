"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, GitBranch, XCircle, History, Loader2, PlugZap, RefreshCw, RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";

type PublicConfig = {
  enabled: boolean;
  apiBaseUrl: string;
  webUrl: string;
  org: string;
  appId: string;
  installationId: string;
  clientId: string;
  hasPrivateKey: boolean;
  hasWebhookSecret: boolean;
  hasClientSecret: boolean;
  lastSyncAt: string | null;
};
type ConnectionCheck = { key: string; level: "ok" | "warn" | "error"; label: string; detail: string };
type Connection = { ok: boolean; message: string; checks?: ConnectionCheck[] };
type Delivery = {
  id: string;
  event: string;
  action: string | null;
  repoFullName: string | null;
  status: string;
  attempts: number;
  error: string | null;
  receivedAt: string;
};
type Msg = { ok: boolean; text: string } | null;

const API = "/api/integrations/github";

const STATUS_STYLE: Record<string, string> = {
  DONE: "bg-emerald-500/10 text-emerald-700 border-emerald-500/25",
  IGNORED: "bg-surface-2 text-muted border-line",
  PENDING: "bg-[#B8B3D6]/30 text-[#4A3F8C] border-[#B8B3D6]",
  PROCESSING: "bg-[#B8B3D6]/30 text-[#4A3F8C] border-[#B8B3D6]",
  FAILED: "bg-accent/10 text-accent border-accent/25",
};
const STATUS_LABEL: Record<string, string> = {
  DONE: "Đã xử lý",
  IGNORED: "Bỏ qua",
  PENDING: "Chờ",
  PROCESSING: "Đang xử lý",
  FAILED: "Lỗi",
};

/** Tab GitHub: cấu hình GitHub App của tổ chức, webhook, liên kết tài khoản, nhật ký và đồng bộ. */
export function GithubPanel({ canEdit }: { canEdit: boolean }) {
  const [cfg, setCfg] = useState<PublicConfig | null>(null);
  const [connection, setConnection] = useState<Connection | null>(null);
  const [stats, setStats] = useState<Record<string, number>>({});
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [linkedRepos, setLinkedRepos] = useState(0);
  const [form, setForm] = useState({
    apiBaseUrl: "", webUrl: "", org: "", appId: "", privateKey: "", webhookSecret: "", clientId: "", clientSecret: "",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [opsMsg, setOpsMsg] = useState<Msg>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(API);
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) return setMsg({ ok: false, text: data.error || "Không tải được cấu hình" });
    const c: PublicConfig = data.config;
    setCfg(c);
    setConnection(data.connection);
    setStats(data.stats24h || {});
    setDeliveries(data.deliveries || []);
    setLinkedRepos(data.linkedRepos || 0);
    setForm((f) => ({ ...f, apiBaseUrl: c.apiBaseUrl, webUrl: c.webUrl, org: c.org, appId: c.appId, clientId: c.clientId }));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function save(patch: Record<string, unknown>) {
    setBusy(true);
    setMsg(null);
    const res = await fetch(API, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: data.error || "Không lưu được" });
    setMsg({ ok: true, text: "Đã lưu cấu hình" });
    setForm((f) => ({ ...f, privateKey: "", webhookSecret: "", clientSecret: "" }));
    await load();
  }

  async function run(action: "test" | "sync" | "retryFailed") {
    setBusy(true);
    setOpsMsg(null);
    const res = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (action === "test" && res.ok) {
      // Kết quả chi tiết hiện trong danh sách kiểm tra phía trên
      setConnection(data.connection ?? null);
      return;
    }
    setOpsMsg(res.ok ? { ok: true, text: data.message } : { ok: false, text: data.error || "Thao tác thất bại" });
    if (action !== "test") setTimeout(() => void load(), 1500);
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const webhookUrl = `${origin}/api/integrations/github/webhook`;
  const callbackUrl = `${origin}/api/integrations/github/oauth/callback`;
  const failed24h = stats.FAILED ?? 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0">
      {/* Cột trái: GitHub App */}
      <fieldset disabled={!canEdit} className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4 shadow-sm min-w-0 m-0">
        <div className="font-bold text-xs text-foreground flex items-center justify-between border-b border-line/60 pb-3">
          <span className="flex items-center gap-2"><GitBranch className="h-4 w-4 text-accent" /> GitHub App Của Tổ Chức</span>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input type="checkbox" className="accent-[#F05922]" checked={cfg?.enabled ?? false} onChange={(e) => save({ enabled: e.target.checked })} />
            Bật
          </label>
        </div>

        {loading && !cfg && <div className="text-xs text-muted flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tải...</div>}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5"><Label htmlFor="ghOrg" className="text-xs font-semibold">Organization</Label>
            <Input id="ghOrg" placeholder="kztek" value={form.org} onChange={set("org")} className="text-xs font-mono" /></div>
          <div className="space-y-1.5"><Label htmlFor="ghAppId" className="text-xs font-semibold">App ID</Label>
            <Input id="ghAppId" placeholder="123456" inputMode="numeric" value={form.appId} onChange={set("appId")} className="text-xs font-mono" /></div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="ghPrivateKey" className="text-xs font-semibold">
            Private key (.pem) {cfg?.hasPrivateKey && <span className="text-muted font-normal">(đã lưu — để trống nếu giữ nguyên)</span>}
          </Label>
          <textarea
            id="ghPrivateKey"
            rows={4}
            autoComplete="off"
            spellCheck={false}
            placeholder={"-----BEGIN RSA PRIVATE KEY-----\n..."}
            value={form.privateKey}
            onChange={set("privateKey")}
            className="w-full rounded-lg border border-line bg-surface-2 px-3 py-2 text-[11px] font-mono resize-y focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="ghWebhookSecret" className="text-xs font-semibold">
            Webhook secret {cfg?.hasWebhookSecret && <span className="text-muted font-normal">(đã lưu — để trống nếu giữ nguyên)</span>}
          </Label>
          <PasswordInput id="ghWebhookSecret" autoComplete="new-password" value={form.webhookSecret} onChange={set("webhookSecret")} className="text-xs font-mono" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5"><Label htmlFor="ghClientId" className="text-xs font-semibold">Client ID <span className="text-muted font-normal">(liên kết tài khoản)</span></Label>
            <Input id="ghClientId" placeholder="Iv1.…" value={form.clientId} onChange={set("clientId")} className="text-xs font-mono" /></div>
          <div className="space-y-1.5"><Label htmlFor="ghClientSecret" className="text-xs font-semibold">Client secret {cfg?.hasClientSecret && <span className="text-muted font-normal">(đã lưu)</span>}</Label>
            <PasswordInput id="ghClientSecret" autoComplete="new-password" value={form.clientSecret} onChange={set("clientSecret")} className="text-xs font-mono" /></div>
        </div>

        <details className="text-xs">
          <summary className="cursor-pointer font-semibold text-[#4A3F8C]">GitHub Enterprise Server (tự cài đặt)</summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
            <div className="space-y-1.5"><Label htmlFor="ghApi" className="text-xs font-semibold">API URL</Label>
              <Input id="ghApi" placeholder="https://api.github.com" value={form.apiBaseUrl} onChange={set("apiBaseUrl")} className="text-xs font-mono" /></div>
            <div className="space-y-1.5"><Label htmlFor="ghWeb" className="text-xs font-semibold">Web URL</Label>
              <Input id="ghWeb" placeholder="https://github.com" value={form.webUrl} onChange={set("webUrl")} className="text-xs font-mono" /></div>
          </div>
          <div className="text-[11px] text-muted pt-1.5">GitHub.com giữ mặc định. GHES: API URL dạng <code className="font-mono">https://git.congty.vn/api/v3</code>.</div>
        </details>

        <Button
          size="sm"
          disabled={busy}
          onClick={() => save({ ...form })}
          className="gap-1.5 text-xs"
        >
          {busy ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Lưu cấu hình
        </Button>

        {msg && (
          <div className={`text-xs font-medium flex items-center gap-1.5 ${msg.ok ? "text-emerald-600" : "text-accent"}`}>
            {msg.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />} {msg.text}
          </div>
        )}
      </fieldset>

      {/* Cột phải: hướng dẫn, trạng thái, thao tác */}
      <fieldset disabled={!canEdit} className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4 shadow-sm min-w-0 m-0">
        <div className="font-bold text-xs text-foreground border-b border-line/60 pb-3">Trạng Thái, Webhook & Đồng Bộ</div>

        {connection && (
          <div className={`text-xs font-bold flex items-start gap-1.5 ${connection.ok ? "text-emerald-600" : "text-accent"}`}>
            {connection.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />} {connection.message}
          </div>
        )}
        {connection?.checks && connection.checks.length > 0 && (
          <ul className="rounded-xl border border-line divide-y divide-line/60">
            {connection.checks.map((c) => (
              <li key={c.key} className="flex items-start gap-2 px-3 py-2">
                {c.level === "ok" ? (
                  <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-600" />
                ) : c.level === "warn" ? (
                  <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#FFAA80]" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-accent" />
                )}
                <div className="min-w-0">
                  <div className={`text-xs font-semibold ${c.level === "error" ? "text-accent" : "text-[#251C53]"}`}>{c.label}</div>
                  <div className="text-[11px] text-muted leading-snug break-words">{c.detail}</div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-line p-2.5">
            <div className="text-lg font-black text-[#251C53]">{linkedRepos}</div>
            <div className="text-[10px] text-muted">Repo đã gắn dự án</div>
          </div>
          <div className="rounded-xl border border-line p-2.5">
            <div className="text-lg font-black text-[#251C53]">{(stats.DONE ?? 0) + (stats.IGNORED ?? 0)}</div>
            <div className="text-[10px] text-muted">Webhook 24h</div>
          </div>
          <div className={`rounded-xl border p-2.5 ${failed24h ? "border-accent/40 bg-accent/5" : "border-line"}`}>
            <div className={`text-lg font-black ${failed24h ? "text-accent" : "text-[#251C53]"}`}>{failed24h}</div>
            <div className="text-[10px] text-muted">Lỗi 24h</div>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Webhook URL (khai báo trong GitHub App)</Label>
          <Input readOnly value={webhookUrl} onFocus={(e) => e.currentTarget.select()} className="text-xs font-mono" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Callback URL (mục &quot;Identifying and authorizing users&quot;)</Label>
          <Input readOnly value={callbackUrl} onFocus={(e) => e.currentTarget.select()} className="text-xs font-mono" />
        </div>

        <div className="text-[11px] text-muted leading-relaxed rounded-xl bg-surface-2/60 border border-line p-3 space-y-1">
          <div className="font-semibold text-foreground">Tạo GitHub App (Owner của organization thực hiện)</div>
          <div>1. Organization → Settings → Developer settings → GitHub Apps → New GitHub App.</div>
          <div>2. Quyền repository: <strong>Contents: Read &amp; write</strong>, <strong>Pull requests: Read</strong>, Metadata: Read.</div>
          <div>3. Đăng ký sự kiện: <strong>Push, Pull request, Pull request review</strong>. Nhập Webhook URL và secret ở trên.</div>
          <div>4. Tạo private key (.pem), cài App cho organization và chọn các repository cần dùng.</div>
          <div>Server không có URL public? Vẫn dùng được: hệ thống tự đồng bộ 15 phút/lần (commit trên mọi nhánh, chậm tối đa 15 phút).</div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={busy || !cfg?.enabled} onClick={() => run("test")} className="gap-1.5 text-xs">
            <PlugZap className="h-3.5 w-3.5" /> Kiểm tra kết nối
          </Button>
          <Button size="sm" variant="outline" disabled={busy || !cfg?.enabled} onClick={() => run("sync")} className="gap-1.5 text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Đồng bộ ngay
          </Button>
          <Button size="sm" variant="outline" disabled={busy || !cfg?.enabled || !failed24h} onClick={() => run("retryFailed")} className="gap-1.5 text-xs">
            <RotateCcw className="h-3.5 w-3.5" /> Xử lý lại webhook lỗi
          </Button>
        </div>
        {cfg?.lastSyncAt && (
          <div className="text-[11px] text-muted">Đồng bộ gần nhất: {new Date(cfg.lastSyncAt).toLocaleString("vi-VN")}</div>
        )}
        {opsMsg && (
          <div className={`text-xs font-medium flex items-center gap-1.5 ${opsMsg.ok ? "text-emerald-600" : "text-accent"}`}>
            {opsMsg.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />} {opsMsg.text}
          </div>
        )}
      </fieldset>

      {/* Nhật ký webhook */}
      <div className="lg:col-span-2 rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-3 shadow-sm min-w-0">
        <div className="font-bold text-xs text-foreground flex items-center justify-between border-b border-line/60 pb-3">
          <span className="flex items-center gap-2"><History className="h-4 w-4 text-accent" /> Nhật Ký Webhook (30 gần nhất)</span>
          <button type="button" onClick={() => void load()} className="text-[11px] font-semibold text-[#4A3F8C] hover:text-accent flex items-center gap-1 cursor-pointer">
            <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} /> Tải lại
          </button>
        </div>
        {deliveries.length === 0 ? (
          <div className="text-xs text-muted text-center py-6">Chưa nhận webhook nào.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#251C53] text-white text-left">
                  <th className="px-3 py-2 font-semibold rounded-tl-lg">Thời điểm</th>
                  <th className="px-3 py-2 font-semibold">Sự kiện</th>
                  <th className="px-3 py-2 font-semibold">Repository</th>
                  <th className="px-3 py-2 font-semibold">Trạng thái</th>
                  <th className="px-3 py-2 font-semibold rounded-tr-lg">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map((d) => (
                  <tr key={d.id} className="border-b border-line/60 align-top">
                    <td className="px-3 py-2 whitespace-nowrap text-muted">{new Date(d.receivedAt).toLocaleString("vi-VN")}</td>
                    <td className="px-3 py-2 font-mono">{d.event}{d.action ? `.${d.action}` : ""}</td>
                    <td className="px-3 py-2 font-mono">{d.repoFullName ?? "—"}</td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${STATUS_STYLE[d.status] ?? STATUS_STYLE.IGNORED}`}>
                        {STATUS_LABEL[d.status] ?? d.status}
                      </span>
                      {d.attempts > 1 && <span className="ml-1 text-[10px] text-muted">({d.attempts} lần)</span>}
                    </td>
                    <td className="px-3 py-2 text-muted break-all max-w-[360px]">{d.error ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
