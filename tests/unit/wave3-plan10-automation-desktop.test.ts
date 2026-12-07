import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CreateAutomationRuleSchema,
  ExecuteAutomationSchema,
} from "@/contracts/wave3-plan10";
import {
  MAX_AUTOMATION_HOPS,
  evaluateAllConditions,
  evaluateCondition,
  evaluateRulePure,
  type AutomationRuleDefinition,
} from "@/lib/automation/engine";
import {
  AUTOMATION_TEMPLATES,
  getAutomationTemplateByKey,
  listAutomationTemplates,
} from "@/lib/automation/templates";

const desktopDir = path.resolve(__dirname, "../../desktop");
const windowsToolsDir = path.resolve(__dirname, "../../windows-tools");

// eslint-disable-next-line @typescript-eslint/no-require-imports
const quickCapture = require(path.join(desktopDir, "quick-capture.js")) as {
  QUICK_CAPTURE_WIDTH: number;
  QUICK_CAPTURE_HEIGHT: number;
  DEFAULT_QUICK_CAPTURE_SHORTCUT: string;
  parseSmartTokens: (
    raw: string,
    now?: Date
  ) => {
    title: string;
    projectToken: string | null;
    assigneeToken: string | null;
    priority: string | null;
    dueDate: string | null;
    rawTokens: string[];
  };
  buildQuickCaptureWindowOptions: (
    preloadPath: string,
    workArea?: { x: number; y: number; width: number; height: number }
  ) => {
    width: number;
    height: number;
    webPreferences: {
      sandbox: boolean;
      contextIsolation: boolean;
      nodeIntegration: boolean;
      webSecurity: boolean;
    };
  };
};

// eslint-disable-next-line @typescript-eslint/no-require-imports
const screenClipper = require(path.join(desktopDir, "screen-clipper.js")) as {
  DEFAULT_SCREEN_CLIPPER_SHORTCUT: string;
  PNG_MAGIC_BYTES: Buffer;
  SUPPORTED_ANNOTATION_TOOLS: readonly string[];
  isValidPngBuffer: (buf: unknown) => boolean;
  isValidPngDataUrl: (url: unknown) => boolean;
  buildScreenClipperWindowOptions: (
    preloadPath: string,
    workArea?: { x: number; y: number; width: number; height: number }
  ) => {
    webPreferences: {
      sandbox: boolean;
      contextIsolation: boolean;
      nodeIntegration: boolean;
      webSecurity: boolean;
    };
  };
};

