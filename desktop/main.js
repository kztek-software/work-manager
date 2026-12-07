/**
 * main.js
 * Main Process — KZTEK Work Management Native Desktop Application
 * Kiến trúc Standalone Window, Process Sandbox & System Tray Single-Instance
 */

const {
  app,
  BrowserWindow,
  ipcMain,
  Notification,
  globalShortcut,
  shell,
  nativeImage,
  screen,
  desktopCapturer,
} = require("electron");
const path = require("path");
const TrayManager = require("./tray-manager");
const {
  ALLOWED_EXTERNAL_PROTOCOLS,
  safeOpenExternalWith,
  isAllowedNavigationOrigin,
  sanitizeInternalRoute,
  buildHardenedWebPreferences,
} = require("./security-policy");
const {
  computeSnapToEdgePosition,
  buildTimerPillWindowOptions,
  generateOverlayBadgePngBuffer,
} = require("./timer-pill");
const {
  DEFAULT_QUICK_CAPTURE_SHORTCUT,
  parseSmartTokens,
  buildQuickCaptureWindowOptions,
} = require("./quick-capture");
const {
  DEFAULT_SCREEN_CLIPPER_SHORTCUT,
  isValidPngBuffer,
  isValidPngDataUrl,
  buildBugCaptureMetadata,
  buildScreenClipperWindowOptions,
} = require("./screen-clipper");

const SERVER_URL = (process.env.KZTEK_SERVER_URL || "http://localhost:3000").replace(/\/+$/, "");
const QUICK_CAPTURE_SHORTCUT =
  (process.env.KZTEK_SHORTCUT_QUICK_CAPTURE || DEFAULT_QUICK_CAPTURE_SHORTCUT).trim();
const SCREEN_CLIPPER_SHORTCUT =
  (process.env.KZTEK_SHORTCUT_SCREEN_CLIPPER || DEFAULT_SCREEN_CLIPPER_SHORTCUT).trim();

let mainWindow = null;
let timerPillWindow = null;
let quickCaptureWindow = null;
let screenClipperWindow = null;
let trayManager = null;

/**
 * Kiểm duyệt giao thức liên kết ngoài theo danh sách trắng (https:, http:, mailto:).
 * Chặn cứng file:, javascript:, vbscript:, ms-msdt:, cmd:, powershell:, smb:...
 *
 * @param {unknown} rawUrl
 * @returns {boolean}
 */
function safeOpenExternal(rawUrl) {
  return safeOpenExternalWith(rawUrl, (validatedUrl) => {
    void shell.openExternal(validatedUrl);
  });
}

function wakeUpMainWindow(win = mainWindow) {
  if (!win || win.isDestroyed()) return false;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
  return true;
}

// Single Instance Lock: Đảm bảo chỉ chạy duy nhất 1 instance và đánh thức cửa sổ hiện hữu khi mở lần 2
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    wakeUpMainWindow();
  });
}

function createMainWindow() {
  const iconPath = path.join(__dirname, "..", "public", "kztek-custom.png");
  const preloadPath = path.join(__dirname, "preload.js");

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: "KZTEK Work Management",
    icon: iconPath,
    backgroundColor: "#181236",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      ...buildHardenedWebPreferences(preloadPath),
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  mainWindow.loadURL(SERVER_URL);

  mainWindow.once("ready-to-show", () => {
    wakeUpMainWindow(mainWindow);
  });

  // Kiểm soát chặt cửa sổ popup mới: chỉ cho phép cùng origin, link ngoài hợp lệ chuyển sang trình duyệt mặc định
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedNavigationOrigin(url, SERVER_URL)) {
      return { action: "allow" };
    }
    safeOpenExternal(url);
    return { action: "deny" };
  });

  // Chặn điều hướng cửa sổ chính ra ngoài origin SERVER_URL
  mainWindow.webContents.on("will-navigate", (event, targetUrl) => {
    if (!isAllowedNavigationOrigin(targetUrl, SERVER_URL)) {
      event.preventDefault();
      safeOpenExternal(targetUrl);
    }
  });

  // Hành vi khi nhấn nút [X] đóng cửa sổ: Thu êm xuống System Tray thay vì tắt hẳn
  mainWindow.on("close", (event) => {
    if (!app.isQuiting) {
      event.preventDefault();
      mainWindow.hide();

      if (Notification.isSupported() && !mainWindow.hasShownTrayTip) {
        mainWindow.hasShownTrayTip = true;
        new Notification({
          title: "KZTEK Work đang chạy nền",
          body: "Ứng dụng đã được thu nhỏ xuống Khay hệ thống (Ctrl+Shift+K để mở nhanh).",
          icon: iconPath,
          silent: true,
        }).show();
      }
    }
    return false;
  });

  trayManager = new TrayManager(mainWindow, SERVER_URL);
  return mainWindow;
}

