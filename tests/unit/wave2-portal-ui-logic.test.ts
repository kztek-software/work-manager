import { describe, expect, it } from "vitest";
import {
  VISUAL_SLA_STEP_DEFS,
  evaluateDualSlaClock,
  evaluatePortalCsatUiState,
  formatCountdownDuration,
  isSafePortalAssetUrl,
  resolveVisualSlaSteps,
  validateCsatSubmission,
} from "@/components/portal/portal-sla-logic";

describe("PLAN-08 Portal v2 UI Logic (Visual SLA Stepper, Dual SLA Clock 4 Colors, CSAT <= 2 Reopen)", () => {
  it("resolves 5 Visual SLA Stepper nodes in exact sequence with timestamps", () => {
    expect(VISUAL_SLA_STEP_DEFS).toHaveLength(5);
    expect(VISUAL_SLA_STEP_DEFS.map((s) => s.label)).toEqual([
      "Đã tiếp nhận",
      "Đã phân công",
      "Đang xử lý",
      "Chờ nghiệm thu",
      "Hoàn tất",
    ]);

    const inProgress = resolveVisualSlaSteps({
      status: "IN_PROGRESS",
      createdAt: "2026-12-07T08:00:00.000Z",
      slaFirstRespondedAt: "2026-12-07T08:30:00.000Z",
      updatedAt: "2026-12-07T09:00:00.000Z",
    });

    expect(inProgress.isRejected).toBe(false);
    expect(inProgress.currentStepIndex).toBe(2);
    expect(inProgress.steps.map((s) => s.state)).toEqual([
      "completed",
      "completed",
      "current",
      "upcoming",
      "upcoming",
    ]);
    expect(inProgress.steps[0].timestamp).toBe("2026-12-07T08:00:00.000Z");
    expect(inProgress.steps[3].timestamp).toBeNull();

    const closed = resolveVisualSlaSteps({
      status: "CLOSED",
      createdAt: "2026-12-07T08:00:00.000Z",
      resolvedAt: "2026-12-07T10:00:00.000Z",
      acceptanceSignedAt: "2026-12-07T10:15:00.000Z",
    });
    expect(closed.steps.every((s) => s.state === "completed")).toBe(true);
    expect(closed.steps[4].timestamp).toBe("2026-12-07T10:15:00.000Z");

    const rejected = resolveVisualSlaSteps({
      status: "REJECTED",
      createdAt: "2026-12-07T08:00:00.000Z",
    });
    expect(rejected.isRejected).toBe(true);
    expect(rejected.currentStepIndex).toBe(-1);
  });

  it("evaluates all 4 semantic SLA Dual Clock colors (ON_TRACK, WARNING <25%, PAUSED, BREACHED)", () => {
    const baseCreated = "2026-12-07T08:00:00.000Z";

    // 1. ON_TRACK (Xanh đúng hạn >= 25% remaining)
    const onTrack = evaluateDualSlaClock({
      createdAt: baseCreated,
      status: "OPEN",
      priority: "HIGH",
      slaFirstResponseDueAt: "2026-12-07T12:00:00.000Z", // 4h window
      slaResolutionDueAt: "2026-12-07T16:00:00.000Z", // 8h window
      now: new Date("2026-12-07T09:00:00.000Z"), // 75% / 87.5% left
    });
    expect(onTrack.firstResponse.status).toBe("ON_TRACK");
    expect(onTrack.resolution.status).toBe("ON_TRACK");
    expect(onTrack.overallStatus).toBe("ON_TRACK");

    // 2. WARNING (Vàng < 25% remaining)
    const warning = evaluateDualSlaClock({
      createdAt: baseCreated,
      status: "IN_PROGRESS",
      priority: "URGENT",
      slaFirstResponseDueAt: "2026-12-07T10:00:00.000Z",
      slaFirstRespondedAt: "2026-12-07T08:30:00.000Z",
      slaResolutionDueAt: "2026-12-07T12:00:00.000Z", // 4h window
      now: new Date("2026-12-07T11:20:00.000Z"), // 40m left = 17% < 25%
    });
    expect(warning.firstResponse.status).toBe("ON_TRACK");
    expect(warning.resolution.status).toBe("WARNING");
    expect(warning.overallStatus).toBe("WARNING");

    // 3. PAUSED (Lam ⏸ Tạm dừng chờ khách)
    const paused = evaluateDualSlaClock({
      createdAt: baseCreated,
      status: "IN_PROGRESS",
      priority: "MEDIUM",
      slaFirstResponseDueAt: "2026-12-07T10:00:00.000Z",
      slaFirstRespondedAt: "2026-12-07T08:45:00.000Z",
      slaResolutionDueAt: "2026-12-07T16:00:00.000Z",
      slaPausedAt: "2026-12-07T10:30:00.000Z",
      now: new Date("2026-12-07T11:00:00.000Z"),
    });
    expect(paused.resolution.status).toBe("PAUSED");
    expect(paused.resolution.statusLabel).toContain("Tạm dừng");
    expect(paused.overallStatus).toBe("PAUSED");

    // 4. BREACHED (Đỏ vi phạm)
    const breached = evaluateDualSlaClock({
      createdAt: baseCreated,
      status: "IN_PROGRESS",
      priority: "URGENT",
      slaFirstResponseDueAt: "2026-12-07T10:00:00.000Z",
      slaResolutionDueAt: "2026-12-07T12:00:00.000Z",
      now: new Date("2026-12-07T13:15:00.000Z"),
    });
    expect(breached.resolution.status).toBe("BREACHED");
    expect(breached.resolution.formattedTime).toContain("Quá hạn");
    expect(breached.overallStatus).toBe("BREACHED");
  });

  it("formats tabular-nums countdown durations cleanly", () => {
    expect(formatCountdownDuration(2 * 3600_000 + 15 * 60_000)).toBe("02g 15p");
    expect(formatCountdownDuration(-90 * 60_000)).toBe("Quá hạn 01g 30p");
    expect(formatCountdownDuration(45 * 1000)).toBe("00p 45s");
  });

  it("enforces CSAT <= 2 stars mandatory feedback & REOPEN trigger while 4–5 stars fast-tracks < 15s", () => {
    const lowUi = evaluatePortalCsatUiState(2);
    expect(lowUi.requiresFeedback).toBe(true);
    expect(lowUi.willTriggerReopen).toBe(true);
    expect(lowUi.promptText).toContain("Điểm nào chưa được khắc phục triệt để?");

    expect(validateCsatSubmission(1, "").valid).toBe(false);
    expect(validateCsatSubmission(2, "ok").valid).toBe(false);
    expect(validateCsatSubmission(2, "Barrier vẫn còn kẹt cần gạt").valid).toBe(true);

    const highUi = evaluatePortalCsatUiState(5);
    expect(highUi.requiresFeedback).toBe(false);
    expect(highUi.willTriggerReopen).toBe(false);
    expect(highUi.isPositiveFastTrack).toBe(true);
    expect(validateCsatSubmission(5, "").valid).toBe(true);
    expect(validateCsatSubmission(4, "").valid).toBe(true);
  });

  it("blocks unsafe asset URLs (XSS guard for acceptance PDF & GPS photos)", () => {
    expect(isSafePortalAssetUrl("/uploads/acceptance/TK-20261207-ABCD.pdf")).toBe(true);
    expect(isSafePortalAssetUrl("https://cdn.kztek.net/acceptance.pdf")).toBe(true);
    expect(isSafePortalAssetUrl("javascript:alert(1)")).toBe(false);
    expect(isSafePortalAssetUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafePortalAssetUrl(null)).toBe(false);
  });
});
