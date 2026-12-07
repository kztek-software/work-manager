import { describe, it, expect, beforeEach } from "vitest";
import {
  mapTaskStatusToTicketStatus,
  mapTicketStatusToTaskStatus,
} from "@/lib/ticket-task-sync";
import {
  verifyZaloReplayWindow,
  resetZaloReplayCache,
  ZALO_REPLAY_WINDOW_MS,
} from "@/lib/zalo/replay-guard";
import { MockZnsProvider, normalizeZnsPhone } from "@/lib/zalo/mock-zns";

describe("CustomerTicket <-> Task 2-Way Sync (A5-FEAT-02)", () => {
  it("chuyển Ticket OPEN/TRIAGED sang IN_PROGRESS khi Task bắt đầu thực hiện (IN_PROGRESS / IN_REVIEW)", () => {
    const fromOpen = mapTaskStatusToTicketStatus("IN_PROGRESS", "OPEN");
    expect(fromOpen.shouldSync).toBe(true);
    expect(fromOpen.nextTicketStatus).toBe("IN_PROGRESS");

    const fromTriaged = mapTaskStatusToTicketStatus("IN_REVIEW", "TRIAGED");
    expect(fromTriaged.shouldSync).toBe(true);
    expect(fromTriaged.nextTicketStatus).toBe("IN_PROGRESS");

    // Không ghi đè nếu Ticket đã RESOLVED
    const fromResolved = mapTaskStatusToTicketStatus("IN_PROGRESS", "RESOLVED");
    expect(fromResolved.shouldSync).toBe(false);
  });

  it("chuyển Ticket sang RESOLVED + gán resolvedAt khi Task hoàn tất (DONE)", () => {
    const plan = mapTaskStatusToTicketStatus("DONE", "IN_PROGRESS");
    expect(plan.shouldSync).toBe(true);
    expect(plan.nextTicketStatus).toBe("RESOLVED");
    expect(plan.setResolvedAt).toBe(true);

    const alreadyClosed = mapTaskStatusToTicketStatus("DONE", "CLOSED");
    expect(alreadyClosed.shouldSync).toBe(false);
  });

  it("xử lý an toàn EC-06 khi Task bị CANCELLED lúc Ticket đang mở/đang xử lý", () => {
    const plan = mapTaskStatusToTicketStatus(
      "CANCELLED",
      "IN_PROGRESS",
      "Khách hàng hủy yêu cầu nâng cấp"
    );
    expect(plan.shouldSync).toBe(true);
    expect(plan.nextTicketStatus).toBe("OPEN");
    expect(plan.internalComment).toContain("CANCELLED");
    expect(plan.internalComment).toContain("Khách hàng hủy yêu cầu nâng cấp");
  });

  it("đồng bộ chiều ngược Ticket -> Task và chặn tuyệt đối vòng lặp vô hạn qua syncOrigin", () => {
    const resolvedPlan = mapTicketStatusToTaskStatus("RESOLVED", "IN_PROGRESS", "TICKET");
    expect(resolvedPlan.shouldSync).toBe(true);
    expect(resolvedPlan.nextTaskStatus).toBe("DONE");

    const rejectedPlan = mapTicketStatusToTaskStatus("REJECTED", "TODO", "TICKET");
    expect(rejectedPlan.shouldSync).toBe(true);
    expect(rejectedPlan.nextTaskStatus).toBe("CANCELLED");
    expect(rejectedPlan.cancelReason).toBeTruthy();

    // Chống vòng lặp: nếu syncOrigin === "TASK" thì không đồng bộ ngược
    const loopGuard = mapTicketStatusToTaskStatus("RESOLVED", "IN_PROGRESS", "TASK");
    expect(loopGuard.shouldSync).toBe(false);

    const reverseGuard = mapTaskStatusToTicketStatus("DONE", "IN_PROGRESS", null, "TICKET");
    expect(reverseGuard.shouldSync).toBe(false);
  });
});

describe("Zalo Webhook Anti-Replay ±300s & MockZnsProvider", () => {
  beforeEach(() => {
    resetZaloReplayCache();
  });

  it("chấp nhận gói tin có timestamp hợp lệ trong cửa sổ ±300s (giây hoặc mili-giây)", () => {
    const now = 1_765_000_000_000;
    const validMs = verifyZaloReplayWindow({
      timestamp: String(now - 60_000),
      rawBody: '{"event_name":"user_send_text"}',
      msgId: "msg-001",
      nowMs: now,
    });
    expect(validMs.ok).toBe(true);

    const validSeconds = verifyZaloReplayWindow({
      timestamp: Math.floor((now + 120_000) / 1000),
      rawBody: '{"event_name":"follow"}',
      msgId: "msg-002",
      nowMs: now,
    });
    expect(validSeconds.ok).toBe(true);
  });

  it("từ chối gói tin quá hạn > 300s hoặc tương lai > 300s hoặc thiếu timestamp bằng REPLAY_EXPIRED", () => {
    const now = 1_765_000_000_000;

    const expired = verifyZaloReplayWindow({
      timestamp: now - ZALO_REPLAY_WINDOW_MS - 1_000,
      rawBody: '{"event_name":"user_send_text"}',
      nowMs: now,
    });
    expect(expired.ok).toBe(false);
    if (!expired.ok) expect(expired.code).toBe("REPLAY_EXPIRED");

    const future = verifyZaloReplayWindow({
      timestamp: now + ZALO_REPLAY_WINDOW_MS + 5_000,
      rawBody: '{"event_name":"user_send_text"}',
      nowMs: now,
    });
    expect(future.ok).toBe(false);
    if (!future.ok) expect(future.code).toBe("REPLAY_EXPIRED");

    const missing = verifyZaloReplayWindow({
      timestamp: undefined,
      rawBody: "{}",
      nowMs: now,
    });
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.code).toBe("REPLAY_EXPIRED");
  });

  it("chặn phát lại lần 2 cùng msg_id trong cửa sổ 300s bằng REPLAY_DUPLICATE", () => {
    const now = 1_765_000_000_000;
    const first = verifyZaloReplayWindow({
      timestamp: now,
      rawBody: '{"event_name":"user_send_text","message":{"msg_id":"dup-1"}}',
      msgId: "dup-1",
      nowMs: now,
    });
    expect(first.ok).toBe(true);

    const second = verifyZaloReplayWindow({
      timestamp: now + 10_000,
      rawBody: '{"event_name":"user_send_text","message":{"msg_id":"dup-1"}}',
      msgId: "dup-1",
      nowMs: now + 10_000,
    });
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.code).toBe("REPLAY_DUPLICATE");
  });

  it("MockZnsProvider chuẩn hóa số điện thoại 84xxx và trả về payload tương thích Zalo Business ZNS", async () => {
    expect(normalizeZnsPhone("0912-345-678")).toBe("84912345678");

    const provider = new MockZnsProvider(10);
    const res = await provider.sendTemplateMessage({
      phone: "0912345678",
      template_id: "tpl_ticket_resolved",
      template_data: { tracking_code: "TK-20261207-ABCD", status: "RESOLVED" },
      tracking_id: "TK-20261207-ABCD",
    });

    expect(res.error).toBe(0);
    expect(res.data?.msg_id).toMatch(/^mock_zns_/);
    expect(res.data?.quota.remainingQuota).toBe("9");
    expect(provider.getHistory()).toHaveLength(1);
    expect(provider.getHistory()[0].payload.phone).toBe("84912345678");
  });
});
