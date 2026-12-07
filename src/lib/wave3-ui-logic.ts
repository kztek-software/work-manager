import type { NlFilterChip } from "@/contracts/wave3-plan09-ai";
import type {
  AutomationAction,
  AutomationActionType,
  AutomationCondition,
  AutomationConditionOperator,
  AutomationTriggerType,
} from "@/contracts/wave3-plan10-automation";
import type { HealthStatus, PortfolioProjectItem } from "@/contracts/wave3-plan11-enterprise";

export const DEFLECTION_DEBOUNCE_MS = 300;
export const DEFLECTION_MIN_CHARS = 5;
export const MAX_DEFLECTION_SUGGESTIONS = 3;
export const AUTOMATION_MAX_HOPS = 3;

export function shouldTriggerDeflection(title: string): boolean {
  return title.trim().length >= DEFLECTION_MIN_CHARS;
}

export function dedupeFilterChips(chips: NlFilterChip[]): NlFilterChip[] {
  const seen = new Set<string>();
  const result: NlFilterChip[] = [];
  for (const chip of chips) {
    const key = `${chip.field}:${chip.operator}:${chip.value.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(chip);
    }
  }
  return result;
}

export function removeFilterChip(chips: NlFilterChip[], index: number): NlFilterChip[] {
  if (index < 0 || index >= chips.length) return chips;
  return chips.filter((_, idx) => idx !== index);
}

export function buildFallbackNlChips(rawQuery: string): NlFilterChip[] {
  const q = rawQuery.trim();
  if (!q) return [];
  const lower = q.toLowerCase();
  const chips: NlFilterChip[] = [];

  if (/khẩn|gấp|urgent|cháy/i.test(lower)) {
    chips.push({ field: "priority", operator: "eq", value: "URGENT", label: "Ưu tiên: Khẩn cấp" });
  } else if (/cao|high/i.test(lower)) {
    chips.push({ field: "priority", operator: "eq", value: "HIGH", label: "Ưu tiên: Cao" });
  } else if (/thấp|low/i.test(lower)) {
    chips.push({ field: "priority", operator: "eq", value: "LOW", label: "Ưu tiên: Thấp" });
  }

  if (/quá hạn|trễ hạn|overdue/i.test(lower)) {
    chips.push({ field: "overdue", operator: "eq", value: "true", label: "Trạng thái hạn: Quá hạn" });
  }

  if (/đang làm|in progress/i.test(lower)) {
    chips.push({ field: "status", operator: "eq", value: "IN_PROGRESS", label: "Trạng thái: Đang làm" });
  } else if (/xong|hoàn thành|done/i.test(lower)) {
    chips.push({ field: "status", operator: "eq", value: "DONE", label: "Trạng thái: Hoàn thành" });
  } else if (/chờ duyệt|review/i.test(lower)) {
    chips.push({ field: "status", operator: "eq", value: "IN_REVIEW", label: "Trạng thái: Chờ duyệt" });
  }

  if (/lỗi|bug|sự cố/i.test(lower)) {
    chips.push({ field: "type", operator: "eq", value: "BUG", label: "Loại: Lỗi (Bug)" });
  }

  const assigneeMatch = q.match(/(?:của|cho|giao)\s+([A-ZÀ-Ỹa-zà-ỹ0-9_.-]{2,32})/i);
  if (assigneeMatch?.[1]) {
    const name = assigneeMatch[1].trim();
    chips.push({ field: "assignee", operator: "contains", value: name, label: `Phụ trách: ${name}` });
  }

  if (chips.length === 0) {
    chips.push({ field: "keyword", operator: "contains", value: q, label: `Từ khóa: ${q}` });
  }

  return dedupeFilterChips(chips);
}

export const AUTOMATION_TRIGGER_OPTIONS: Array<{ value: AutomationTriggerType; label: string }> = [
  { value: "TASK_CREATED", label: "Khi tạo công việc mới" },
  { value: "TASK_STATUS_CHANGED", label: "Khi đổi trạng thái công việc" },
  { value: "TASK_ASSIGNED", label: "Khi gán người phụ trách" },
  { value: "TASK_PRIORITY_CHANGED", label: "Khi đổi mức độ ưu tiên" },
  { value: "TICKET_CREATED", label: "Khi có Ticket khách hàng mới" },
  { value: "SLA_WARNING", label: "Khi sắp vi phạm SLA" },
  { value: "COMMENT_ADDED", label: "Khi có bình luận mới" },
  { value: "MANUAL_TRIGGER", label: "Chạy thủ công 1 chạm" },
];

export const AUTOMATION_OPERATOR_OPTIONS: Array<{ value: AutomationConditionOperator; label: string }> = [
  { value: "EQUALS", label: "Bằng (=)" },
  { value: "NOT_EQUALS", label: "Khác (≠)" },
  { value: "CONTAINS", label: "Chứa từ khóa" },
  { value: "IN", label: "Thuộc danh sách" },
  { value: "GT", label: "Lớn hơn (>)" },
  { value: "LT", label: "Nhỏ hơn (<)" },
];

export const AUTOMATION_ACTION_OPTIONS: Array<{ value: AutomationActionType; label: string }> = [
  { value: "SEND_NOTIFICATION", label: "Gửi thông báo nội bộ" },
  { value: "UPDATE_STATUS", label: "Chuyển trạng thái công việc" },
  { value: "UPDATE_PRIORITY", label: "Cập nhật mức ưu tiên" },
  { value: "ASSIGN_USER", label: "Tự động phân công" },
  { value: "ADD_COMMENT", label: "Thêm bình luận tự động" },
  { value: "CREATE_SUBTASK", label: "Tạo Checklist / Subtask" },
  { value: "EMIT_WEBHOOK", label: "Phát Webhook tích hợp" },
];

export interface AutomationDraft {
  name: string;
  triggerType: AutomationTriggerType;
  conditions: AutomationCondition[];
  actions: AutomationAction[];
  maxHops: number;
}

export function validateAutomationDraft(draft: AutomationDraft): {
  valid: boolean;
  errors: string[];
  safeMaxHops: number;
} {
  const errors: string[] = [];
  if (draft.name.trim().length < 2) {
    errors.push("Tên quy tắc cần tối thiểu 2 ký tự");
  }
  if (draft.actions.length === 0) {
    errors.push("Cần ít nhất 1 hành động thực thi (THỰC HIỆN HÀNH ĐỘNG)");
  }
  if (draft.maxHops < 1 || draft.maxHops > AUTOMATION_MAX_HOPS) {
    errors.push(`Giới hạn chống lặp phải từ 1 đến ${AUTOMATION_MAX_HOPS} bước nhảy`);
  }
  return {
    valid: errors.length === 0,
    errors,
    safeMaxHops: Math.max(1, Math.min(AUTOMATION_MAX_HOPS, Math.round(draft.maxHops || AUTOMATION_MAX_HOPS))),
  };
}

export function healthStatusMeta(status: HealthStatus): {
  label: string;
  badgeClass: string;
  dotClass: string;
} {
  if (status === "GREEN") {
    return {
      label: "Khỏe mạnh",
      badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35",
      dotClass: "bg-emerald-500",
    };
  }
  if (status === "AMBER") {
    return {
      label: "Cần chú ý",
      badgeClass: "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35",
      dotClass: "bg-amber-500",
    };
  }
  return {
    label: "Báo động",
    badgeClass: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/35",
    dotClass: "bg-red-500",
  };
}

export function computeBr17TooltipLines(project: Pick<
  PortfolioProjectItem,
  "healthScore" | "progressScore" | "scheduleScore" | "slaBudgetScore" | "overdueTasks" | "slaBreachedTickets"
>): string[] {
  return [
    `Tổng điểm sức khỏe BR-17: ${Math.round(project.healthScore)}/100 (GREEN ≥ 80 | AMBER 50–79 | RED < 50)`,
    `• Tiến độ hoàn thành (40%): ${project.progressScore.toFixed(1)}/40`,
    `• Đúng hạn tiến độ (30%): ${project.scheduleScore.toFixed(1)}/30 (${project.overdueTasks} việc quá hạn)`,
    `• Cam kết SLA & Ngân sách (30%): ${project.slaBudgetScore.toFixed(1)}/30 (${project.slaBreachedTickets} vi phạm SLA)`,
  ];
}

export function filterPortfolioProjects(
  projects: PortfolioProjectItem[],
  query: string,
  healthFilter: "ALL" | HealthStatus
): PortfolioProjectItem[] {
  const q = query.trim().toLowerCase();
  return projects.filter((p) => {
    if (healthFilter !== "ALL" && p.healthStatus !== healthFilter) return false;
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.key.toLowerCase().includes(q);
  });
}

export interface HotkeyGroup {
  title: string;
  surface: string;
  shortcuts: Array<{ keys: string[]; desc: string }>;
}

export const SYSTEM_HOTKEY_GROUPS: HotkeyGroup[] = [
  {
    title: "Điều hướng & AI Command Palette",
    surface: "A1 / A3",
    shortcuts: [
      { keys: ["Ctrl", "K"], desc: "Mở Command Palette & Lọc NLP tiếng Việt" },
      { keys: ["?"], desc: "Mở bảng tra cứu phím tắt toàn hệ thống" },
      { keys: ["Enter"], desc: "Duyệt áp dụng đề xuất trên AI Preview Diff" },
      { keys: ["Esc"], desc: "Hủy bỏ bản nháp AI hoặc đóng hộp thoại" },
    ],
  },
  {
    title: "6 Góc Nhìn Dự Án & Gantt",
    surface: "A1",
    shortcuts: [
      { keys: ["1", "..", "6"], desc: "Chuyển nhanh Kanban+, List, WBS, Gantt, Lịch, Tải" },
      { keys: ["D", "W", "M", "Q"], desc: "Thu phóng trục thời gian Gantt (Ngày/Tuần/Tháng/Quý)" },
      { keys: ["C"], desc: "Tạo nhanh công việc mới trên Board" },
      { keys: ["/"], desc: "Focus nhanh ô tìm kiếm FAQ / Danh sách" },
    ],
  },
  {
    title: "Điều phối Phiếu Khách Hàng (CSKH)",
    surface: "A5",
    shortcuts: [
      { keys: ["J", "K"], desc: "Chuyển sang phiếu hỗ trợ kế tiếp / trước đó" },
      { keys: ["Alt", "C"], desc: "Chuyển đổi Ticket thành Task hoặc mở Máy tính" },
      { keys: ["Alt", "D"], desc: "Điều phối Ticket sang dự án phụ trách" },
      { keys: ["Alt", "L"], desc: "Sao chép mã tra cứu / liên kết công việc" },
    ],
  },
  {
    title: "Công Cụ Hệ Điều Hành Electron",
    surface: "A3",
    shortcuts: [
      { keys: ["Ctrl", "Alt", "Space"], desc: "Quick-Capture tạo việc toàn cục (< 100ms)" },
      { keys: ["Ctrl", "Alt", "B"], desc: "Chụp màn hình, tô mờ (Blur) & tạo Bug" },
      { keys: ["Ctrl", "W"], desc: "Đóng tab đang mở trong Desktop Workstation" },
      { keys: ["Alt", "S"], desc: "Bật / Tắt Ghi chú nhanh Scratchpad" },
    ],
  },
];
