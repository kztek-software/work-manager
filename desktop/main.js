/**
 * main.js
 * Main Process — KZTEK Work Management Native Desktop Application
 * Kiến trúc Standalone Window, Process Sandbox & System Tray Single-Instance
 */

const { app, BrowserWindow, ipcMain, Notification, globalShortcut, shell } = require("electron");
const path = require("path");
const TrayManager = require("./tray-manager");
const {
  ALLOWED_EXTERNAL_PROTOCOLS,
  safeOpenExternalWith,
  isAllowedNavigationOrigin,
  sanitizeInternalRoute,
  buildHardenedWebPreferences,
} = require("./security-policy");

const SERVER_URL = (process.env.KZTEK_SERVER_URL || "http://localhost:3000").replace(/\/+$/, "");
let mainWindow = null;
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

    // Phím tắt toàn cục đánh thức nhanh cửa sổ từ System Tray (Rule R14.2)
    if (globalShortcut && typeof globalShortcut.register === "function") {
      globalShortcut.register("CommandOrControl+Shift+K", () => {
        wakeUpMainWindow();
      });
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
  if (app.setBadgeCount && Number.isFinite(numericCount) && numericCount >= 0) {
    app.setBadgeCount(Math.min(999, Math.floor(numericCount)));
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

module.exports = {
  ALLOWED_EXTERNAL_PROTOCOLS,
  safeOpenExternal,
  wakeUpMainWindow,
  createMainWindow,
};
