"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { CheckCircle2, ExternalLink, Inbox, Plus, RefreshCw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TicketCreateDialog } from "@/components/tickets/ticket-create-dialog";
import { TicketStatusBadge } from "@/components/tickets/ticket-status-ui";
import { TICKET_PRIORITY_LABELS, getTicketTypeMeta, isTicketFinal, ticketSourceLabel } from "@/lib/ticket-status";
import type { MyTicketDto } from "@/lib/tickets";
import type { CustomerTicketDto } from "@/lib/types";

// Danh sách ticket user đã gửi + nút gửi yêu cầu mới. Chi tiết / phản hồi mở trang tra cứu portal.
export function MyTicketsView({
  initialTickets,
  canCreateForOthers,
}: {
  initialTickets: MyTicketDto[];
  canCreateForOthers: boolean;
}) {
  const [tickets, setTickets] = useState(initialTickets);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [showFinished, setShowFinished] = useState(true);

  async function reload() {
    setLoading(true);
    try {
      const res = await fetch("/api/tickets/mine");
      const data = await res.json().catch(() => ({}));
      if (res.ok) setTickets(data.tickets || []);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreated(ticket: CustomerTicketDto) {
    setCreateOpen(false);
    setNotice(`Đã gửi yêu cầu ${ticket.trackingCode}. Bạn sẽ nhận email khi có kết quả.`);
    await reload();
  }

  const visible = showFinished ? tickets : tickets.filter((t) => !isTicketFinal(t.status));
  const openCount = tickets.filter((t) => !isTicketFinal(t.status)).length;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-background">
      <div className="p-4 sm:p-6 border-b border-line bg-surface/80 shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F05922]/15 text-accent border border-[#F05922]/30">
              <Send className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-foreground tracking-tight">Yêu Cầu Của Tôi</h1>
              <p className="text-xs text-muted">
                Gửi sự cố, yêu cầu hỗ trợ, câu hỏi hoặc đề xuất tính năng và theo dõi tiến độ xử lý.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={reload}
              className="h-9 px-2 text-xs text-muted hover:text-foreground"
              title="Tải lại"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <Button
              type="button"
              onClick={() => {
                setNotice("");
                setCreateOpen(true);
              }}
              className="h-9 px-4 bg-accent hover:bg-accent-hover text-white font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Gửi Yêu Cầu</span>
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-3 mt-4 text-xs">
          <span className="text-muted">
            Đang mở: <strong className="text-foreground">{openCount}</strong> / {tickets.length}
          </span>
          <label className="flex items-center gap-1.5 text-muted cursor-pointer">
            <input type="checkbox" checked={showFinished} onChange={(e) => setShowFinished(e.target.checked)} />
            <span>Hiện yêu cầu đã kết thúc</span>
          </label>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {notice && (
          <div className="mb-4 p-3 rounded-xl bg-[#F05922]/10 border border-[#F05922]/30 text-xs text-foreground flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
            <span className="flex-1">{notice}</span>
            <button type="button" onClick={() => setNotice("")} className="text-muted hover:text-foreground text-[11px] font-semibold cursor-pointer">
              Đóng
            </button>
          </div>
        )}

        {visible.length === 0 ? (
          <div className="py-20 text-center space-y-3 rounded-2xl border border-line/60 bg-surface/30">
            <div className="w-12 h-12 rounded-full bg-surface-2 text-muted flex items-center justify-center mx-auto">
              <Inbox className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-foreground">Chưa có yêu cầu nào</h3>
            <p className="text-xs text-muted">Bấm &quot;Gửi Yêu Cầu&quot; để gửi sự cố, câu hỏi hoặc đề xuất.</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-line overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-surface-2 text-[10px] uppercase tracking-wider text-muted text-left">
                <tr>
                  <th className="py-3 px-4">Mã</th>
                  <th className="py-3 px-4">Loại</th>
                  <th className="py-3 px-4">Tiêu Đề</th>
                  <th className="py-3 px-4">Nguồn</th>
                  <th className="py-3 px-4">Ưu Tiên</th>
                  <th className="py-3 px-4">Trạng Thái</th>
                  <th className="py-3 px-4 text-right">Gửi Lúc</th>
                  <th className="py-3 px-4" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((t) => (
                  <tr key={t.id} className="hover:bg-surface-2/60">
                    <td className="py-3 px-4 font-mono font-bold text-accent">{t.trackingCode}</td>
                    <td className="py-3 px-4 font-semibold text-foreground">{getTicketTypeMeta(t.type).shortLabel}</td>
                    <td className="py-3 px-4 max-w-md">
                      <div className="truncate font-bold text-foreground">{t.title}</div>
                      {t.closeReason && <div className="truncate text-[10px] text-muted">Kết quả: {t.closeReason}</div>}
                    </td>
                    <td className="py-3 px-4 text-muted">{ticketSourceLabel(t.source)}</td>
                    <td className="py-3 px-4 text-muted">{TICKET_PRIORITY_LABELS[t.priority] || t.priority}</td>
                    <td className="py-3 px-4">
                      <TicketStatusBadge status={t.status} type={t.type} customer />
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-muted">
                      {format(new Date(t.createdAt), "HH:mm dd/MM/yyyy")}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/portal/tickets/${t.trackingCode}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline"
                      >
                        <span>Chi tiết & phản hồi</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <TicketCreateDialog
        visible={createOpen}
        onHide={() => setCreateOpen(false)}
        canCreateForOthers={canCreateForOthers}
        defaultMode="self"
        onCreated={handleCreated}
      />
    </div>
  );
}
