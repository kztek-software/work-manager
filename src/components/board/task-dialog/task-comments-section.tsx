"use client";

import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { MessageSquare } from "lucide-react";
import { Avatar, AvatarFallback, initials } from "@/components/ui/avatar";
import { MentionCommentInput, RenderCommentContent } from "../mention-comment-input";
import type { CommentDto, MemberDto } from "@/lib/types";

export function TaskCommentsSection({
  comments,
  members,
  onAddComment,
}: {
  comments: CommentDto[];
  members: MemberDto[];
  onAddComment: (data: { body: string; parentId?: string; mentionedUserIds?: string[]; mentions?: string[] }) => Promise<void>;
}) {
  return (
    <div className="flex-1 min-h-[210px] flex flex-col overflow-hidden rounded-xl border border-line bg-surface p-2.5 shadow-xs">
      <div className="flex items-center justify-between shrink-0 pb-1.5 border-b border-line/60">
        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <MessageSquare className="h-3.5 w-3.5 text-accent" />
          <span>Bình luận trao đổi</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-surface-2 border border-line text-muted">
            {comments.length}
          </span>
        </div>
      </div>

      <div className="flex-1 min-h-[64px] overflow-y-auto py-2 pr-0.5 space-y-2">
        {comments.map((c) => (
          <div key={c.id} className="flex gap-2">
            <Avatar className="h-6 w-6 shrink-0 border border-white/10 mt-0.5">
              <AvatarFallback color={c.author.avatarColor} className="text-[8.5px] font-bold">
                {initials(c.author.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 rounded-lg bg-surface-2/50 p-2 border border-line">
              <div className="mb-0.5 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground truncate">{c.author.name}</span>
                <span className="text-[10px] text-muted shrink-0">
                  {formatDistanceToNow(new Date(c.createdAt), { locale: vi, addSuffix: true })}
                </span>
              </div>
              <RenderCommentContent body={c.body} members={members} />
            </div>
          </div>
        ))}
        {comments.length === 0 && (
          <div className="h-full min-h-[56px] flex items-center justify-center rounded-lg border border-dashed border-line bg-surface-2/20">
            <p className="text-xs text-muted">Chưa có bình luận nào</p>
          </div>
        )}
      </div>

      <div className="shrink-0 pt-1.5 border-t border-line/60">
        <MentionCommentInput
          members={members}
          onSubmit={onAddComment}
          placeholder="Viết bình luận... Gõ '@' để gắn thẻ"
        />
      </div>
    </div>
  );
}
