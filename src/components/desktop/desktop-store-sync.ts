"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { normalizedStore, useNormalizedStore } from "@/lib/store/normalized-store";
import { connectBoardSse, syncProjectDelta } from "@/lib/store/delta-sync";
import { useKzToast } from "@/components/ui/kz-toast";
import type {
  BoardProjectDto,
  CustomerTicketDto,
  LabelDto,
  MemberDto,
  MultiBoardData,
  SprintDto,
  TaskDto,
} from "@/lib/types";

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  if (typeof window === "undefined") return headers;
  try {
    const token = window.localStorage.getItem("flowboard_session");
    if (token) headers.Authorization = `Bearer ${token}`;
  } catch {}
  return headers;
}

export interface DesktopWorkspaceData {
  projects: BoardProjectDto[];
  projectById: Map<string, BoardProjectDto>;
  currentProjectId: string | null;
  currentProject: BoardProjectDto | null;
  setCurrentProjectId: (id: string) => void;
  tasks: TaskDto[];
  allTasksById: Record<string, TaskDto>;
  sprints: SprintDto[];
  labels: LabelDto[];
  members: MemberDto[];
  membersByProject: Record<string, MemberDto[]>;
  tickets: CustomerTicketDto[];
  sseConnected: boolean;
  patchTask: (taskId: string, patch: Partial<TaskDto> & { labelIds?: string[] }) => Promise<TaskDto | null>;
  toggleSubtaskDone: (taskId: string, subtaskId: string, done: boolean) => Promise<void>;
  createTask: (input: {
    projectId: string;
    title: string;
    description?: string;
    priority?: string;
    status?: string;
  }) => Promise<TaskDto | null>;
  refreshProject: (projectId?: string) => Promise<void>;
}

