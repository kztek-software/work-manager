"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Mail, MailCheck, AlertCircle, ArrowLeft, Loader2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Thời gian chờ trước khi được bấm "Gửi lại" (giây)
const RESEND_COOLDOWN = 60;

type SendResult = "ok" | "rate_limited" | "error";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  // Email đã gửi thành công — dùng lại khi bấm "Gửi lại", không hiển thị ra giao diện
  const [sentEmail, setSentEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [resentNotice, setResentNotice] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const sentHeadingRef = useRef<HTMLHeadingElement>(null);

  // Đếm ngược nút "Gửi lại" — chỉ chạy interval khi còn thời gian chờ
  const counting = secondsLeft > 0;
  useEffect(() => {
    if (!counting) return;
    const id = setInterval(() => setSecondsLeft((s) => (s <= 1 ? 0 : s - 1)), 1000);
    return () => clearInterval(id);
  }, [counting]);

  // Thông báo "Đã gửi lại yêu cầu." tự ẩn sau 5 giây
  useEffect(() => {
    if (!resentNotice) return;
    const id = setTimeout(() => setResentNotice(false), 5000);
    return () => clearTimeout(id);
  }, [resentNotice]);

  // Chuyển focus tới tiêu đề khi sang trạng thái đã gửi
  useEffect(() => {
    if (sent) sentHeadingRef.current?.focus();
  }, [sent]);

  // Gửi yêu cầu — server luôn trả cùng một kết quả dù email có tài khoản hay không
  async function requestReset(address: string): Promise<SendResult> {
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: address }),
      });
      if (res.ok) return "ok";
      if (res.status === 429) {
        setError("Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.");
        return "rate_limited";
      }
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Không gửi được yêu cầu. Vui lòng thử lại.");
      return "error";
    } catch {
      setError("Lỗi kết nối máy chủ. Vui lòng kiểm tra lại mạng.");
      return "error";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const address = email.trim();
    if (!EMAIL_PATTERN.test(address)) {
      setError("Vui lòng nhập địa chỉ email hợp lệ.");
      emailRef.current?.focus();
      return;
    }

    setLoading(true);
    const result = await requestReset(address);
    setLoading(false);
    if (result === "ok") {
      setSentEmail(address);
      setEmail("");
      setSecondsLeft(RESEND_COOLDOWN);
      setSent(true);
    }
  }

  async function handleResend() {
    setError("");
    setResentNotice(false);
    setLoading(true);
    const result = await requestReset(sentEmail);
    setLoading(false);
    // Gửi lại thành công hoặc bị giới hạn: giữ trạng thái đã gửi, đếm lại từ đầu
    if (result === "ok") {
      setSecondsLeft(RESEND_COOLDOWN);
      setResentNotice(true);
    } else if (result === "rate_limited") {
      setSecondsLeft(RESEND_COOLDOWN);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F05922] text-white shadow-lg shadow-[#F05922]/20">
            <Mail className="h-6 w-6" aria-hidden />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">Quên mật khẩu</h1>
            <p className="text-xs text-muted mt-0.5">
              Nhập email tài khoản, chúng tôi sẽ gửi hướng dẫn đặt lại mật khẩu cho bạn.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xl space-y-4">
          {error && (
            <div
              className="flex items-start gap-2.5 rounded-xl border border-kz-orange/30 bg-accent-subtle p-3.5 text-xs text-foreground"
              role="alert"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-accent mt-0.5" aria-hidden />
              <div className="flex-1 leading-relaxed">{error}</div>
            </div>
          )}

          {sent ? (
            <>
              {/* Nội dung cố định — không hiện email đã nhập hay dấu hiệu tài khoản có tồn tại */}
              <div role="status" aria-live="polite" className="flex flex-col items-center text-center space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-kz-navy-2/10 text-kz-ink">
                  <MailCheck className="h-5 w-5" aria-hidden />
                </div>
                <h2 ref={sentHeadingRef} tabIndex={-1} className="text-sm font-bold text-foreground focus:outline-none">
                  Đã ghi nhận yêu cầu
                </h2>
                <p className="text-xs text-foreground leading-relaxed">
                  Nếu email này có tài khoản đang hoạt động, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu qua Email
                  (và Zalo nếu có). Link có hiệu lực trong 30 phút.
                </p>
                <p className="text-[11px] text-muted leading-relaxed">
                  Không nhận được? Kiểm tra thư rác hoặc liên hệ quản trị viên.
                </p>
              </div>

              <div className="space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-9 text-xs font-bold border-line"
                  disabled={loading || counting}
                  onClick={handleResend}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                      Đang gửi lại...
                    </>
                  ) : counting ? (
                    `Gửi lại sau ${secondsLeft} giây`
                  ) : (
                    <>
                      <RotateCw className="h-3.5 w-3.5" aria-hidden />
                      Gửi lại
                    </>
                  )}
                </Button>
                {resentNotice && (
                  <p role="status" className="text-[11px] text-kz-ink text-center">
                    Đã gửi lại yêu cầu.
                  </p>
                )}
              </div>
            </>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-semibold">Email</Label>
                <Input
                  ref={emailRef}
                  id="email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="email@kztek.net"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  className="text-xs h-9 bg-surface-2"
                  disabled={loading}
                  required
                  autoFocus
                />
                <p className="text-[11px] text-muted">Nhập email đã đăng ký, không dùng tên tài khoản.</p>
              </div>

              <Button type="submit" className="w-full h-9 text-xs font-bold" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                    Đang gửi...
                  </>
                ) : (
                  "Gửi hướng dẫn"
                )}
              </Button>
            </form>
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
