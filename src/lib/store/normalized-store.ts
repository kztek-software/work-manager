"use client";

import { useSyncExternalStore } from "react";
import type {
  ProjectDto,
  SprintDto,
  TaskDependencyDto,
  TaskDto,
} from "@/lib/types";
import { idbGet, idbSet } from "./idb-persistence";

export interface FieldConflictState {
  taskId: string;
  serverVersion: number;
  conflictingFields: string[];
  clientPatch: Partial<TaskDto>;
  serverState: Partial<TaskDto>;
  timestamp: number;
}

export interface UndoEntry {
  id: string;
  label: string;
  previousTasks: Record<string, TaskDto>;
  createdAt: number;
  expiresAt: number;
}

export interface DeltaSyncPayload {
  upsertedTasks?: TaskDto[];
  tasks?: TaskDto[];
  upsertedDependencies?: TaskDependencyDto[];
  dependencies?: TaskDependencyDto[];
  deletedTaskIds?: string[];
  deletedDependencyIds?: string[];
  nextCursor?: string | null;
  hasMore?: boolean;
  serverTime?: string;
  serverTimestamp?: string;
}

export interface NormalizedStoreState {
  tasksById: Record<string, TaskDto>;
  taskIdsByProject: Record<string, string[]>;
  projectsById: Record<string, ProjectDto>;
  dependenciesById: Record<string, TaskDependencyDto>;
  dependenciesByTaskId: Record<string, TaskDependencyDto[]>;
  sprintsById: Record<string, SprintDto>;
  sprintsByProject: Record<string, SprintDto[]>;
  sprintIds: string[];
  lastCursor: string | null;
  syncCursorByProject: Record<string, string>;
  undoStack: UndoEntry[];
  activeConflict: FieldConflictState | null;
  hydrated: boolean;
}

const SNAPSHOT_KEY = "normalized_store_snapshot_v1";
const CHANNEL_NAME = "kztek-work-store-v1";
const UNDO_TTL_MS = 8000;

function createInitialState(): NormalizedStoreState {
  return {
    tasksById: {},
    taskIdsByProject: {},
    projectsById: {},
    dependenciesById: {},
    dependenciesByTaskId: {},
    sprintsById: {},
    sprintsByProject: {},
    sprintIds: [],
    lastCursor: null,
    syncCursorByProject: {},
    undoStack: [],
    activeConflict: null,
    hydrated: false,
  };
}

function rebuildProjectIndex(tasksById: Record<string, TaskDto>): Record<string, string[]> {
  const byProject: Record<string, string[]> = {};
  for (const task of Object.values(tasksById)) {
    if (!byProject[task.projectId]) byProject[task.projectId] = [];
    byProject[task.projectId].push(task.id);
  }
  return byProject;
}

function rebuildDependencyIndex(
  depsById: Record<string, TaskDependencyDto>
): Record<string, TaskDependencyDto[]> {
  const byTask: Record<string, TaskDependencyDto[]> = {};
  for (const dep of Object.values(depsById)) {
    if (!byTask[dep.blockedTaskId]) byTask[dep.blockedTaskId] = [];
    byTask[dep.blockedTaskId].push(dep);
    if (!byTask[dep.blockerTaskId]) byTask[dep.blockerTaskId] = [];
    byTask[dep.blockerTaskId].push(dep);
  }
  return byTask;
}

