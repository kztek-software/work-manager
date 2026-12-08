"use client";

import { AlertCircle, ArrowRightLeft, KanbanSquare, RefreshCw } from "lucide-react";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CustomerTicketDto, MemberDto, SprintDto } from "@/lib/types";

export interface TicketDrawerModalsProps {
  ticket: CustomerTicketDto;
  sprints: SprintDto[];
  members: MemberDto[];
  allProjects: Array<{ id: string; name: string; key: string }>;
  // Convert modal
  convertModalOpen: boolean;
  convertCustomTitle: string;
  convertStatus: "TODO" | "BACKLOG" | "IN_PROGRESS";
  convertSprintId: string;
  convertAssigneeId: string;
  converting: boolean;
  convertError: string;
  onCloseConvert: () => void;
  onChangeConvertTitle: (v: string) => void;
  onChangeConvertStatus: (v: "TODO" | "BACKLOG" | "IN_PROGRESS") => void;
  onChangeConvertSprintId: (v: string) => void;
  onChangeConvertAssigneeId: (v: string) => void;
  onSubmitConvert: () => void;
  // Dispatch modal
  dispatchModalOpen: boolean;
  targetProjectId: string;
  dispatching: boolean;
  dispatchError: string;
  onCloseDispatch: () => void;
  onChangeTargetProjectId: (v: string) => void;
  onSubmitDispatch: () => void;
}

export function TicketDrawerModals(props: TicketDrawerModalsProps) {
  const { ticket, sprints, members, allProjects } = props;

  return (
    <>
      <Dialog
        dismissableMask
        closeOnEscape
        header="Chuyển Đổi Ticket Thành Task/Bug Trên Board"
        visible={props.convertModalOpen}
        onHide={props.onCloseConvert}
        className="w-full max-w-md border border-line bg-surface rounded-2xl shadow-2xl"
      >
        <div className="space-y-4 pt-2 text-xs">
          {props.convertError && (
            <div className="p-3 rounded-xl bg-accent/10 border border-accent/30 text-accent">
              {props.convertError}
            </div>
          )}

          <div className="p-2.5 rounded-lg bg-surface-2 border border-line text-[11px] text-muted">
            Bảo toàn tự động: <strong>{ticket.customerName}</strong>
            {ticket.customerPhone ? ` (${ticket.customerPhone})` : ""} &amp;{" "}
            <strong>{ticket.attachments?.length || 0}</strong> tệp đính kèm.
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-bold">Tiêu đề Task trên Board</Label>
            <Input
              value={props.convertCustomTitle}
              onChange={(e) => props.onChangeConvertTitle(e.target.value)}
              className="h-9 bg-surface-2 text-xs"
              required
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-bold">Cột trạng thái ban đầu</Label>
            <Dropdown
              value={props.convertStatus}
              options={[
                { label: "Cần làm (To do)", value: "TODO" },
                { label: "Tồn đọng (Backlog)", value: "BACKLOG" },
                { label: "Đang thực hiện (In progress)", value: "IN_PROGRESS" },
              ]}
              onChange={(e) => props.onChangeConvertStatus(e.value)}
              className="w-full h-9 text-xs font-medium bg-surface-2 border border-line rounded-xl"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-bold">Gán vào Sprint (Tùy chọn)</Label>
            <Dropdown
              value={props.convertSprintId}
              options={[
                { label: "-- Không gán sprint (Product Backlog) --", value: "" },
                ...sprints.map((s) => ({ label: `${s.name} (${s.status})`, value: s.id })),
              ]}
              onChange={(e) => props.onChangeConvertSprintId(e.value)}
              className="w-full h-9 text-xs font-medium bg-surface-2 border border-line rounded-xl"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-bold">Người phụ trách xử lý</Label>
            <Dropdown
              value={props.convertAssigneeId}
              options={[
                { label: "-- Chưa chỉ định --", value: "" },
                ...members.map((m) => ({
                  label: `${m.user.name} (${m.user.title || m.role})`,
                  value: m.user.id,
                })),
              ]}
              onChange={(e) => props.onChangeConvertAssigneeId(e.value)}
              className="w-full h-9 text-xs font-medium bg-surface-2 border border-line rounded-xl"
            />
          </div>

          <div className="pt-3 border-t border-line flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={props.onCloseConvert}>
              Hủy
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={props.converting}
              onClick={props.onSubmitConvert}
              className="bg-accent hover:bg-accent-hover text-white font-bold cursor-pointer gap-1.5"
            >
              {props.converting ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1" />
              ) : (
                <KanbanSquare className="w-3.5 h-3.5 mr-1" />
              )}
              <span>Tạo Task & Chuyển Đổi</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-mono bg-white/20 text-white rounded border border-white/30">
                Ctrl+Enter
              </kbd>
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        dismissableMask
        closeOnEscape
        visible={props.dispatchModalOpen}
        onHide={props.onCloseDispatch}
        header={
          <div className="flex items-center gap-2 text-foreground font-bold text-sm">
            <ArrowRightLeft className="w-4 h-4 text-accent" />
            <span>Điều Phối Ticket Tới Dự Án Cụ Thể</span>
          </div>
        }
        className="w-full max-w-md border border-line bg-surface rounded-2xl shadow-2xl"
      >
        <div className="space-y-4 pt-2">
          {props.dispatchError && (
            <div className="p-3 rounded-xl bg-accent/10 border border-accent/30 text-accent text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{props.dispatchError}</span>
            </div>
          )}

          <div className="p-3 rounded-xl bg-surface-2 border border-line text-xs space-y-1">
            <div className="font-bold text-foreground truncate">{ticket.title}</div>
            <div className="text-muted">
              Khách hàng: <strong>{ticket.customerName}</strong> ({ticket.customerEmail})
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-foreground">Chọn Dự án phụ trách:</Label>
            <Dropdown
              value={props.targetProjectId}
              options={allProjects.map((p) => ({ label: `${p.name} (${p.key})`, value: p.id }))}
              onChange={(e) => props.onChangeTargetProjectId(e.value)}
              className="w-full h-10 text-xs font-semibold bg-surface-2 border border-line rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-line/60">
            <Button
              type="button"
              variant="ghost"
              onClick={props.onCloseDispatch}
              className="text-xs text-muted hover:text-foreground"
            >
              Hủy bỏ
            </Button>
            <Button
              type="button"
              onClick={props.onSubmitDispatch}
              disabled={props.dispatching}
              className="bg-accent hover:bg-accent-hover text-white text-xs font-bold px-4"
            >
              {props.dispatching ? "Đang điều phối..." : "Xác nhận Điều Phối"}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
