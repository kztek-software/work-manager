import { BOARD_COLUMN_STATUSES } from "@/lib/constants";
import type { AttachmentDto, LabelDto, SubtaskDto, TaskDto } from "@/lib/types";

export type DesktopBoardColumnId = (typeof BOARD_COLUMN_STATUSES)[number]["id"];
export const DESKTOP_BOARD_COLUMNS = BOARD_COLUMN_STATUSES;

export type DesktopTabKind = "task" | "ticket" | "scratchpad";

export interface DesktopTab {
  id: string;
  kind: DesktopTabKind;
  entityId: string;
  code: string;
  title: string;
  pinned?: boolean;
}

export interface DesktopTabState {
  tabs: DesktopTab[];
  activeTabId: string | null;
}

export type SplitRatioPreset = "65:35" | "50:50" | "35:65";

export const SPLIT_PRESETS: ReadonlyArray<{ id: SplitRatioPreset; leftPercent: number; label: string }> = [
  { id: "65:35", leftPercent: 65, label: "65:35" },
  { id: "50:50", leftPercent: 50, label: "50:50" },
  { id: "35:65", leftPercent: 35, label: "35:65" },
];

export const DESKTOP_SPLIT_STORAGE_KEY = "kztek_desktop_split_percent_v1";
export const MAX_DESKTOP_TABS = 16;

/** Chuẩn hóa mã công việc thật `${projectKey}-${number}` (xóa sạch mã giả KZ-01). */
export function formatDesktopTaskCode(
  projectKey: string | null | undefined,
  taskNumber: number | null | undefined
): string {
  const num = typeof taskNumber === "number" && Number.isFinite(taskNumber) ? taskNumber : 0;
  const cleanKey = projectKey?.trim();
  return cleanKey ? `${cleanKey}-${num}` : `#${num}`;
}

/** Tính tiến độ subtask 100% theo trường chuẩn `st.done` (xóa sạch `isCompleted`). */
export function getSubtaskCompletion(subtasks?: SubtaskDto[] | null): {
  total: number;
  done: number;
  percent: number;
} {
  if (!subtasks || subtasks.length === 0) {
    return { total: 0, done: 0, percent: 0 };
  }
  const done = subtasks.filter((st) => st.done === true).length;
  return {
    total: subtasks.length,
    done,
    percent: Math.round((done / subtasks.length) * 100),
  };
}

export interface GroupedDesktopTasks {
  columns: Record<DesktopBoardColumnId, TaskDto[]>;
  cancelled: TaskDto[];
}

/** Phân nhóm công việc theo đúng 5 cột chuẩn của `/board` + nhóm `CANCELLED` riêng. */
export function groupTasksByBoardColumn(tasks: TaskDto[]): GroupedDesktopTasks {
  const columns: Record<DesktopBoardColumnId, TaskDto[]> = {
    BACKLOG: [],
    TODO: [],
    IN_PROGRESS: [],
    IN_REVIEW: [],
    DONE: [],
  };
  const cancelled: TaskDto[] = [];

  for (const task of tasks) {
    if (task.status === "CANCELLED") {
      cancelled.push(task);
      continue;
    }
    if (task.status in columns) {
      columns[task.status as DesktopBoardColumnId].push(task);
    } else {
      columns.BACKLOG.push(task);
    }
  }

  return { columns, cancelled };
}

export interface DesktopTaskParityFields {
  assigneeId: string | null;
  startedAt: string | null;
  dueDate: string | null;
  sprintId: string | null;
  type: string;
  contactName: string | null;
  contactPhone: string | null;
  labels: LabelDto[];
  attachments: AttachmentDto[];
}

/** Trích xuất đủ 9 trường chi tiết chuẩn hóa cho Desktop Inspector. */
export function extractDesktopDetailFields(task: TaskDto): DesktopTaskParityFields {
  return {
    assigneeId: task.assigneeId ?? null,
    startedAt: task.startedAt ?? null,
    dueDate: task.dueDate ?? null,
    sprintId: task.sprintId ?? null,
    type: task.type || "TASK",
    contactName: task.contactName ?? null,
    contactPhone: task.contactPhone ?? null,
    labels: (task.labels ?? []).map((item) => item.label).filter(Boolean),
    attachments: task.attachments ?? [],
  };
}

