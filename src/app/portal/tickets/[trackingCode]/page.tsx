"use client";

import { useState, useEffect, use, useCallback } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Building2,
  CheckCircle2,
  Laptop,
  RefreshCw,
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { RichMarkdown } from "@/components/ui/rich-markdown";
import { PortalTicketHeroCard } from "@/components/portal/portal-ticket-hero-card";
import { AcceptancePdfCard } from "@/components/portal/acceptance-pdf-card";
import { CsatRatingCard } from "@/components/portal/csat-rating-card";
import { TicketConversationPanel } from "@/components/portal/ticket-conversation-panel";
import { PortalTicketMetaSidebar } from "@/components/portal/portal-ticket-meta-sidebar";
import type { CustomerTicketDto } from "@/lib/types";

export default function TicketTrackingPage({
  params,
}: {
  params: Promise<{ trackingCode: string }>;
}) {
  const resolvedParams = use(params);
  const trackingCode = decodeURIComponent(resolvedParams.trackingCode).toUpperCase();

  const [ticket, setTicket] = useState<CustomerTicketDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [magicToken, setMagicToken] = useState<string | null>(null);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const tok = sp.get("token") || sp.get("magicToken");
    if (tok) setMagicToken(tok.trim());
  }, []);

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/tickets/track/${encodeURIComponent(trackingCode)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không tìm thấy thông tin phiếu hỗ trợ với mã này");
        setTicket(null);
      } else {
        setTicket(data.ticket);
      }
    } catch {
      setError("Lỗi kết nối mạng khi tra cứu phiếu hỗ trợ");
    } finally {
      setLoading(false);
    }
  }, [trackingCode]);

  useEffect(() => {
    void loadTicket();
  }, [loadTicket]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col overflow-x-hidden">
      <header className="border-b border-line bg-surface/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              href="/portal"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center sm:justify-start gap-1.5 text-xs font-semibold text-muted hover:text-foreground px-2.5 py-1.5 rounded-lg hover:bg-surface-2 transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Cổng hỗ trợ</span>
            </Link>
            <div className="h-4 w-px bg-line shrink-0" />
            <span className="font-mono text-xs sm:text-sm font-black text-[#D94814] dark:text-orange-400 tracking-wide truncate">
              {trackingCode}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/portal/b2b"
              className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-foreground px-2.5 py-1.5 rounded-lg hover:bg-surface-2"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>B2B</span>
            </Link>
            <Link
              href="/portal/faq"
              className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-foreground px-2.5 py-1.5 rounded-lg hover:bg-surface-2"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>FAQ</span>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void loadTicket()}
              className="min-w-[44px] min-h-[44px] text-xs text-muted hover:text-foreground inline-flex items-center justify-center gap-1.5 cursor-pointer"
              title="Làm mới trạng thái"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Cập nhật</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-8">
        {loading ? (
          <div className="py-20 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-[#D94814] animate-spin mx-auto" />
            <p className="text-sm text-muted">Đang tải thông tin tiến độ xử lý...</p>
          </div>
        ) : error || !ticket ? (
          <div className="max-w-md mx-auto py-12 p-6 rounded-2xl border border-[#D94814]/30 bg-surface text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#D94814]/15 text-[#D94814] inline-flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-foreground">Không tìm thấy mã tra cứu</h2>
            <p className="text-xs text-muted leading-relaxed">
              Mã <span className="font-mono font-bold text-[#D94814]">{trackingCode}</span> không tồn tại hoặc đã bị xóa.
            </p>
            <Link
              href="/portal"
              className="min-h-[44px] inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#D94814] hover:bg-[#b83b0f] text-white text-xs font-bold"
            >
              Quay lại trang gửi báo lỗi
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            <PortalTicketHeroCard ticket={ticket} />

            {ticket.resolutionNotes && (
              <section className="p-5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 dark:bg-emerald-950/40 space-y-2">
                <div className="inline-flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Kết quả xử lý từ Đội ngũ Kỹ thuật KZTEK
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-surface border border-emerald-500/20 text-xs sm:text-sm text-foreground leading-relaxed break-words">
                  <RichMarkdown content={ticket.resolutionNotes} />
                </div>
                {ticket.resolvedAt && (
                  <p className="text-[11px] text-muted text-right tabular-nums">
                    Thời gian giải quyết: {format(new Date(ticket.resolvedAt), "HH:mm dd/MM/yyyy")}
                  </p>
                )}
              </section>
            )}

            <AcceptancePdfCard
              trackingCode={ticket.trackingCode}
              acceptancePdfUrl={ticket.acceptancePdfUrl}
              acceptanceSignedAt={ticket.acceptanceSignedAt}
              attachments={ticket.attachments}
            />

            <CsatRatingCard
              trackingCode={ticket.trackingCode}
              customerName={ticket.customerName}
              magicToken={magicToken}
              existingRating={ticket.csatRating}
              existingComment={ticket.csatComment}
              onSubmitted={() => {
                void loadTicket();
              }}
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 space-y-5 min-w-0">
                <section className="p-5 sm:p-6 rounded-2xl border border-line bg-surface shadow-sm space-y-3">
                  <h3 className="text-sm font-bold text-foreground">Mô tả chi tiết sự cố</h3>
                  <div className="p-4 rounded-xl bg-surface-2 border border-line text-xs sm:text-sm leading-relaxed text-foreground break-words">
                    <RichMarkdown content={ticket.description} />
                  </div>
                  {ticket.environment && (
                    <div className="inline-flex items-center gap-2 text-xs text-muted pt-1">
                      <Laptop className="w-4 h-4 shrink-0" />
                      <span>
                        Môi trường: <strong className="text-foreground">{ticket.environment}</strong>
                      </span>
                    </div>
                  )}
                </section>

                <TicketConversationPanel
                  trackingCode={ticket.trackingCode}
                  defaultName={ticket.customerName}
                  defaultEmail={ticket.customerEmail}
                  comments={ticket.comments || []}
                  onCommentSent={loadTicket}
                />
              </div>

              <PortalTicketMetaSidebar
                customerName={ticket.customerName}
                customerEmail={ticket.customerEmail}
                customerPhone={ticket.customerPhone}
                customerCompany={ticket.customerCompany}
                createdAt={ticket.createdAt}
              />
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-line py-5 text-xs text-muted">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© 2026 KZTEK Enterprise Work Management</span>
          <div className="flex items-center gap-4">
            <Link href="/portal/b2b" className="hover:text-foreground">B2B Portal</Link>
            <Link href="/portal/faq" className="hover:text-foreground">Public FAQ</Link>
            <Link href="/portal" className="text-[#D94814] font-semibold hover:underline">Gửi yêu cầu mới</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
