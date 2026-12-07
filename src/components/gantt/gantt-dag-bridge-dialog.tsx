"use client";

import * as React from "react";
import { ArrowRight, GitBranch } from "lucide-react";
import { KzModal } from "@/components/ui/kz-modal";

export interface BridgePair {
  blockerTaskId: string;
  blockerLabel: string;
  blockedTaskId: string;
  blockedLabel: string;
}

export interface GanttDagBridgeDialogProps {
  open: boolean;
  cancelledTaskLabel: string;
  pairs: BridgePair[];
  submitting: boolean;
  onConfirmBridge: () => void;
  onClose: () => void;
}

export function GanttDagBridgeDialog({
  open,
  cancelledTaskLabel,
  pairs,
  submitting,
  onConfirmBridge,
  onClose,
}: GanttDagBridgeDialogProps) {
  return (
    <KzModal
      open={open}
      onClose={onClose}
      size="md"
      title={
        <span className="inline-flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-accent" />
          <span>Nối bắc cầu phụ thuộc DAG (EC-06)</span>
        </span>
      }
      description={`Đầu việc trung gian "${cancelledTaskLabel}" đã bị hủy. Bạn có muốn nối trực tiếp các công việc trước và sau để bảo toàn Đường găng không?`}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-xl border border-line bg-surface px-3.5 text-xs font-semibold text-foreground hover:bg-surface-2 cursor-pointer"
          >
            Bỏ qua
          </button>
          <button
            type="button"
            disabled={submitting || pairs.length === 0}
            onClick={onConfirmBridge}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#D94814] px-4 text-xs font-semibold text-white hover:bg-[#B83B0E] disabled:opacity-50 cursor-pointer"
          >
            <span>{submitting ? "Đang nối cầu..." : `Nối cầu ${pairs.length} cặp A → C`}</span>
          </button>
        </>
      }
    >
      <div className="space-y-2">
        {pairs.map((pair) => (
          <div
            key={`${pair.blockerTaskId}->${pair.blockedTaskId}`}
            className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2/60 px-3 py-2 text-xs"
          >
            <span className="truncate font-semibold text-foreground">{pair.blockerLabel}</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-accent" />
            <span className="truncate font-semibold text-foreground">{pair.blockedLabel}</span>
          </div>
        ))}
      </div>
    </KzModal>
  );
}
