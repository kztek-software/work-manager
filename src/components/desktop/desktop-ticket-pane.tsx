"use client";

import React from "react";
import { Building2, Calendar, Mail, Phone, Ticket, User } from "lucide-react";
import type { CustomerTicketDto } from "@/lib/types";
import { KzBadge } from "@/components/ui/kz-badge";

export interface DesktopTicketPaneProps {
  ticket: CustomerTicketDto;
  onOpenLinkedTask?: (taskId: string) => void;
}

export function DesktopTicketPane({ ticket, onOpenLinkedTask }: DesktopTicketPaneProps) {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
      <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#D94814]">
              <Ticket className="h-3.5 w-3.5" />
              {ticket.trackingCode}
            </span>
            <KzBadge size="xs" variant="info">
              {ticket.status}
            </KzBadge>
            <KzBadge size="xs" variant="warning">
              {ticket.priority}
            </KzBadge>
          </div>
          <h3 className="text-sm font-bold text-foreground leading-snug">{ticket.title}</h3>
        </div>
      </div>

      {/* Thông tin khách hàng */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-line bg-surface-2/40 p-3 text-xs">
        <div className="flex items-center gap-2 text-foreground">
          <User className="h-3.5 w-3.5 text-muted shrink-0" />
          <span className="truncate font-medium">{ticket.customerName}</span>
        </div>
        <div className="flex items-center gap-2 text-muted">
          <Mail className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{ticket.customerEmail}</span>
        </div>
        {ticket.customerPhone && (
          <div className="flex items-center gap-2 text-muted">
            <Phone className="h-3.5 w-3.5 shrink-0" />
            <span className="font-mono">{ticket.customerPhone}</span>
          </div>
        )}
        {ticket.customerCompany && (
          <div className="flex items-center gap-2 text-muted">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{ticket.customerCompany}</span>
          </div>
        )}
        <div className="flex items-center gap-2 text-muted sm:col-span-2">
          <Calendar className="h-3.5 w-3.5 shrink-0" />
          <span>
            Tiếp nhận: {new Date(ticket.createdAt).toLocaleString("vi-VN")}
          </span>
        </div>
      </div>

      {/* Task liên kết */}
      {ticket.convertedTask && onOpenLinkedTask && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#D94814]/30 bg-[#D94814]/5 px-3 py-2 text-xs">
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#D94814]">
              Công việc liên kết
            </div>
            <div className="truncate font-medium text-foreground">
              #{ticket.convertedTask.number} — {ticket.convertedTask.title}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenLinkedTask(ticket.convertedTask!.id)}
            className="inline-flex h-7 items-center rounded-lg bg-[#D94814] px-2.5 text-[11px] font-semibold text-white hover:bg-[#b83b0f] transition-colors shrink-0 cursor-pointer"
          >
            Mở tab Task
          </button>
        </div>
      )}

      {/* Nội dung mô tả */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          Nội dung yêu cầu
        </div>
        <div className="rounded-xl border border-line bg-surface-2/30 p-3 text-xs leading-relaxed text-foreground whitespace-pre-wrap">
          {ticket.description || "Không có mô tả chi tiết."}
        </div>
      </div>
    </div>
  );
}