if (gotTheLock) {
  app.whenReady().then(() => {
    if (process.platform === "win32") {
      app.setAppUserModelId("net.kztek.workmanagement");
    }

    createMainWindow();

    // Phím tắt toàn cục đánh thức nhanh cửa sổ, Quick-Capture & Screen-Clipping Annotator (Rule R14.2)
    if (globalShortcut && typeof globalShortcut.register === "function") {
      globalShortcut.register("CommandOrControl+Shift+K", () => {
        wakeUpMainWindow();
      });
      if (QUICK_CAPTURE_SHORTCUT) {
        globalShortcut.register(QUICK_CAPTURE_SHORTCUT, () => {
          toggleQuickCaptureWindow();
        });
      }
      if (SCREEN_CLIPPER_SHORTCUT) {
        globalShortcut.register(SCREEN_CLIPPER_SHORTCUT, () => {
          void openScreenClipperWindow();
        });
      }
    }

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      } else {
        wakeUpMainWindow();
      }
    });
  });
}

app.on("will-quit", () => {
  if (globalShortcut && typeof globalShortcut.unregisterAll === "function") {
    globalShortcut.unregisterAll();
  }
  if (trayManager) {
    trayManager.destroy();
    trayManager = null;
  }
});

// Ngăn app thoát khi tất cả cửa sổ đóng (để giữ Tray chạy nền trên Windows/Linux)
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    // Tiếp tục chạy nền dưới Khay hệ thống cho tới khi chọn "Thoát hoàn toàn"
  }
});

// IPC Event Handlers (Đã kiểm duyệt đầu vào Zero-Trust)
ipcMain.on("window-minimize", () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize();
});

ipcMain.on("window-maximize", () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  }
});

ipcMain.on("window-close", () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
});

ipcMain.on("native-notification", (_event, payload = {}) => {
  if (Notification.isSupported() && payload && typeof payload === "object") {
    const title = typeof payload.title === "string" ? payload.title.slice(0, 120) : "KZTEK Work";
    const body = typeof payload.body === "string" ? payload.body.slice(0, 500) : "";
    const iconPath = path.join(__dirname, "..", "public", "kztek-custom.png");
    new Notification({
      title: title || "KZTEK Work",
      body,
      icon: iconPath,
    }).show();
  }
});

ipcMain.on("set-badge-count", (_event, count) => {
  const numericCount = Number(count);
  if (!Number.isFinite(numericCount) || numericCount < 0) return;
  const clamped = Math.min(999, Math.floor(numericCount));
  if (app.setBadgeCount) {
    app.setBadgeCount(clamped);
  }
  applyWindowsTaskbarOverlayBadge(clamped);
});

function applyWindowsTaskbarOverlayBadge(count) {
  if (!mainWindow || mainWindow.isDestroyed() || typeof mainWindow.setOverlayIcon !== "function") {
    return false;
  }
  if (count <= 0) {
    mainWindow.setOverlayIcon(null, "");
    return true;
  }
  const badge = generateOverlayBadgePngBuffer(count);
  if (!badge || !nativeImage || typeof nativeImage.createFromBuffer !== "function") {
    return false;
  }
  const icon = nativeImage.createFromBuffer(badge.buffer);
  mainWindow.setOverlayIcon(icon, badge.description);
  return true;
}

