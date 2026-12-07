export interface WorkShift {
  start: string; // "HH:mm"
  end: string;   // "HH:mm"
}

export interface SlaTargetMinutes {
  firstResponseMin: number;
  resolutionMin: number;
}

export interface WorkingCalendarConfig {
  id?: string;
  name?: string;
  timezone: string;
  /** 0 = CN, 1 = Thứ 2 ... 6 = Thứ 7 */
  workDays: number[];
  shifts: WorkShift[];
  /** Danh sách ngày nghỉ lễ chuẩn ISO "YYYY-MM-DD" theo giờ địa phương (UTC+7) */
  holidays: string[];
  slaTargets: Record<string, SlaTargetMinutes>;
}

export interface SlaDeadlinesResult {
  slaFirstResponseDueAt: Date;
  slaResolutionDueAt: Date;
  targetFirstResponseMin: number;
  targetResolutionMin: number;
}

export type SlaHealthState = "ON_TRACK" | "WARNING_75" | "BREACHED_100" | "PAUSED" | "MET";

export interface SlaEvaluationInput {
  createdAt: Date;
  status: string;
  priority: string;
  slaFirstResponseDueAt?: Date | null;
  slaResolutionDueAt?: Date | null;
  slaFirstRespondedAt?: Date | null;
  slaPausedAt?: Date | null;
  slaAccumulatedPauseSec?: number | null;
  resolvedAt?: Date | null;
}

export interface SlaEvaluationResult {
  state: SlaHealthState;
  isPaused: boolean;
  elapsedWorkingSec: number;
  remainingWorkingSec: number;
  totalTargetSec: number;
  percentUsed: number;
  shouldTriggerWarning75: boolean;
  shouldTriggerBreach100: boolean;
}

/** Offset cố định Việt Nam UTC+7 (420 phút, không áp dụng DST) */
const VN_UTC_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Ngày nghỉ lễ chuẩn Việt Nam (2025–2027):
 * Tết Dương lịch (1/1), Tết Nguyên Đán, Giỗ Tổ Hùng Vương (10/3 AL),
 * Giải phóng miền Nam (30/4), Quốc tế Lao động (1/5), Quốc khánh (2/9).
 */
export const DEFAULT_VN_HOLIDAYS: readonly string[] = [
  // 2025
  "2025-01-01",
  "2025-01-27", "2025-01-28", "2025-01-29", "2025-01-30", "2025-01-31",
  "2025-04-07",
  "2025-04-30", "2025-05-01",
  "2025-09-01", "2025-09-02",
  // 2026
  "2026-01-01",
  "2026-02-16", "2026-02-17", "2026-02-18", "2026-02-19", "2026-02-20",
  "2026-04-26", "2026-04-27",
  "2026-04-30", "2026-05-01",
  "2026-09-02", "2026-09-03",
  // 2027
  "2027-01-01",
  "2027-02-05", "2027-02-06", "2027-02-07", "2027-02-08", "2027-02-09",
  "2027-04-16",
  "2027-04-30", "2027-05-01",
  "2027-09-02", "2027-09-03",
];

export const DEFAULT_SLA_TARGETS: Record<string, SlaTargetMinutes> = {
  URGENT: { firstResponseMin: 120, resolutionMin: 480 },
  HIGH: { firstResponseMin: 240, resolutionMin: 1440 },
  MEDIUM: { firstResponseMin: 480, resolutionMin: 2880 },
  LOW: { firstResponseMin: 1440, resolutionMin: 4320 },
};

export const DEFAULT_WORKING_CALENDAR: WorkingCalendarConfig = {
  name: "Lịch hành chính Việt Nam (UTC+7)",
  timezone: "Asia/Ho_Chi_Minh",
  workDays: [1, 2, 3, 4, 5],
  shifts: [
    { start: "08:00", end: "12:00" },
    { start: "13:30", end: "17:30" },
  ],
  holidays: [...DEFAULT_VN_HOLIDAYS],
  slaTargets: { ...DEFAULT_SLA_TARGETS },
};

