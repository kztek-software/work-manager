import { getRealtimeBus } from "@/lib/realtime-bus";

export type BoardEvent = {
  type:
    | "TASK_CHANGED"
    | "TASK_CREATED"
    | "TASK_DELETED"
    | "SPRINT_CHANGED"
    | "MEMBER_CHANGED"
    | "TICKET_CREATED"
    | "TICKET_UPDATED"
    | "TIMER_SWITCHED"
    | "DOC_UPDATED";
  taskId?: string;
  ticketId?: string;
  docId?: string;
  actorId?: string;
  at: number;
};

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