function ensureTimerPillWindow() {
  if (timerPillWindow && !timerPillWindow.isDestroyed()) {
    return timerPillWindow;
  }
  const preloadPath = path.join(__dirname, "preload.js");
  const primaryWorkArea =
    screen && typeof screen.getPrimaryDisplay === "function"
      ? screen.getPrimaryDisplay().workArea
      : { x: 0, y: 0, width: 1920, height: 1040 };
  const initialPos = computeSnapToEdgePosition(
    { x: primaryWorkArea.x + primaryWorkArea.width - 210, y: primaryWorkArea.y + 16 },
    primaryWorkArea
  );
  timerPillWindow = new BrowserWindow(buildTimerPillWindowOptions(preloadPath, initialPos));
  if (typeof timerPillWindow.loadFile === "function") {
    timerPillWindow.loadFile(path.join(__dirname, "floating-timer.html"));
  }
  if (typeof timerPillWindow.on === "function") {
    timerPillWindow.on("moved", () => {
      if (!timerPillWindow || timerPillWindow.isDestroyed() || typeof timerPillWindow.getBounds !== "function") return;
      const bounds = timerPillWindow.getBounds();
      const display =
        screen && typeof screen.getDisplayNearestPoint === "function"
          ? screen.getDisplayNearestPoint({ x: bounds.x, y: bounds.y })
          : { workArea: primaryWorkArea };
      const snapped = computeSnapToEdgePosition(bounds, display.workArea);
      if (snapped.x !== bounds.x || snapped.y !== bounds.y) {
        if (typeof timerPillWindow.setPosition === "function") {
          timerPillWindow.setPosition(snapped.x, snapped.y);
        }
      }
    });
    timerPillWindow.on("closed", () => {
      timerPillWindow = null;
    });
  }
  return timerPillWindow;
}

ipcMain.on("timer-pill-sync", (_event, state = {}) => {
  const pill = ensureTimerPillWindow();
  if (!pill || pill.isDestroyed()) return;
  if (state.visible === false) {
    if (typeof pill.hide === "function") pill.hide();
    return;
  }
  if (typeof pill.showInactive === "function") {
    pill.showInactive();
  } else if (typeof pill.show === "function") {
    pill.show();
  }
  if (pill.webContents && typeof pill.webContents.send === "function") {
    pill.webContents.send("timer-pill-state", state);
  }
});

ipcMain.on("timer-pill-hide", () => {
  if (timerPillWindow && !timerPillWindow.isDestroyed() && typeof timerPillWindow.hide === "function") {
    timerPillWindow.hide();
  }
});

ipcMain.on("timer-pill-action", (_event, action) => {
  if (action !== "start" && action !== "stop") return;
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents && typeof mainWindow.webContents.send === "function") {
    mainWindow.webContents.send("timer-pill-action-from-pill", action);
  }
});

ipcMain.on("navigate-route", (_event, route) => {
  const safeRoute = sanitizeInternalRoute(route);
  if (mainWindow && !mainWindow.isDestroyed() && safeRoute) {
    mainWindow.loadURL(`${SERVER_URL}${safeRoute}`);
  }
});

ipcMain.on("open-external-safe", (_event, rawUrl) => {
  safeOpenExternal(rawUrl);
});

// ============================================================================
// A3 Global Quick-Capture (Ctrl+Alt+Space, < 100ms, 680x180px, Smart Tokens)
// ============================================================================
function getPrimaryWorkArea() {
  if (screen && typeof screen.getPrimaryDisplay === "function") {
    return screen.getPrimaryDisplay().workArea;
  }
  return { x: 0, y: 0, width: 1920, height: 1040 };
}

function ensureQuickCaptureWindow() {
  if (quickCaptureWindow && !quickCaptureWindow.isDestroyed()) {
    return quickCaptureWindow;
  }
  const preloadPath = path.join(__dirname, "preload.js");
  quickCaptureWindow = new BrowserWindow(
    buildQuickCaptureWindowOptions(preloadPath, getPrimaryWorkArea())
  );
  if (typeof quickCaptureWindow.loadFile === "function") {
    quickCaptureWindow.loadFile(path.join(__dirname, "quick-capture.html"));
  }
  if (typeof quickCaptureWindow.on === "function") {
    quickCaptureWindow.on("blur", () => {
      hideQuickCaptureWindow();
    });
    quickCaptureWindow.on("closed", () => {
      quickCaptureWindow = null;
    });
  }
  return quickCaptureWindow;
}

function hideQuickCaptureWindow() {
  if (quickCaptureWindow && !quickCaptureWindow.isDestroyed()) {
    if (typeof quickCaptureWindow.hide === "function") {
      quickCaptureWindow.hide();
    }
    // Trên macOS trả tiêu điểm về ứng dụng đang mở trước đó; trên Windows hide() tự trả focus
    if (process.platform === "darwin" && typeof app.hide === "function") {
      app.hide();
    }
  }
}

function toggleQuickCaptureWindow() {
  const win = ensureQuickCaptureWindow();
  if (!win || win.isDestroyed()) return null;
  if (typeof win.isVisible === "function" && win.isVisible()) {
    hideQuickCaptureWindow();
    return win;
  }
  if (typeof win.show === "function") win.show();
  if (typeof win.focus === "function") win.focus();
  if (win.webContents && typeof win.webContents.send === "function") {
    win.webContents.send("quick-capture-open", { openedAt: Date.now() });
  }
  return win;
}

