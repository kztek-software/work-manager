"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VisualSlaStepper } from "./visual-sla-stepper";
import { SlaDualClock } from "./sla-dual-clock";
import type { CustomerTicketDto } from "@/lib/types";

const PRIORITY_META: Record<string, { label: string; color: string }> = {
  LOW: { label: "Thấp", color: "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30" },
  MEDIUM: { label: "Trung bình", color: "bg-yellow-500/15 text-yellow-800 dark:text-yellow-300 border-yellow-500/30" },
  HIGH: { label: "Cao", color: "bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/30" },
  URGENT: { label: "Khẩn cấp", color: "bg-[#D94814]/15 text-[#D94814] dark:text-orange-300 border-[#D94814]/35" },
};

const TYPE_LABEL: Record<string, string> = {
  BUG: "Lỗi phần mềm",
  SUPPORT: "Hỗ trợ kỹ thuật",
  FEATURE_REQ: "Đề xuất tính năng",
  INQUIRY: "Hỏi đáp & Tư vấn",
};

interface PortalTicketHeroCardProps {
  ticket: CustomerTicketDto;
}

export function PortalTicketHeroCard({ ticket }: PortalTicketHeroCardProps) {
  const [copied, setCopied] = useState(false);

  function copyCode() {
    navigator.clipboard.writeText(ticket.trackingCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="p-4 sm:p-6 rounded-2xl border border-line bg-surface shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-line/60 pb-4">
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-mono text-xs font-black text-white bg-[#251C53] px-2.5 py-0.5 rounded-md inline-flex items-center">
              {ticket.trackingCode}
            </span>
            <span className="text-xs font-semibold text-muted bg-surface-2 px-2 py-0.5 rounded border border-line inline-flex items-center">
              {ticket.project ? `Dự án: ${ticket.project.name}` : "Đang điều phối"}
            </span>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded border inline-flex items-center ${
                PRIORITY_META[ticket.priority]?.color || ""
              }`}
            >
              Ưu tiên: {PRIORITY_META[ticket.priority]?.label || ticket.priority}
            </span>
            <span className="text-[11px] font-semibold text-muted bg-surface-2 px-2 py-0.5 rounded border border-line inline-flex items-center">
              {TYPE_LABEL[ticket.type] || ticket.type}
            </span>
          </div>
          <h1 className="text-lg sm:text-2xl font-bold text-foreground tracking-tight break-words">
            {ticket.title}
          </h1>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={copyCode}
          className="min-h-[40px] text-xs border-line hover:border-[#D94814] text-muted hover:text-foreground inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? "Đã sao chép" : "Sao chép mã"}</span>
        </Button>
      </div>

      <VisualSlaStepper ticket={ticket} />
      <SlaDualClock ticket={ticket} />
    </section>
  );
}
