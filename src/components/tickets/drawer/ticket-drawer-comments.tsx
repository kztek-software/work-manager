"use client";

import type { FormEvent, RefObject } from "react";
import { format } from "date-fns";
import {
  Send,
  MessageSquare,
  CheckCircle2,
  Lock,
  Globe,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RichMarkdown } from "@/components/ui/rich-markdown";
import { RichTextToolbar, handleRichTextKeyDown } from "@/components/ui/rich-text-toolbar";
import { WysiwygEditor } from "@/components/ui/wysiwyg-editor";
import type { CustomerTicketDto, MemberDto } from "@/lib/types";

export interface TicketDrawerCommentsProps {
  ticket: CustomerTicketDto;
  members: MemberDto[];
  internalNotes: string;
  resolutionNotes: string;
  savingNotes: boolean;
  newComment: string;
  isInternalOnly: boolean;
  sendingComment: boolean;
  commentInputRef: RefObject<HTMLTextAreaElement | null>;
  onChangeInternalNotes: (val: string) => void;
  onChangeResolutionNotes: (val: string) => void;
  onSaveNotes: () => void;
  onChangeNewComment: (val: string) => void;
  onToggleInternalOnly: (val: boolean) => void;
  onSubmitComment: (e: FormEvent) => void;
}

export function TicketDrawerComments({
  ticket,
  members,
  internalNotes,
  resolutionNotes,
  savingNotes,
  newComment,
  isInternalOnly,
  sendingComment,
  commentInputRef,
  onChangeInternalNotes,
  onChangeResolutionNotes,
  onSaveNotes,
  onChangeNewComment,
  onToggleInternalOnly,
  onSubmitComment,
}: TicketDrawerCommentsProps) {
  return (
    <div className="space-y-5 pt-3 border-t border-line/60">
      {/* Luồng trao đổi phân tách màu trực quan: Công khai vs Nội bộ (ổ khóa + viền hổ phách) */}
      <div className="rounded-xl border border-line bg-surface-2/40 p-3.5 space-y-3">
        <div className="flex items-center justify-between border-b border-line/60 pb-2">
          <span className="text-xs font-bold text-foreground inline-flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4 text-accent" />
            <span>Trao đổi & Ghi chú ({ticket.comments?.length || 0})</span>
          </span>
          <div className="flex items-center gap-2 text-[10px]">
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
              <Globe className="w-3 h-3" /> Công khai
            </span>
            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-semibold">
              <Lock className="w-3 h-3" /> Nội bộ
            </span>
          </div>
        </div>

        <div className="max-h-[260px] overflow-y-auto space-y-2.5 pr-1">
          {!ticket.comments || ticket.comments.length === 0 ? (
            <p className="text-xs text-muted text-center py-6">
              Chưa có phản hồi công khai hoặc ghi chú nội bộ nào
            </p>
          ) : (
            ticket.comments.map((c) => (
              <div
                key={c.id}
                className={
                  c.isInternalOnly
                    ? "p-3 rounded-lg border border-amber-500/40 border-l-4 border-l-amber-500 bg-amber-500/10 dark:bg-amber-950/30 text-amber-950 dark:text-amber-100 text-xs leading-relaxed space-y-1"
                    : "p-3 rounded-lg border border-line bg-[var(--bg-surface)] text-foreground text-xs leading-relaxed space-y-1 shadow-xs"
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold text-[11px]">{c.authorName}</span>
                    {c.isInternalOnly ? (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/40 inline-flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5" />
                        <span>Ghi chú nội bộ</span>
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1">
                        <Globe className="w-2.5 h-2.5" />
                        <span>{c.isStaff ? "Phản hồi gửi khách" : "Khách hàng"}</span>
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-muted font-mono shrink-0">
                    {format(new Date(c.createdAt), "HH:mm dd/MM")}
                  </span>
                </div>
                <div className="text-xs">
                  <RichMarkdown content={c.message} members={members} />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Form gửi phản hồi / ghi chú nội bộ */}
        <form onSubmit={onSubmitComment} className="pt-2 border-t border-line/60 space-y-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleInternalOnly(false)}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                !isInternalOnly
                  ? "bg-emerald-600 text-white"
                  : "bg-surface-3 text-muted hover:text-foreground border border-line"
              }`}
            >
              <Globe className="w-3 h-3" />
              <span>Phản hồi gửi khách</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleInternalOnly(true)}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                isInternalOnly
                  ? "bg-amber-600 text-white"
                  : "bg-surface-3 text-muted hover:text-foreground border border-line"
              }`}
            >
              <Lock className="w-3 h-3" />
              <span>Ghi chú kỹ thuật nội bộ</span>
            </button>
          </div>

          <RichTextToolbar
            textareaRef={commentInputRef}
            value={newComment}
            onChange={onChangeNewComment}
            compact
            disabled={sendingComment}
            className="border-none bg-transparent p-0"
          />

          <Textarea
            ref={commentInputRef}
            value={newComment}
            onChange={(e) => onChangeNewComment(e.target.value)}
            onKeyDown={(e) => {
              handleRichTextKeyDown(e as never, commentInputRef, newComment, onChangeNewComment);
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault();
                onSubmitComment(e);
              }
            }}
            placeholder={
              isInternalOnly
                ? "Nhập ghi chú kỹ thuật nội bộ (khách hàng KHÔNG nhìn thấy)..."
                : "Nhập phản hồi công khai gửi khách hàng qua Portal..."
            }
            rows={2}
            className={`text-xs font-sans ${
              isInternalOnly
                ? "bg-amber-500/10 border-amber-500/40 focus:border-amber-500"
                : "bg-[var(--bg-surface)] border-line"
            }`}
          />

          <div className="flex items-center justify-end">
            <Button
              type="submit"
              disabled={sendingComment || !newComment.trim()}
              className={`h-8 px-3.5 text-white text-xs font-bold rounded-lg cursor-pointer inline-flex items-center gap-1.5 ${
                isInternalOnly
                  ? "bg-amber-600 hover:bg-amber-700"
                  : "bg-accent hover:bg-accent-hover"
              }`}
            >
              {sendingComment ? (
                <RefreshCw className="w-3 h-3 animate-spin" />
              ) : isInternalOnly ? (
                <Lock className="w-3 h-3" />
              ) : (
                <Send className="w-3 h-3" />
              )}
              <span>{isInternalOnly ? "Lưu ghi chú nội bộ" : "Gửi phản hồi"}</span>
              <kbd className="hidden sm:inline-block px-1 py-0.5 text-[9px] font-mono bg-white/20 text-white rounded border border-white/30">
                Ctrl+Enter
              </kbd>
            </Button>
          </div>
        </form>
      </div>

      {/* Ghi chú tóm tắt nội bộ & Kết quả xử lý */}
      <div className="space-y-3">
        <div className="space-y-1.5 p-3 rounded-xl border border-amber-500/40 border-l-4 border-l-amber-500 bg-amber-500/5">
          <Label className="text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Ghi chú kỹ thuật nội bộ (Chỉ nhân viên thấy)</span>
          </Label>
          <WysiwygEditor
            value={internalNotes}
            onChange={onChangeInternalNotes}
            placeholder="Nguyên nhân gốc rễ, log lỗi, phân công xử lý nội bộ..."
            minHeight="64px"
          />
        </div>

        <div className="space-y-1.5 p-3 rounded-xl border border-line bg-[var(--bg-surface)]">
          <Label className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Kết quả xử lý công khai (Hiển thị trên Portal khách hàng)</span>
          </Label>
          <WysiwygEditor
            value={resolutionNotes}
            onChange={onChangeResolutionNotes}
            placeholder="Hướng dẫn hoặc kết quả khắc phục gửi khách hàng..."
            minHeight="72px"
          />
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            onClick={onSaveNotes}
            disabled={savingNotes}
            className="h-8 px-4 bg-surface-3 hover:bg-accent text-foreground hover:text-white border border-line text-xs font-bold rounded-lg cursor-pointer inline-flex items-center gap-1.5"
          >
            {savingNotes && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
            <span>Lưu ghi chú</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
