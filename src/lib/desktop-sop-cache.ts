/**
 * desktop-sop-cache.ts
 * Kho lưu trữ ngoại tuyến IndexedDB cho Desktop Workstation (A3-FEAT-03):
 * Tự động đồng bộ nền công việc đang nhận, subtasks và tài liệu ProjectDoc gắn cờ isSop = true (isFieldSop).
 * Đảm bảo đọc tài liệu SOP < 30ms ngay cả khi rút cáp mạng nội bộ.
 */

export interface CachedSopDocItem {
  id: string;
  projectId: string;
  title: string;
  slug: string;
  contentMarkdown: string;
  isSop: boolean;
  version: number;
  updatedAt: string;
}

export interface CachedDesktopTaskItem {
  id: string;
  projectId: string;
  number: number;
  title: string;
  status: string;
  priority: string;
  subtasks: Array<{ id: string; title: string; isDone: boolean }>;
  updatedAt: string;
}

export interface DesktopOfflineCacheSnapshot {
  projectId: string;
  syncedAt: string;
  sopDocs: CachedSopDocItem[];
  tasks: CachedDesktopTaskItem[];
}

const DB_NAME = "kztek_desktop_sop_cache_v1";
const DB_VERSION = 1;
const STORE_SOP_DOCS = "sop_docs";
const STORE_TASKS = "tasks";
const STORE_META = "meta";

// In-memory mirror & fallback for SSR / Node tests / instant < 1ms read path
const memorySopDocs = new Map<string, CachedSopDocItem>();
const memoryTasks = new Map<string, CachedDesktopTaskItem>();
const memoryMeta = new Map<string, string>();

function hasIndexedDb(): boolean {
  return typeof globalThis !== "undefined" && typeof globalThis.indexedDB !== "undefined";
}

function openCacheDb(): Promise<IDBDatabase | null> {
  if (!hasIndexedDb()) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = globalThis.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_SOP_DOCS)) {
          db.createObjectStore(STORE_SOP_DOCS, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORE_TASKS)) {
          db.createObjectStore(STORE_TASKS, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: "key" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function normalizeSopDoc(raw: Record<string, unknown>, projectId: string): CachedSopDocItem | null {
  const isSop = Boolean(raw.isSop ?? raw.isFieldSop ?? false);
  if (!isSop) return null;
  const id = typeof raw.id === "string" ? raw.id : "";
  if (!id) return null;
  return {
    id,
    projectId: typeof raw.projectId === "string" ? raw.projectId : projectId,
    title: typeof raw.title === "string" ? raw.title : "Tài liệu SOP",
    slug: typeof raw.slug === "string" ? raw.slug : id,
    contentMarkdown: typeof raw.contentMarkdown === "string" ? raw.contentMarkdown : "",
    isSop: true,
    version: Number.isFinite(Number(raw.version)) ? Number(raw.version) : 1,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
  };
}

/**
 * Lưu bộ tài liệu SOP (chỉ giữ isSop=true) và công việc/subtasks vào IndexedDB + bộ nhớ đệm.
 */
export async function saveDesktopOfflineCache(
  projectId: string,
  rawDocs: Array<Record<string, unknown>>,
  tasks: CachedDesktopTaskItem[]
): Promise<DesktopOfflineCacheSnapshot> {
  const sopDocs = rawDocs
    .map((d) => normalizeSopDoc(d, projectId))
    .filter((d): d is CachedSopDocItem => d !== null);

  const syncedAt = new Date().toISOString();

  // Cập nhật lớp nhớ tức thì (đọc < 1ms)
  for (const [key, item] of memorySopDocs.entries()) {
    if (item.projectId === projectId) memorySopDocs.delete(key);
  }
  for (const doc of sopDocs) memorySopDocs.set(doc.id, doc);

  for (const [key, item] of memoryTasks.entries()) {
    if (item.projectId === projectId) memoryTasks.delete(key);
  }
  for (const task of tasks) memoryTasks.set(task.id, task);
  memoryMeta.set(`syncedAt:${projectId}`, syncedAt);

  // Ghi bền vững xuống IndexedDB nếu đang ở trình duyệt / Electron
  const db = await openCacheDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction([STORE_SOP_DOCS, STORE_TASKS, STORE_META], "readwrite");
        const docStore = tx.objectStore(STORE_SOP_DOCS);
        const taskStore = tx.objectStore(STORE_TASKS);
        const metaStore = tx.objectStore(STORE_META);

        for (const doc of sopDocs) docStore.put(doc);
        for (const task of tasks) taskStore.put(task);
        metaStore.put({ key: `syncedAt:${projectId}`, value: syncedAt });

        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          resolve();
        };
      } catch {
        db.close();
        resolve();
      }
    });
  }

  return { projectId, syncedAt, sopDocs, tasks };
}

/**
 * Đọc tài liệu SOP ngoại tuyến (< 30ms). Ưu tiên lớp nhớ đệm đã đồng bộ, fallback IndexedDB.
 */
export async function readOfflineSopDocs(projectId?: string): Promise<CachedSopDocItem[]> {
  const fromMemory = [...memorySopDocs.values()].filter(
    (doc) => doc.isSop && (!projectId || doc.projectId === projectId)
  );
  if (fromMemory.length > 0) {
    return fromMemory.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  const db = await openCacheDb();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SOP_DOCS, "readonly");
      const req = tx.objectStore(STORE_SOP_DOCS).getAll();
      req.onsuccess = () => {
        const all = (Array.isArray(req.result) ? req.result : []) as CachedSopDocItem[];
        for (const item of all) memorySopDocs.set(item.id, item);
        db.close();
        resolve(
          all
            .filter((doc) => doc.isSop && (!projectId || doc.projectId === projectId))
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        );
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    } catch {
      db.close();
      resolve([]);
    }
  });
}

export async function readOfflineTasks(projectId?: string): Promise<CachedDesktopTaskItem[]> {
  const fromMemory = [...memoryTasks.values()].filter(
    (t) => !projectId || t.projectId === projectId
  );
  if (fromMemory.length > 0) return fromMemory;

  const db = await openCacheDb();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_TASKS, "readonly");
      const req = tx.objectStore(STORE_TASKS).getAll();
      req.onsuccess = () => {
        const all = (Array.isArray(req.result) ? req.result : []) as CachedDesktopTaskItem[];
        for (const item of all) memoryTasks.set(item.id, item);
        db.close();
        resolve(all.filter((t) => !projectId || t.projectId === projectId));
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    } catch {
      db.close();
      resolve([]);
    }
  });
}

export function searchOfflineSopDocs(docs: CachedSopDocItem[], query: string): CachedSopDocItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return docs;
  return docs.filter(
    (d) =>
      d.title.toLowerCase().includes(q) ||
      d.contentMarkdown.toLowerCase().includes(q) ||
      d.slug.toLowerCase().includes(q)
  );
}

export function getOfflineSyncedAt(projectId: string): string | null {
  return memoryMeta.get(`syncedAt:${projectId}`) ?? null;
}

export function clearMemoryDesktopSopCacheForTest(): void {
  memorySopDocs.clear();
  memoryTasks.clear();
  memoryMeta.clear();
}
