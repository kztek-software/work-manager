import { describe, it, expect } from "vitest";
import {
  AUTOMATION_ACTION_OPTIONS,
  AUTOMATION_MAX_HOPS,
  AUTOMATION_OPERATOR_OPTIONS,
  AUTOMATION_TRIGGER_OPTIONS,
  DEFLECTION_DEBOUNCE_MS,
  DEFLECTION_MIN_CHARS,
  MAX_DEFLECTION_SUGGESTIONS,
  SYSTEM_HOTKEY_GROUPS,
  buildFallbackNlChips,
  computeBr17TooltipLines,
  dedupeFilterChips,
  filterPortfolioProjects,
  healthStatusMeta,
  removeFilterChip,
  shouldTriggerDeflection,
  validateAutomationDraft,
} from "@/lib/wave3-ui-logic";
import type { PortfolioProjectItem } from "@/contracts/wave3-plan11-enterprise";

describe("Wave 3 UI Logic — NLP Filter Chips (EC-08 graceful fallback)", () => {
  it("biên dịch câu tiếng Việt tự nhiên thành các Filter Chips chuẩn khi AI offline", () => {
    const chips = buildFallbackNlChips("việc gấp của Nam quá hạn đang làm lỗi");
    const fields = chips.map((c) => c.field);
    expect(fields).toContain("priority");
    expect(fields).toContain("overdue");
    expect(fields).toContain("status");
    expect(fields).toContain("type");
    expect(fields).toContain("assignee");
    expect(chips.find((c) => c.field === "assignee")?.value).toBe("Nam");
  });

  it("khử trùng lặp chip và gỡ từng chip theo chỉ số an toàn", () => {
    const raw = [
      { field: "priority" as const, operator: "eq" as const, value: "URGENT", label: "Ưu tiên: Khẩn cấp" },
      { field: "priority" as const, operator: "eq" as const, value: "urgent", label: "Ưu tiên: Khẩn cấp" },
      { field: "overdue" as const, operator: "eq" as const, value: "true", label: "Quá hạn" },
    ];
    const unique = dedupeFilterChips(raw);
    expect(unique).toHaveLength(2);

    const afterRemove = removeFilterChip(unique, 0);
    expect(afterRemove).toHaveLength(1);
    expect(afterRemove[0].field).toBe("overdue");
  });

  it("trả về chip từ khóa mặc định khi không khớp quy tắc cụ thể", () => {
    const chips = buildFallbackNlChips("camera cổng số 3");
    expect(chips).toHaveLength(1);
    expect(chips[0].field).toBe("keyword");
    expect(chips[0].value).toBe("camera cổng số 3");
  });
});

