"use client";

import Link from "next/link";
import {
  User,
  Mail,
  Phone,
  Building,
  Laptop,
  KanbanSquare,
  FolderKanban,
  ArrowRightLeft,
  AlertTriangle,
} from "lucide-react";
import { Dropdown } from "primereact/dropdown";
import { Button } from "@/components/ui/button";
import { boardHref } from "@/lib/board-link";
import { MediaGallery } from "@/components/ui/media-gallery";
import { FileUploadZone, type UploadedFileItem } from "@/components/ui/file-upload-zone";
import { RichMarkdown } from "@/components/ui/rich-markdown";
import type { CustomerTicketDto } from "@/lib/types";

const STATUS_OPTIONS = [
  { label: "Mới tiếp nhận (OPEN)", value: "OPEN" },
  { label: "Đã phân loại (TRIAGED)", value: "TRIAGED" },
  { label: "Đang xử lý (IN_PROGRESS)", value: "IN_PROGRESS" },
  { label: "Đã giải quyết (RESOLVED)", value: "RESOLVED" },
  { label: "Đã đóng (CLOSED)", value: "CLOSED" },
  { label: "Từ chối / Spam (REJECTED)", value: "REJECTED" },
];

const PRIORITY_OPTIONS = [
  { label: "Thấp (LOW)", value: "LOW" },
  { label: "Trung bình (MEDIUM)", value: "MEDIUM" },
  { label: "Cao (HIGH)", value: "HIGH" },
  { label: "Khẩn cấp (URGENT)", value: "URGENT" },
];

export interface TicketDrawerMetaProps {
  ticket: CustomerTicketDto;
  projectId: string;
  status: string;
  priority: string;
  allProjects: Array<{ id: string; name: string; key: string }>;
  onChangeStatus: (nextStatus: string) => void;
  onChangePriority: (nextPriority: string) => void;
  onOpenDispatch: () => void;
  onOpenConvert: () => void;
  onDeleteAttachment: (attachmentId: string) => void;
  onUploadFiles: (files: UploadedFileItem[]) => void;
}