function getOffsetMs(timezone: string): number {
  const tz = (timezone || "Asia/Ho_Chi_Minh").trim();
  if (tz === "UTC" || tz === "Etc/UTC") return 0;
  return VN_UTC_OFFSET_MS;
}

function parseShiftToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number.parseInt(hStr ?? "0", 10);
  const m = Number.parseInt(mStr ?? "0", 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return Math.max(0, Math.min(24 * 60, h * 60 + m));
}

function getLocalDateParts(utcMs: number, offsetMs: number): {
  year: number;
  month: number;
  day: number;
  dayOfWeek: number;
  isoDate: string;
  dayStartUtcMs: number;
} {
  const shifted = new Date(utcMs + offsetMs);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const dayOfWeek = shifted.getUTCDay();
  const isoDate = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const dayStartLocalAsUtc = Date.UTC(year, month - 1, day, 0, 0, 0, 0);
  const dayStartUtcMs = dayStartLocalAsUtc - offsetMs;
  return { year, month, day, dayOfWeek, isoDate, dayStartUtcMs };
}

function getNormalizedShifts(shifts: WorkShift[]): Array<{ startMin: number; endMin: number }> {
  const parsed = (shifts.length > 0 ? shifts : DEFAULT_WORKING_CALENDAR.shifts)
    .map((s) => ({
      startMin: parseShiftToMinutes(s.start),
      endMin: parseShiftToMinutes(s.end),
    }))
    .filter((s) => s.endMin > s.startMin)
    .sort((a, b) => a.startMin - b.startMin);

  return parsed.length > 0
    ? parsed
    : [
        { startMin: 8 * 60, endMin: 12 * 60 },
        { startMin: 13 * 60 + 30, endMin: 17 * 60 + 30 },
      ];
}

export function normalizeWorkingCalendarConfig(raw?: {
  id?: string;
  name?: string;
  timezone?: string | null;
  workDaysJson?: unknown;
  shiftsJson?: unknown;
  holidaysJson?: unknown;
  slaTargetsJson?: unknown;
} | null): WorkingCalendarConfig {
  if (!raw) return DEFAULT_WORKING_CALENDAR;

  const workDays = Array.isArray(raw.workDaysJson)
    ? raw.workDaysJson.filter((d): d is number => typeof d === "number" && d >= 0 && d <= 6)
    : DEFAULT_WORKING_CALENDAR.workDays;

  const shifts = Array.isArray(raw.shiftsJson)
    ? raw.shiftsJson.filter(
        (s): s is WorkShift =>
          Boolean(s) &&
          typeof s === "object" &&
          typeof (s as WorkShift).start === "string" &&
          typeof (s as WorkShift).end === "string"
      )
    : DEFAULT_WORKING_CALENDAR.shifts;

  const holidays = Array.isArray(raw.holidaysJson)
    ? raw.holidaysJson.filter((h): h is string => typeof h === "string" && /^\d{4}-\d{2}-\d{2}$/.test(h))
    : DEFAULT_WORKING_CALENDAR.holidays;

  const slaTargets: Record<string, SlaTargetMinutes> = { ...DEFAULT_SLA_TARGETS };
  if (raw.slaTargetsJson && typeof raw.slaTargetsJson === "object" && !Array.isArray(raw.slaTargetsJson)) {
    for (const [k, v] of Object.entries(raw.slaTargetsJson as Record<string, unknown>)) {
      if (
        v &&
        typeof v === "object" &&
        typeof (v as SlaTargetMinutes).firstResponseMin === "number" &&
        typeof (v as SlaTargetMinutes).resolutionMin === "number"
      ) {
        slaTargets[k.toUpperCase()] = {
          firstResponseMin: Math.max(1, Math.round((v as SlaTargetMinutes).firstResponseMin)),
          resolutionMin: Math.max(1, Math.round((v as SlaTargetMinutes).resolutionMin)),
        };
      }
    }
  }

  return {
    id: raw.id,
    name: raw.name,
    timezone: raw.timezone || "Asia/Ho_Chi_Minh",
    workDays: workDays.length > 0 ? workDays : DEFAULT_WORKING_CALENDAR.workDays,
    shifts: shifts.length > 0 ? shifts : DEFAULT_WORKING_CALENDAR.shifts,
    holidays,
    slaTargets,
  };
}

