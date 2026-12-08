import { describe, it, expect, beforeEach } from "vitest";
import type { TaskDto } from "@/lib/types";
import { normalizedStore } from "@/lib/store/normalized-store";
import {
  DESKTOP_BOARD_COLUMNS,
  SPLIT_PRESETS,
  clampSplitPercent,
  closeDesktopTab,
  createInitialTabState,
  cycleDesktopTab,
  extractDesktopDetailFields,
  formatDesktopTaskCode,
  getSubtaskCompletion,
  groupTasksByBoardColumn,
  nearestSplitPreset,
  openDesktopTab,
  togglePinDesktopTab,
  type DesktopTab,
} from "@/components/desktop/desktop-tab-manager";

function makeTask(overrides: Partial<TaskDto> = {}): TaskDto {
  return {
    id: overrides.id ?? "task-1",
    projectId: overrides.projectId ?? "proj-1",
    sprintId: overrides.sprintId ?? "sprint-1",
    number: overrides.number ?? 42,
    title: overrides.title ?? "Tối ưu luồng đồng bộ Desktop",
    description: overrides.description ?? "Chi tiết kỹ thuật",
    type: overrides.type ?? "STORY",
    status: overrides.status ?? "IN_REVIEW",
    priority: overrides.priority ?? "HIGH",
    storyPoints: overrides.storyPoints ?? 5,
    position: overrides.position ?? 0,
    assigneeId: overrides.assigneeId ?? "user-1",
    creatorId: overrides.creatorId ?? "user-admin",
    contactName: overrides.contactName ?? "Nguyễn Văn A",
    contactPhone: overrides.contactPhone ?? "0901234567",
    dueDate: overrides.dueDate ?? "2026-12-20T10:00:00.000Z",
    startedAt: overrides.startedAt ?? "2026-12-07T08:00:00.000Z",
    completedAt: overrides.completedAt ?? null,
    createdAt: overrides.createdAt ?? "2026-12-01T00:00:00.000Z",
    updatedAt: overrides.updatedAt ?? "2026-12-07T08:00:00.000Z",
    assignee: overrides.assignee ?? { id: "user-1", name: "Nguyễn Văn A", avatarColor: "#D94814" },
    labels: overrides.labels ?? [{ label: { id: "lb-1", name: "Wave 1", color: "#3b82f6" } }],
    subtasks: overrides.subtasks ?? [
      { id: "st-1", title: "Subtask 1", done: true },
      { id: "st-2", title: "Subtask 2", done: false },
    ],
    attachments: overrides.attachments ?? [
      {
        id: "att-1",
        fileName: "spec.pdf",
        fileUrl: "/uploads/spec.pdf",
        fileType: "document",
        createdAt: "2026-12-07T08:00:00.000Z",
      },
    ],
    _count: overrides._count ?? { comments: 2, attachments: 1 },
  };
}

