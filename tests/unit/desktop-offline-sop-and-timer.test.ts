import Module from "node:module";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  clearMemoryDesktopSopCacheForTest,
  getOfflineSyncedAt,
  readOfflineSopDocs,
  readOfflineTasks,
  saveDesktopOfflineCache,
  searchOfflineSopDocs,
} from "@/lib/desktop-sop-cache";

const timerPillModulePath = path.resolve(__dirname, "../../desktop/timer-pill.js");
const mainScriptPath = path.resolve(__dirname, "../../desktop/main.js");
const preloadScriptPath = path.resolve(__dirname, "../../desktop/preload.js");

// eslint-disable-next-line @typescript-eslint/no-require-imports
const timerPill = require(timerPillModulePath) as {
  TIMER_PILL_WIDTH: number;
  TIMER_PILL_HEIGHT: number;
  SNAP_THRESHOLD_PX: number;
  computeSnapToEdgePosition: (
    bounds: { x: number; y: number; width?: number; height?: number },
    workArea: { x: number; y: number; width: number; height: number },
    threshold?: number
  ) => { x: number; y: number; snappedEdges: string[] };
  buildTimerPillWindowOptions: (
    preloadPath: string,
    pos?: { x?: number; y?: number }
  ) => Record<string, unknown>;
  generateOverlayBadgePngBuffer: (
    count: number
  ) => { buffer: Buffer; label: string; description: string } | null;
};