/**
 * Cộng số phút làm việc thực tế theo WorkingCalendar (UTC+7 + loại trừ cuối tuần & ngày nghỉ lễ VN).
 * Đảm bảo EC-04: phiếu gửi lúc 17:25 Thứ Bảy trước kỳ nghỉ lễ được tính hạn bắt đầu từ 08:00 sáng ngày đi làm lại.
 */
export function addWorkingMinutes(
  startAt: Date,
  workingMinutes: number,
  calendar: WorkingCalendarConfig = DEFAULT_WORKING_CALENDAR
): Date {
  if (!Number.isFinite(workingMinutes) || workingMinutes <= 0) {
    return new Date(startAt.getTime());
  }

  const offsetMs = getOffsetMs(calendar.timezone);
  const workDaySet = new Set(calendar.workDays.length > 0 ? calendar.workDays : [1, 2, 3, 4, 5]);
  const holidaySet = new Set(calendar.holidays);
  const shifts = getNormalizedShifts(calendar.shifts);

  let remainingMs = Math.round(workingMinutes * 60 * 1000);
  let cursorUtcMs = startAt.getTime();
  // Bảo vệ vòng lặp tối đa 1.500 ngày (~4 năm) tránh treo nếu cấu hình trống
  for (let guard = 0; guard < 1500 && remainingMs > 0; guard += 1) {
    const parts = getLocalDateParts(cursorUtcMs, offsetMs);
    const isWorkingDay = workDaySet.has(parts.dayOfWeek) && !holidaySet.has(parts.isoDate);

    if (!isWorkingDay) {
      cursorUtcMs = parts.dayStartUtcMs + DAY_MS;
      continue;
    }

    let consumedToday = false;
    for (const shift of shifts) {
      const shiftStartUtc = parts.dayStartUtcMs + shift.startMin * 60 * 1000;
      const shiftEndUtc = parts.dayStartUtcMs + shift.endMin * 60 * 1000;

      if (cursorUtcMs >= shiftEndUtc) {
        continue;
      }

      const effectiveStart = Math.max(cursorUtcMs, shiftStartUtc);
      const availableMs = shiftEndUtc - effectiveStart;
      if (availableMs <= 0) continue;

      if (remainingMs <= availableMs) {
        return new Date(effectiveStart + remainingMs);
      }

      remainingMs -= availableMs;
      cursorUtcMs = shiftEndUtc;
      consumedToday = true;
    }

    if (!consumedToday || remainingMs > 0) {
      cursorUtcMs = parts.dayStartUtcMs + DAY_MS;
    }
  }

  return new Date(cursorUtcMs);
}

/**
 * Tính chính xác số giây làm việc thực tế giữa `startAt` và `endAt` (bỏ qua ngoài giờ, cuối tuần, ngày lễ VN).
 */
