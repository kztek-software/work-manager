import { describe, it, expect, beforeEach, vi } from "vitest";
import { normalizedStore } from "@/lib/store/normalized-store";
import { syncProjectDelta } from "@/lib/store/delta-sync";
import { idbClear, idbGet, idbSet } from "@/lib/store/idb-persistence";
import type { TaskDependencyDto, TaskDto } from "@/lib/types";

function makeTask(overrides: Partial<TaskDto> = {}): TaskDto {
  return {
    id: overrides.id ?? "task-1",
    projectId: overrides.projectId ?? "proj-1",
    sprintId: null,
    number: overrides.number ?? 1,
    title: overrides.title ?? "Công việc mẫu",
    description: null,
    type: "TASK",
    status: overrides.status ?? "TODO",
    priority: overrides.priority ?? "MEDIUM",
    storyPoints: 3,
    version: overrides.version ?? 1,
    position: 0,
    assigneeId: null,
    creatorId: "user-1",
    dueDate: null,
    completedAt: null,
    createdAt: "2026-12-07T00:00:00.000Z",
    updatedAt: "2026-12-07T00:00:00.000Z",
    assignee: null,
    labels: [],
    subtasks: [],
    _count: { comments: 0 },
    ...overrides,
  };
}

describe("Normalized Client Store + IndexedDB fallback + Delta Sync", () => {
  beforeEach(async () => {
    normalizedStore.reset();
    await idbClear();
  });

  it("upserts, indexes by project, and removes tasks in O(1) normalized tables", () => {
    const t1 = makeTask({ id: "t1", projectId: "p1", title: "Task 1" });
    const t2 = makeTask({ id: "t2", projectId: "p1", title: "Task 2" });
    const t3 = makeTask({ id: "t3", projectId: "p2", title: "Task 3" });

    normalizedStore.upsertTasks([t1, t2, t3]);
    expect(Object.keys(normalizedStore.getState().tasksById)).toHaveLength(3);
    expect(normalizedStore.getProjectTasks("p1").map((t) => t.id)).toEqual(["t1", "t2"]);
    expect(normalizedStore.getProjectTasks("p2").map((t) => t.id)).toEqual(["t3"]);

    normalizedStore.removeTasks(["t2"]);
    expect(normalizedStore.getProjectTasks("p1").map((t) => t.id)).toEqual(["t1"]);
    expect(normalizedStore.getState().tasksById["t2"]).toBeUndefined();
  });

  it("persists and hydrates snapshot cleanly via IDB fallback (< 50ms)", async () => {
    const t1 = makeTask({ id: "t-persist", projectId: "p-idb", title: "Bền vững IDB" });
    normalizedStore.upsertTasks([t1]);
    await normalizedStore.persistNow();

    normalizedStore.reset();
    expect(normalizedStore.getState().tasksById["t-persist"]).toBeUndefined();

    const start = performance.now();
    await normalizedStore.hydrate();
    const elapsed = performance.now() - start;

    expect(elapsed).toBeLessThan(50);
    expect(normalizedStore.getState().hydrated).toBe(true);
    expect(normalizedStore.getState().tasksById["t-persist"]?.title).toBe("Bền vững IDB");

    await idbSet("custom-key", { ok: true });
    expect(await idbGet<{ ok: boolean }>("custom-key")).toEqual({ ok: true });
  });

  it("merges delta sync upserts, dependencies, tombstones and advances cursor", async () => {
    const existing = makeTask({ id: "t-del", projectId: "p1", title: "Sẽ bị xóa" });
    normalizedStore.upsertTasks([existing]);

    const dep: TaskDependencyDto = {
      id: "dep-1",
      projectId: "p1",
      blockerTaskId: "t-new",
      blockedTaskId: "t-2",
      type: "FINISH_TO_START",
      lagDays: 0,
      createdById: "user-1",
      createdAt: "2026-12-07T01:00:00.000Z",
    };

    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        upsertedTasks: [makeTask({ id: "t-new", projectId: "p1", title: "Mới từ Delta" })],
        upsertedDependencies: [dep],
        deletedTaskIds: ["t-del"],
        deletedDependencyIds: [],
        nextCursor: null,
        hasMore: false,
        serverTime: "2026-12-07T02:00:00.000Z",
      }),
    });

    await syncProjectDelta("p1", { fetcher: mockFetch as unknown as typeof fetch });

    const st = normalizedStore.getState();
    expect(st.tasksById["t-del"]).toBeUndefined();
    expect(st.tasksById["t-new"]?.title).toBe("Mới từ Delta");
    expect(st.dependenciesByTaskId["t-2"]).toHaveLength(1);
    expect(st.syncCursorByProject["p1"]).toBe("2026-12-07T02:00:00.000Z");
  });

  it("supports optimistic updates, instant rollback, HTTP 409 FIELD_CONFLICT, and Ctrl+Z Undo stack", () => {
    const base = makeTask({ id: "t-opt", status: "TODO", priority: "LOW", version: 2 });
    normalizedStore.upsertTasks([base]);

    const op = normalizedStore.optimisticUpdateTasks(
      [{ taskId: "t-opt", patch: { status: "DONE", priority: "HIGH" } }],
      "Hoàn thành nhanh"
    );
    expect(normalizedStore.getState().tasksById["t-opt"].status).toBe("DONE");
    expect(normalizedStore.getState().undoStack).toHaveLength(1);

    // Undo restores previous state within 8s TTL
    const undone = normalizedStore.undoLast();
    expect(undone?.label).toBe("Hoàn thành nhanh");
    expect(normalizedStore.getState().tasksById["t-opt"].status).toBe("TODO");

    // Optimistic + explicit rollback
    const op2 = normalizedStore.optimisticUpdateTasks([
      { taskId: "t-opt", patch: { title: "Đang sửa" } },
    ]);
    expect(normalizedStore.getState().tasksById["t-opt"].title).toBe("Đang sửa");
    op2.rollback();
    expect(normalizedStore.getState().tasksById["t-opt"].title).toBe("Công việc mẫu");

    // HTTP 409 FIELD_CONFLICT handling
    const op3 = normalizedStore.optimisticUpdateTasks([
      { taskId: "t-opt", patch: { title: "Bản của tôi" } },
    ]);
    op3.handleConflict({
      taskId: "t-opt",
      serverVersion: 5,
      conflictingFields: ["title"],
      clientPatch: { title: "Bản của tôi" },
      serverState: { title: "Bản mới nhất từ Server" },
    });
    expect(normalizedStore.getState().tasksById["t-opt"].title).toBe("Bản mới nhất từ Server");
    expect(normalizedStore.getState().tasksById["t-opt"].version).toBe(5);
    expect(normalizedStore.getState().activeConflict?.conflictingFields).toEqual(["title"]);

    normalizedStore.clearConflict();
    expect(normalizedStore.getState().activeConflict).toBeNull();
  });
});
