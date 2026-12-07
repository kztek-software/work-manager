import React from "react";
import Link from "next/link";
import { ArrowLeft, Smartphone } from "lucide-react";
import { QrHubPanel } from "@/components/mobile-hub/qr-hub-panel";
import { DownloadAndOemGuide } from "@/components/mobile-hub/download-and-oem-guide";

export const metadata = {
  title: "Cổng QR Tải Ứng Dụng & Cấu Hình Máy Chủ LAN — KZTEK Work",
  description:
    "Quét mã QR cấu hình máy chủ LAN/Cloud 1 chạm cho ứng dụng KZTEK Work Native (Android/iOS/Windows) và tải gói cài đặt nội bộ.",
};

export default function MobileQrHubPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#251C53] text-lg font-black text-white shadow-sm">
              K
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-[#251C53] dark:text-white sm:text-lg">
                  KZTEK WORK — MOBILE QR HUB
                </h1>
                <span className="hidden rounded-full bg-[#F05922]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#F05922] sm:inline-flex">
                  Work OS 3.0 GA
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cổng tải gói cài đặt .APK / TestFlight / .MSI &amp; cấu hình nhanh máy chủ LAN
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Về trang chủ
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
        <div className="flex items-center gap-2 rounded-xl border border-indigo-200/70 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-950 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
          <Smartphone className="h-4 w-4 shrink-0 text-[#251C53] dark:text-indigo-300" />
          <span>
            Kỹ sư hiện trường chỉ cần cài app <strong>KZTEK Work Native</strong> rồi quét mã QR bên dưới để tự động cấu hình máy chủ LAN, bật chế độ <strong>Field Solar 16.2:1</strong>, <strong>AI Voice-to-Task 10s</strong> và <strong>Remote Wipe EC-11</strong>.
          </span>
        </div>

        <QrHubPanel />
        <DownloadAndOemGuide />
      </div>
    </main>
  );
}
