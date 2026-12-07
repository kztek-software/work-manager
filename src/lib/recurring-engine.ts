/**
 * Động cơ tính lịch lặp lại định kỳ `RecurringRule` theo múi giờ Việt Nam `UTC+7` (`Asia/Ho_Chi_Minh`),
 * hỗ trợ tự động nhảy qua cuối tuần và danh sách ngày nghỉ lễ Việt Nam (EC-04).
 */

export const DEFAULT_VN_HOLIDAYS_MM_DD = [
  "01-01", // Tết Dương lịch
  "04-30", // Ngày Giải phóng miền Nam
  "05-01", // Ngày Quốc tế Lao động
  "09-02", // Ngày Quốc khánh
];

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export function formatDateInVnTimezone(date: Date): {
  year: number;
  month: number;
  day: number;
  dayOfWeek: number; // 0 = CN, 1 = T2 ... 6 = T7
  isoDate: string; // YYYY-MM-DD
  mmDd: string; // MM-DD
} {
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  const year = vn.getUTCFullYear();
  const month = vn.getUTCMonth() + 1;
  const day = vn.getUTCDate();
  const dayOfWeek = vn.getUTCDay();
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return {
    year,
    month,
    day,
    dayOfWeek,
    isoDate: `${year}-${mm}-${dd}`,
    mmDd: `${mm}-${dd}`,
  };
}

export function isVnHolidayOrWeekend(
  date: Date,
  holidays: string[] = DEFAULT_VN_HOLIDAYS_MM_DD,
  workDays: number[] = [1, 2, 3, 4, 5]
): boolean {
  const vn = formatDateInVnTimezone(date);
  if (!workDays.includes(vn.dayOfWeek)) {
    return true;
  }
  return holidays.includes(vn.isoDate) || holidays.includes(vn.mmDd);
}

export interface ComputeNextRunOptions {
  cronExpr: string;
  fromDate: Date;
  skipVnHolidays?: boolean;
  holidays?: string[];
  workDays?: number[];
}

/**
 * Tính thời điểm `nextRunAt` kế tiếp (làm tròn về 08:30 giờ Việt Nam `UTC+7` nếu là DAILY/WEEKLY/MONTHLY).
 */
export function computeNextRecurringRunAt(options: ComputeNextRunOptions): Date {
  const expr = options.cronExpr.trim().toUpperCase();
  const vnFrom = formatDateInVnTimezone(options.fromDate);
  // Tạo mốc 08:30 giờ VN (tức 01:30 UTC) của ngày hiện tại theo UTC+7
  let candidate = new Date(Date.UTC(vnFrom.year, vnFrom.month - 1, vnFrom.day, 1, 30, 0, 0));

  if (expr === "DAILY") {
    candidate = new Date(candidate.getTime() + 24 * 60 * 60 * 1000);
  } else if (expr === "WEEKLY") {
    candidate = new Date(candidate.getTime() + 7 * 24 * 60 * 60 * 1000);
  } else if (expr === "MONTHLY") {
    candidate = new Date(Date.UTC(vnFrom.year, vnFrom.month, vnFrom.day, 1, 30, 0, 0));
  } else {
    // Biểu thức cron 5 trường hoặc tùy chỉnh (mặc định +1 ngày nếu chưa parse phức tạp)
    const parts = expr.split(/\s+/);
    if (parts.length === 5 && /^\d+$/.test(parts[0]) && /^\d+$/.test(parts[1])) {
      const minute = Math.min(59, Math.max(0, Number(parts[0])));
      const hourVn = Math.min(23, Math.max(0, Number(parts[1])));
      candidate = new Date(
        Date.UTC(vnFrom.year, vnFrom.month - 1, vnFrom.day, hourVn, minute, 0, 0) - VN_OFFSET_MS
      );
      if (candidate.getTime() <= options.fromDate.getTime()) {
        candidate = new Date(candidate.getTime() + 24 * 60 * 60 * 1000);
      }
    } else {
      candidate = new Date(candidate.getTime() + 24 * 60 * 60 * 1000);
    }
  }

  if (options.skipVnHolidays !== false) {
    const holidays = options.holidays ?? DEFAULT_VN_HOLIDAYS_MM_DD;
    const workDays = options.workDays ?? [1, 2, 3, 4, 5];
    let guard = 0;
    while (isVnHolidayOrWeekend(candidate, holidays, workDays) && guard < 31) {
      candidate = new Date(candidate.getTime() + 24 * 60 * 60 * 1000);
      guard += 1;
    }
  }

  return candidate;
}
