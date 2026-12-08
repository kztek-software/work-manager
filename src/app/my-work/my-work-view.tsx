"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useTabCache } from "@/lib/tab-cache";
import {
  MobileBottomSheetPicker,
  type MobilePickerOption,
} from "@/components/mobile/mobile-bottom-sheet-picker";
import type { ProjectDto } from "@/lib/types";
import {
  computeUnassignedStats,
  filterMyWorkTasks,
  type MyWorkData,
  type MyWorkTask,
  type ReschedulePreset,
} from "./my-work-types";
import { useMyWorkActions } from "./use-my-work-actions";
import { MyWorkHeaderAndFilters } from "./my-work-kpi-and-filters";
import { MyWorkTaskList } from "./my-work-task-list";

const TaskDialog = dynamic(
  () => import("@/components/board/task-dialog").then((m) => m.TaskDialog),
  { ssr: false }
);

const RESCHEDULE_OPTIONS: MobilePickerOption<ReschedulePreset>[] = [
  { value: "TODAY", label: "Hôm nay", description: "Đặt hạn chót vào cuối ngày hôm nay", color: "#D94814" },
  { value: "TOMORROW", label: "Ngày mai", description: "Dời hạn sang ngày mai", color: "#F59E0B" },
  { value: "NEXT_3_DAYS", label: "3 ngày tới", description: "Dời hạn thêm 3 ngày", color: "#3B82F6" },
  { value: "NEXT_WEEK", label: "Tuần sau (+7 ngày)", description: "Dời hạn sang tuần kế tiếp", color: "#6366F1" },
  { value: "CLEAR", label: "Xóa hạn chót", description: "Gỡ bỏ ngày đến hạn", color: "#64748B" },
];

