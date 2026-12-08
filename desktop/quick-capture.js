/**
 * quick-capture.js
 * Pure SRP helpers for Global Quick-Capture Spotlight (680x180px, < 100ms toggle)
 * and Smart Token Parser (#DựÁn @NgườiLàm !ƯuTiên ^HạnChót).
 */

const { buildHardenedWebPreferences } = require("./security-policy");

const QUICK_CAPTURE_WIDTH = 680;
const QUICK_CAPTURE_HEIGHT = 180;
const DEFAULT_QUICK_CAPTURE_SHORTCUT = "CommandOrControl+Alt+Space";

const PRIORITY_TOKEN_MAP = Object.freeze({
  urgent: "URGENT",
  khan: "URGENT",
  "khẩn": "URGENT",
  p0: "URGENT",
  high: "HIGH",
  cao: "HIGH",
  p1: "HIGH",
  medium: "MEDIUM",
  trung: "MEDIUM",
  normal: "MEDIUM",
  p2: "MEDIUM",
  low: "LOW",
  thap: "LOW",
  "thấp": "LOW",
  p3: "LOW",
});

function formatIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDueDateToken(rawToken, now = new Date()) {
  const normalized = String(rawToken || "").trim().toLowerCase();
  if (!normalized) return null;

  const base = new Date(now.getTime());
  if (normalized === "today" || normalized === "homnay" || normalized === "hômnay") {
    return formatIsoDate(base);
  }
  if (normalized === "tomorrow" || normalized === "ngaymai" || normalized === "ngàymai") {
    base.setDate(base.getDate() + 1);
    return formatIsoDate(base);
  }
  if (normalized === "nextweek" || normalized === "tuansau" || normalized === "tuầnsau") {
    base.setDate(base.getDate() + 7);
    return formatIsoDate(base);
  }

  // ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    const parsed = new Date(`${normalized}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) return normalized;
  }

  // VN DD/MM/YYYY
  const vnMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(normalized);
  if (vnMatch) {
    const day = Number(vnMatch[1]);
    const month = Number(vnMatch[2]);
    const year = Number(vnMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  return null;
}

/**
 * Phân tích cú pháp Smart Tokens trong Quick-Capture:
 *   #DựÁn       → projectToken
 *   @NgườiLàm   → assigneeToken
 *   !ƯuTiên     → priority (URGENT | HIGH | MEDIUM | LOW)
 *   ^HạnChót    → dueDate (YYYY-MM-DD)
 *
 * @param {string} rawInput
 * @param {Date} [now]
 */
function parseSmartTokens(rawInput, now = new Date()) {
  const text = typeof rawInput === "string" ? rawInput.trim() : "";
  if (!text) {
    return {
      title: "",
      projectToken: null,
      assigneeToken: null,
      priority: null,
      dueDate: null,
      rawTokens: [],
    };
  }

  let projectToken = null;
  let assigneeToken = null;
  let priority = null;
  let dueDate = null;
  const rawTokens = [];

  // Hỗ trợ tiếng Việt có dấu Unicode (\p{L}\p{N})
  const tokenRegex = /(?:^|\s)([#@!^])([\p{L}\p{N}._\/-]+)/gu;
  const stripped = text.replace(tokenRegex, (fullMatch, sigil, value) => {
    if (sigil === "#" && !projectToken) {
      projectToken = value;
      rawTokens.push(`#${value}`);
      return " ";
    }
    if (sigil === "@" && !assigneeToken) {
      assigneeToken = value;
      rawTokens.push(`@${value}`);
      return " ";
    }
    if (sigil === "!" && !priority) {
      const mapped = PRIORITY_TOKEN_MAP[value.toLowerCase()];
      if (mapped) {
        priority = mapped;
        rawTokens.push(`!${value}`);
        return " ";
      }
      return fullMatch;
    }
    if (sigil === "^" && !dueDate) {
      const iso = parseDueDateToken(value, now);
      if (iso) {
        dueDate = iso;
        rawTokens.push(`^${value}`);
        return " ";
      }
      return fullMatch;
    }
    return fullMatch;
  });

  const cleanTitle = stripped.replace(/\s+/g, " ").trim();

  return {
    title: cleanTitle,
    projectToken,
    assigneeToken,
    priority,
    dueDate,
    rawTokens,
  };
}

/**
 * Xây dựng cấu hình BrowserWindow cho cửa sổ Spotlight Quick-Capture (680x180px).
 * Khóa cứng sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true.
 *
 * @param {string} preloadPath
 * @param {{ x: number, y: number, width: number, height: number }} [workArea]
 */
function buildQuickCaptureWindowOptions(
  preloadPath,
  workArea = { x: 0, y: 0, width: 1920, height: 1040 }
) {
  const x = Math.round(workArea.x + Math.max(0, (workArea.width - QUICK_CAPTURE_WIDTH) / 2));
  const y = Math.round(workArea.y + Math.max(40, workArea.height * 0.2));

  return {
    width: QUICK_CAPTURE_WIDTH,
    height: QUICK_CAPTURE_HEIGHT,
    x,
    y,
    frame: false,
    transparent: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: true,
    show: false,
    title: "KZTEK Quick-Capture",
    webPreferences: buildHardenedWebPreferences(preloadPath),
  };
}

module.exports = {
  QUICK_CAPTURE_WIDTH,
  QUICK_CAPTURE_HEIGHT,
  DEFAULT_QUICK_CAPTURE_SHORTCUT,
  PRIORITY_TOKEN_MAP,
  parseDueDateToken,
  parseSmartTokens,
  buildQuickCaptureWindowOptions,
};
