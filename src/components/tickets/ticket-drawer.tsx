"use client";

import Link from "next/link";
import { Check, ChevronDown, ChevronUp, Copy, ExternalLink } from "lucide-react";
import { KzDrawer } from "@/components/ui/kz-drawer";
import type { CustomerTicketDto, SprintDto, MemberDto } from "@/lib/types";
import { TicketDrawerMeta } from "./drawer/ticket-drawer-meta";
import { TicketDrawerComments } from "./drawer/ticket-drawer-comments";
import { TicketDrawerModals } from "./drawer/ticket-drawer-modals";
import { useTicketDrawerState } from "./drawer/use-ticket-drawer";

export interface TicketDrawerProps {
  ticket: CustomerTicketDto | null;
  projectId: string;
  sprints: SprintDto[];
  members: MemberDto[];
  allProjects?: Array<{ id: string; name: string; key: string }>;
  userRole?: string;
  isOpen: boolean;
  onClose: () => void;
  onTicketUpdated: () => void;
  onNavigateTicket?: (direction: "next" | "prev") => void;
}

export function TicketDrawer({
  ticket,
  projectId,
  sprints,
  members,
  allProjects = [],
  isOpen,
  onClose,
  onTicketUpdated,
  onNavigateTicket,
}: TicketDrawerProps) {
  const s = useTicketDrawerState({
    ticket,
    projectId,
    allProjects,
    isOpen,
    onTicketUpdated,
    onNavigateTicket,
  });

  if (!isOpen || !ticket) return null;

  return (
    <>
      <KzDrawer
        open={isOpen}
        onClose={onClose}
        side="right"
        width={620}
        minWidth={480}
        maxWidth={820}
        resizable
        backdrop={false}
        title={
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs font-black text-accent bg-accent/15 px-2 py-0.5 rounded border border-accent/30 inline-flex items-center gap-1.5 shrink-0">
              <span>{ticket.trackingCode}</span>
              <button
                type="button"
                onClick={s.copyTrackingLink}
                className="inline-flex items-center justify-center hover:text-foreground cursor-pointer"
                title="Sao chép liên kết tra cứu (Alt+L)"
              >
                {s.copiedLink ? (
                  <Check className="w-3 h-3 text-emerald-600" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
            </span>
            <span className="truncate font-bold text-xs sm:text-sm">{ticket.title}</span>
          </div>
        }
        headerActions={
          <div className="flex items-center gap-1.5">
            {onNavigateTicket && (
              <div className="inline-flex items-center rounded-lg border border-line bg-surface-2 overflow-hidden">
                <button
                  type="button"
                  onClick={() => onNavigateTicket("prev")}
                  title="Phiếu trước (K)"
                  className="h-7 px-1.5 text-muted hover:text-foreground hover:bg-surface-3 inline-flex items-center gap-0.5 text-[10px] font-mono cursor-pointer"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  <kbd>K</kbd>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTicket("next")}
                  title="Phiếu kế tiếp (J)"
                  className="h-7 px-1.5 text-muted hover:text-foreground hover:bg-surface-3 border-l border-line inline-flex items-center gap-0.5 text-[10px] font-mono cursor-pointer"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                  <kbd>J</kbd>
                </button>
              </div>
            )}
            <Link
              href={`/portal/tickets/${ticket.trackingCode}`}
              target="_blank"
              className="h-7 px-2 rounded-lg border border-line text-[11px] font-semibold text-accent hover:bg-accent/10 inline-flex items-center gap-1"
              title="Mở trang tra cứu Portal (Alt+L để sao chép)"
            >
              <span>Portal</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        }
      >
        <div className="space-y-5">
          <TicketDrawerMeta
            ticket={ticket}
            projectId={projectId}
            status={s.status}
            priority={s.priority}
            allProjects={allProjects}
            onChangeStatus={(v) => void s.handleQuickUpdate(v)}
            onChangePriority={(v) => void s.handleQuickUpdate(undefined, v)}
            onOpenDispatch={() => s.setDispatchModalOpen(true)}
            onOpenConvert={() => s.setConvertModalOpen(true)}
            onDeleteAttachment={(id) => void s.handleDeleteAttachment(id)}
            onUploadFiles={(files) => void s.handleUploadFiles(files)}
          />
          <TicketDrawerComments
            ticket={ticket}
            members={members}
            internalNotes={s.internalNotes}
            resolutionNotes={s.resolutionNotes}
            savingNotes={s.savingNotes}
            newComment={s.newComment}
            isInternalOnly={s.isInternalOnly}
            sendingComment={s.sendingComment}
            commentInputRef={s.commentInputRef}
            onChangeInternalNotes={s.setInternalNotes}
            onChangeResolutionNotes={s.setResolutionNotes}
            onSaveNotes={() => void s.handleSaveNotes()}
            onChangeNewComment={s.setNewComment}
            onToggleInternalOnly={s.setIsInternalOnly}
            onSubmitComment={(e) => void s.handleAddComment(e)}
          />
        </div>
      </KzDrawer>

      <TicketDrawerModals
        ticket={ticket}
        sprints={sprints}
        members={members}
        allProjects={allProjects}
        convertModalOpen={s.convertModalOpen}
        convertCustomTitle={s.convertCustomTitle}
        convertStatus={s.convertStatus}
        convertSprintId={s.convertSprintId}
        convertAssigneeId={s.convertAssigneeId}
        converting={s.converting}
        convertError={s.convertError}
        onCloseConvert={() => s.setConvertModalOpen(false)}
        onChangeConvertTitle={s.setConvertCustomTitle}
        onChangeConvertStatus={s.setConvertStatus}
        onChangeConvertSprintId={s.setConvertSprintId}
        onChangeConvertAssigneeId={s.setConvertAssigneeId}
        onSubmitConvert={() => void s.handleConvert()}
        dispatchModalOpen={s.dispatchModalOpen}
        targetProjectId={s.targetProjectId}
        dispatching={s.dispatching}
        dispatchError={s.dispatchError}
        onCloseDispatch={() => s.setDispatchModalOpen(false)}
        onChangeTargetProjectId={s.setTargetProjectId}
        onSubmitDispatch={() => void s.handleDispatch()}
      />
    </>
  );
}

export const TicketSlideOverDrawer = TicketDrawer;