export function MyWorkView({ userId: _userId }: { userId: string }) {
  const [workMode, setWorkMode] = useState<"MY_TASKS" | "UNASSIGNED">("MY_TASKS");
  const [search, setSearch] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("ALL");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState("ALL");
  const [selectedPriorityFilter, setSelectedPriorityFilter] = useState("ALL");
  const [groupBy, setGroupBy] = useState<"project" | "status" | "none">("project");
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [rescheduleTask, setRescheduleTask] = useState<MyWorkTask | null>(null);
  const [reassignTask, setReassignTask] = useState<MyWorkTask | null>(null);

  const [collapsedProjects, setCollapsedProjects] = useState<Record<string, boolean>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = localStorage.getItem("kztek_mywork_collapsed_projects");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const { data, loading, isValidating, revalidate: refreshMyWork, mutate: mutateMyWork } =
    useTabCache<MyWorkData>(
      "/api/my-work",
      async () => {
        const res = await fetch("/api/my-work");
        if (!res.ok) throw new Error("Không thể tải danh sách công việc");
        return res.json();
      },
      { staleTime: 12000 }
    );

  const { toggleTaskStatus, handleSwipeComplete, handleReschedule, handleQuickAssign } =
    useMyWorkActions({ mutateMyWork, refreshMyWork });

  const rawTasks = useMemo(
    () => (!data ? [] : workMode === "UNASSIGNED" ? data.unassignedTasks || [] : data.tasks || []),
    [data, workMode]
  );

  const filteredTasks = useMemo(
    () =>
      filterMyWorkTasks(rawTasks, {
        search,
        projectId: selectedProjectId,
        status: selectedStatusFilter,
        priority: selectedPriorityFilter,
      }),
    [rawTasks, search, selectedProjectId, selectedStatusFilter, selectedPriorityFilter]
  );

  const tasksByProject = useMemo(() => {
    const map = new Map<string, { project: ProjectDto; tasks: MyWorkTask[] }>();
    for (const task of filteredTasks) {
      if (!map.has(task.projectId)) map.set(task.projectId, { project: task.project, tasks: [] });
      map.get(task.projectId)!.tasks.push(task);
    }
    return map;
  }, [filteredTasks]);

  const toggleProjectCollapse = (projectId: string) => {
    setCollapsedProjects((prev) => {
      const next = { ...prev, [projectId]: !prev[projectId] };
      try { localStorage.setItem("kztek_mywork_collapsed_projects", JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const allAreCollapsed = useMemo(() => {
    if (tasksByProject.size === 0) return false;
    for (const id of tasksByProject.keys()) if (!collapsedProjects[id]) return false;
    return true;
  }, [tasksByProject, collapsedProjects]);

  const toggleAllProjects = () => {
    const next: Record<string, boolean> = {};
    if (!allAreCollapsed) for (const id of tasksByProject.keys()) next[id] = true;
    setCollapsedProjects(next);
    try { localStorage.setItem("kztek_mywork_collapsed_projects", JSON.stringify(next)); } catch {}
  };

  const activeOpenTask = useMemo(() => {
    if (!openTaskId || !data) return null;
    return (
      data.tasks.find((t) => t.id === openTaskId) ||
      data.unassignedTasks?.find((t) => t.id === openTaskId) ||
      null
    );
  }, [openTaskId, data]);

  const stats = useMemo(() => {
    if (!data) {
      return { total: 0, cancelled: 0, todo: 0, inProgress: 0, inReview: 0, done: 0, overdue: 0, dueToday: 0 };
    }
    return workMode === "MY_TASKS" ? data.stats : computeUnassignedStats(data.unassignedTasks || []);
  }, [data, workMode]);

  const getMembersForProject = (projectId: string) =>
    data?.projectMembers
      ?.filter((m) => m.projectId === projectId)
      .map((m) => ({
        id: m.user.id,
        role: m.role || "MEMBER",
        user: m.user,
      })) || [];

  const reassignOptions: MobilePickerOption<string>[] = useMemo(() => {
    if (!reassignTask) return [];
    return getMembersForProject(reassignTask.projectId).map((m) => ({
      value: m.user.id,
      label: m.user.name,
      description: m.user.title ?? undefined,
      color: m.user.avatarColor,
    }));
  }, [reassignTask, data?.projectMembers]);

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-y-auto overflow-x-hidden bg-background p-4 sm:p-6 lg:p-8 space-y-6">
      <MyWorkHeaderAndFilters
        workMode={workMode}
        onWorkModeChange={setWorkMode}
        isAdmin={Boolean(data?.isAdmin)}
        myTasksCount={data?.tasks.length ?? 0}
        unassignedCount={data?.unassignedTasks?.length ?? 0}
        stats={stats}
        cancelledCount={stats.cancelled ?? rawTasks.filter((t) => t.status === "CANCELLED").length}
        isFirstLoad={loading && !data}
        isValidating={isValidating}
        onRefresh={refreshMyWork}
        search={search}
        onSearchChange={setSearch}
        projects={data?.projects || []}
        selectedProjectId={selectedProjectId}
        onProjectChange={setSelectedProjectId}
        selectedStatusFilter={selectedStatusFilter}
        onStatusFilterChange={setSelectedStatusFilter}
        selectedPriorityFilter={selectedPriorityFilter}
        onPriorityFilterChange={setSelectedPriorityFilter}
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        showExpandToggle={groupBy === "project" && tasksByProject.size > 1}
        allAreCollapsed={allAreCollapsed}
        onToggleAllProjects={toggleAllProjects}
      />

      <MyWorkTaskList
        isFirstLoad={loading && !data}
        workMode={workMode}
        isAdmin={Boolean(data?.isAdmin)}
        unassignedCount={data?.unassignedTasks?.length ?? 0}
        groupBy={groupBy}
        filteredTasks={filteredTasks}
        tasksByProject={tasksByProject}
        collapsedProjects={collapsedProjects}
        onToggleProjectCollapse={toggleProjectCollapse}
        onSwitchToUnassigned={() => {
          setWorkMode("UNASSIGNED");
          setSelectedProjectId("ALL");
          setSelectedStatusFilter("ALL");
        }}
        onToggleDone={toggleTaskStatus}
        onSwipeComplete={handleSwipeComplete}
        onOpenReschedule={setRescheduleTask}
        onOpenReassign={setReassignTask}
        onOpenDetail={setOpenTaskId}
        getMembersForProject={getMembersForProject}
        onQuickAssign={handleQuickAssign}
      />

      <MobileBottomSheetPicker
        open={Boolean(rescheduleTask)}
        onClose={() => setRescheduleTask(null)}
        title="Hẹn lại hạn chót"
        subtitle={rescheduleTask ? `${rescheduleTask.project.key}-${rescheduleTask.number}: ${rescheduleTask.title}` : undefined}
        options={RESCHEDULE_OPTIONS}
        onSelect={(preset) => {
          if (rescheduleTask) void handleReschedule(rescheduleTask, preset);
        }}
      />

      <MobileBottomSheetPicker
        open={Boolean(reassignTask)}
        onClose={() => setReassignTask(null)}
        title="Giao người phụ trách"
        subtitle={reassignTask ? `${reassignTask.project.key}-${reassignTask.number}: ${reassignTask.title}` : undefined}
        options={reassignOptions}
        value={reassignTask?.assigneeId ?? undefined}
        searchable
        searchPlaceholder="Tìm tên nhân sự..."
        onSelect={(memberId) => {
          if (reassignTask) void handleQuickAssign(reassignTask, memberId);
        }}
      />

      {activeOpenTask && (
        <TaskDialog
          projectId={activeOpenTask.projectId}
          projectName={activeOpenTask.project.name}
          taskId={activeOpenTask.id}
          tasks={[...(data?.tasks || []), ...(data?.unassignedTasks || [])]}
          members={getMembersForProject(activeOpenTask.projectId)}
          labels={activeOpenTask.labels?.map((l) => l.label) || []}
          sprints={[]}
          onClose={() => setOpenTaskId(null)}
          onChanged={() => refreshMyWork()}
        />
      )}
    </div>
  );
}
