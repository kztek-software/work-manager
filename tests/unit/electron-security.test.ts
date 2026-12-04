import Module from "node:module";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

const securityPolicyPath = path.resolve(__dirname, "../../desktop/security-policy.js");
const mainScriptPath = path.resolve(__dirname, "../../desktop/main.js");
const preloadScriptPath = path.resolve(__dirname, "../../desktop/preload.js");
const trayScriptPath = path.resolve(__dirname, "../../desktop/tray-manager.js");

// eslint-disable-next-line @typescript-eslint/no-require-imports
const securityPolicy = require(securityPolicyPath) as {
  ALLOWED_EXTERNAL_PROTOCOLS: Set<string>;
  safeOpenExternalWith: (
    rawUrl: unknown,
    openFn: (url: string) => void,
    warnFn?: (msg: string) => void
  ) => boolean;
  isAllowedNavigationOrigin: (targetUrl: unknown, serverUrl: string) => boolean;
  sanitizeInternalRoute: (rawRoute: unknown) => string | null;
  buildHardenedWebPreferences: (preloadPath: string) => {
    preload: string;
    contextIsolation: boolean;
    nodeIntegration: boolean;
    sandbox: boolean;
    webSecurity: boolean;
    allowRunningInsecureContent: boolean;
  };
};

interface MockElectronHarnessOptions {
  gotSingleInstanceLock?: boolean;
}

