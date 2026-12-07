export type PortalSlaClockStatus = "ON_TRACK" | "WARNING" | "PAUSED" | "BREACHED";

export interface VisualSlaStepItem {
  stepNumber: number;
  key: "RECEIVED" | "ASSIGNED" | "IN_PROGRESS" | "ACCEPTANCE" | "COMPLETED";
  label: string;
  shortLabel: string;
  desc: string;
  state: "completed" | "current" | "upcoming";
  timestamp: string | null;
}

export interface VisualSlaStepperInput {
  status: string;
  createdAt: string;
  updatedAt?: string | null;
  slaFirstRespondedAt?: string | null;
  resolvedAt?: string | null;
  acceptanceSignedAt?: string | null;
}

export interface VisualSlaStepperResult {
  isRejected: boolean;
  currentStepIndex: number;
  steps: VisualSlaStepItem[];
}

export const VISUAL_SLA_STEP_DEFS = [
  { key: "RECEIVED" as const, label: "Đã tiếp nhận", shortLabel: "Tiếp nhận", desc: "Hệ thống đã ghi nhận yêu cầu" },
  { key: "ASSIGNED" as const, label: "Đã phân công", shortLabel: "Phân công", desc: "Điều phối kỹ sư phụ trách" },
  { key: "IN_PROGRESS" as const, label: "Đang xử lý", shortLabel: "Đang xử lý", desc: "Kỹ thuật đang khắc phục sự cố" },
  { key: "ACCEPTANCE" as const, label: "Chờ nghiệm thu", shortLabel: "Nghiệm thu", desc: "Đã xử lý, chờ xác nhận" },
  { key: "COMPLETED" as const, label: "Hoàn tất", shortLabel: "Hoàn tất", desc: "Đã nghiệm thu & đóng phiếu" },
] as const;

const STATUS_TO_STEP_INDEX: Record<string, number> = {
  OPEN: 0,
  REOPENED: 0,
  TRIAGED: 1,
  IN_PROGRESS: 2,
  RESOLVED: 3,
  CLOSED: 4,
};

export function resolveVisualSlaSteps(input: VisualSlaStepperInput): VisualSlaStepperResult {
  const normalized = (input.status || "OPEN").toUpperCase();
  const isRejected = normalized === "REJECTED";
  const currentStepIndex = isRejected ? -1 : (STATUS_TO_STEP_INDEX[normalized] ?? 0);

  const timestamps: Array<string | null> = [
    input.createdAt || null,
    currentStepIndex >= 1 ? (input.slaFirstRespondedAt || input.updatedAt || null) : null,
    currentStepIndex >= 2 ? (input.slaFirstRespondedAt || input.updatedAt || null) : null,
    currentStepIndex >= 3 ? (input.resolvedAt || input.acceptanceSignedAt || null) : null,
    currentStepIndex >= 4 ? (input.acceptanceSignedAt || input.updatedAt || input.resolvedAt || null) : null,
  ];

  const steps: VisualSlaStepItem[] = VISUAL_SLA_STEP_DEFS.map((def, idx) => {
    let state: VisualSlaStepItem["state"] = "upcoming";
    if (!isRejected) {
      if (idx < currentStepIndex || (currentStepIndex === 4 && idx === 4)) {
        state = "completed";
      } else if (idx === currentStepIndex) {
        state = "current";
      }
    }
    return {
      stepNumber: idx + 1,
      key: def.key,
      label: def.label,
      shortLabel: def.shortLabel,
      desc: def.desc,
      state,
      timestamp: timestamps[idx],
    };
  });

  return { isRejected, currentStepIndex, steps };
}

export interface SingleSlaClockState {
  kind: "FIRST_RESPONSE" | "RESOLUTION";
  label: string;
  status: PortalSlaClockStatus;
  statusLabel: string;
  dueAt: string | null;
  remainingMs: number;
  remainingPercent: number;
  formattedTime: string;
  isMet: boolean;
}

export interface DualSlaClockInput {
  createdAt: string;
  status: string;
  priority: string;
  slaFirstResponseDueAt?: string | null;
  slaResolutionDueAt?: string | null;
  slaFirstRespondedAt?: string | null;
  slaPausedAt?: string | null;
  resolvedAt?: string | null;
  now?: Date;
}

export interface DualSlaClockResult {
  firstResponse: SingleSlaClockState;
  resolution: SingleSlaClockState;
  overallStatus: PortalSlaClockStatus;
}

const DEFAULT_FALLBACK_SLA_MIN: Record<string, { first: number; resolution: number }> = {
  URGENT: { first: 120, resolution: 480 },
  HIGH: { first: 240, resolution: 1440 },
  MEDIUM: { first: 480, resolution: 2880 },
  LOW: { first: 1440, resolution: 4320 },
};

export function formatCountdownDuration(ms: number): string {
  const absSec = Math.floor(Math.abs(ms) / 1000);
  const days = Math.floor(absSec / 86400);
  const hours = Math.floor((absSec % 86400) / 3600);
  const mins = Math.floor((absSec % 3600) / 60);
  const secs = absSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  let body: string;
  if (days > 0) {
    body = `${days}n ${pad(hours)}g ${pad(mins)}p`;
  } else if (hours > 0) {
    body = `${pad(hours)}g ${pad(mins)}p`;
  } else {
    body = `${pad(mins)}p ${pad(secs)}s`;
  }
  return ms < 0 ? `Quá hạn ${body}` : body;
}

