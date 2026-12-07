import { describe, expect, it, beforeEach } from "vitest";
import {
  UTF8_BOM,
  escapeCsvCell,
  parseAndValidateImportCsv,
  sanitizeSpreadsheetCell,
  serializeTasksToCsv,
  type ExportableTaskRecord,
} from "@/lib/excel-csv-io";
import { buildSimpleXlsxBuffer } from "@/lib/xlsx-mini";
import { BulkTaskRequestSchema } from "@/contracts/bulk-and-io";
import { normalizedStore } from "@/lib/store/normalized-store";
import { buildVirtualGridRows } from "@/components/views/wbs-tree-utils";
import type { TaskDto } from "@/lib/types";

function makeSampleTask(idx: number, overrides: Partial<TaskDto> = {}): TaskDto {
  return {
    id: `t-${idx}`,
    projectId: "proj-1",
    sprintId: null,
    parentId: null,
    hierarchyLevel: 3,
    hierarchyPath: `t_${idx}`,
    number: idx,
    title: `Công việc mẫu số ${idx}`,
    description: `Mô tả chi tiết #${idx}`,
    type: "TASK",
    status: "TODO",
    priority: "MEDIUM",
    storyPoints: 3,
    estimatedHours: 4,
    progressPercent: 0,
    version: 1,
    position: idx * 1000,
    assigneeId: null,
    creatorId: "u-1",
    dueDate: "2026-12-31T00:00:00.000Z",
    completedAt: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    assignee: null,
    labels: [],
    subtasks: [],
    _count: { comments: 0 },
    ...overrides,
  };
}

describe("Excel/CSV Formula Injection & RFC 4180 I/O", () => {
  it("neutralizes OWASP CSV/Excel Formula Injection payloads (=, +, -, @, tab, CR)", () => {
    expect(sanitizeSpreadsheetCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeSpreadsheetCell("+1+2")).toBe("'+1+2");
    expect(sanitizeSpreadsheetCell("-2+3")).toBe("'-2+3");
    expect(sanitizeSpreadsheetCell("@SUM(A1:A5)")).toBe("'@SUM(A1:A5)");
    expect(sanitizeSpreadsheetCell("\t=1+1")).toBe("'\t=1+1");
    expect(sanitizeSpreadsheetCell("\r=1+1")).toBe("'\r=1+1");
    expect(sanitizeSpreadsheetCell("Tiêu đề tiếng Việt bình thường")).toBe("Tiêu đề tiếng Việt bình thường");
    expect(escapeCsvCell('=HYPERLINK("http://evil.com","click")')).toBe(
      `"'=HYPERLINK(""http://evil.com"",""click"")"`
    );
  });

  it("serializes UTF-8 BOM CSV and parses back with strict Zod validation", () => {
    const records: ExportableTaskRecord[] = [
      {
        number: 1,
        title: "=2+2 Đánh giá bảo mật",
        description: 'Dòng 1\nDòng 2 "có ngoặc"',
        status: "IN_PROGRESS",
        priority: "HIGH",
        type: "STORY",
        storyPoints: 5,
        estimatedHours: 8,
        dueDate: "2026-12-20T00:00:00.000Z",
      },
    ];
    const csv = serializeTasksToCsv(records, "KZ");
    expect(csv.startsWith(UTF8_BOM)).toBe(true);
    expect(csv).toContain("'=2+2 Đánh giá bảo mật");

    const parsed = parseAndValidateImportCsv(csv);
    expect(parsed.totalRows).toBe(1);
    expect(parsed.errors).toEqual([]);
    expect(parsed.validRows[0]?.title).toBe("=2+2 Đánh giá bảo mật");
    expect(parsed.validRows[0]?.status).toBe("IN_PROGRESS");
    expect(parsed.validRows[0]?.storyPoints).toBe(5);
  });

  it("reports row-level validation errors for invalid CSV rows", () => {
    const badCsv = [
      "Title,Status,Priority,StoryPoints,DueDate",
      ",TODO,HIGH,5,2026-12-20",
      "Valid Task,INVALID_STATUS,HIGH,5,2026-12-20",
      "Bad Points,TODO,HIGH,abc,2026-12-20",
      "Bad Date,TODO,HIGH,3,not-a-date",
      "Good Row,DONE,URGENT,8,2026-12-25",
    ].join("\n");

    const result = parseAndValidateImportCsv(badCsv);
    expect(result.totalRows).toBe(5);
    expect(result.validRows.length).toBe(1);
    expect(result.errors.length).toBe(4);
    expect(result.errors[0]?.row).toBe(2);
    expect(result.errors[1]?.field).toBe("status");
    expect(result.errors[2]?.field).toBe("storyPoints");
    expect(result.errors[3]?.field).toBe("dueDate");
  });

  it("processes 5,000 rows CSV serialize + parse + XLSX generation well under 8 seconds", () => {
    const t0 = performance.now();
    const tasks: ExportableTaskRecord[] = Array.from({ length: 5000 }, (_, i) => ({
      number: i + 1,
      title: `Nhiệm vụ hiệu năng #${i + 1}`,
      description: `Nội dung mô tả cho công việc ${i + 1}`,
      status: i % 2 === 0 ? "TODO" : "IN_PROGRESS",
      priority: i % 3 === 0 ? "HIGH" : "MEDIUM",
      type: "TASK",
      storyPoints: (i % 8) + 1,
      estimatedHours: 4,
      dueDate: "2026-12-30",
    }));

    const csv = serializeTasksToCsv(tasks, "PERF");
    const parsed = parseAndValidateImportCsv(csv);
    const xlsx = buildSimpleXlsxBuffer("PERF", [
      ["Code", "Title", "Status"],
      ...tasks.map((t) => [`PERF-${t.number}`, t.title, t.status]),
    ]);
    const elapsedMs = performance.now() - t0;

    expect(parsed.totalRows).toBe(5000);
    expect(parsed.validRows.length).toBe(5000);
    expect(parsed.errors.length).toBe(0);
    // ZIP magic bytes "PK\x03\x04"
    expect(xlsx[0]).toBe(0x50);
    expect(xlsx[1]).toBe(0x4b);
    expect(elapsedMs).toBeLessThan(8000);
  });
});

