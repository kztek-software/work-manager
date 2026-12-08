import Link from "next/link";
import { ArrowLeft, BookOpen, Building2, LifeBuoy } from "lucide-react";
import { PublicFaqBrowser } from "@/components/portal/public-faq-browser";

export const metadata = {
  title: "Kho Hướng Dẫn Tự Xử Lý (Public FAQ) — KZTEK Support Portal",
  description:
    "Tra cứu tức thì tài liệu hướng dẫn vận hành, khắc phục sự cố bãi xe, barrier, camera LPR và phần mềm KZTEK.",
};

export default function PublicFaqPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col overflow-x-hidden">
      <header className="border-b border-line bg-[#251C53] text-white sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/portal"
              className="min-h-[40px] px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Cổng hỗ trợ</span>
            </Link>
            <div className="h-4 w-px bg-white/25" />
            <div className="inline-flex items-center gap-2 min-w-0">
              <BookOpen className="w-5 h-5 text-[#D94814] shrink-0" />
              <span className="text-sm font-black tracking-tight truncate">
                KZTEK Public FAQ
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/portal/b2b"
              className="min-h-[40px] px-3 py-1.5 rounded-lg hover:bg-white/10 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">B2B Portal</span>
            </Link>
            <Link
              href="/portal"
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#D94814] hover:bg-[#b83b0f] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <LifeBuoy className="w-3.5 h-3.5" />
              <span>Gửi phiếu</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-8 space-y-6">
        <section className="space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
            Kho Tri Thức & Hướng Dẫn Tự Xử Lý Sự Cố
          </h1>
          <p className="text-xs sm:text-sm text-muted max-w-2xl">
            Tìm kiếm tức thì các tài liệu chuẩn hóa đã xuất bản công khai từ đội ngũ kỹ thuật KZTEK.
          </p>
        </section>

        <PublicFaqBrowser />
      </main>
    </div>
  );
}