export function calculateWorkingSecondsBetween(
  startAt: Date,
  endAt: Date,
  calendar: WorkingCalendarConfig = DEFAULT_WORKING_CALENDAR
): number {
  const startMs = startAt.getTime();
  const endMs = endAt.getTime();
  if (endMs <= startMs) return 0;

  const offsetMs = getOffsetMs(calendar.timezone);
  const workDaySet = new Set(calendar.workDays.length > 0 ? calendar.workDays : [1, 2, 3, 4, 5]);
  const holidaySet = new Set(calendar.holidays);
  const shifts = getNormalizedShifts(calendar.shifts);

  let totalMs = 0;
  let cursorUtcMs = startMs;

  for (let guard = 0; guard < 1500 && cursorUtcMs < endMs; guard += 1) {
    const parts = getLocalDateParts(cursorUtcMs, offsetMs);
    const nextDayStartUtc = parts.dayStartUtcMs + DAY_MS;
    const isWorkingDay = workDaySet.has(parts.dayOfWeek) && !holidaySet.has(parts.isoDate);

    if (isWorkingDay) {
      for (const shift of shifts) {
        const shiftStartUtc = parts.dayStartUtcMs + shift.startMin * 60 * 1000;
        const shiftEndUtc = parts.dayStartUtcMs + shift.endMin * 60 * 1000;

        const overlapStart = Math.max(cursorUtcMs, shiftStartUtc);
        const overlapEnd = Math.min(endMs, shiftEndUtc);
        if (overlapEnd > overlapStart) {
          totalMs += overlapEnd - overlapStart;
        }
      }
    }

    cursorUtcMs = nextDayStartUtc;
  }

  return Math.floor(totalMs / 1000);
}

/**
 * Tính thời hạn phản hồi đầu tiên và thời hạn xử lý dứt điểm cho Ticket mới tạo.
 */
export function computeTicketSlaDeadlines(
  createdAt: Date,
  priority: string,
  calendar: WorkingCalendarConfig = DEFAULT_WORKING_CALENDAR
): SlaDeadlinesResult {
  const normalizedPriority = (priority || "MEDIUM").toUpperCase();
  const target =
    calendar.slaTargets[normalizedPriority] ??
    DEFAULT_SLA_TARGETS[normalizedPriority] ??
    DEFAULT_SLA_TARGETS.MEDIUM;

  return {
    slaFirstResponseDueAt: addWorkingMinutes(createdAt, target.firstResponseMin, calendar),
    slaResolutionDueAt: addWorkingMinutes(createdAt, target.resolutionMin, calendar),
    targetFirstResponseMin: target.firstResponseMin,
    targetResolutionMin: target.resolutionMin,
  };
}

/**
 * Tạm dừng đồng hồ SLA khi phiếu chuyển sang chờ khách phản hồi (WAITING_CUSTOMER — BR-09).
 */
export function computeSlaPauseUpdate(
  currentPausedAt: Date | null | undefined,
  now = new Date()
): { slaPausedAt: Date } {
  return {
    slaPausedAt: currentPausedAt ?? now,
  };
}

/**
 * Khôi phục đồng hồ SLA sau khi khách hàng phản hồi: cộng dồn số giây làm việc bị tạm dừng
 * vào `slaAccumulatedPauseSec` và đẩy lùi `slaResolutionDueAt` tương ứng (BR-09).
 */
export function computeSlaResumeUpdate(params: {
  slaPausedAt: Date | null | undefined;
  slaAccumulatedPauseSec?: number | null;
  slaResolutionDueAt?: Date | null;
  calendar?: WorkingCalendarConfig;
  now?: Date;
}): {
  slaPausedAt: null;
  addedPauseWorkingSec: number;
  slaAccumulatedPauseSec: number;
  slaResolutionDueAt: Date | null;
} {
  const now = params.now ?? new Date();
  const calendar = params.calendar ?? DEFAULT_WORKING_CALENDAR;
  const prevAccumulated = Math.max(0, params.slaAccumulatedPauseSec ?? 0);

  if (!params.slaPausedAt) {
    return {
      slaPausedAt: null,
      addedPauseWorkingSec: 0,
      slaAccumulatedPauseSec: prevAccumulated,
      slaResolutionDueAt: params.slaResolutionDueAt ?? null,
    };
  }

  const addedPauseWorkingSec = calculateWorkingSecondsBetween(params.slaPausedAt, now, calendar);
  const nextAccumulated = prevAccumulated + addedPauseWorkingSec;
  const nextResolutionDueAt = params.slaResolutionDueAt
    ? addWorkingMinutes(params.slaResolutionDueAt, addedPauseWorkingSec / 60, calendar)
    : null;

  return {
    slaPausedAt: null,
    addedPauseWorkingSec,
    slaAccumulatedPauseSec: nextAccumulated,
    slaResolutionDueAt: nextResolutionDueAt,
  };
}