describe("Wave 3 UI Logic — Visual Automation 3-Step Builder", () => {
  it("đủ danh mục Trigger (WHEN), Operator (IF), Action (THEN) và giới hạn maxHops = 3", () => {
    expect(AUTOMATION_MAX_HOPS).toBe(3);
    expect(AUTOMATION_TRIGGER_OPTIONS.length).toBeGreaterThanOrEqual(6);
    expect(AUTOMATION_OPERATOR_OPTIONS.length).toBe(6);
    expect(AUTOMATION_ACTION_OPTIONS.length).toBe(7);
  });

  it("chặn quy tắc thiếu tên, thiếu hành động hoặc vượt trần 3 bước nhảy", () => {
    const invalid = validateAutomationDraft({
      name: "A",
      triggerType: "TASK_CREATED",
      conditions: [],
      actions: [],
      maxHops: 5,
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBe(3);
    expect(invalid.safeMaxHops).toBe(3);

    const valid = validateAutomationDraft({
      name: "Cảnh báo việc khẩn",
      triggerType: "TASK_PRIORITY_CHANGED",
      conditions: [{ field: "priority", operator: "EQUALS", value: "URGENT" }],
      actions: [{ type: "SEND_NOTIFICATION", config: { message: "Khẩn" } }],
      maxHops: 3,
    });
    expect(valid.valid).toBe(true);
    expect(valid.errors).toHaveLength(0);
    expect(valid.safeMaxHops).toBe(3);
  });
});

describe("Wave 3 UI Logic — Executive Portfolio Traffic-Light (BR-17)", () => {
  const sampleProjects: PortfolioProjectItem[] = [
    {
      id: "p1",
      key: "KZ1",
      name: "Bãi xe thông minh Landmark",
      status: "ACTIVE",
      color: "#D94814",
      healthScore: 91,
      healthStatus: "GREEN",
      progressScore: 36,
      scheduleScore: 27,
      slaBudgetScore: 28,
      avgProgress: 90,
      totalTasks: 40,
      doneTasks: 36,
      overdueTasks: 1,
      blockedTasks: 0,
      slaBreachedTickets: 0,
      loggedHours: 120,
    },
    {
      id: "p2",
      key: "KZ2",
      name: "Kiểm soát ra vào Nhà máy",
      status: "ACTIVE",
      color: "#2563EB",
      healthScore: 42,
      healthStatus: "RED",
      progressScore: 16,
      scheduleScore: 12,
      slaBudgetScore: 14,
      avgProgress: 40,
      totalTasks: 30,
      doneTasks: 12,
      overdueTasks: 8,
      blockedTasks: 3,
      slaBreachedTickets: 2,
      loggedHours: 95,
    },
  ];

  it("hiển thị đúng nhãn đèn giao thông GREEN / AMBER / RED và công thức BR-17", () => {
    expect(healthStatusMeta("GREEN").label).toBe("Khỏe mạnh");
    expect(healthStatusMeta("AMBER").label).toBe("Cần chú ý");
    expect(healthStatusMeta("RED").label).toBe("Báo động");

    const lines = computeBr17TooltipLines(sampleProjects[0]);
    expect(lines[0]).toContain("91/100");
    expect(lines[1]).toContain("40%");
    expect(lines[2]).toContain("30%");
    expect(lines[3]).toContain("30%");
  });

  it("lọc danh mục dự án theo từ khóa và trạng thái đèn sức khỏe", () => {
    expect(filterPortfolioProjects(sampleProjects, "", "ALL")).toHaveLength(2);
    expect(filterPortfolioProjects(sampleProjects, "", "RED")).toHaveLength(1);
    expect(filterPortfolioProjects(sampleProjects, "landmark", "GREEN")).toHaveLength(1);
    expect(filterPortfolioProjects(sampleProjects, "kz2", "GREEN")).toHaveLength(0);
  });
});

describe("Wave 3 UI Logic — Portal AI Smart Deflection & Hotkey Cheatsheet", () => {
  it("chỉ kích hoạt AI Smart Deflection từ ký tự thứ 5 với debounce 300ms và tối đa 3 gợi ý", () => {
    expect(DEFLECTION_DEBOUNCE_MS).toBe(300);
    expect(DEFLECTION_MIN_CHARS).toBe(5);
    expect(MAX_DEFLECTION_SUGGESTIONS).toBe(3);

    expect(shouldTriggerDeflection("   ")).toBe(false);
    expect(shouldTriggerDeflection("Lỗi ")).toBe(false);
    expect(shouldTriggerDeflection("Lỗi không xuất Excel")).toBe(true);
  });

  it("bảng tra cứu phím tắt (?) bao phủ đầy đủ nhóm A1–A5", () => {
    const flatKeys = SYSTEM_HOTKEY_GROUPS.flatMap((g) => g.shortcuts.map((s) => s.keys.join("+")));
    expect(flatKeys).toContain("Ctrl+K");
    expect(flatKeys).toContain("?");
    expect(flatKeys).toContain("Enter");
    expect(flatKeys).toContain("Esc");
    expect(flatKeys).toContain("Ctrl+Alt+Space");
    expect(flatKeys).toContain("Ctrl+Alt+B");
    expect(flatKeys).toContain("J+K");
  });
});