export function useDesktopStoreSync(): DesktopWorkspaceData {
  const { pushToast } = useKzToast();
  const tasksById = useNormalizedStore((s) => s.tasksById);
  const taskIdsByProject = useNormalizedStore((s) => s.taskIdsByProject);
  const projectsById = useNormalizedStore((s) => s.projectsById);
  const sprintsByProject = useNormalizedStore((s) => s.sprintsByProject);

  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [rolesByProject, setRolesByProject] = useState<Record<string, string>>({});
  const [labelsByProject, setLabelsByProject] = useState<Record<string, LabelDto[]>>({});
  const [membersByProject, setMembersByProject] = useState<Record<string, MemberDto[]>>({});
  const [tickets, setTickets] = useState<CustomerTicketDto[]>([]);
  const [sseConnected, setSseConnected] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await normalizedStore.hydrate();
        const headers = getAuthHeaders();
        const [boardRes, ticketsRes] = await Promise.all([
          fetch("/api/board?projects=ALL", { credentials: "same-origin", headers }),
          fetch("/api/tickets", { credentials: "same-origin", headers }),
        ]);
        if (!active) return;

        if (boardRes.ok) {
          const boardData = (await boardRes.json()) as MultiBoardData;
          if (boardData.projects?.length) {
            normalizedStore.upsertProjects(boardData.projects);
            const rMap: Record<string, string> = {};
            for (const p of boardData.projects) rMap[p.id] = p.currentRole;
            setRolesByProject(rMap);
            setCurrentProjectId((prev) => prev ?? boardData.projects[0].id);
          }
          if (boardData.tasks?.length) normalizedStore.upsertTasks(boardData.tasks, false);

          const spMap: Record<string, SprintDto[]> = {};
          for (const sp of boardData.sprints ?? []) (spMap[sp.projectId] ??= []).push(sp);
          for (const [pid, list] of Object.entries(spMap)) normalizedStore.upsertSprints(pid, list);

          const lMap: Record<string, LabelDto[]> = {};
          for (const lb of boardData.labels ?? []) (lMap[lb.projectId] ??= []).push(lb);
          setLabelsByProject(lMap);

          const mMap: Record<string, MemberDto[]> = {};
          for (const mb of boardData.members ?? []) (mMap[mb.projectId] ??= []).push(mb);
          setMembersByProject(mMap);
        }

        if (ticketsRes.ok) {
          const tData = await ticketsRes.json();
          setTickets(Array.isArray(tData) ? tData : tData.tickets ?? []);
        }
      } catch (err) {
        console.error("[DesktopStoreSync] Lỗi khởi nạp:", err);
      }
    })();
    return () => { active = false; };
  }, []);

  const projects = useMemo<BoardProjectDto[]>(
    () => Object.values(projectsById).map((p) => ({ ...p, currentRole: rolesByProject[p.id] ?? "MEMBER" })),
    [projectsById, rolesByProject]
  );

  const projectIdsKey = useMemo(() => projects.map((p) => p.id).sort().join(","), [projects]);

  useEffect(() => {
    if (!projectIdsKey) return;
    const ids = projectIdsKey.split(",").filter(Boolean);
    const handle = connectBoardSse(ids, {
      onEvent: () => setSseConnected(true),
      onReconnected: () => setSseConnected(true),
    });
    setSseConnected(true);
    return () => handle.close();
  }, [projectIdsKey]);

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const currentProject = useMemo(
    () => (currentProjectId ? projectById.get(currentProjectId) ?? null : projects[0] ?? null),
    [currentProjectId, projectById, projects]
  );

  const tasks = useMemo<TaskDto[]>(() => {
    const pid = currentProject?.id;
    if (!pid) return [];
    return (taskIdsByProject[pid] ?? []).map((id) => tasksById[id]).filter(Boolean);
  }, [currentProject?.id, taskIdsByProject, tasksById]);

  const refreshProject = useCallback(async (projectId?: string) => {
    const pid = projectId ?? currentProject?.id;
    if (pid) await syncProjectDelta(pid);
  }, [currentProject?.id]);

  const patchTask = useCallback(
    async (taskId: string, patch: Partial<TaskDto> & { labelIds?: string[] }): Promise<TaskDto | null> => {
      const existing = normalizedStore.getState().tasksById[taskId];
      const projectId = existing?.projectId ?? currentProject?.id;
      if (!projectId) return null;

      const { labelIds, ...storePatch } = patch;
      const opt = normalizedStore.optimisticUpdateTasks([{ taskId, patch: storePatch }], "Cập nhật công việc");
      try {
        const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
          method: "PATCH",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", ...getAuthHeaders() },
          body: JSON.stringify(labelIds !== undefined ? { ...storePatch, labelIds } : storePatch),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          opt.rollback();
          pushToast({ title: data?.error || "Không thể cập nhật công việc", variant: "error" });
          return null;
        }
        const serverTask = (data?.task ?? data) as TaskDto | undefined;
        if (serverTask?.id) {
          opt.commit([serverTask]);
          return serverTask;
        }
        return normalizedStore.getState().tasksById[taskId] ?? null;
      } catch {
        opt.rollback();
        pushToast({ title: "Lỗi kết nối máy chủ khi lưu công việc", variant: "error" });
        return null;
      }
    },
    [currentProject?.id, pushToast]
  );

  const toggleSubtaskDone = useCallback(async (taskId: string, subtaskId: string, done: boolean) => {
    const existing = normalizedStore.getState().tasksById[taskId];
    if (!existing) return;
    const nextSubtasks = (existing.subtasks ?? []).map((st) => (st.id === subtaskId ? { ...st, done } : st));
    const opt = normalizedStore.optimisticUpdateTasks([{ taskId, patch: { subtasks: nextSubtasks } }], "Cập nhật việc con");
    try {
      const res = await fetch(`/api/projects/${existing.projectId}/tasks/${taskId}/subtasks/${subtaskId}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ done }),
      });
      if (!res.ok) {
        opt.rollback();
        pushToast({ title: "Không thể cập nhật trạng thái việc con", variant: "error" });
      }
    } catch {
      opt.rollback();
    }
  }, [pushToast]);

  const createTask = useCallback(
    async (input: { projectId: string; title: string; description?: string; priority?: string; status?: string }) => {
      try {
        const res = await fetch(`/api/projects/${input.projectId}/tasks`, {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", ...getAuthHeaders() },
          body: JSON.stringify({
            title: input.title.trim(),
            description: input.description?.trim() ?? "",
            priority: input.priority ?? "MEDIUM",
            status: input.status ?? "TODO",
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          pushToast({ title: data?.error || "Không thể tạo công việc mới", variant: "error" });
          return null;
        }
        const created = (data?.task ?? data) as TaskDto;
        normalizedStore.upsertTasks([created], true);
        pushToast({ title: "Đã tạo công việc mới", variant: "success" });
        return created;
      } catch {
        pushToast({ title: "Lỗi kết nối khi tạo công việc mới", variant: "error" });
        return null;
      }
    },
    [pushToast]
  );

  return {
    projects,
    projectById,
    currentProjectId: currentProject?.id ?? null,
    currentProject,
    setCurrentProjectId,
    tasks,
    allTasksById: tasksById,
    sprints: currentProject ? sprintsByProject[currentProject.id] ?? [] : [],
    labels: currentProject ? labelsByProject[currentProject.id] ?? [] : [],
    members: currentProject ? membersByProject[currentProject.id] ?? [] : [],
    membersByProject,
    tickets,
    sseConnected,
    patchTask,
    toggleSubtaskDone,
    createTask,
    refreshProject,
  };
}