class NormalizedClientStore {
  private state: NormalizedStoreState = createInitialState();
  private listeners = new Set<() => void>();
  private persistTimer: ReturnType<typeof setTimeout> | null = null;
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof window !== "undefined" && typeof BroadcastChannel !== "undefined") {
      try {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.onmessage = (event) => {
          const msg = event.data as
            | { type: "UPSERT_TASKS"; tasks: TaskDto[] }
            | { type: "REMOVE_TASKS"; ids: string[] }
            | undefined;
          if (!msg) return;
          if (msg.type === "UPSERT_TASKS") {
            this.upsertTasks(msg.tasks, false);
          } else if (msg.type === "REMOVE_TASKS") {
            this.removeTasks(msg.ids, false);
          }
        };
      } catch {
        this.channel = null;
      }
    }
  }

  getState = (): NormalizedStoreState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private emit(shouldPersist = true) {
    for (const listener of this.listeners) listener();
    if (shouldPersist) this.schedulePersist();
  }

  private schedulePersist() {
    if (this.persistTimer) clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      void this.persistNow();
    }, 60);
  }

  async persistNow(): Promise<void> {
    const {
      tasksById,
      projectsById,
      dependenciesById,
      sprintsById,
      sprintsByProject,
      lastCursor,
      syncCursorByProject,
    } = this.state;
    await idbSet(SNAPSHOT_KEY, {
      tasksById,
      projectsById,
      dependenciesById,
      sprintsById,
      sprintsByProject,
      lastCursor,
      syncCursorByProject,
    });
  }

  async hydrate(): Promise<NormalizedStoreState> {
    const saved = await idbGet<Partial<NormalizedStoreState>>(SNAPSHOT_KEY);
    if (saved) {
      const tasksById = saved.tasksById ?? this.state.tasksById;
      const dependenciesById = saved.dependenciesById ?? this.state.dependenciesById;
      const sprintsById = saved.sprintsById ?? this.state.sprintsById;
      this.state = {
        ...this.state,
        tasksById,
        taskIdsByProject: rebuildProjectIndex(tasksById),
        projectsById: saved.projectsById ?? this.state.projectsById,
        dependenciesById,
        dependenciesByTaskId: rebuildDependencyIndex(dependenciesById),
        sprintsById,
        sprintsByProject: saved.sprintsByProject ?? this.state.sprintsByProject,
        sprintIds: Object.keys(sprintsById),
        lastCursor: saved.lastCursor ?? this.state.lastCursor,
        syncCursorByProject: saved.syncCursorByProject ?? this.state.syncCursorByProject,
        hydrated: true,
      };
    } else {
      this.state = { ...this.state, hydrated: true };
    }
    this.emit(false);
    return this.state;
  }

  upsertTasks(tasks: TaskDto[], broadcast = true): void {
    if (!tasks.length) return;
    const tasksById = { ...this.state.tasksById };
    for (const task of tasks) {
      tasksById[task.id] = { ...tasksById[task.id], ...task };
    }
    this.state = {
      ...this.state,
      tasksById,
      taskIdsByProject: rebuildProjectIndex(tasksById),
    };
    this.emit(true);
    if (broadcast) {
      this.channel?.postMessage({ type: "UPSERT_TASKS", tasks });
    }
  }

  removeTasks(taskIds: string[], broadcast = true): void {
    if (!taskIds.length) return;
    const tasksById = { ...this.state.tasksById };
    let changed = false;
    for (const id of taskIds) {
      if (id in tasksById) {
        delete tasksById[id];
        changed = true;
      }
    }
    if (!changed) return;
    this.state = {
      ...this.state,
      tasksById,
      taskIdsByProject: rebuildProjectIndex(tasksById),
    };
    this.emit(true);
    if (broadcast) {
      this.channel?.postMessage({ type: "REMOVE_TASKS", ids: taskIds });
    }
  }

  upsertProjects(projects: ProjectDto[]): void {
    if (!projects.length) return;
    const projectsById = { ...this.state.projectsById };
    for (const project of projects) {
      projectsById[project.id] = { ...projectsById[project.id], ...project };
    }
    this.state = { ...this.state, projectsById };
    this.emit(true);
  }

  upsertSprints(projectId: string, sprints: SprintDto[]): void {
    const sprintsById = { ...this.state.sprintsById };
    for (const sprint of sprints) sprintsById[sprint.id] = sprint;
    const sprintsByProject = { ...this.state.sprintsByProject, [projectId]: sprints };
    this.state = {
      ...this.state,
      sprintsById,
      sprintsByProject,
      sprintIds: Object.keys(sprintsById),
    };
    this.emit(true);
  }

  upsertDependencies(deps: TaskDependencyDto[]): void {
    if (!deps.length) return;
    const dependenciesById = { ...this.state.dependenciesById };
    for (const dep of deps) dependenciesById[dep.id] = dep;
    this.state = {
      ...this.state,
      dependenciesById,
      dependenciesByTaskId: rebuildDependencyIndex(dependenciesById),
    };
    this.emit(true);
  }

  removeDependencies(depIds: string[]): void {
    if (!depIds.length) return;
    const dependenciesById = { ...this.state.dependenciesById };
    let changed = false;
    for (const id of depIds) {
      if (id in dependenciesById) {
        delete dependenciesById[id];
        changed = true;
      }
    }
    if (!changed) return;
    this.state = {
      ...this.state,
      dependenciesById,
      dependenciesByTaskId: rebuildDependencyIndex(dependenciesById),
    };
    this.emit(true);
  }

  applyDelta(payload: DeltaSyncPayload, projectId?: string): void {
    const upsertedTasks = payload.upsertedTasks ?? payload.tasks ?? [];
    const upsertedDeps = payload.upsertedDependencies ?? payload.dependencies ?? [];
    const deletedTaskIds = payload.deletedTaskIds ?? [];
    const deletedDepIds = payload.deletedDependencyIds ?? [];
    const serverTime = payload.serverTime ?? payload.serverTimestamp ?? null;

    const tasksById = { ...this.state.tasksById };
    for (const t of upsertedTasks) tasksById[t.id] = { ...tasksById[t.id], ...t };
    for (const id of deletedTaskIds) delete tasksById[id];

    const dependenciesById = { ...this.state.dependenciesById };
    for (const d of upsertedDeps) dependenciesById[d.id] = d;
    for (const id of deletedDepIds) delete dependenciesById[id];

    const syncCursorByProject = { ...this.state.syncCursorByProject };
    if (projectId && serverTime) syncCursorByProject[projectId] = serverTime;

    this.state = {
      ...this.state,
      tasksById,
      taskIdsByProject: rebuildProjectIndex(tasksById),
      dependenciesById,
      dependenciesByTaskId: rebuildDependencyIndex(dependenciesById),
      lastCursor: payload.nextCursor ?? serverTime ?? this.state.lastCursor,
      syncCursorByProject,
    };
    this.emit(true);
  }

  optimisticUpdateTasks(
    updates: Array<{ taskId: string; patch: Partial<TaskDto> }>,
    label = "Cập nhật công việc"
  ): {
    undoId: string;
    rollback: () => void;
    commit: (serverTasks?: TaskDto[]) => void;
    handleConflict: (conflict: Omit<FieldConflictState, "timestamp">) => void;
  } {
    const now = Date.now();
    const previousTasks: Record<string, TaskDto> = {};
    const tasksById = { ...this.state.tasksById };
    const updatedList: TaskDto[] = [];

    for (const { taskId, patch } of updates) {
      const existing = tasksById[taskId];
      if (!existing) continue;
      previousTasks[taskId] = existing;
      const merged = { ...existing, ...patch };
      tasksById[taskId] = merged;
      updatedList.push(merged);
    }

    const undoId = `undo-${now}-${Math.random().toString(36).slice(2, 7)}`;
    const entry: UndoEntry = {
      id: undoId,
      label,
      previousTasks,
      createdAt: now,
      expiresAt: now + UNDO_TTL_MS,
    };

    const validStack = this.state.undoStack.filter((u) => u.expiresAt > now);
    this.state = {
      ...this.state,
      tasksById,
      taskIdsByProject: rebuildProjectIndex(tasksById),
      undoStack: [...validStack.slice(-19), entry],
    };
    this.emit(true);
    if (updatedList.length) {
      this.channel?.postMessage({ type: "UPSERT_TASKS", tasks: updatedList });
    }

    const rollback = () => {
      const restored = Object.values(previousTasks);
      if (restored.length) this.upsertTasks(restored, true);
      this.state = {
        ...this.state,
        undoStack: this.state.undoStack.filter((u) => u.id !== undoId),
      };
      this.emit(true);
    };

    const commit = (serverTasks?: TaskDto[]) => {
      if (serverTasks?.length) this.upsertTasks(serverTasks, true);
    };

    const handleConflict = (conflict: Omit<FieldConflictState, "timestamp">) => {
      const current = this.state.tasksById[conflict.taskId];
      if (current) {
        this.upsertTasks(
          [{ ...current, ...conflict.serverState, version: conflict.serverVersion }],
          true
        );
      }
      this.state = {
        ...this.state,
        activeConflict: { ...conflict, timestamp: Date.now() },
      };
      this.emit(false);
    };

    return { undoId, rollback, commit, handleConflict };
  }

  undoLast(now = Date.now()): UndoEntry | null {
    const valid = this.state.undoStack.filter((u) => u.expiresAt > now);
    const target = valid.pop();
    if (!target) {
      this.state = { ...this.state, undoStack: [] };
      this.emit(false);
      return null;
    }
    const restored = Object.values(target.previousTasks);
    const tasksById = { ...this.state.tasksById };
    for (const t of restored) tasksById[t.id] = t;
    this.state = {
      ...this.state,
      tasksById,
      taskIdsByProject: rebuildProjectIndex(tasksById),
      undoStack: valid,
    };
    this.emit(true);
    if (restored.length) {
      this.channel?.postMessage({ type: "UPSERT_TASKS", tasks: restored });
    }
    return target;
  }

  clearConflict(): void {
    if (!this.state.activeConflict) return;
    this.state = { ...this.state, activeConflict: null };
    this.emit(false);
  }

  getProjectTasks(projectId: string): TaskDto[] {
    const ids = this.state.taskIdsByProject[projectId] ?? [];
    return ids.map((id) => this.state.tasksById[id]).filter(Boolean);
  }

  reset(): void {
    this.state = createInitialState();
    this.emit(false);
  }
}

export const normalizedStore = new NormalizedClientStore();

export function useNormalizedStore<T>(
  selector: (state: NormalizedStoreState) => T
): T {
  return useSyncExternalStore(
    normalizedStore.subscribe,
    () => selector(normalizedStore.getState()),
    () => selector(normalizedStore.getState())
  );
}
