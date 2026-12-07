/**
 * preload.js
 * Context Bridge cô lập an toàn (sandbox: true, contextIsolation: true, nodeIntegration: false)
 * Chỉ phơi bày tập hàm tối thiểu đã kiểm tra kiểu sang window.kztekDesktop — tuyệt đối không lộ ipcRenderer thô.
 */

const { contextBridge, ipcRenderer } = require("electron");

const ALLOWED_PLATFORMS = new Set(["win32", "darwin", "linux"]);
const SAFE_PLATFORM = ALLOWED_PLATFORMS.has(process.platform) ? process.platform : "unknown";

function isValidRelativeRoute(route) {
  if (typeof route !== "string") return false;
  const trimmed = route.trim();
  if (!trimmed) return false;
  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return !normalized.startsWith("//") && !normalized.includes("\\") && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
}

contextBridge.exposeInMainWorld("kztekDesktop", Object.freeze({
  isDesktopApp: true,
  platform: SAFE_PLATFORM,
  version: "1.1.0",

  // Window Controls
  minimize: () => ipcRenderer.send("window-minimize"),
  maximize: () => ipcRenderer.send("window-maximize"),
  close: () => ipcRenderer.send("window-close"),

  // Native Notifications (không cho renderer truyền đường dẫn icon tùy ý trên đĩa cục bộ)
  sendNotification: (title, body) => {
    if (typeof title !== "string" && typeof body !== "string") return;
    ipcRenderer.send("native-notification", {
      title: typeof title === "string" ? title.slice(0, 120) : "KZTEK Work",
      body: typeof body === "string" ? body.slice(0, 500) : "",
    });
  },

  // Badge Counter
  setBadgeCount: (count) => {
    const parsed = Number(count);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    ipcRenderer.send("set-badge-count", Math.min(999, Math.floor(parsed)));
  },

  // Navigate to internal relative route inside app
  navigate: (route) => {
    if (!isValidRelativeRoute(route)) return;
    ipcRenderer.send("navigate-route", route.trim());
  },

  // Open safe external link (https / http / mailto) via Main Process whitelist
  openExternal: (url) => {
    if (typeof url !== "string" || !url.trim()) return;
    ipcRenderer.send("open-external-safe", url.trim());
  },

  // Floating Mini-Timer Pill (190x36px, No Focus Steal, 2-way IPC sync)
  syncTimerPill: (state) => {
    if (!state || typeof state !== "object") return;
    ipcRenderer.send("timer-pill-sync", {
      running: Boolean(state.running),
      taskId: typeof state.taskId === "string" ? state.taskId.slice(0, 80) : null,
      taskCode: typeof state.taskCode === "string" ? state.taskCode.slice(0, 32) : "KZTEK",
      elapsedSec: Number.isFinite(Number(state.elapsedSec)) ? Math.max(0, Math.floor(Number(state.elapsedSec))) : 0,
      visible: state.visible !== false,
    });
  },
  hideTimerPill: () => ipcRenderer.send("timer-pill-hide"),
  sendTimerPillAction: (action) => {
    if (action !== "start" && action !== "stop") return;
    ipcRenderer.send("timer-pill-action", action);
  },
  onTimerPillState: (callback) => {
    if (typeof callback !== "function" || typeof ipcRenderer.on !== "function") return () => {};
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on("timer-pill-state", handler);
    return () => {
      if (typeof ipcRenderer.removeListener === "function") {
        ipcRenderer.removeListener("timer-pill-state", handler);
      }
    };
  },
  onTimerPillAction: (callback) => {
    if (typeof callback !== "function" || typeof ipcRenderer.on !== "function") return () => {};
    const handler = (_event, action) => callback(action);
    ipcRenderer.on("timer-pill-action-from-pill", handler);
    return () => {
      if (typeof ipcRenderer.removeListener === "function") {
        ipcRenderer.removeListener("timer-pill-action-from-pill", handler);
      }
    };
  },
}));
