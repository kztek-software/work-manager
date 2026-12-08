import { describe, expect, it, vi } from "vitest";
import {
  assertWeekNotLocked,
  computeTimesheetSummary,
  getWeekStartDate,
  startTimerTransaction,
  TimesheetLockedError,
} from "@/lib/timelog-engine";
import {
  extractTaskMentionsFromMarkdown,
  mapSafeDocTaskLinks,
  slugifyDocTitle,
} from "@/lib/doc-sync-engine";
import { generateKztekDocxBuffer } from "@/lib/docx-generator";
import { generateKztekPdfBuffer } from "@/lib/pdf-generator";
import { validateTaskCustomFields } from "@/lib/custom-fields";
import {
  computeNextRecurringRunAt,
  formatDateInVnTimezone,
} from "@/lib/recurring-engine";
import {
  DEFAULT_WORKFLOW_TEMPLATES,
  IMMUTABLE_STATUS_CATEGORIES,
  migrateProjectWorkflowStatuses,
} from "@/lib/workflow-templates";
import {
  parseExternalMigrationPayload,
  sanitizeFormulaCell,
} from "@/lib/external-migrator";

describe("Wave 2 PLAN-06 Backend Domain Engines", () => {
  it("BR-06: startTimerTransaction guarantees single active TimeLog across 50 concurrent requests with 0 duplicates", async () => {
    // Mô phỏng advisory lock tuần tự hóa 50 yêu cầu đồng thời trên cùng 1 userId
    let lockChain = Promise.resolve();
    const activeRows = new Map<string, { id: string; userId: string; projectId: string; taskId: string; startedAt: Date; endedAt: Date | null; durationSec: number }>();
    let seq = 0;

    const fakePrisma = {
      $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
        const prev = lockChain;
        let release!: () => void;
        lockChain = new Promise<void>((resolve) => {
          release = resolve;
        });
        await prev;
        try {
          const tx = {
            $executeRaw: vi.fn().mockResolvedValue(1),
            timesheetApproval: {
              findUnique: vi.fn().mockResolvedValue(null),
            },
            timeLog: {
              findMany: vi.fn().mockImplementation(async () =>
                Array.from(activeRows.values()).filter((r) => r.endedAt === null)
              ),
              update: vi.fn().mockImplementation(async ({ where, data }: { where: { id: string }; data: { endedAt: Date; durationSec: number } }) => {
                const row = activeRows.get(where.id);
                if (row) {
                  row.endedAt = data.endedAt;
                  row.durationSec = data.durationSec;
                }
                return row;
              }),
              create: vi.fn().mockImplementation(async ({ data }: { data: { userId: string; projectId: string; taskId: string; startedAt: Date } }) => {
                seq += 1;
                const row = {
                  id: `tl-${seq}`,
                  userId: data.userId,
                  projectId: data.projectId,
                  taskId: data.taskId,
                  startedAt: data.startedAt,
                  endedAt: null as Date | null,
                  durationSec: 0,
                };
                activeRows.set(row.id, row);
                return row;
              }),
            },
          };
          return await fn(tx);
        } finally {
          release();
        }
      },
    };

    const requests = Array.from({ length: 50 }, (_, idx) =>
      startTimerTransaction(fakePrisma as never, {
        userId: "user-concurrent-1",
        projectId: "proj-1",
        taskId: `task-${idx + 1}`,
        source: "DESKTOP_PILL",
        now: new Date(Date.UTC(2026, 11, 7, 9, 0, idx)),
      })
    );

    const results = await Promise.all(requests);
    expect(results).toHaveLength(50);

    const stillActive = Array.from(activeRows.values()).filter((r) => r.endedAt === null);
    expect(stillActive).toHaveLength(1);
    expect(activeRows.size).toBe(50);
  });

  it("BR-07: blocks retro-editing when TimesheetApproval isLocked = true (HTTP 423) and computes Actual vs Billable with 0.0% error", async () => {
    const monday = getWeekStartDate(new Date("2026-12-09T10:00:00Z"));
    expect(monday.toISOString().slice(0, 10)).toBe("2026-12-07");

    const lockedDb = {
      timesheetApproval: {
        findUnique: vi.fn().mockResolvedValue({ id: "ts-1", isLocked: true, status: "APPROVED" }),
      },
    };

    await expect(
      assertWeekNotLocked(lockedDb as never, "u-1", new Date("2026-12-09T10:00:00Z"))
    ).rejects.toBeInstanceOf(TimesheetLockedError);

    const summary = computeTimesheetSummary(
      [
        { durationSec: 7200, isBillable: true, costRateSnapshot: 500_000 }, // 2h billable = 1,000,000
        { durationSec: 3600, isBillable: false, costRateSnapshot: 500_000 }, // 1h non-billable = 500,000
        { durationSec: 1800, isBillable: true, costRateSnapshot: 600_000 }, // 0.5h billable = 300,000
      ],
      0
    );

    expect(summary.totalMinutes).toBe(210);
    expect(summary.billableMinutes).toBe(150);
    expect(summary.nonBillableMinutes).toBe(60);
    expect(summary.actualHours).toBe(3.5);
    expect(summary.billableHours).toBe(2.5);
    expect(summary.actualCost).toBe(1_800_000);
    expect(summary.billableCost).toBe(1_300_000);
  });

  it("BR-10: handles ProjectDoc mentions, safe archived DocTaskLink without 404, and generates valid DOCX/PDF buffers", () => {
    expect(slugifyDocTitle("Hướng dẫn lắp đặt Camera LPR tầng hầm B3")).toBe(
      "huong-dan-lap-dat-camera-lpr-tang-ham-b3"
    );

    const mentions = extractTaskMentionsFromMarkdown(
      "Xem chi tiết tại @[KZ-101] và kiểm tra lại @KZ-205 trước khi nghiệm thu @[KZ-101]."
    );
    expect(mentions).toHaveLength(2);
    expect(mentions.map((m) => `${m.projectKey}-${m.number}`)).toEqual(["KZ-101", "KZ-205"]);

    const safeLinks = mapSafeDocTaskLinks(
      [
        {
          id: "l-1",
          docId: "d-1",
          taskId: "t-1",
          anchorKey: "section-1",
          doc: { title: "SOP Cũ", isArchived: true },
          task: { number: 101, title: "Lắp đặt Barrier", status: "IN_PROGRESS" },
        },
      ],
      "KZ"
    );
    expect(safeLinks[0].docArchived).toBe(true);
    expect(safeLinks[0].displayBadge).toBe("[Tài liệu đã lưu trữ]");

    const docx = generateKztekDocxBuffer({
      title: "Tài liệu SOP Hầm B3",
      projectName: "Smart Parking",
      markdown: "# Bước 1\n- Kiểm tra nguồn 24V\n- Chụp ảnh nghiệm thu",
    });
    // Magic bytes PK\x03\x04 của OOXML ZIP
    expect(docx[0]).toBe(0x50);
    expect(docx[1]).toBe(0x4b);
    expect(docx[2]).toBe(0x03);
    expect(docx[3]).toBe(0x04);

    const pdf = generateKztekPdfBuffer({
      title: "Bien ban SOP",
      bodyLines: ["Noi dung kiem tra he thong"],
    });
    const pdfStr = pdf.toString("latin1");
    expect(pdfStr.startsWith("%PDF-1.4")).toBe(true);
    expect(pdfStr).not.toContain("/JavaScript");
    expect(pdfStr).toContain("%%EOF");
  });

  it("RecurringRule: skips weekends and Vietnam holidays (30/04, 01/05) in UTC+7 timezone", () => {
    // 2026-04-29 (Thứ 4) -> DAILY -> ngày kế tiếp là 30/04 (Lễ) -> 01/05 (Lễ) -> 02/05 (T7) -> 03/05 (CN) -> nhảy sang 04/05 (Thứ 2)!
    const nextRun = computeNextRecurringRunAt({
      cronExpr: "DAILY",
      fromDate: new Date("2026-04-29T02:00:00Z"), // 09:00 giờ VN
      skipVnHolidays: true,
    });
    const vn = formatDateInVnTimezone(nextRun);
    expect(vn.isoDate).toBe("2026-05-04");
    expect(vn.dayOfWeek).toBe(1); // Thứ 2
  });

  it("EC-12: dynamic Zod compiler validates active custom fields and preserves archived field historical values", () => {
    const defs = [
      { key: "serial_no", label: "Số Serial", fieldType: "TEXT", isRequired: true, isArchived: false },
      { key: "voltage", label: "Điện áp", fieldType: "NUMBER", isRequired: false, isArchived: false },
      { key: "zone", label: "Khu vực", fieldType: "SELECT", optionsJson: ["B1", "B2", "B3"], isRequired: true, isArchived: false },
      { key: "legacy_code", label: "Mã cũ", fieldType: "TEXT", isRequired: true, isArchived: true },
    ];

    // Thiếu legacy_code (đã archive) vẫn PASS, còn giữ giá trị cũ cũng PASS
    const valid = validateTaskCustomFields(defs, {
      serial_no: "KZ-LPR-9981",
      voltage: 24,
      zone: "B3",
      legacy_code: "OLD-2025",
    });
    expect(valid.ok).toBe(true);

    // Sai option của SELECT -> FAIL
    const invalid = validateTaskCustomFields(defs, {
      serial_no: "KZ-LPR-9981",
      zone: "B99",
    });
    expect(invalid.ok).toBe(false);
  });

  it("BR-18: provides 4 industry WorkflowTemplates mapped to 5 immutable statusCategories and migrates without orphans", async () => {
    expect(DEFAULT_WORKFLOW_TEMPLATES).toHaveLength(4);
    for (const tpl of DEFAULT_WORKFLOW_TEMPLATES) {
      for (const st of tpl.statuses) {
        expect(IMMUTABLE_STATUS_CATEGORIES).toContain(st.statusCategory);
      }
    }

    const updatedTasks: Array<{ id: string; status: string; workflowStatusId: string }> = [];
    const fakePrisma = {
      workflowTemplate: {
        findUnique: vi.fn().mockResolvedValue({
          id: "wf-field",
          statuses: [
            { id: "st-todo", key: "READY_DISPATCH", statusCategory: "TODO", isDefault: true },
            { id: "st-prog", key: "ON_SITE_INSTALL", statusCategory: "IN_PROGRESS", isDefault: false },
            { id: "st-done", key: "HANDED_OVER", statusCategory: "DONE", isDefault: false },
          ],
        }),
      },
      $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
        const tx = {
          task: {
            findMany: vi.fn().mockResolvedValue([
              { id: "t-1", status: "IN_PROGRESS", workflowStatusId: null },
              { id: "t-2", status: "BACKLOG", workflowStatusId: null },
              { id: "t-3", status: "CANCELLED", workflowStatusId: null },
            ]),
            update: vi.fn().mockImplementation(async ({ where, data }: { where: { id: string }; data: { status: string; workflowStatusId: string } }) => {
              updatedTasks.push({ id: where.id, ...data });
              return { id: where.id, ...data };
            }),
          },
          project: {
            update: vi.fn().mockResolvedValue({}),
          },
        };
        return fn(tx);
      },
    };

    const res = await migrateProjectWorkflowStatuses(fakePrisma as never, {
      projectId: "proj-1",
      targetTemplateId: "wf-field",
      statusMapping: { IN_PROGRESS: "st-prog" },
    });

    expect(res.migratedCount).toBe(2); // bỏ qua CANCELLED
    expect(res.orphanCount).toBe(0);
    expect(updatedTasks[0]).toEqual({ id: "t-1", workflowStatusId: "st-prog", status: "IN_PROGRESS" });
    expect(updatedTasks[1]).toEqual({ id: "t-2", workflowStatusId: "st-todo", status: "TODO" });
  });

  it("External Migrator: parses Jira, Trello, Asana payloads and neutralizes Formula Injection", () => {
    expect(sanitizeFormulaCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");

    const jiraTasks = parseExternalMigrationPayload("JIRA", {
      issues: [
        {
          key: "JIRA-42",
          fields: {
            summary: "=HYPERLINK(\"http://evil\",\"Click\")",
            status: { name: "In Progress" },
            priority: { name: "Highest" },
            issuetype: { name: "Bug" },
            timeoriginalestimate: 14400,
          },
        },
      ],
    });
    expect(jiraTasks).toHaveLength(1);
    expect(jiraTasks[0].title.startsWith("'=")).toBe(true);
    expect(jiraTasks[0].status).toBe("IN_PROGRESS");
    expect(jiraTasks[0].priority).toBe("URGENT");
    expect(jiraTasks[0].type).toBe("BUG");
    expect(jiraTasks[0].estimatedHours).toBe(4);

    const trelloTasks = parseExternalMigrationPayload("TRELLO", {
      lists: [{ id: "l1", name: "Done" }],
      cards: [{ id: "c1", name: "Lắp Barrier cổng A", idList: "l1", closed: false }],
    });
    expect(trelloTasks).toHaveLength(1);
    expect(trelloTasks[0].status).toBe("DONE");

    const asanaTasks = parseExternalMigrationPayload("ASANA", {
      data: [{ gid: "a1", name: "Kiểm thử SLA", completed: true, notes: "OK" }],
    });
    expect(asanaTasks).toHaveLength(1);
    expect(asanaTasks[0].status).toBe("DONE");
  });
});