function loadElectronMainWithMock(options: MockElectronHarnessOptions = {}) {
  const gotLock = options.gotSingleInstanceLock ?? true;
  const appListeners = new Map<string, Array<(...args: unknown[]) => void>>();
  const ipcListeners = new Map<string, (...args: unknown[]) => void>();
  const windowListeners = new Map<string, Array<(...args: unknown[]) => void>>();
  const webContentsListeners = new Map<string, Array<(...args: unknown[]) => void>>();
  const trayListeners = new Map<string, Array<(...args: unknown[]) => void>>();

  let capturedBrowserWindowOptions: Record<string, unknown> | null = null;
  let capturedWindowOpenHandler: ((details: { url: string }) => { action: string }) | null = null;
  let capturedTrayMenuTemplate: Array<Record<string, unknown>> = [];

  const mockWindowInstance = {
    isDestroyed: vi.fn(() => false),
    isMinimized: vi.fn(() => true),
    isMaximized: vi.fn(() => false),
    restore: vi.fn(),
    show: vi.fn(),
    hide: vi.fn(),
    focus: vi.fn(),
    minimize: vi.fn(),
    maximize: vi.fn(),
    unmaximize: vi.fn(),
    close: vi.fn(),
    loadURL: vi.fn(),
    hasShownTrayTip: false,
    once: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
      windowListeners.set(event, [...(windowListeners.get(event) ?? []), cb]);
    }),
    on: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
      windowListeners.set(event, [...(windowListeners.get(event) ?? []), cb]);
    }),
    webContents: {
      setWindowOpenHandler: vi.fn((handler: (details: { url: string }) => { action: string }) => {
        capturedWindowOpenHandler = handler;
      }),
      on: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
        webContentsListeners.set(event, [...(webContentsListeners.get(event) ?? []), cb]);
      }),
    },
  };

  class MockBrowserWindow {
    static getAllWindows = vi.fn(() => [mockWindowInstance]);
    constructor(opts: Record<string, unknown>) {
      capturedBrowserWindowOptions = opts;
      Object.assign(this, mockWindowInstance);
    }
  }

  class MockTray {
    setToolTip = vi.fn();
    setContextMenu = vi.fn();
    destroy = vi.fn();
    on = vi.fn((event: string, cb: (...args: unknown[]) => void) => {
      trayListeners.set(event, [...(trayListeners.get(event) ?? []), cb]);
    });
  }

  class MockNotification {
    static isSupported = vi.fn(() => true);
    show = vi.fn();
  }

  const mockApp = {
    isQuiting: false,
    requestSingleInstanceLock: vi.fn(() => gotLock),
    quit: vi.fn(),
    whenReady: vi.fn(() => ({
      then: (cb: () => void) => {
        // Trigger ready synchronously in test harness when lock is acquired
        cb();
        return Promise.resolve();
      },
    })),
    setAppUserModelId: vi.fn(),
    setBadgeCount: vi.fn(),
    getLoginItemSettings: vi.fn(() => ({ openAtLogin: false })),
    setLoginItemSettings: vi.fn(),
    on: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
      appListeners.set(event, [...(appListeners.get(event) ?? []), cb]);
    }),
  };

  const mockShell = {
    openExternal: vi.fn(() => Promise.resolve()),
  };

  const mockIpcMain = {
    on: vi.fn((channel: string, cb: (...args: unknown[]) => void) => {
      ipcListeners.set(channel, cb);
    }),
  };

  const mockIpcRenderer = {
    send: vi.fn(),
  };

  let exposedBridgeName = "";
  let exposedBridgeApi: Record<string, unknown> | null = null;
  const mockContextBridge = {
    exposeInMainWorld: vi.fn((name: string, api: Record<string, unknown>) => {
      exposedBridgeName = name;
      exposedBridgeApi = api;
    }),
  };

  const mockElectron = {
    app: mockApp,
    BrowserWindow: MockBrowserWindow,
    ipcMain: mockIpcMain,
    ipcRenderer: mockIpcRenderer,
    contextBridge: mockContextBridge,
    Notification: MockNotification,
    globalShortcut: {
      register: vi.fn(),
      unregisterAll: vi.fn(),
    },
    shell: mockShell,
    Tray: MockTray,
    Menu: {
      buildFromTemplate: vi.fn((tpl: Array<Record<string, unknown>>) => {
        capturedTrayMenuTemplate = tpl;
        return tpl;
      }),
    },
    nativeImage: {
      createFromPath: vi.fn(() => ({
        isEmpty: () => false,
        resize: () => ({}),
      })),
    },
  };

  const internalModule = Module as unknown as {
    _load: (request: string, parent: unknown, isMain: boolean) => unknown;
  };
  const originalLoad = internalModule._load;

  delete require.cache[mainScriptPath];
  delete require.cache[preloadScriptPath];
  delete require.cache[trayScriptPath];

  internalModule._load = function patchedLoad(request: string, parent: unknown, isMain: boolean) {
    if (request === "electron") {
      return mockElectron;
    }
    return originalLoad.call(this, request, parent, isMain);
  };

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mainModule = require(mainScriptPath);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require(preloadScriptPath);
    return {
      mainModule,
      mockApp,
      mockShell,
      mockWindowInstance,
      mockIpcRenderer,
      appListeners,
      ipcListeners,
      windowListeners,
      webContentsListeners,
      trayListeners,
      getBrowserWindowOptions: () => capturedBrowserWindowOptions,
      getWindowOpenHandler: () => capturedWindowOpenHandler,
      getTrayMenuTemplate: () => capturedTrayMenuTemplate,
      getExposedBridge: () => ({ name: exposedBridgeName, api: exposedBridgeApi }),
    };
  } finally {
    internalModule._load = originalLoad;
  }
}