export function createInitialTabState(): DesktopTabState {
  return { tabs: [], activeTabId: null };
}

/** Mở tab mới hoặc kích hoạt tab đã mở. Nếu `background: true` (Middle-Click) thì giữ nguyên tab đang xem. */
export function openDesktopTab(
  state: DesktopTabState,
  tab: DesktopTab,
  options: { background?: boolean } = {}
): DesktopTabState {
  const existingIdx = state.tabs.findIndex((t) => t.id === tab.id);
  if (existingIdx !== -1) {
    const updatedTabs = state.tabs.map((t, idx) =>
      idx === existingIdx ? { ...t, title: tab.title, code: tab.code } : t
    );
    return {
      tabs: updatedTabs,
      activeTabId: options.background ? state.activeTabId ?? tab.id : tab.id,
    };
  }

  let nextTabs = [...state.tabs, tab];
  if (nextTabs.length > MAX_DESKTOP_TABS) {
    const evictIdx = nextTabs.findIndex((t) => !t.pinned && t.id !== state.activeTabId);
    if (evictIdx !== -1) {
      nextTabs = [...nextTabs.slice(0, evictIdx), ...nextTabs.slice(evictIdx + 1)];
    }
  }

  return {
    tabs: nextTabs,
    activeTabId: options.background ? state.activeTabId ?? tab.id : tab.id,
  };
}

/** Đóng tab hiện tại hoặc theo id (`Ctrl+W` / nút ×). */
export function closeDesktopTab(state: DesktopTabState, tabId: string): DesktopTabState {
  const idx = state.tabs.findIndex((t) => t.id === tabId);
  if (idx === -1) return state;

  const nextTabs = state.tabs.filter((t) => t.id !== tabId);
  let nextActive = state.activeTabId;
  if (state.activeTabId === tabId) {
    if (nextTabs.length === 0) {
      nextActive = null;
    } else {
      const fallbackIdx = Math.min(idx, nextTabs.length - 1);
      nextActive = nextTabs[fallbackIdx].id;
    }
  }
  return { tabs: nextTabs, activeTabId: nextActive };
}

/** Chuyển tab vòng tròn: `+1` (`Ctrl+Tab`) hoặc `-1` (`Ctrl+Shift+Tab`). */
export function cycleDesktopTab(state: DesktopTabState, direction: 1 | -1): DesktopTabState {
  if (state.tabs.length <= 1) return state;
  const currentIdx = state.tabs.findIndex((t) => t.id === state.activeTabId);
  const startIdx = currentIdx === -1 ? 0 : currentIdx;
  const nextIdx = (startIdx + direction + state.tabs.length) % state.tabs.length;
  return {
    ...state,
    activeTabId: state.tabs[nextIdx].id,
  };
}

export function togglePinDesktopTab(state: DesktopTabState, tabId: string): DesktopTabState {
  return {
    ...state,
    tabs: state.tabs.map((t) => (t.id === tabId ? { ...t, pinned: !t.pinned } : t)),
  };
}

export function clampSplitPercent(percent: number): number {
  if (!Number.isFinite(percent)) return 65;
  return Math.min(75, Math.max(30, Math.round(percent)));
}

export function nearestSplitPreset(percent: number): SplitRatioPreset {
  if (percent >= 58) return "65:35";
  if (percent <= 42) return "35:65";
  return "50:50";
}

export function loadSavedSplitPercent(): number {
  if (typeof window === "undefined") return 65;
  try {
    const raw = window.localStorage.getItem(DESKTOP_SPLIT_STORAGE_KEY);
    if (!raw) return 65;
    return clampSplitPercent(Number(raw));
  } catch {
    return 65;
  }
}

export function saveSplitPercent(percent: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DESKTOP_SPLIT_STORAGE_KEY, String(clampSplitPercent(percent)));
  } catch {
    // Bỏ qua lỗi quota / private mode
  }
}
