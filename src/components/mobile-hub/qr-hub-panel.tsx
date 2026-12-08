"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Copy, QrCode, RefreshCw, ShieldCheck, Wifi, AlertTriangle } from "lucide-react";
import {
  buildQrOnboardingUri,
  generateQrMatrix,
  validateOnboardingServerUrl,
} from "./qr-onboarding-uri";

interface HealthStatusState {
  state: "idle" | "checking" | "ok" | "error";
  message: string;
  latencyMs?: number;
}

export function QrHubPanel() {
  const [serverUrl, setServerUrl] = useState("http://192.168.1.50:3000");
  const [orgName, setOrgName] = useState("KZTEK Work LAN");
  const [copied, setCopied] = useState(false);
  const [health, setHealth] = useState<HealthStatusState>({
    state: "idle",
    message: "Nhấn Kiểm tra /api/health để xác nhận máy chủ LAN phản hồi < 2 giây.",
  });

  useEffect(() => {
    if (typeof window !== "undefined" && window.location?.origin) {
      setServerUrl(window.location.origin);
    }
  }, []);

  const validation = useMemo(() => validateOnboardingServerUrl(serverUrl), [serverUrl]);

  const onboardingUri = useMemo(() => {
    if (!validation.valid) return "";
    return buildQrOnboardingUri(validation.normalizedUrl, orgName);
  }, [validation, orgName]);

  const qrMatrix = useMemo(() => {
    return generateQrMatrix(onboardingUri || "kztek-work://onboard");
  }, [onboardingUri]);

  const handleCopyUri = async () => {
    if (!onboardingUri) return;
    try {
      await navigator.clipboard.writeText(onboardingUri);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleCheckHealth = async () => {
    if (!validation.valid) {
      setHealth({ state: "error", message: validation.error || "URL không hợp lệ." });
      return;
    }

    setHealth({ state: "checking", message: "Đang kiểm tra /api/health (giới hạn 2 giây)..." });
    const started = performance.now();
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2000);

    try {
      const target =
        typeof window !== "undefined" && validation.normalizedUrl === window.location.origin
          ? "/api/health"
          : `${validation.normalizedUrl}/api/health`;
      const res = await fetch(target, { signal: controller.signal, cache: "no-store" });
      const elapsed = Math.round(performance.now() - started);
      if (res.ok) {
        setHealth({
          state: "ok",
          latencyMs: elapsed,
          message: `Máy chủ hoạt động ổn định (${elapsed} ms).`,
        });
      } else {
        setHealth({
          state: "error",
          latencyMs: elapsed,
          message: `Máy chủ phản hồi mã HTTP ${res.status}.`,
        });
      }
    } catch {
      const elapsed = Math.round(performance.now() - started);
      setHealth({
        state: "error",
        latencyMs: elapsed,
        message: "Không thể kết nối hoặc quá thời gian 2 giây.",
      });
    } finally {
      window.clearTimeout(timer);
    }
  };

  const quiet = 2;
  const viewSize = qrMatrix.length + quiet * 2;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#251C53] text-white">
            <QrCode className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Mã QR Cấu Hình Nhanh Máy Chủ LAN / Cloud
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mở ứng dụng KZTEK Work Native → Quét QR máy chủ để tự động điền địa chỉ kết nối
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          1-Tap Onboarding
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-[240px_1fr]">
        {/* Mã QR SVG thuần (luôn nền trắng #FFFFFF để camera điện thoại quét chuẩn cả ở Dark Mode) */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
          <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
            <svg
              viewBox={`0 0 ${viewSize} ${viewSize}`}
              width={196}
              height={196}
              role="img"
              aria-label="Mã QR cấu hình máy chủ KZTEK Work"
            >
              <rect width={viewSize} height={viewSize} fill="#FFFFFF" />
              <g fill="#0F172A">
                {qrMatrix.map((row, rIdx) =>
                  row.map((cell, cIdx) =>
                    cell ? (
                      <rect
                        key={`${rIdx}-${cIdx}`}
                        x={cIdx + quiet}
                        y={rIdx + quiet}
                        width={1}
                        height={1}
                      />
                    ) : null
                  )
                )}
              </g>
            </svg>
          </div>
          <span className="mt-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Chuẩn kztek-work://onboard
          </span>
        </div>

        {/* Biểu mẫu cấu hình & kiểm tra /api/health */}
        <div className="flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div>
              <label
                htmlFor="mobile-hub-server-url"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Địa chỉ máy chủ (LAN IP hoặc tên miền HTTPS)
              </label>
              <input
                id="mobile-hub-server-url"
                type="url"
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                placeholder="http://192.168.1.50:3000"
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#251C53] focus:outline-none focus:ring-2 focus:ring-[#251C53]/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              {!validation.valid && (
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {validation.error}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="mobile-hub-org-name"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Tên tổ chức / Công trình hiển thị trên điện thoại
              </label>
              <input
                id="mobile-hub-org-name"
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="KZTEK Work LAN"
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#251C53] focus:outline-none focus:ring-2 focus:ring-[#251C53]/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                URI nhúng trong mã QR
              </div>
              <code className="block break-all text-xs font-medium text-[#251C53] dark:text-orange-300">
                {onboardingUri || "Nhập URL hợp lệ để sinh URI cấu hình..."}
              </code>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCheckHealth}
              disabled={!validation.valid || health.state === "checking"}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#251C53] px-4 text-xs font-bold text-white transition hover:bg-[#342875] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${health.state === "checking" ? "animate-spin" : ""}`} />
              Kiểm tra /api/health (2s)
            </button>

            <button
              type="button"
              onClick={handleCopyUri}
              disabled={!onboardingUri}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Đã sao chép URI" : "Sao chép URI"}
            </button>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                health.state === "ok"
                  ? "text-emerald-700 dark:text-emerald-400"
                  : health.state === "error"
                  ? "text-red-600 dark:text-red-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Wifi className="h-3.5 w-3.5" />
              {health.message}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