/**
 * Đánh giá trạng thái sức khỏe SLA thời gian thực + ngưỡng leo thang 75% / 100% (US-004).
 */
export function evaluateSlaStatus(
  ticket: SlaEvaluationInput,
  calendar: WorkingCalendarConfig = DEFAULT_WORKING_CALENDAR,
  now = new Date()
): SlaEvaluationResult {
  const normalizedPriority = (ticket.priority || "MEDIUM").toUpperCase();
  const target =
    calendar.slaTargets[normalizedPriority] ??
    DEFAULT_SLA_TARGETS[normalizedPriority] ??
    DEFAULT_SLA_TARGETS.MEDIUM;
  const totalTargetSec = Math.max(60, target.resolutionMin * 60);

  const normalizedStatus = (ticket.status || "OPEN").toUpperCase();
  const isClosedOrResolved =
    normalizedStatus === "RESOLVED" ||
    normalizedStatus === "CLOSED" ||
    normalizedStatus === "REJECTED";

  const isPaused =
    !isClosedOrResolved &&
    (normalizedStatus === "WAITING_CUSTOMER" || Boolean(ticket.slaPausedAt));

  const effectiveEnd = isClosedOrResolved
    ? (ticket.resolvedAt ?? now)
    : isPaused && ticket.slaPausedAt
      ? ticket.slaPausedAt
      : now;

  const grossWorkingSec = calculateWorkingSecondsBetween(ticket.createdAt, effectiveEnd, calendar);
  const pausedSec = Math.max(0, ticket.slaAccumulatedPauseSec ?? 0);
  const elapsedWorkingSec = Math.max(0, grossWorkingSec - pausedSec);
  const remainingWorkingSec = Math.max(0, totalTargetSec - elapsedWorkingSec);
  const percentUsed = Math.round((elapsedWorkingSec / totalTargetSec) * 1000) / 10;

  if (isClosedOrResolved) {
    const met = elapsedWorkingSec <= totalTargetSec;
    return {
      state: met ? "MET" : "BREACHED_100",
      isPaused: false,
      elapsedWorkingSec,
      remainingWorkingSec,
      totalTargetSec,
      percentUsed,
      shouldTriggerWarning75: false,
      shouldTriggerBreach100: !met,
    };
  }

  if (isPaused) {
    return {
      state: "PAUSED",
      isPaused: true,
      elapsedWorkingSec,
      remainingWorkingSec,
      totalTargetSec,
      percentUsed,
      shouldTriggerWarning75: false,
      shouldTriggerBreach100: false,
    };
  }

  if (percentUsed >= 100) {
    return {
      state: "BREACHED_100",
      isPaused: false,
      elapsedWorkingSec,
      remainingWorkingSec: 0,
      totalTargetSec,
      percentUsed,
      shouldTriggerWarning75: true,
      shouldTriggerBreach100: true,
    };
  }

  if (percentUsed >= 75) {
    return {
      state: "WARNING_75",
      isPaused: false,
      elapsedWorkingSec,
      remainingWorkingSec,
      totalTargetSec,
      percentUsed,
      shouldTriggerWarning75: true,
      shouldTriggerBreach100: false,
    };
  }

  return {
    state: "ON_TRACK",
    isPaused: false,
    elapsedWorkingSec,
    remainingWorkingSec,
    totalTargetSec,
    percentUsed,
    shouldTriggerWarning75: false,
    shouldTriggerBreach100: false,
  };
}