function evaluateSingleClock(params: {
  kind: "FIRST_RESPONSE" | "RESOLUTION";
  label: string;
  createdAtMs: number;
  dueAtMs: number;
  nowMs: number;
  isPaused: boolean;
  completedAtMs: number | null;
}): SingleSlaClockState {
  const { kind, label, createdAtMs, dueAtMs, nowMs, isPaused, completedAtMs } = params;
  const totalWindowMs = Math.max(60_000, dueAtMs - createdAtMs);
  const dueAt = new Date(dueAtMs).toISOString();

  if (completedAtMs !== null) {
    const metOnTime = completedAtMs <= dueAtMs;
    const diffMs = dueAtMs - completedAtMs;
    return {
      kind,
      label,
      status: metOnTime ? "ON_TRACK" : "BREACHED",
      statusLabel: metOnTime ? "Đạt cam kết" : "Vi phạm SLA",
      dueAt,
      remainingMs: diffMs,
      remainingPercent: metOnTime ? 100 : 0,
      formattedTime: metOnTime ? "Hoàn thành đúng hạn" : formatCountdownDuration(diffMs),
      isMet: metOnTime,
    };
  }

  const remainingMs = dueAtMs - nowMs;
  const remainingPercent = Math.max(0, Math.min(100, Math.round((remainingMs / totalWindowMs) * 100)));

  if (isPaused) {
    return {
      kind,
      label,
      status: "PAUSED",
      statusLabel: "⏸ Tạm dừng chờ khách",
      dueAt,
      remainingMs,
      remainingPercent,
      formattedTime: remainingMs >= 0 ? `Còn ${formatCountdownDuration(remainingMs)}` : formatCountdownDuration(remainingMs),
      isMet: false,
    };
  }

  if (remainingMs <= 0) {
    return { kind, label, status: "BREACHED", statusLabel: "Vi phạm SLA", dueAt, remainingMs, remainingPercent: 0, formattedTime: formatCountdownDuration(remainingMs), isMet: false };
  }

  const isWarning = remainingPercent < 25;
  return {
    kind,
    label,
    status: isWarning ? "WARNING" : "ON_TRACK",
    statusLabel: isWarning ? "Sắp hết hạn (< 25%)" : "Đúng hạn",
    dueAt,
    remainingMs,
    remainingPercent,
    formattedTime: `Còn ${formatCountdownDuration(remainingMs)}`,
    isMet: false,
  };
}

export function evaluateDualSlaClock(input: DualSlaClockInput): DualSlaClockResult {
  const nowMs = (input.now ?? new Date()).getTime();
  const createdAtMs = new Date(input.createdAt).getTime();
  const fallback = DEFAULT_FALLBACK_SLA_MIN[(input.priority || "MEDIUM").toUpperCase()] ?? DEFAULT_FALLBACK_SLA_MIN.MEDIUM;

  const firstDueMs = input.slaFirstResponseDueAt
    ? new Date(input.slaFirstResponseDueAt).getTime()
    : createdAtMs + fallback.first * 60_000;
  const resDueMs = input.slaResolutionDueAt
    ? new Date(input.slaResolutionDueAt).getTime()
    : createdAtMs + fallback.resolution * 60_000;

  const normalizedStatus = (input.status || "OPEN").toUpperCase();
  const isClosedOrResolved = normalizedStatus === "RESOLVED" || normalizedStatus === "CLOSED";
  const isPaused = Boolean(input.slaPausedAt) && !isClosedOrResolved;

  const firstCompletedMs = input.slaFirstRespondedAt
    ? new Date(input.slaFirstRespondedAt).getTime()
    : normalizedStatus !== "OPEN" && normalizedStatus !== "REOPENED"
    ? (input.resolvedAt ? new Date(input.resolvedAt).getTime() : Math.min(nowMs, firstDueMs))
    : null;

  const resCompletedMs = isClosedOrResolved
    ? new Date(input.resolvedAt || input.createdAt).getTime()
    : null;

  const firstResponse = evaluateSingleClock({
    kind: "FIRST_RESPONSE",
    label: "Phản hồi đầu tiên",
    createdAtMs,
    dueAtMs: firstDueMs,
    nowMs,
    isPaused,
    completedAtMs: firstCompletedMs,
  });

  const resolution = evaluateSingleClock({
    kind: "RESOLUTION",
    label: "Xử lý hoàn tất",
    createdAtMs,
    dueAtMs: resDueMs,
    nowMs,
    isPaused,
    completedAtMs: resCompletedMs,
  });

  const priorityRank: Record<PortalSlaClockStatus, number> = {
    BREACHED: 4,
    PAUSED: 3,
    WARNING: 2,
    ON_TRACK: 1,
  };
  const overallStatus =
    priorityRank[resolution.status] >= priorityRank[firstResponse.status]
      ? resolution.status
      : firstResponse.status;

  return { firstResponse, resolution, overallStatus };
}

export {
  evaluatePortalCsatUiState,
  validateCsatSubmission,
  isSafePortalAssetUrl,
  type PortalCsatUiState,
} from "./portal-csat-logic";