describe("Wave 3 PLAN-10 — No-Code Automation Engine (When-If-Then, hopCount <= 3, 12 Templates)", () => {
  const sampleRule: AutomationRuleDefinition = {
    id: "rule-sla-01",
    projectId: "proj-1",
    name: "Leo thang SLA quá hạn",
    triggerType: "SLA_WARNING",
    conditions: [
      { field: "status", operator: "NOT_EQUALS", value: "DONE" },
      { field: "overdueHours", operator: "GT", value: 0 },
      { field: "customFields.customerTier", operator: "IN", value: ["VIP", "ENTERPRISE"] },
    ],
    actions: [
      { type: "UPDATE_PRIORITY", config: { priority: "URGENT" } },
      { type: "SEND_NOTIFICATION", config: { title: "SLA Warning" } },
    ],
    isActive: true,
    maxHops: 3,
  };

  it("đánh giá chính xác các toán tử điều kiện IF (EQUALS, NOT_EQUALS, IN, CONTAINS, GT, LT) & nested path", () => {
    const payload = {
      status: "IN_PROGRESS",
      title: "Triển khai hệ thống bãi xe thông minh",
      overdueHours: 4,
      csatScore: 2,
      customFields: { customerTier: "VIP" },
    };

    expect(evaluateCondition({ field: "status", operator: "EQUALS", value: "in_progress" }, payload)).toBe(true);
    expect(evaluateCondition({ field: "status", operator: "NOT_EQUALS", value: "DONE" }, payload)).toBe(true);
    expect(evaluateCondition({ field: "title", operator: "CONTAINS", value: "triển khai" }, payload)).toBe(true);
    expect(evaluateCondition({ field: "overdueHours", operator: "GT", value: 2 }, payload)).toBe(true);
    expect(evaluateCondition({ field: "csatScore", operator: "LT", value: 3 }, payload)).toBe(true);
    expect(
      evaluateCondition(
        { field: "customFields.customerTier", operator: "IN", value: ["VIP", "GOLD"] },
        payload
      )
    ).toBe(true);
    expect(evaluateAllConditions(sampleRule.conditions, payload)).toBe(true);
  });

  it("thực thi luồng When-If-Then thành công khi hopCount <= 3 và tăng nextHopCount", () => {
    for (const hop of [0, 1, 2, 3]) {
      const res = evaluateRulePure(sampleRule, {
        projectId: "proj-1",
        triggerEvent: "SLA_WARNING",
        entityType: "TASK",
        entityId: "task-101",
        hopCount: hop,
        payload: {
          status: "IN_PROGRESS",
          overdueHours: 3,
          customFields: { customerTier: "VIP" },
        },
      });
      expect(res.status).toBe("SUCCESS");
      expect(res.hopCount).toBe(hop);
      expect(res.nextHopCount).toBe(hop + 1);
      expect(res.actionsToRun).toHaveLength(2);
    }
  });

  it("chặn cứng vòng lặp vô hạn khi hopCount > 3 (LOOP_ABORTED) kể cả khi rule.maxHops bị đặt > 3", () => {
    expect(MAX_AUTOMATION_HOPS).toBe(3);

    const maliciousRule: AutomationRuleDefinition = {
      ...sampleRule,
      maxHops: 99,
    };

    const aborted = evaluateRulePure(maliciousRule, {
      projectId: "proj-1",
      triggerEvent: "SLA_WARNING",
      entityType: "TASK",
      entityId: "task-101",
      hopCount: 4,
      payload: {
        status: "IN_PROGRESS",
        overdueHours: 5,
        customFields: { customerTier: "VIP" },
      },
    });

    expect(aborted.status).toBe("LOOP_ABORTED");
    expect(aborted.actionsToRun).toHaveLength(0);
    expect(aborted.errorMessage).toContain("hopCount (4)");
    expect(aborted.errorMessage).toContain("(3)");
  });

  it("bỏ qua (SKIPPED) khi quy tắc tắt, lệch trigger hoặc không khớp điều kiện IF", () => {
    const inactive = evaluateRulePure(
      { ...sampleRule, isActive: false },
      {
        triggerEvent: "SLA_WARNING",
        entityType: "TASK",
        entityId: "t1",
        payload: { status: "IN_PROGRESS", overdueHours: 2, customFields: { customerTier: "VIP" } },
      }
    );
    expect(inactive.status).toBe("SKIPPED");

    const wrongCondition = evaluateRulePure(sampleRule, {
      triggerEvent: "SLA_WARNING",
      entityType: "TASK",
      entityId: "t1",
      payload: { status: "DONE", overdueHours: 2, customFields: { customerTier: "VIP" } },
    });
    expect(wrongCondition.status).toBe("SKIPPED");
  });

  it("cung cấp đầy đủ đúng 12 mẫu quy tắc 1 chạm hợp lệ theo Zod contract", () => {
    const templates = listAutomationTemplates();
    expect(templates).toHaveLength(12);
    expect(AUTOMATION_TEMPLATES).toHaveLength(12);

    const uniqueKeys = new Set(templates.map((t) => t.key));
    expect(uniqueKeys.size).toBe(12);

    for (const tpl of templates) {
      const parsed = CreateAutomationRuleSchema.safeParse({
        name: tpl.name,
        description: tpl.description,
        templateKey: tpl.key,
        triggerType: tpl.triggerType,
        triggerConfig: tpl.triggerConfig,
        conditions: tpl.conditions,
        actions: tpl.actions,
        maxHops: tpl.maxHops,
      });
      expect(parsed.success, `Template ${tpl.key} phải hợp lệ Zod`).toBe(true);
      expect(tpl.maxHops).toBeLessThanOrEqual(3);
      expect(getAutomationTemplateByKey(tpl.key)?.key).toBe(tpl.key);
    }

    expect(
      ExecuteAutomationSchema.safeParse({
        triggerEvent: "TASK_CREATED",
        entityType: "TASK",
        entityId: "task-1",
        hopCount: 2,
      }).success
    ).toBe(true);
  });
});

