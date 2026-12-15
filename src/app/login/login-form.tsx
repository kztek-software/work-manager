"use client";

import { useState } from "react";
import Link from "next/link";

import { Shield, ArrowRight, AlertCircle, X, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { useUrlParam } from "@/lib/client-store";

// Tài khoản đăng nhập nhanh do Server Component truyền xuống (rỗng khi tắt) —
// không hardcode mật khẩu trong file client.
export type QuickLoginAccountProp = {
  label: string;
  account: string;
  password: string;
};

// Lưu session (cookie) rồi chuyển trang — tách ra ngoài component
// để React Compiler không coi việc gán document.cookie / window.location là mutate trong render.
function completeLogin(token: string | undefined, mustChangePassword: boolean | undefined) {
  if (token) {
    document.cookie = `flowboard_session=${token}; path=/; max-age=604800; SameSite=Lax`;
  }
  // Phiên chỉ dựa vào cookie — dọn token cũ từng lưu ở localStorage (bản cũ gửi nó qua
  // header Bearer, token hết hiệu lực sau khi đổi mật khẩu làm API trả 401).
  try { localStorage.removeItem("flowboard_session"); } catch {}
  window.location.href = mustChangePassword ? "/change-password" : safeReturnPath();
}

// Quay lại trang trước khi phải đăng nhập (?from=..., vd link "Bắt đầu làm" trong thông báo).
// Chỉ nhận đường dẫn nội bộ: bắt đầu bằng "/" nhưng không phải "//" hay "/\" (chặn open redirect).
function safeReturnPath(): string {
  const from = new URLSearchParams(window.location.search).get("from") || "";
  if (!from.startsWith("/") || from.startsWith("//") || from.startsWith("/\\") || from.startsWith("/login")) return "/";
  return from;
}

export default function LoginForm({ quickLoginAccounts }: { quickLoginAccounts: QuickLoginAccountProp[] }) {
  // Tài khoản "admin" hiển thị nút cam nổi bật, các tài khoản khác dạng lưới nút outline
  const adminAccounts = quickLoginAccounts.filter((a) => a.account === "admin");
  const memberAccounts = quickLoginAccounts.filter((a) => a.account !== "admin");
  const quickLoginEnabled = quickLoginAccounts.length > 0;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  // Lỗi từ URL (khi gửi form HTML truyền thống thất bại) được đọc như external
  // store thay vì setState trong useEffect.
  const errParam = useUrlParam("error");
  const urlError =
    errParam === "invalid_credentials"
      ? "Tài khoản hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại."
      : errParam === "missing_fields"
        ? "Vui lòng nhập đầy đủ tài khoản và mật khẩu."
        : errParam
          ? "Đăng nhập không thành công. Vui lòng thử lại."
          : "";

  // Lỗi do submit bằng fetch được ưu tiên hiển thị so với lỗi còn lại trên URL.
  // `urlErrorDismissed` cho phép đóng banner lỗi đọc từ URL (URL không đổi được
  // ở đây nên cần cờ riêng).
  const [urlErrorDismissed, setUrlErrorDismissed] = useState(false);
  const error = formError || (urlErrorDismissed ? "" : urlError);

  // Banner thành công sau khi đặt lại mật khẩu (?reset=success) — ẩn khi có lỗi đăng nhập
  const resetParam = useUrlParam("reset");
  const [resetDismissed, setResetDismissed] = useState(false);
  const showResetSuccess = resetParam === "success" && !resetDismissed && !error;

  function dismissResetSuccess() {
    setResetDismissed(true);
    // Chỉ bỏ tham số `reset` khỏi URL (giữ `from`...) để tải lại trang không hiện lại banner
    const url = new URL(window.location.href);
    url.searchParams.delete("reset");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }

  function clearError() {
    setFormError("");
    setUrlErrorDismissed(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearError();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error ?? "Tài khoản hoặc mật khẩu không chính xác.");
        return;
      }
      completeLogin(data.token, data.user?.mustChangePassword);
    } catch {
      setFormError("Lỗi kết nối máy chủ. Vui lòng kiểm tra lại mạng.");
    } finally {
      setLoading(false);
    }
  }

  async function quickLogin(account: string, pass: string) {
    setEmail(account);
    setPassword(pass);
    clearError();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: account, password: pass }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        completeLogin(d.token, d.user?.mustChangePassword);
      } else {
        setFormError(d.error ?? "Không thể đăng nhập vào tài khoản này.");
      }
    } catch {
      setFormError("Lỗi kết nối máy chủ");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-6">
        {/* Logo & Header */}
        <div className="flex flex-col items-center gap-2.5 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F05922] font-black text-white text-xl shadow-lg shadow-[#F05922]/20">
            KZ
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">KZTEK Work Management</h1>
            <p className="text-xs text-muted mt-0.5">Hệ thống điều hành & quản lý công việc nội bộ</p>
          </div>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xl space-y-4">
          {/* Thông báo lỗi đăng nhập nổi bật */}
          {error && (
            <div
              className="relative flex items-start gap-2.5 rounded-xl border border-kz-orange/30 bg-accent-subtle p-3.5 text-xs text-foreground shadow-md animate-in fade-in slide-in-from-top-2 duration-200"
              role="alert"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-accent mt-0.5" />
              <div className="flex-1 space-y-1">
                <div className="font-bold text-accent">Đăng nhập không thành công</div>
                <div className="text-[11px] text-foreground/90 leading-relaxed">{error}</div>
                <div className="text-[10px] text-accent/70 pt-0.5">
                  Gợi ý: Kiểm tra lại email/mật khẩu{quickLoginEnabled ? ", hoặc bấm nút đăng nhập 1-Click bên dưới" : ""}.
                </div>
              </div>
              <button
                type="button"
                onClick={clearError}
                className="text-accent hover:text-foreground transition-colors p-0.5 rounded cursor-pointer"
                title="Đóng thông báo"
                aria-label="Đóng thông báo"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          )}

          {/* Thông báo đặt lại mật khẩu thành công */}
          {showResetSuccess && (
            <div
              role="status"
              className="relative flex items-start gap-2.5 rounded-xl border border-kz-lavender/40 bg-kz-navy-2/10 p-3.5 text-xs text-foreground animate-in fade-in slide-in-from-top-2 duration-200"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-kz-ink mt-0.5" aria-hidden />
              <div className="flex-1 space-y-1">
                <div className="font-bold text-kz-ink">Đặt lại mật khẩu thành công</div>
                <div className="text-[11px] text-foreground/90 leading-relaxed">
                  Đã đặt lại mật khẩu. Vui lòng đăng nhập bằng mật khẩu mới.
                </div>
              </div>
              <button
                type="button"
                onClick={dismissResetSuccess}
                aria-label="Đóng thông báo"
                title="Đóng thông báo"
                className="text-kz-ink hover:text-foreground transition-colors p-0.5 rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          )}

          <form
            action="/api/auth/login"
            method="POST"
            onSubmit={handleSubmit}
            suppressHydrationWarning
            className="space-y-3.5"
          >
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-semibold">Tài khoản hoặc Email</Label>
              <Input
                id="email"
                name="email"
                type="text"
                autoComplete="username"
                autoFocus={resetParam === "success"}
                placeholder="admin hoặc email@kztek.net"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="text-xs h-9 bg-surface-2"
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-semibold">Mật khẩu</Label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] font-medium text-muted hover:text-accent transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  Quên mật khẩu?
                </Link>
              </div>
              <PasswordInput
                id="password"
                name="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="text-xs h-9 bg-surface-2 font-mono"
                required
              />
            </div>

            <Button type="submit" className="w-full h-9 text-xs font-bold" disabled={loading}>
              {loading ? "Đang xử lý..." : "Đăng nhập hệ thống"}
            </Button>
          </form>

          {/* Quick Login Section — chỉ hiện khi bật ENABLE_QUICK_LOGIN (dev/test) */}
          {quickLoginEnabled && (
            <div className="space-y-2 pt-2 border-t border-line">
              <div className="text-[11px] font-medium text-muted text-center">Đăng nhập nhanh 1-Click:</div>

              {/* Default Admin Button */}
              {adminAccounts.map((a) => (
                <button
                  key={`${a.label}-${a.account}`}
                  type="button"
                  onClick={() => quickLogin(a.account, a.password)}
                  disabled={loading}
                  className="w-full flex items-center justify-between p-2.5 rounded-xl border border-orange-500/30 bg-orange-500/10 hover:bg-orange-500/20 text-orange-600 text-xs font-semibold transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-orange-600" />
                    <span>{a.label}</span>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ))}

              {/* Demo Members */}
              {memberAccounts.length > 0 && (
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  {memberAccounts.map((a) => (
                    <Button
                      key={`${a.label}-${a.account}`}
                      variant="outline"
                      size="sm"
                      onClick={() => quickLogin(a.account, a.password)}
                      disabled={loading}
                      className="h-7 text-[11px] border-line hover:bg-surface-2"
                    >
                      {a.label}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <p className="text-center text-xs text-muted">
          Hệ thống nội bộ KZTEK &bull; Tài khoản do Quản trị viên cấp phát.
        </p>
      </div>
    </div>
  );
}