ipcMain.on("quick-capture-hide", () => {
  hideQuickCaptureWindow();
});

ipcMain.on("quick-capture-submit", (_event, rawText) => {
  const parsed = parseSmartTokens(typeof rawText === "string" ? rawText : "");
  hideQuickCaptureWindow();
  if (!parsed.title) return;
  if (
    mainWindow &&
    !mainWindow.isDestroyed() &&
    mainWindow.webContents &&
    typeof mainWindow.webContents.send === "function"
  ) {
    mainWindow.webContents.send("quick-capture-result", parsed);
  }
});

// ============================================================================
// A3 Screen-Clipping Annotator (Ctrl+Alt+B, PNG Magic Bytes + Blur, BUG <= 3s)
// ============================================================================
function ensureScreenClipperWindow() {
  if (screenClipperWindow && !screenClipperWindow.isDestroyed()) {
    return screenClipperWindow;
  }
  const preloadPath = path.join(__dirname, "preload.js");
  screenClipperWindow = new BrowserWindow(
    buildScreenClipperWindowOptions(preloadPath, getPrimaryWorkArea())
  );
  if (typeof screenClipperWindow.loadFile === "function") {
    screenClipperWindow.loadFile(path.join(__dirname, "screen-clipper.html"));
  }
  if (typeof screenClipperWindow.on === "function") {
    screenClipperWindow.on("closed", () => {
      screenClipperWindow = null;
    });
  }
  return screenClipperWindow;
}

function hideScreenClipperWindow() {
  if (screenClipperWindow && !screenClipperWindow.isDestroyed()) {
    if (typeof screenClipperWindow.hide === "function") {
      screenClipperWindow.hide();
    }
  }
}

async function openScreenClipperWindow() {
  const workArea = getPrimaryWorkArea();
  const win = ensureScreenClipperWindow();
  if (!win || win.isDestroyed()) return null;

  let imageDataUrl = null;
  if (desktopCapturer && typeof desktopCapturer.getSources === "function") {
    try {
      const sources = await desktopCapturer.getSources({
        types: ["screen"],
        thumbnailSize: { width: workArea.width, height: workArea.height },
      });
      const primary = sources && sources[0];
      if (primary && primary.thumbnail && typeof primary.thumbnail.toPNG === "function") {
        const pngBuf = primary.thumbnail.toPNG();
        if (isValidPngBuffer(pngBuf)) {
          imageDataUrl = `data:image/png;base64,${pngBuf.toString("base64")}`;
        }
      }
    } catch {
      imageDataUrl = null;
    }
  }

  if (typeof win.show === "function") win.show();
  if (typeof win.focus === "function") win.focus();
  if (win.webContents && typeof win.webContents.send === "function") {
    win.webContents.send("screen-clipper-source", {
      imageDataUrl,
      metadata: buildBugCaptureMetadata({
        width: workArea.width,
        height: workArea.height,
      }),
    });
  }
  return win;
}

ipcMain.on("screen-clipper-hide", () => {
  hideScreenClipperWindow();
});

ipcMain.on("screen-clipper-submit", (_event, payload = {}) => {
  hideScreenClipperWindow();
  if (!payload || typeof payload !== "object") return;
  if (!isValidPngDataUrl(payload.imageDataUrl)) return;

  const title =
    typeof payload.title === "string" && payload.title.trim()
      ? payload.title.trim().slice(0, 200)
      : "Báo lỗi chụp màn hình nhanh";

  if (
    mainWindow &&
    !mainWindow.isDestroyed() &&
    mainWindow.webContents &&
    typeof mainWindow.webContents.send === "function"
  ) {
    mainWindow.webContents.send("screen-clipper-bug-created", {
      title,
      type: "BUG",
      imageDataUrl: payload.imageDataUrl,
      metadata: payload.metadata && typeof payload.metadata === "object" ? payload.metadata : {},
    });
  }
});

module.exports = {
  ALLOWED_EXTERNAL_PROTOCOLS,
  QUICK_CAPTURE_SHORTCUT,
  SCREEN_CLIPPER_SHORTCUT,
  safeOpenExternal,
  wakeUpMainWindow,
  createMainWindow,
  ensureTimerPillWindow,
  ensureQuickCaptureWindow,
  toggleQuickCaptureWindow,
  hideQuickCaptureWindow,
  ensureScreenClipperWindow,
  openScreenClipperWindow,
  hideScreenClipperWindow,
  applyWindowsTaskbarOverlayBadge,
};