describe("A3 Desktop Offline SOP Cache (< 30ms), Floating Mini-Timer Pill (190x36) & Taskbar Overlay Badge", () => {
  it("desktop-sop-cache lưu lọc đúng tài liệu isSop=true cùng subtasks và đọc ngoại tuyến < 30ms", async () => {
    clearMemoryDesktopSopCacheForTest();

    await saveDesktopOfflineCache(
      "proj-b3",
      [
        {
          id: "doc-sop-1",
          projectId: "proj-b3",
          title: "SOP Kiểm tra tủ Barie Hầm B3",
          slug: "sop-kiem-tra-barie",
          contentMarkdown: "# Bước 1: Kiểm tra nguồn 24VDC\n# Bước 2: Đo cảm biến vòng từ",
          isSop: true,
          version: 3,
          updatedAt: "2026-12-07T08:00:00.000Z",
        },
        {
          id: "doc-normal-2",
          projectId: "proj-b3",
          title: "Biên bản họp tuần (Không phải SOP)",
          slug: "bien-ban-hop",
          contentMarkdown: "Nội dung họp",
          isSop: false,
          version: 1,
          updatedAt: "2026-12-07T08:05:00.000Z",
        },
      ],
      [
        {
          id: "task-1",
          projectId: "proj-b3",
          number: 101,
          title: "Lắp đặt camera biển số làn vào",
          status: "IN_PROGRESS",
          priority: "HIGH",
          subtasks: [{ id: "st-1", title: "Cân góc lens", isDone: true }],
          updatedAt: "2026-12-07T08:10:00.000Z",
        },
      ]
    );

    const start = performance.now();
    const offlineDocs = await readOfflineSopDocs("proj-b3");
    const elapsedMs = performance.now() - start;

    expect(elapsedMs).toBeLessThan(30);
    expect(offlineDocs).toHaveLength(1);
    expect(offlineDocs[0].id).toBe("doc-sop-1");
    expect(offlineDocs[0].isSop).toBe(true);
    expect(getOfflineSyncedAt("proj-b3")).not.toBeNull();

    const matched = searchOfflineSopDocs(offlineDocs, "vòng từ");
    expect(matched).toHaveLength(1);

    const offlineTasks = await readOfflineTasks("proj-b3");
    expect(offlineTasks).toHaveLength(1);
    expect(offlineTasks[0].subtasks).toHaveLength(1);
  });

  it("Floating Mini-Timer Pill chuẩn 190x36px, focusable: false (No Focus Steal), sandbox: true và Snap-to-Edge 4 cạnh", () => {
    expect(timerPill.TIMER_PILL_WIDTH).toBe(190);
    expect(timerPill.TIMER_PILL_HEIGHT).toBe(36);

    const opts = timerPill.buildTimerPillWindowOptions("/app/desktop/preload.js", { x: 1700, y: 20 });
    expect(opts.width).toBe(190);
    expect(opts.height).toBe(36);
    expect(opts.frame).toBe(false);
    expect(opts.transparent).toBe(true);
    expect(opts.alwaysOnTop).toBe(true);
    expect(opts.skipTaskbar).toBe(true);
    expect(opts.focusable).toBe(false); // No Focus Steal

    const wp = opts.webPreferences as Record<string, unknown>;
    expect(wp.sandbox).toBe(true);
    expect(wp.contextIsolation).toBe(true);
    expect(wp.nodeIntegration).toBe(false);
    expect(wp.webSecurity).toBe(true);

    const workArea = { x: 0, y: 0, width: 1920, height: 1040 };

    // Gần cạnh trái + cạnh trên (<= 24px) → hút sát (0, 0)
    const topLeft = timerPill.computeSnapToEdgePosition({ x: 14, y: 18 }, workArea);
    expect(topLeft.x).toBe(0);
    expect(topLeft.y).toBe(0);
    expect(topLeft.snappedEdges).toEqual(["left", "top"]);

    // Gần cạnh phải + cạnh dưới (<= 24px) → hút sát (1730, 1004)
    const bottomRight = timerPill.computeSnapToEdgePosition({ x: 1715, y: 990 }, workArea);
    expect(bottomRight.x).toBe(1920 - 190);
    expect(bottomRight.y).toBe(1040 - 36);
    expect(bottomRight.snappedEdges).toEqual(["right", "bottom"]);

    // Giữa màn hình → giữ nguyên vị trí
    const center = timerPill.computeSnapToEdgePosition({ x: 800, y: 500 }, workArea);
    expect(center.x).toBe(800);
    expect(center.y).toBe(500);
    expect(center.snappedEdges).toHaveLength(0);
  });

  it("generateOverlayBadgePngBuffer sinh đúng ảnh PNG 16x16 cho 1..99+ và trả null khi count = 0", () => {
    expect(timerPill.generateOverlayBadgePngBuffer(0)).toBeNull();
    expect(timerPill.generateOverlayBadgePngBuffer(-5)).toBeNull();

    const badge5 = timerPill.generateOverlayBadgePngBuffer(5);
    expect(badge5).not.toBeNull();
    expect(badge5!.label).toBe("5");
    expect(badge5!.description).toContain("5");
    // Kiểm tra chữ ký PNG chuẩn: 89 50 4E 47 0D 0A 1A 0A
    expect(badge5!.buffer.subarray(0, 8)).toEqual(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    );

    const badge120 = timerPill.generateOverlayBadgePngBuffer(120);
    expect(badge120).not.toBeNull();
    expect(badge120!.label).toBe("99+");
  });

  it("Electron main.js kết nối IPC set-badge-count -> setOverlayIcon và timer-pill-sync -> showInactive (No Focus Steal)", () => {
    const ipcHandlers = new Map<string, (...args: unknown[]) => void>();
    const createdWindows: Array<{ opts: Record<string, unknown>; inst: Record<string, unknown> }> = [];

    class MockBrowserWindow {
      static getAllWindows = vi.fn(() => createdWindows.map((w) => w.inst));
      constructor(opts: Record<string, unknown>) {
        const inst = {
          isDestroyed: vi.fn(() => false),
          isMinimized: vi.fn(() => false),
          isMaximized: vi.fn(() => false),
          show: vi.fn(),
          showInactive: vi.fn(),
          hide: vi.fn(),
          focus: vi.fn(),
          restore: vi.fn(),
          loadURL: vi.fn(),
          loadFile: vi.fn(),
          setOverlayIcon: vi.fn(),
          setPosition: vi.fn(),
          getBounds: vi.fn(() => ({ x: 10, y: 12, width: 190, height: 36 })),
          once: vi.fn(),
          on: vi.fn(),
          webContents: {
            send: vi.fn(),
            setWindowOpenHandler: vi.fn(),
            on: vi.fn(),
          },
        };
        createdWindows.push({ opts, inst });
        Object.assign(this, inst);
      }
    }

    const mockElectron = {
      app: {
        isQuiting: false,
        requestSingleInstanceLock: vi.fn(() => true),
        quit: vi.fn(),
        whenReady: vi.fn(() => ({ then: (cb: () => void) => { cb(); return Promise.resolve(); } })),
        setAppUserModelId: vi.fn(),
        setBadgeCount: vi.fn(),
        getLoginItemSettings: vi.fn(() => ({ openAtLogin: false })),
        setLoginItemSettings: vi.fn(),
        on: vi.fn(),
      },
      BrowserWindow: MockBrowserWindow,
      ipcMain: {
        on: vi.fn((ch: string, cb: (...args: unknown[]) => void) => ipcHandlers.set(ch, cb)),
      },
      ipcRenderer: { send: vi.fn(), on: vi.fn(), removeListener: vi.fn() },
      contextBridge: { exposeInMainWorld: vi.fn() },
      Notification: class { static isSupported = vi.fn(() => false); show = vi.fn(); },
      globalShortcut: { register: vi.fn(), unregisterAll: vi.fn() },
      shell: { openExternal: vi.fn() },
      Tray: class { setToolTip = vi.fn(); setContextMenu = vi.fn(); destroy = vi.fn(); on = vi.fn(); },
      Menu: { buildFromTemplate: vi.fn(() => []) },
      nativeImage: {
        createFromPath: vi.fn(() => ({ isEmpty: () => false, resize: () => ({}) })),
        createFromBuffer: vi.fn((buf: Buffer) => ({ size: buf.length })),
      },
      screen: {
        getPrimaryDisplay: vi.fn(() => ({ workArea: { x: 0, y: 0, width: 1920, height: 1040 } })),
        getDisplayNearestPoint: vi.fn(() => ({ workArea: { x: 0, y: 0, width: 1920, height: 1040 } })),
      },
    };

    const internalModule = Module as unknown as {
      _load: (req: string, parent: unknown, isMain: boolean) => unknown;
    };
    const origLoad = internalModule._load;
    delete require.cache[mainScriptPath];
    delete require.cache[preloadScriptPath];

    internalModule._load = (req: string, parent: unknown, isMain: boolean) =>
      req === "electron" ? mockElectron : origLoad.call(internalModule, req, parent, isMain);

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require(mainScriptPath);

      const mainWin = createdWindows[0].inst;
      const setBadge = ipcHandlers.get("set-badge-count");
      expect(setBadge).toBeDefined();

      setBadge!({}, 7);
      expect(mockElectron.nativeImage.createFromBuffer).toHaveBeenCalledTimes(1);
      expect(mainWin.setOverlayIcon).toHaveBeenCalledWith(expect.any(Object), "7 thông báo chưa đọc");

      setBadge!({}, 0);
      expect(mainWin.setOverlayIcon).toHaveBeenLastCalledWith(null, "");

      // Kích hoạt Floating Mini-Timer Pill qua IPC -> tạo cửa sổ 190x36 focusable=false và gọi showInactive()
      const syncPill = ipcHandlers.get("timer-pill-sync");
      expect(syncPill).toBeDefined();
      syncPill!({}, { running: true, taskCode: "B3-101", elapsedSec: 120, visible: true });

      expect(createdWindows).toHaveLength(2);
      expect(createdWindows[1].opts.width).toBe(190);
      expect(createdWindows[1].opts.height).toBe(36);
      expect(createdWindows[1].opts.focusable).toBe(false);
      expect(createdWindows[1].inst.showInactive).toHaveBeenCalledTimes(1);
      expect(createdWindows[1].inst.focus).not.toHaveBeenCalled();

      // Bấm dừng trên Pill -> phát ngược về Main Window
      const pillAction = ipcHandlers.get("timer-pill-action");
      pillAction!({}, "stop");
      expect((mainWin.webContents as { send: ReturnType<typeof vi.fn> }).send).toHaveBeenCalledWith(
        "timer-pill-action-from-pill",
        "stop"
      );
    } finally {
      internalModule._load = origLoad;
    }
  });
});