describe("PLAN-04 A3-FEAT-02 — Desktop Parity & Normalized Store Sync", () => {
  beforeEach(() => {
    normalizedStore.reset();
  });

  it("hiển thị đủ 5 cột chuẩn (BACKLOG, TODO, IN_PROGRESS, IN_REVIEW, DONE) và tách CANCELLED", () => {
    expect(DESKTOP_BOARD_COLUMNS.map((c) => c.id)).toEqual([
      "BACKLOG",
      "TODO",
      "IN_PROGRESS",
      "IN_REVIEW",
      "DONE",
    ]);

    const grouped = groupTasksByBoardColumn([
      makeTask({ id: "t1", status: "BACKLOG" }),
      makeTask({ id: "t2", status: "TODO" }),
      makeTask({ id: "t3", status: "IN_PROGRESS" }),
      makeTask({ id: "t4", status: "IN_REVIEW" }),
      makeTask({ id: "t5", status: "DONE" }),
      makeTask({ id: "t6", status: "CANCELLED", cancelReason: "Không còn phạm vi" }),
    ]);

    expect(grouped.columns.BACKLOG).toHaveLength(1);
    expect(grouped.columns.TODO).toHaveLength(1);
    expect(grouped.columns.IN_PROGRESS).toHaveLength(1);
    expect(grouped.columns.IN_REVIEW).toHaveLength(1);
    expect(grouped.columns.DONE).toHaveLength(1);
    expect(grouped.cancelled).toHaveLength(1);
  });

  it("sinh mã công việc thật `${projectKey}-${number}` thay thế hoàn toàn mã giả KZ-01", () => {
    expect(formatDesktopTaskCode("KZWM", 42)).toBe("KZWM-42");
    expect(formatDesktopTaskCode("  ERP ", 7)).toBe("ERP-7");
    expect(formatDesktopTaskCode("", 15)).toBe("#15");
    expect(formatDesktopTaskCode(null, 3)).toBe("#3");
  });

  it("tính tiến độ subtask 100% theo trường `st.done` (bỏ qua hoàn toàn isCompleted)", () => {
    const subtasksWithLegacy = [
      { id: "s1", title: "A", done: true },
      { id: "s2", title: "B", done: false, isCompleted: true } as unknown as {
        id: string;
        title: string;
        done: boolean;
      },
      { id: "s3", title: "C", done: true },
    ];
    const stats = getSubtaskCompletion(subtasksWithLegacy);
    expect(stats).toEqual({ total: 3, done: 2, percent: 67 });
    expect(getSubtaskCompletion([])).toEqual({ total: 0, done: 0, percent: 0 });
  });

  it("ánh xạ đủ 9 trường chi tiết bắt buộc cho Desktop Inspector", () => {
    const task = makeTask();
    const fields = extractDesktopDetailFields(task);

    expect(fields.assigneeId).toBe("user-1");
    expect(fields.startedAt).toBe("2026-12-07T08:00:00.000Z");
    expect(fields.dueDate).toBe("2026-12-20T10:00:00.000Z");
    expect(fields.sprintId).toBe("sprint-1");
    expect(fields.type).toBe("STORY");
    expect(fields.contactName).toBe("Nguyễn Văn A");
    expect(fields.contactPhone).toBe("0901234567");
    expect(fields.labels).toHaveLength(1);
    expect(fields.labels[0].name).toBe("Wave 1");
    expect(fields.attachments).toHaveLength(1);
    expect(fields.attachments[0].fileName).toBe("spec.pdf");
  });

  it("đồng bộ 0% lệch giữa /board và /desktop qua normalizedStore", () => {
    const initial = makeTask({ id: "t-sync", status: "TODO" });
    normalizedStore.upsertTasks([initial], false);
    expect(normalizedStore.getProjectTasks("proj-1")[0].status).toBe("TODO");

    // Giả lập kéo đổi cột từ /board sang IN_REVIEW
    normalizedStore.upsertTasks([{ ...initial, status: "IN_REVIEW" }], false);
    const synced = normalizedStore.getProjectTasks("proj-1")[0];
    expect(synced.status).toBe("IN_REVIEW");
  });
});

describe("PLAN-04 A3-UI-02 & A3-UX-02 — Multi-Tab Lifecycle & 3-Pane Split Ratio", () => {
  const makeTab = (n: number): DesktopTab => ({
    id: `task:t-${n}`,
    kind: "task",
    entityId: `t-${n}`,
    code: `KZWM-${n}`,
    title: `Công việc số ${n}`,
  });

  it("mở song song ≥ 5 tab (6 tabs), hỗ trợ Middle-Click mở tab nền không đổi tab active", () => {
    let state = createInitialTabState();
    state = openDesktopTab(state, makeTab(1));
    expect(state.activeTabId).toBe("task:t-1");

    // Middle-click mở 5 tab nền tiếp theo
    for (let i = 2; i <= 6; i++) {
      state = openDesktopTab(state, makeTab(i), { background: true });
    }

    expect(state.tabs).toHaveLength(6);
    expect(state.activeTabId).toBe("task:t-1");
  });

  it("điều hướng vòng tròn Ctrl+Tab (+1), Ctrl+Shift+Tab (-1), Ctrl+W đóng tab và ghim tab", () => {
    let state = createInitialTabState();
    state = openDesktopTab(state, makeTab(1));
    state = openDesktopTab(state, makeTab(2));
    state = openDesktopTab(state, makeTab(3));
    expect(state.activeTabId).toBe("task:t-3");

    // Ctrl+Tab vòng về tab đầu
    state = cycleDesktopTab(state, 1);
    expect(state.activeTabId).toBe("task:t-1");

    // Ctrl+Shift+Tab lùi về tab cuối
    state = cycleDesktopTab(state, -1);
    expect(state.activeTabId).toBe("task:t-3");

    // Ghim tab 1
    state = togglePinDesktopTab(state, "task:t-1");
    expect(state.tabs.find((t) => t.id === "task:t-1")?.pinned).toBe(true);

    // Ctrl+W đóng tab đang active (t-3) → tự chuyển về tab kế cận (t-2)
    state = closeDesktopTab(state, "task:t-3");
    expect(state.tabs).toHaveLength(2);
    expect(state.activeTabId).toBe("task:t-2");
  });

  it("hỗ trợ đủ 3 mốc chia khung 65:35 ↔ 50:50 ↔ 35:65 và kẹp ngưỡng an toàn", () => {
    expect(SPLIT_PRESETS.map((p) => p.id)).toEqual(["65:35", "50:50", "35:65"]);
    expect(clampSplitPercent(10)).toBe(30);
    expect(clampSplitPercent(95)).toBe(75);
    expect(clampSplitPercent(50.4)).toBe(50);

    expect(nearestSplitPreset(65)).toBe("65:35");
    expect(nearestSplitPreset(50)).toBe("50:50");
    expect(nearestSplitPreset(35)).toBe("35:65");
  });
});