export function TicketDrawerMeta({
  ticket,
  projectId,
  status,
  priority,
  allProjects,
  onChangeStatus,
  onChangePriority,
  onOpenDispatch,
  onOpenConvert,
  onDeleteAttachment,
  onUploadFiles,
}: TicketDrawerMetaProps) {
  return (
    <div className="space-y-4">
      {/* Thanh điều phối nhanh */}
      <div className="p-3.5 rounded-xl border border-line bg-surface-2/70 space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted block">
              Trạng thái
            </span>
            <Dropdown
              value={status}
              options={STATUS_OPTIONS}
              onChange={(e) => onChangeStatus(e.value)}
              className="w-full h-8 text-xs font-bold bg-surface-3 border border-line rounded-lg"
            />
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted block">
              Ưu tiên
            </span>
            <Dropdown
              value={priority}
              options={PRIORITY_OPTIONS}
              onChange={(e) => onChangePriority(e.value)}
              className="w-full h-8 text-xs font-bold bg-surface-3 border border-line rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line/60">
          <div className="flex items-center gap-1.5 flex-wrap">
            {ticket.project ? (
              <span className="h-8 px-2.5 rounded-lg border border-line bg-surface-3 text-xs font-bold text-foreground inline-flex items-center gap-1.5">
                <FolderKanban className="w-3.5 h-3.5 text-accent" />
                <span className="truncate max-w-[160px]">{ticket.project.name}</span>
              </span>
            ) : (
              <span className="h-8 px-2.5 rounded-lg border border-amber-400/50 bg-amber-500/15 text-xs font-bold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Chờ điều phối</span>
              </span>
            )}

            {allProjects.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenDispatch}
                className="h-8 px-2.5 text-xs border-line hover:border-accent text-muted hover:text-foreground cursor-pointer inline-flex items-center gap-1.5"
                title="Điều phối / đổi dự án (Alt+D)"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-accent" />
                <span>{ticket.projectId ? "Đổi dự án" : "Điều phối"}</span>
                <kbd className="px-1 py-0.5 text-[9px] font-mono font-bold bg-surface-3 text-muted rounded border border-line">
                  Alt+D
                </kbd>
              </Button>
            )}
          </div>

          {ticket.convertedTaskId && ticket.convertedTask ? (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-purple-500/10 border border-purple-500/30 text-purple-800 dark:text-purple-300 text-xs">
              <KanbanSquare className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>
                <strong>Task #{ticket.convertedTask.number}</strong> ({ticket.convertedTask.status})
              </span>
              <Link
                href={boardHref(ticket.projectId || projectId)}
                className="ml-1 text-accent hover:underline font-bold"
              >
                Board
              </Link>
            </div>
          ) : (
            <Button
              type="button"
              title="Chuyển thành Task/Bug bảo toàn Người liên hệ & Tệp đính kèm (Alt+C)"
              onClick={onOpenConvert}
              className="h-8 px-3 bg-accent hover:bg-accent-hover text-white font-bold text-xs rounded-lg shadow-sm cursor-pointer inline-flex items-center gap-1.5"
            >
              <KanbanSquare className="w-3.5 h-3.5" />
              <span>Chuyển sang Task</span>
              <kbd className="px-1 py-0.5 text-[9px] font-mono font-bold bg-white/20 text-white rounded border border-white/30">
                Alt+C
              </kbd>
            </Button>
          )}
        </div>
      </div>

      {/* Thông tin khách hàng */}
      <div className="p-3.5 rounded-xl border border-line bg-surface-2/40 space-y-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted block">
          Thông tin khách hàng báo lỗi
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-2 text-foreground">
            <User className="w-3.5 h-3.5 text-muted shrink-0" />
            <span className="truncate">
              Họ tên: <strong>{ticket.customerName}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2 text-foreground">
            <Mail className="w-3.5 h-3.5 text-muted shrink-0" />
            <span className="truncate font-mono text-accent">{ticket.customerEmail}</span>
          </div>
          {ticket.customerPhone && (
            <div className="flex items-center gap-2 text-foreground">
              <Phone className="w-3.5 h-3.5 text-muted shrink-0" />
              <a href={`tel:${ticket.customerPhone}`} className="font-mono hover:underline">
                {ticket.customerPhone}
              </a>
            </div>
          )}
          {ticket.customerCompany && (
            <div className="flex items-center gap-2 text-foreground">
              <Building className="w-3.5 h-3.5 text-muted shrink-0" />
              <span className="truncate">
                Đơn vị: <strong>{ticket.customerCompany}</strong>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Chi tiết sự cố & Tệp đính kèm */}
      <div className="space-y-2">
        <span className="text-xs font-bold text-foreground block">Chi tiết sự cố</span>
        <div className="p-3.5 rounded-xl bg-surface-2 border border-line text-xs sm:text-sm text-foreground leading-relaxed">
          <RichMarkdown content={ticket.description} />
        </div>
        {ticket.environment && (
          <div className="flex items-center gap-2 text-xs text-muted">
            <Laptop className="w-3.5 h-3.5 shrink-0" />
            <span>
              Môi trường: <strong className="text-foreground">{ticket.environment}</strong>
            </span>
          </div>
        )}

        {ticket.attachments && ticket.attachments.length > 0 && (
          <MediaGallery
            attachments={ticket.attachments}
            canDelete
            onDelete={onDeleteAttachment}
            title="Tệp đính kèm / Ảnh / Video sự cố"
          />
        )}

        <FileUploadZone
          files={[]}
          onChange={onUploadFiles}
          compact
          label="Tải thêm ảnh / video / tài liệu đính kèm"
          helperText="Tệp tải lên sẽ được bảo toàn khi chuyển sang Task"
        />
      </div>
    </div>
  );
}