describe("Wave 3 A3 Desktop OS Tools — Quick-Capture, Screen-Clipper Blur, NSIS/MSI & WinForms R9", () => {
  it("Smart Token Parser phân tích chuẩn #DựÁn @NgườiLàm !ƯuTiên ^HạnChót (hỗ trợ tiếng Việt)", () => {
    const fixedNow = new Date("2026-12-07T09:00:00Z");

    const parsed1 = quickCapture.parseSmartTokens(
      "Kiểm tra camera cổng B #DựÁnA @NguyễnNam !khẩn ^tomorrow",
      fixedNow
    );
    expect(parsed1.title).toBe("Kiểm tra camera cổng B");
    expect(parsed1.projectToken).toBe("DựÁnA");
    expect(parsed1.assigneeToken).toBe("NguyễnNam");
    expect(parsed1.priority).toBe("URGENT");
    expect(parsed1.dueDate).toBe("2026-12-08");

    const parsed2 = quickCapture.parseSmartTokens(
      "Cập nhật tài liệu triển khai #KZTEK @lan.tran !cao ^25/12/2026",
      fixedNow
    );
    expect(parsed2.title).toBe("Cập nhật tài liệu triển khai");
    expect(parsed2.projectToken).toBe("KZTEK");
    expect(parsed2.assigneeToken).toBe("lan.tran");
    expect(parsed2.priority).toBe("HIGH");
    expect(parsed2.dueDate).toBe("2026-12-25");
  });

  it("Quick-Capture (680x180px) & Screen-Clipper khóa cứng sandbox: true, contextIsolation: true", () => {
    expect(quickCapture.QUICK_CAPTURE_WIDTH).toBe(680);
    expect(quickCapture.QUICK_CAPTURE_HEIGHT).toBe(180);
    expect(quickCapture.DEFAULT_QUICK_CAPTURE_SHORTCUT).toBe("CommandOrControl+Alt+Space");
    expect(screenClipper.DEFAULT_SCREEN_CLIPPER_SHORTCUT).toBe("CommandOrControl+Alt+B");

    const qcOpts = quickCapture.buildQuickCaptureWindowOptions("/fake/preload.js");
    expect(qcOpts.width).toBe(680);
    expect(qcOpts.height).toBe(180);
    expect(qcOpts.webPreferences.sandbox).toBe(true);
    expect(qcOpts.webPreferences.contextIsolation).toBe(true);
    expect(qcOpts.webPreferences.nodeIntegration).toBe(false);
    expect(qcOpts.webPreferences.webSecurity).toBe(true);

    const scOpts = screenClipper.buildScreenClipperWindowOptions("/fake/preload.js");
    expect(scOpts.webPreferences.sandbox).toBe(true);
    expect(scOpts.webPreferences.contextIsolation).toBe(true);
    expect(scOpts.webPreferences.nodeIntegration).toBe(false);
    expect(scOpts.webPreferences.webSecurity).toBe(true);
  });

  it("Screen-Clipper kiểm định chính xác Magic Bytes PNG và có đủ công cụ Khung đỏ / Mũi tên / Blur / Chữ", () => {
    const validPng = Buffer.concat([screenClipper.PNG_MAGIC_BYTES, Buffer.from([0, 0, 0, 13])]);
    const fakeJpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
    const fakeSvg = Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>", "utf8");

    expect(screenClipper.isValidPngBuffer(validPng)).toBe(true);
    expect(screenClipper.isValidPngBuffer(fakeJpg)).toBe(false);
    expect(screenClipper.isValidPngBuffer(fakeSvg)).toBe(false);
    expect(screenClipper.isValidPngBuffer(Buffer.alloc(3))).toBe(false);

    const validDataUrl = `data:image/png;base64,${validPng.toString("base64")}`;
    const spoofedDataUrl = `data:image/png;base64,${fakeSvg.toString("base64")}`;
    expect(screenClipper.isValidPngDataUrl(validDataUrl)).toBe(true);
    expect(screenClipper.isValidPngDataUrl(spoofedDataUrl)).toBe(false);

    expect(screenClipper.SUPPORTED_ANNOTATION_TOOLS).toContain("rect");
    expect(screenClipper.SUPPORTED_ANNOTATION_TOOLS).toContain("arrow");
    expect(screenClipper.SUPPORTED_ANNOTATION_TOOLS).toContain("blur");
    expect(screenClipper.SUPPORTED_ANNOTATION_TOOLS).toContain("text");

    const clipperHtml = fs.readFileSync(path.join(desktopDir, "screen-clipper.html"), "utf8");
    expect(clipperHtml).toContain("Khung đỏ");
    expect(clipperHtml).toContain("Mũi tên");
    expect(clipperHtml).toContain("Làm mờ Blur");
    expect(clipperHtml).toContain("Chữ ghi chú");
    expect(clipperHtml).toContain("Ctrl+Enter");
  });

  it("desktop/package.json & desktop/electron-builder.yml cấu hình đầy đủ đóng gói doanh nghiệp NSIS & MSI", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(desktopDir, "package.json"), "utf8"));
    expect(pkg.build.appId).toBe("net.kztek.workmanagement");
    expect(pkg.build.asar).toBe(true);
    const targets = pkg.build.win.target.map((t: { target: string }) => t.target);
    expect(targets).toContain("nsis");
    expect(targets).toContain("msi");

    const builderYml = fs.readFileSync(path.join(desktopDir, "electron-builder.yml"), "utf8");
    expect(builderYml).toContain("target: nsis");
    expect(builderYml).toContain("target: msi");
    expect(builderYml).toContain("perMachine: true");
  });

  it("windows-tools/KztekWorkApp.cs sạch 100% node_modules & cmd.exe, dùng chuẩn WinForms KztekComponent (Rule R9)", () => {
    const csContent = fs.readFileSync(path.join(windowsToolsDir, "KztekWorkApp.cs"), "utf8");

    expect(csContent).not.toMatch(/node_modules/i);
    expect(csContent).not.toMatch(/cmd\.exe/i);
    expect(csContent).not.toMatch(/next\s+start/i);

    expect(csContent).toContain("using KztekComponent.Controls;");
    expect(csContent).toContain("KzPanel");
    expect(csContent).toContain("KzLabel");
    expect(csContent).toContain("KzTextBox");
    expect(csContent).toContain("KzButton");
    expect(csContent).toContain("KzBadge");
    expect(csContent).toContain("/api/health");
    expect(csContent).toContain("config.json");
    expect(csContent).toContain("AcceptButton");
    expect(csContent).toContain("CancelButton");
    expect(csContent).toContain("Keys.F5");
  });
});