describe("Native Electron Security Policy & Single-Instance Tray (A3-FEAT-01 / A3-UX-01)", () => {
  it("safeOpenExternalWith chỉ cho phép https:, http:, mailto: và chặn cứng mọi giao thức nguy hiểm", () => {
    const opened: string[] = [];
    const warnings: string[] = [];
    const openFn = (u: string) => opened.push(u);
    const warnFn = (m: string) => warnings.push(m);

    expect(securityPolicy.safeOpenExternalWith("https://kztek.net/docs", openFn, warnFn)).toBe(true);
    expect(securityPolicy.safeOpenExternalWith("http://192.168.1.50:3000/portal", openFn, warnFn)).toBe(true);
    expect(securityPolicy.safeOpenExternalWith("mailto:support@kztek.net", openFn, warnFn)).toBe(true);
    expect(opened).toHaveLength(3);

    const dangerousVectors = [
      "file:///C:/Windows/System32/calc.exe",
      "javascript:alert(document.cookie)",
      "\u0000javascript:fetch('https://evil.example')",
      "vbscript:MsgBox(1)",
      "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
      "ms-msdt:/id PCWDiagnostic /skip force /param \"IT_RebrowseForFile=?\"",
      "cmd://c/calc.exe",
      "powershell://-EncodedCommand/AAAA",
      "smb://10.0.0.5/share/payload.exe",
      "",
      "not-a-valid-url",
    ];

    for (const vector of dangerousVectors) {
      expect(securityPolicy.safeOpenExternalWith(vector, openFn, warnFn)).toBe(false);
    }

    expect(opened).toHaveLength(3);
    expect(warnings.length).toBeGreaterThanOrEqual(dangerousVectors.length);
  });

  it("isAllowedNavigationOrigin và sanitizeInternalRoute chặn giả mạo origin prefix và protocol-relative URLs", () => {
    const serverUrl = "http://localhost:3000";

    expect(securityPolicy.isAllowedNavigationOrigin("http://localhost:3000/desktop", serverUrl)).toBe(true);
    expect(securityPolicy.isAllowedNavigationOrigin("http://localhost:3000/projects/abc/board", serverUrl)).toBe(true);

    // Chặn prefix spoofing & khác cổng / khác giao thức
    expect(securityPolicy.isAllowedNavigationOrigin("http://localhost:3000.evil.com/phish", serverUrl)).toBe(false);
    expect(securityPolicy.isAllowedNavigationOrigin("http://localhost:4000/desktop", serverUrl)).toBe(false);
    expect(securityPolicy.isAllowedNavigationOrigin("file:///etc/passwd", serverUrl)).toBe(false);
    expect(securityPolicy.isAllowedNavigationOrigin("javascript:alert(1)", serverUrl)).toBe(false);

    // Kiểm duyệt IPC route nội bộ
    expect(securityPolicy.sanitizeInternalRoute("/desktop")).toBe("/desktop");
    expect(securityPolicy.sanitizeInternalRoute("my-work")).toBe("/my-work");
    expect(securityPolicy.sanitizeInternalRoute("//evil.com/steal")).toBeNull();
    expect(securityPolicy.sanitizeInternalRoute("\\evil.com")).toBeNull();
    expect(securityPolicy.sanitizeInternalRoute("javascript:alert(1)")).toBeNull();
    expect(securityPolicy.sanitizeInternalRoute("https://evil.com")).toBeNull();
  });

  it("BrowserWindow bật cứng sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true", () => {
    const harness = loadElectronMainWithMock({ gotSingleInstanceLock: true });
    const opts = harness.getBrowserWindowOptions();
    expect(opts).not.toBeNull();

    const webPreferences = opts?.webPreferences as Record<string, unknown>;
    expect(webPreferences.sandbox).toBe(true);
    expect(webPreferences.contextIsolation).toBe(true);
    expect(webPreferences.nodeIntegration).toBe(false);
    expect(webPreferences.webSecurity).toBe(true);
    expect(String(webPreferences.preload)).toContain("preload.js");
  });

  it("Single-instance lock thoát ngay khi mở bản sao thứ 2 và đánh thức cửa sổ hiện hữu qua second-instance + Tray", () => {
    const secondaryInstance = loadElectronMainWithMock({ gotSingleInstanceLock: false });
    expect(secondaryInstance.mockApp.requestSingleInstanceLock).toHaveBeenCalledTimes(1);
    expect(secondaryInstance.mockApp.quit).toHaveBeenCalledTimes(1);

    const primaryInstance = loadElectronMainWithMock({ gotSingleInstanceLock: true });
    expect(primaryInstance.mockApp.quit).not.toHaveBeenCalled();

    const secondInstanceHandlers = primaryInstance.appListeners.get("second-instance") ?? [];
    expect(secondInstanceHandlers.length).toBe(1);
    secondInstanceHandlers[0]();

    expect(primaryInstance.mockWindowInstance.restore).toHaveBeenCalled();
    expect(primaryInstance.mockWindowInstance.show).toHaveBeenCalled();
    expect(primaryInstance.mockWindowInstance.focus).toHaveBeenCalled();

    // Bấm [X] thu êm xuống khay hệ thống thay vì tắt hẳn
    const closeHandlers = primaryInstance.windowListeners.get("close") ?? [];
    const closeEvent = { preventDefault: vi.fn() };
    closeHandlers[0](closeEvent);
    expect(closeEvent.preventDefault).toHaveBeenCalledTimes(1);
    expect(primaryInstance.mockWindowInstance.hide).toHaveBeenCalledTimes(1);

    // Menu Tray chứa gợi ý phím tắt rõ ràng và mục Thoát hoàn toàn đặt app.isQuiting = true
    const trayMenu = primaryInstance.getTrayMenuTemplate();
    const labels = trayMenu.map((item) => String(item.label ?? ""));
    expect(labels.some((l) => l.includes("Ctrl+Shift+K"))).toBe(true);
    const quitItem = trayMenu.find((item) => String(item.label ?? "").includes("Thoát hoàn toàn"));
    expect(quitItem).toBeDefined();
    (quitItem?.click as () => void)();
    expect(primaryInstance.mockApp.isQuiting).toBe(true);
    expect(primaryInstance.mockApp.quit).toHaveBeenCalledTimes(1);
  });

  it("will-navigate, setWindowOpenHandler và preload contextBridge chặn điều hướng độc hại ra ngoài origin", () => {
    const harness = loadElectronMainWithMock({ gotSingleInstanceLock: true });

    // 1. will-navigate chặn điều hướng cửa sổ chính sang trang lạ / file://
    const willNavigateHandlers = harness.webContentsListeners.get("will-navigate") ?? [];
    expect(willNavigateHandlers.length).toBe(1);

    const navMaliciousEvent = { preventDefault: vi.fn() };
    willNavigateHandlers[0](navMaliciousEvent, "file:///C:/Windows/win.ini");
    expect(navMaliciousEvent.preventDefault).toHaveBeenCalledTimes(1);
    expect(harness.mockShell.openExternal).not.toHaveBeenCalled();

    const navHttpsExternalEvent = { preventDefault: vi.fn() };
    willNavigateHandlers[0](navHttpsExternalEvent, "https://kztek.net");
    expect(navHttpsExternalEvent.preventDefault).toHaveBeenCalledTimes(1);
    expect(harness.mockShell.openExternal).toHaveBeenCalledWith("https://kztek.net/");

    // 2. setWindowOpenHandler từ chối javascript: và cho phép cùng origin
    const windowOpenHandler = harness.getWindowOpenHandler();
    expect(windowOpenHandler).not.toBeNull();
    expect(windowOpenHandler!({ url: "http://localhost:3000/board" })).toEqual({ action: "allow" });
    expect(windowOpenHandler!({ url: "javascript:alert(1)" })).toEqual({ action: "deny" });
    expect(harness.mockShell.openExternal).toHaveBeenCalledTimes(1);

    // 3. Preload đóng băng kztekDesktop và chặn truyền route độc hại qua IPC
    const { name, api } = harness.getExposedBridge();
    expect(name).toBe("kztekDesktop");
    expect(Object.isFrozen(api)).toBe(true);
    expect(api).not.toHaveProperty("ipcRenderer");

    const navigateFn = api?.navigate as (route: string) => void;
    navigateFn("//evil.com");
    navigateFn("javascript:alert(1)");
    expect(harness.mockIpcRenderer.send).not.toHaveBeenCalledWith("navigate-route", expect.anything());

    navigateFn("/desktop");
    expect(harness.mockIpcRenderer.send).toHaveBeenCalledWith("navigate-route", "/desktop");
  });
});
