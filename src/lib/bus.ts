import { getRealtimeBus } from "@/lib/realtime-bus";

export type BoardEvent = {
  type:
    | "TASK_CHANGED"
    | "TASK_CREATED"
    | "TASK_DELETED"
    | "TASKS_IMPORTED" // import hàng loạt từ Excel/CSV — Board tải lại 1 lần
    | "TASKS_BULK_CHANGED" // sửa / xóa hàng loạt từ Danh sách — Board tải lại 1 lần
    | "SPRINT_CHANGED"
    | "MEMBER_CHANGED"
    | "TICKET_CREATED"
    | "TICKET_UPDATED"
    | "TIMER_SWITCHED"
    | "DOC_UPDATED";
  count?: number; // số task của sự kiện hàng loạt
  taskId?: string;
  ticketId?: string;
  docId?: string;
  actorId?: string;
  // Sự kiện ticket: dự án hiện tại / dự án trước khi điều phối (để lọc quyền xem phía stream)
  projectId?: string | null;
  prevProjectId?: string | null;
  at: number;
};

// Kênh realtime riêng của module Ticket (/tickets) — nhận MỌI sự kiện ticket, kể cả ticket chưa gán dự án.
// Stream /api/tickets/stream tự lọc theo phạm vi xem của từng user trước khi gửi xuống client.
export const TICKETS_ROOM = "TICKETS";

type Listener = (event: BoardEvent) => void;

/**
 * Đăng ký lắng nghe sự kiện thời gian thực trên dự án.
 * Giữ nguyên chữ ký đồng bộ tương thích ngược 100%, ủy quyền sang `IRealtimeBus`
 * (`PostgresListenNotifyBus` mặc định On-Premise ↔ `RedisPubSubBus` cho Cloud Cluster).
 */
export function subscribe(projectId: string, listener: Listener): () => void {
  return getRealtimeBus().subscribe(projectId, listener);
}

/**
 * Phát sự kiện thời gian thực (fire-and-forget non-blocking) trên dự án.
 */
export function publish(projectId: string, event: Omit<BoardEvent, "at">): void {
  void getRealtimeBus().publish(projectId, event);
}
