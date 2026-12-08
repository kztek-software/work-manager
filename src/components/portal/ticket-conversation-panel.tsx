"use client";

import { useState } from "react";
import { MessageSquare, RefreshCw, Send } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RichMarkdown } from "@/components/ui/rich-markdown";
import { WysiwygEditor } from "@/components/ui/wysiwyg-editor";
import type { TicketCommentDto } from "@/lib/types";

interface TicketConversationPanelProps {
  trackingCode: string;
  defaultName?: string;
  defaultEmail?: string;
  comments: TicketCommentDto[];
  onCommentSent: () => Promise<void>;
}

export function TicketConversationPanel({
  trackingCode,
  defaultName = "",
  defaultEmail = "",
  comments,
  onCommentSent,
}: TicketConversationPanelProps) {
  const [replyName, setReplyName] = useState(defaultName);
  const [replyEmail, setReplyEmail] = useState(defaultEmail);
  const [replyMessage, setReplyMessage] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [commentError, setCommentError] = useState("");

  // Lọc bảo vệ 2 lớp: tuyệt đối chỉ hiển thị trao đổi công khai (BR-16)
  const publicComments = comments.filter((c) => !c.isInternalOnly);

  async function handleSendComment(e: React.FormEvent) {
    e.preventDefault();
    if (!replyMessage.trim()) return;

    setSendingComment(true);
    setCommentError("");
    try {
      const res = await fetch(`/api/tickets/track/${encodeURIComponent(trackingCode)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: replyName.trim() || defaultName || "Khách hàng",
          authorEmail: replyEmail.trim() || defaultEmail || null,
          message: replyMessage.trim(),
          isStaff: false,
          isInternalOnly: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCommentError(data.error || "Không thể gửi tin nhắn lúc này");
      } else {
        setReplyMessage("");
        await onCommentSent();
      }
    } catch {
      setCommentError("Lỗi kết nối mạng khi gửi phản hồi");
    } finally {
      setSendingComment(false);
    }
  }

  return (
    <section className="p-5 sm:p-6 rounded-2xl border border-line bg-surface shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-line/60 pb-3 flex-wrap">
        <div className="inline-flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#D94814]" />
          <h3 className="text-sm font-bold text-foreground">
            Trao đổi & Phản hồi ({publicComments.length})
          </h3>
        </div>
        <span className="text-[11px] text-muted">Trực tiếp với Kỹ sư KZTEK</span>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
        {publicComments.length === 0 ? (
          <p className="text-xs text-muted text-center py-6">
            Chưa có tin nhắn trao đổi nào. Bạn có thể gửi phản hồi bổ sung bên dưới.
          </p>
        ) : (
          publicComments.map((c) => (
            <div
              key={c.id}
              className={`p-3.5 rounded-xl border text-xs leading-relaxed space-y-1.5 ${
                c.isStaff
                  ? "bg-[#251C53]/5 dark:bg-indigo-950/30 border-[#251C53]/25 dark:border-indigo-400/30 ml-3 sm:ml-4"
                  : "bg-surface-2 border-line mr-3 sm:mr-4"
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="inline-flex items-center gap-1.5">
                  <span className="font-bold text-foreground">{c.authorName}</span>
                  {c.isStaff && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#251C53] text-white inline-flex items-center">
                      KZTEK Staff
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-muted tabular-nums">
                  {format(new Date(c.createdAt), "HH:mm dd/MM/yyyy")}
                </span>
              </div>
              <div className="text-foreground break-words">
                <RichMarkdown content={c.message} />
              </div>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSendComment} className="pt-3 border-t border-line/60 space-y-3">
        {commentError && <p className="text-xs font-semibold text-red-600 dark:text-red-400">{commentError}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Input
            value={replyName}
            onChange={(e) => setReplyName(e.target.value)}
            placeholder="Tên của bạn..."
            className="h-9 bg-surface-2 border-line text-xs"
            required
          />
          <Input
            type="email"
            value={replyEmail}
            onChange={(e) => setReplyEmail(e.target.value)}
            placeholder="Email liên hệ..."
            className="h-9 bg-surface-2 border-line text-xs"
          />
        </div>

        <WysiwygEditor
          value={replyMessage}
          onChange={setReplyMessage}
          placeholder="Nhập nội dung bổ sung thông tin hoặc câu hỏi..."
          minHeight="90px"
        />

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={sendingComment || !replyMessage.trim()}
            className="min-h-[44px] px-4 bg-[#D94814] hover:bg-[#b83b0f] text-white text-xs font-bold rounded-xl cursor-pointer inline-flex items-center gap-1.5"
          >
            {sendingComment ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>Gửi phản hồi</span>
          </Button>
        </div>
      </form>
    </section>
  );
}
