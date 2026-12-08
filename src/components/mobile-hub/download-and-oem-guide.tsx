import React from "react";
import { Download, Smartphone, Laptop, BatteryCharging, ShieldAlert } from "lucide-react";

const DOWNLOAD_PACKAGES = [
  {
    id: "android-apk",
    platform: "Android (.APK)",
    version: "v3.0.0 — .NET 8 Avalonia Native",
    description:
      "Hỗ trợ SQLite WAL offline hầm B3, ảnh hiện trường có watermark GPS & AI Voice-to-Task 10s.",
    href: "/downloads/kztek-work-mobile-android.apk",
    cta: "Tải gói .APK nội bộ",
    badge: "Khuyên dùng Kỹ sư",
    icon: Smartphone,
  },
  {
    id: "ios-testflight",
    platform: "iOS (TestFlight / Enterprise)",
    version: "v3.0.0 — iOS 16+",
    description:
      "Cài đặt qua cổng Apple TestFlight doanh nghiệp hoặc chứng chỉ MDM nội bộ KZTEK.",
    href: "#ios-testflight-guide",
    cta: "Mở hướng dẫn TestFlight",
    badge: "iPhone / iPad",
    icon: Smartphone,
  },
  {
    id: "windows-msi",
    platform: "Windows Desktop (.MSI / .EXE)",
    version: "v3.0.0 — Electron + WinForms R9",
    description:
      "Hỗ trợ Global Quick-Capture (Ctrl+Alt+Space), Screen-Clipper có công cụ Blur (Ctrl+Alt+B) & triển khai AD GPO.",
    href: "/downloads/kztek-work-desktop-setup.msi",
    cta: "Tải bộ cài .MSI",
    badge: "Quản trị / Văn phòng",
    icon: Laptop,
  },
];

export function DownloadAndOemGuide() {
  return (
    <div className="space-y-6">
      {/* Thẻ tải ứng dụng đa nền tảng */}
      <section className="grid gap-4 md:grid-cols-3">
        {DOWNLOAD_PACKAGES.map((pkg) => {
          const Icon = pkg.icon;
          return (
            <article
              key={pkg.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F05922]/10 text-[#F05922]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {pkg.badge}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{pkg.platform}</h3>
                <p className="text-[11px] font-semibold text-[#251C53] dark:text-indigo-300">{pkg.version}</p>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {pkg.description}
                </p>
              </div>

              <a
                href={pkg.href}
                className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#F05922] px-4 text-xs font-bold text-white transition hover:bg-[#D94814]"
              >
                <Download className="h-3.5 w-3.5" />
                {pkg.cta}
              </a>
            </article>
          );
        })}
      </section>

      {/* Hướng dẫn chống giết tiến trình ngầm trên Samsung & Xiaomi */}
      <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900/60 dark:bg-amber-950/30">
        <div className="mb-3 flex items-center gap-2">
          <BatteryCharging className="h-5 w-5 text-amber-700 dark:text-amber-400" />
          <h3 className="text-sm font-bold text-amber-950 dark:text-amber-200">
            Hướng Dẫn Chống Giết Tiến Trình Ngầm (Samsung One UI &amp; Xiaomi MIUI / HyperOS)
          </h3>
        </div>
        <p className="mb-4 text-xs text-amber-900/90 dark:text-amber-300/90">
          Để hàng đợi đồng bộ offline SQLite WAL và thông báo sự cố khẩn cấp hoạt động liên tục khi kỹ sư ra khỏi tầng hầm B3, vui lòng bật ngoại lệ pin 1 lần sau khi cài đặt:
        </p>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-amber-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
              <ShieldAlert className="h-4 w-4 text-[#251C53] dark:text-indigo-400" />
              Samsung (One UI 5 / 6 / 7)
            </h4>
            <ol className="list-decimal space-y-1.5 pl-4 text-xs text-slate-600 dark:text-slate-300">
              <li>
                Mở <strong>Cài đặt → Ứng dụng → KZTEK Work → Pin</strong>.
              </li>
              <li>
                Chọn chế độ <strong>Không bị hạn chế (Unrestricted)</strong>.
              </li>
              <li>
                Vào <strong>Chăm sóc thiết bị → Pin → Giới hạn sử dụng nền → Ứng dụng không bao giờ ngủ</strong> và thêm <strong>KZTEK Work</strong>.
              </li>
            </ol>
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
              <ShieldAlert className="h-4 w-4 text-[#F05922]" />
              Xiaomi / Redmi / POCO (MIUI &amp; HyperOS)
            </h4>
            <ol className="list-decimal space-y-1.5 pl-4 text-xs text-slate-600 dark:text-slate-300">
              <li>
                Mở <strong>Cài đặt → Ứng dụng → Quản lý ứng dụng → KZTEK Work</strong>.
              </li>
              <li>
                Bật <strong>Tự khởi chạy nền (Background Autostart)</strong>.
              </li>
              <li>
                Vào <strong>Tiết kiệm pin (Battery Saver)</strong> → chọn <strong>Không hạn chế (No restrictions)</strong> và khóa ứng dụng trong màn hình Đa nhiệm.
              </li>
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
}