describe("WBS 4-Tier Tree & Bulk Action + Undo 8s", () => {
  beforeEach(() => {
    normalizedStore.reset();
  });

  it("flattens 4-tier WBS hierarchy (EPIC -> STORY -> TASK -> Subtask) respecting expand state", () => {
    const epic = makeSampleTask(1, { type: "EPIC", hierarchyLevel: 1 });
    const story = makeSampleTask(2, { type: "STORY", parentId: "t-1", hierarchyLevel: 2 });
    const task = makeSampleTask(3, {
      type: "TASK",
      parentId: "t-2",
      hierarchyLevel: 3,
      subtasks: [{ id: "sub-1", title: "Kiểm thử đơn vị", done: true }],
    });

    const collapsed = buildVirtualGridRows([epic, story, task], true, new Set());
    expect(collapsed.length).toBe(1);
    expect(collapsed[0]?.depth).toBe(0);
    expect(collapsed[0]?.hasChildren).toBe(true);

    const expanded = buildVirtualGridRows(
      [epic, story, task],
      true,
      new Set(["t-1", "t-2", "t-3"])
    );
    expect(expanded.map((r) => r.depth)).toEqual([0, 1, 2, 3]);
    expect(expanded[3]?.kind).toBe("subtask");
    expect(expanded[3]?.subtaskTitle).toBe("Kiểm thử đơn vị");
  });

  it("validates BulkTaskRequestSchema and executes optimistic bulk update + Undo within 8s", () => {
    const validUpdate = BulkTaskRequestSchema.safeParse({
      action: "UPDATE",
      taskIds: ["t-1", "t-2"],
      patch: { status: "DONE", priority: "HIGH" },
    });
    expect(validUpdate.success).toBe(true);

    const t1 = makeSampleTask(1, { status: "TODO", priority: "LOW" });
    const t2 = makeSampleTask(2, { status: "IN_PROGRESS", priority: "MEDIUM" });
    normalizedStore.upsertTasks([t1, t2], false);

    normalizedStore.optimisticUpdateTasks(
      [
        { taskId: "t-1", patch: { status: "DONE", priority: "HIGH" } },
        { taskId: "t-2", patch: { status: "DONE", priority: "HIGH" } },
      ],
      "Bulk update 2 tasks"
    );

    expect(normalizedStore.getState().tasksById["t-1"]?.status).toBe("DONE");
    expect(normalizedStore.getState().tasksById["t-2"]?.priority).toBe("HIGH");

    const undone = normalizedStore.undoLast();
    expect(undone).not.toBeNull();
    expect(normalizedStore.getState().tasksById["t-1"]?.status).toBe("TODO");
    expect(normalizedStore.getState().tasksById["t-2"]?.status).toBe("IN_PROGRESS");
  });
});
