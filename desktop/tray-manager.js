/**
 * tray-manager.js
 * Quản lý Icon Khay Hệ Thống (System Tray) Single-Instance kèm gợi ý phím tắt (Rule R14.2)
 */

const { Tray, Menu, app, nativeImage } = require("electron");
const path = require("path");

class TrayManager {
  constructor(mainWindow, serverUrl) {
    this.mainWindow = mainWindow;
    this.serverUrl = String(serverUrl || "http://localhost:3000").replace(/\/+$/, "");
    this.tray = null;
    this.initTray();
  }

  initTray() {
    const iconPath = path.join(__dirname, "..", "public", "kztek-custom.png");
    let icon = nativeImage.createFromPath(iconPath);
    if (icon.isEmpty()) {
      const fallbackPath = path.join(__dirname, "..", "Kztek_Logo.png");
      icon = nativeImage.createFromPath(fallbackPath);
    }
    icon = icon.resize({ width: 16, height: 16 });

    this.tray = new Tray(icon);
    this.tray.setToolTip("KZTEK Work Management — Nhấp đúp hoặc nhấn Ctrl+Shift+K để mở nhanh");

    // Nhấp đúp biểu tượng khay để khôi phục & focus cửa sổ ngay lập tức
    this.tray.on("double-click", () => {
      this.showMainWindow();
    });

    this.updateContextMenu();
  }

  updateContextMenu() {
    const loginSettings =
      typeof app.getLoginItemSettings === "function"
        ? app.getLoginItemSettings()
        : { openAtLogin: false };

    const contextMenu = Menu.buildFromTemplate([
      {
        label: "🏢 Mở KZTEK Work (Ctrl+Shift+K)",
        accelerator: "CommandOrControl+Shift+K",
        click: () => this.showMainWindow(),
      },
      {
        label: "🖥️ Không gian Đa nhiệm (/desktop) (Ctrl+1)",
        accelerator: "CommandOrControl+1",
        click: () => this.navigateInternal("/desktop"),
      },
      {
        label: "📋 Việc của tôi (/my-work) (Ctrl+2)",
        accelerator: "CommandOrControl+2",
        click: () => this.navigateInternal("/my-work"),
      },
      {
        label: "🎫 Cổng Báo Lỗi Khách Hàng (/portal) (Ctrl+3)",
        accelerator: "CommandOrControl+3",
        click: () => this.navigateInternal("/portal"),
      },
      { type: "separator" },
      {
        label: "🚀 Khởi động cùng Hệ điều hành",
        type: "checkbox",
        checked: Boolean(loginSettings.openAtLogin),
        click: (item) => {
          if (typeof app.setLoginItemSettings === "function") {
            app.setLoginItemSettings({
              openAtLogin: Boolean(item.checked),
              openAsHidden: true,
            });
          }
        },
      },
      {
        label: "ℹ️ Giới thiệu KZTEK Work (Wave 0 Hardened)",
        click: () => this.showMainWindow(),
      },
      { type: "separator" },
      {
        label: "❌ Thoát hoàn toàn (Ctrl+Q)",
        accelerator: "CommandOrControl+Q",
        click: () => {
          app.isQuiting = true;
          app.quit();
        },
      },
    ]);

    this.tray.setContextMenu(contextMenu);
  }

  navigateInternal(relativePath) {
    this.showMainWindow();
    if (this.mainWindow && !this.mainWindow.isDestroyed() && relativePath.startsWith("/")) {
      this.mainWindow.loadURL(`${this.serverUrl}${relativePath}`);
    }
  }

  showMainWindow() {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      if (this.mainWindow.isMinimized()) this.mainWindow.restore();
      this.mainWindow.show();
      this.mainWindow.focus();
    }
  }

  destroy() {
    if (this.tray) {
      this.tray.destroy();
      this.tray = null;
    }
  }
}

module.exports = TrayManager;
