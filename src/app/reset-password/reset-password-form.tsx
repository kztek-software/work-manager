"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { KeyRound, AlertCircle, ArrowLeft, Loader2, Link2Off } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const INVALID_LINK_MESSAGE = "Link không hợp lệ hoặc đã hết hạn.";

// Token đọc từ hash (#token=...) được giữ lại ở đây vì hash sẽ bị xoá khỏi URL ngay sau khi đọc.
// Bị xoá khi server báo token hỏng và khi form unmount — quay lại trang không có hash thì báo link không hợp lệ.
let capturedToken: string | null = null;
let subscriberCount = 0;
const tokenListeners = new Set<() => void>();

function notifyTokenListeners() {
  tokenListeners.forEach((listener) => listener());
}

// Dán link mới vào cùng tab chỉ đổi hash (không tải lại trang) → đọc lại token qua `hashchange`
function subscribeToken(onChange: () => void) {
  subscriberCount++;
  tokenListeners.add(onChange);
  window.addEventListener("hashchange", onChange);
  return () => {
    subscriberCount--;
    tokenListeners.delete(onChange);
    window.removeEventListener("hashchange", onChange);
    // Chờ hết lượt hiện tại: StrictMode huỷ rồi đăng ký lại ngay trong cùng lượt — chỉ quên token khi thật sự unmount
    queueMicrotask(() => {
      if (subscriberCount === 0) capturedToken = null;
    });
  };
}

// Quên token đã giữ (server báo token hỏng/hết hạn) và render lại
function forgetCapturedToken() {
  capturedToken = null;
  notifyTokenListeners();
}

// Snapshot phía client: token (chuỗi) hoặc null khi link không có token
function getTokenSnapshot(): string | null {
  try {
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (token) capturedToken = token;
  } catch {
    // giữ token đã đọc trước đó
  }
  return capturedToken;
}

// Phía server chưa biết hash → undefined (đang tải)
function getServerTokenSnapshot(): string | null | undefined {
  return undefined;
}

// Xoá hash khỏi URL để token không nằm lại trong lịch sử trình duyệt — tách ra ngoài
// component để React Compiler không coi việc gọi history là mutate.
function clearHashFromUrl() {
  if (window.location.hash) {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }
}

function goToLoginWithSuccess() {
  window.location.href = "/login?reset=success";
}

export function ResetPasswordForm() {
  const token = useSyncExternalStore<string | null | undefined>(
    subscribeToken,
    getTokenSnapshot,
    getServerTokenSnapshot
  );

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token !== undefined) clearHashFromUrl();
  }, [token]);

  // Server báo token hỏng/hết hạn → token bị quên (null) → trạng thái link không hợp lệ
  const linkInvalid = token === null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    // Cùng giới hạn với newPasswordSchema (src/lib/password-policy.ts)
    if (newPassword.length < 6 || newPassword.length > 100) {
      setError("Mật khẩu mới phải có từ 6 đến 100 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      if (res.ok) {
        goToLoginWithSuccess();
        return;
      }
      if (res.status === 429) {
        setError("Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.");
        return;
      }
      const data = await res.json().catch(() => ({}));
      // Lỗi token: server trả đúng câu "Link không hợp lệ hoặc đã hết hạn." (400) hoặc 410
      if (res.status === 410 || (res.status === 400 && data.error === INVALID_LINK_MESSAGE)) {
        forgetCapturedToken();
        return;
      }
      setError(data.error ?? "Không đặt lại được mật khẩu. Vui lòng thử lại.");
    } catch {
      setError("Lỗi kết nối máy chủ. Vui lòng kiểm tra lại mạng.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F05922] text-white shadow-lg shadow-[#F05922]/20">
            <KeyRound className="h-6 w-6" aria-hidden />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">Đặt lại mật khẩu</h1>
            <p className="text-xs text-muted mt-0.5">Tạo mật khẩu mới cho tài khoản của bạn.</p>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xl space-y-4">
          {token === undefined ? (
            // Chưa đọc được hash (render server / lần render đầu) — tránh nháy form rồi đổi trạng thái
            <div className="flex justify-center py-8" role="status" aria-label="Đang tải">
              <Loader2 className="h-5 w-5 animate-spin text-muted" aria-hidden />
            </div>
          ) : linkInvalid ? (
            <>
              <div role="alert" className="flex flex-col items-center text-center space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-subtle text-accent">
                  <Link2Off className="h-5 w-5" aria-hidden />
                </div>
                <h2 className="text-sm font-bold text-foreground">{INVALID_LINK_MESSAGE}</h2>
                <p className="text-[11px] text-muted leading-relaxed">
                  Link đặt lại mật khẩu chỉ dùng được một lần và có hiệu lực trong 30 phút.
                </p>
              </div>
              <Link href="/forgot-password" className={cn(buttonVariants(), "w-full h-9 text-xs font-bold")}>
                Yêu cầu link mới
              </Link>
            </>
          ) : (
            <>
              {error && (
                <div
                  className="flex items-start gap-2.5 rounded-xl border border-kz-orange/30 bg-accent-subtle p-3.5 text-xs text-foreground"
                  role="alert"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-accent mt-0.5" aria-hidden />
                  <div className="flex-1 leading-relaxed">{error}</div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="newPassword" className="text-xs font-semibold">Mật khẩu mới</Label>
                  <PasswordInput
                    id="newPassword"
                    name="newPassword"
                    autoComplete="new-password"
                    placeholder="Tối thiểu 6 ký tự..."
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setError("");
                    }}
                    className="text-xs h-9 bg-surface-2 font-mono"
                    disabled={loading}
                    required
                    minLength={6}
                    autoFocus
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword" className="text-xs font-semibold">Nhập lại mật khẩu mới</Label>
                  <PasswordInput
                    id="confirmPassword"
                    name="confirmPassword"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setError("");
                    }}
                    className="text-xs h-9 bg-surface-2 font-mono"
                    disabled={loading}
                    required
                    minLength={6}
                  />
                </div>

                <Button type="submit" className="w-full h-9 text-xs font-bold" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                      Đang xử lý...
                    </>
                  ) : (
                    "Đặt lại mật khẩu"
                  )}
                </Button>
              </form>
            </>
          )}

          <Link
            href="/login"
            className="w-full flex items-center justify-center gap-1.5 text-[11px] text-muted hover:text-foreground transition-colors rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Quay lại đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
}
