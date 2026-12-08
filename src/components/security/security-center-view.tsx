"use client";

import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, KeyRound, Lock, Calendar, CheckCircle2, AlertTriangle, RefreshCw, ShieldAlert } from "lucide-react";
import { usePermissions } from "@/lib/permissions-context";

interface AuditLogRow {
  id: string; sequenceNo: number; actorEmail: string | null; action: string; resourceType: string; entryHash: string; createdAt: string;
}

interface SsoProviderRow {
  id: string; name: string; slug: string; providerType: string; issuerUrl: string; isEnabled: boolean;
}

export function SecurityCenterView() {
  const { isAdmin, can } = usePermissions();
  const canManageSso = isAdmin || can("security.manage_sso");
  const canViewAudit = isAdmin || can("security.view_audit");
  const canRemoteWipe = isAdmin || can("security.remote_wipe");

  const [twoFaSetup, setTwoFaSetup] = useState<{ secretBase32: string; otpauthUrl: string; backupCodes: string[] } | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [twoFaMsg, setTwoFaMsg] = useState("");
  const [providers, setProviders] = useState<SsoProviderRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [chainStatus, setChainStatus] = useState<{ valid: boolean; checkedCount: number } | null>(null);
  const [icalUrl, setIcalUrl] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ssoRes, auditRes, calRes] = await Promise.all([
        canManageSso ? fetch("/api/security/sso/providers").catch(() => null) : Promise.resolve(null),
        canViewAudit ? fetch("/api/security/audit-logs?limit=25").catch(() => null) : Promise.resolve(null),
        fetch("/api/calendar/sync").catch(() => null),
      ]);
      if (ssoRes?.ok) { const d = await ssoRes.json(); setProviders(Array.isArray(d.providers) ? d.providers : []); }
      if (auditRes?.ok) { const d = await auditRes.json(); setAuditLogs(Array.isArray(d.logs) ? d.logs : []); }
      if (calRes?.ok) { const d = await calRes.json(); if (d.icalFeedUrl) setIcalUrl(d.icalFeedUrl); }
    } finally { setLoading(false); }
  }, [canManageSso, canViewAudit]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function startTwoFaSetup() {
    setTwoFaMsg("");
    const res = await fetch("/api/auth/2fa/setup", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.secretBase32) {
      setTwoFaSetup(data);
    } else {
      setTwoFaMsg(data.error || "Không thể khởi tạo 2FA TOTP");
    }
  }

  async function verifyTwoFa(e: React.FormEvent) {
    e.preventDefault();
    if (!totpCode.trim()) return;
    const res = await fetch("/api/auth/2fa/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: totpCode.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    setTwoFaMsg(res.ok ? "Đã bật xác thực 2 lớp TOTP (RFC 6238) thành công!" : data.error || "Mã OTP không hợp lệ");
    if (res.ok) setTotpCode("");
  }

  async function verifyAuditChain() {
    const res = await fetch("/api/security/audit-logs/verify");
    if (res.ok) {
      const data = await res.json();
      setChainStatus({ valid: Boolean(data.valid), checkedCount: Number(data.checkedCount ?? 0) });
    }
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-foreground tracking-tight">
              Trung tâm Bảo mật Doanh nghiệp (Zero-Trust ASVS L2)
            </h1>
            <p className="text-xs text-muted">
              Quản trị TOTP 2FA, SSO (OIDC/SAML/LDAP), Chuỗi băm SecurityAuditLog SHA-256 &amp; Đồng bộ Lịch
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-2 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Làm mới</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* TOTP 2FA */}
        <div className="rounded-2xl border border-line bg-surface p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-foreground">
              <KeyRound className="h-4 w-4 text-accent" />
              <span>Xác thực 2 lớp (TOTP 2FA — RFC 6238)</span>
            </span>
            <button
              type="button"
              onClick={() => void startTwoFaSetup()}
              className="inline-flex items-center rounded-xl bg-accent hover:bg-accent-hover px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              Khởi tạo khóa 2FA
            </button>
          </div>
          {twoFaMsg && <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">{twoFaMsg}</p>}
          {twoFaSetup && (
            <div className="rounded-xl border border-line bg-surface-2/60 p-3 space-y-2.5 text-xs">
              <div>
                <span className="text-muted">Secret Base32:</span>{" "}
                <code className="font-mono font-bold text-foreground break-all">{twoFaSetup.secretBase32}</code>
              </div>
              <form onSubmit={verifyTwoFa} className="flex items-center gap-2">
                <input
                  type="text"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="Nhập mã 6 số Authenticator..."
                  className="h-9 flex-1 rounded-lg border border-line bg-surface px-3 font-mono text-xs text-foreground"
                />
                <button
                  type="submit"
                  className="inline-flex h-9 items-center rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 text-xs font-bold text-white cursor-pointer"
                >
                  Xác minh
                </button>
              </form>
            </div>
          )}
        </div>

        {/* SSO & Calendar Sync */}
        <div className="rounded-2xl border border-line bg-surface p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-foreground">
              <Lock className="h-4 w-4 text-accent" />
              <span>Nhà cung cấp SSO {canManageSso ? `(${providers.length})` : ""} &amp; Đồng bộ Lịch</span>
            </div>
            {canRemoteWipe && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                <ShieldAlert className="h-3 w-3" />
                Remote Wipe
              </span>
            )}
          </div>
          {!canManageSso ? (
            <p className="text-xs text-muted">
              Cần quyền <code className="font-mono">security.manage_sso</code> để xem và cấu hình nhà cung cấp SSO.
            </p>
          ) : providers.length === 0 ? (
            <p className="text-xs text-muted">Chưa cấu hình OIDC / SAML / LDAP SSO.</p>
          ) : (
            <div className="space-y-1.5">
              {providers.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl border border-line bg-surface-2/50 px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-bold text-foreground">{p.name}</span>
                    <span className="ml-2 font-mono text-[10px] text-muted">{p.providerType}</span>
                  </div>
                  <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[10px] font-bold">
                    {p.isEnabled ? "Đang bật" : "Tắt"}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="pt-2 border-t border-line/60 flex items-center gap-2 text-xs text-muted">
            <Calendar className="h-4 w-4 text-accent shrink-0" />
            <span className="truncate">
              {icalUrl ? `Nguồn iCal RFC 5545: ${icalUrl}` : "Hỗ trợ đồng bộ Google Calendar / Outlook / iCal"}
            </span>
          </div>
        </div>
      </div>

      {/* Immutable SecurityAuditLog */}
      {canViewAudit ? (
        <div className="rounded-2xl border border-line bg-surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2/60 px-4 py-3">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-foreground">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Nhật ký Kiểm toán Bất biến (SHA-256 Hash Chain)</span>
            </div>
            <div className="flex items-center gap-2">
              {chainStatus && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    chainStatus.valid
                      ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-800 dark:text-emerald-300"
                      : "border-red-500/40 bg-red-500/12 text-red-700 dark:text-red-300"
                  }`}
                >
                  {chainStatus.valid ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                  <span>
                    {chainStatus.valid ? `Toàn vẹn (${chainStatus.checkedCount} bản ghi)` : "Phát hiện đứt gãy chuỗi băm!"}
                  </span>
                </span>
              )}
              <button
                type="button"
                onClick={() => void verifyAuditChain()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-bold text-foreground hover:border-accent cursor-pointer"
              >
                Kiểm tra chuỗi SHA-256
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs" style={{ tableLayout: "fixed" }}>
              <thead className="border-b border-line bg-surface-2/50 text-left text-[11px] uppercase text-muted">
                <tr>
                  <th className="w-[70px] px-3 py-2.5">#Seq</th>
                  <th className="w-[180px] px-3 py-2.5">Hành động</th>
                  <th className="px-3 py-2.5">Tác nhân / Tài nguyên</th>
                  <th className="w-[180px] px-3 py-2.5">Entry Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-muted">
                      Chưa có bản ghi kiểm toán nào.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-surface-2/40">
                      <td className="px-3 py-2 font-mono tabular-nums text-muted">#{log.sequenceNo}</td>
                      <td className="px-3 py-2 font-mono text-[11px] font-bold text-foreground truncate">{log.action}</td>
                      <td className="px-3 py-2 truncate text-muted">{log.actorEmail ?? "system"} • {log.resourceType}</td>
                      <td className="px-3 py-2 font-mono text-[10px] text-muted truncate">{log.entryHash.slice(0, 18)}...</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-surface p-4 flex items-center gap-2.5 text-xs text-muted">
          <Lock className="h-4 w-4 text-muted shrink-0" />
          <span>Nhật ký Kiểm toán SHA-256 đã khóa — yêu cầu quyền <code className="font-mono">security.view_audit</code>.</span>
        </div>
      )}
    </div>
  );
}
