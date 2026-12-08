"use client";

import Link from "next/link";
import { BookOpen, Building, Building2, Clock, Mail, Phone, ShieldCheck, User } from "lucide-react";
import { format } from "date-fns";

interface PortalTicketMetaSidebarProps {
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  customerCompany?: string | null;
  createdAt: string;
}

export function PortalTicketMetaSidebar({
  customerName,
  customerEmail,
  customerPhone,
  customerCompany,
  createdAt,
}: PortalTicketMetaSidebarProps) {
  return (
    <aside className="space-y-5">
      <div className="p-5 rounded-2xl border border-line bg-surface shadow-sm space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Thông tin liên hệ</h3>
        <div className="space-y-3 text-xs">
          <div className="flex items-start gap-2.5">
            <User className="w-4 h-4 text-muted shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-muted text-[10px]">Người gửi</div>
              <div className="font-bold text-foreground break-words">{customerName}</div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Mail className="w-4 h-4 text-muted shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-muted text-[10px]">Email</div>
              <div className="font-mono text-foreground break-all">{customerEmail}</div>
            </div>
          </div>

          {customerPhone && (
            <div className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-muted shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-muted text-[10px]">Điện thoại</div>
                <div className="font-mono text-foreground tabular-nums">{customerPhone}</div>
              </div>
            </div>
          )}

          {customerCompany && (
            <div className="flex items-start gap-2.5">
              <Building className="w-4 h-4 text-muted shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-muted text-[10px]">Đơn vị / Trạm</div>
                <div className="font-medium text-foreground break-words">{customerCompany}</div>
              </div>
            </div>
          )}

          <div className="flex items-start gap-2.5 pt-2 border-t border-line/60">
            <Clock className="w-4 h-4 text-muted shrink-0 mt-0.5" />
            <div>
              <div className="text-muted text-[10px]">Thời gian tiếp nhận</div>
              <div className="text-foreground tabular-nums">
                {format(new Date(createdAt), "HH:mm dd/MM/yyyy")}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-5 rounded-2xl border border-[#251C53]/20 dark:border-indigo-400/20 bg-surface-2/70 space-y-3 text-xs">
        <div className="inline-flex items-center gap-2 text-[#D94814] dark:text-orange-400 font-bold">
          <ShieldCheck className="w-4 h-4" />
          <span>Cam kết chất lượng dịch vụ KZTEK</span>
        </div>
        <p className="text-muted leading-relaxed text-[11px]">
          Đồng hồ SLA tự động tính theo lịch hành chính Việt Nam (trừ ngày lễ, cuối tuần) và tạm dừng khi chờ khách hàng phản hồi.
        </p>
        <div className="pt-1 text-[11px] text-muted">
          Hotline kỹ thuật: <strong className="text-foreground tabular-nums">024 3782 2288</strong>
        </div>

        <div className="pt-2 border-t border-line/60 flex flex-col gap-2">
          <Link
            href="/portal/b2b"
            className="min-h-[40px] px-3 py-2 rounded-xl border border-line bg-surface hover:border-[#251C53] text-xs font-semibold text-foreground inline-flex items-center gap-2 transition-colors"
          >
            <Building2 className="w-3.5 h-3.5 text-[#251C53] dark:text-indigo-400" />
            <span>Cổng doanh nghiệp B2B</span>
          </Link>
          <Link
            href="/portal/faq"
            className="min-h-[40px] px-3 py-2 rounded-xl border border-line bg-surface hover:border-[#D94814] text-xs font-semibold text-foreground inline-flex items-center gap-2 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#D94814]" />
            <span>Kho hướng dẫn tự xử lý (FAQ)</span>
          </Link>
        </div>
      </div>
    </aside>
  );
}
