"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Monitor,
  Plus,
  Search,
  Calculator,
  FileText,
  HelpCircle,
  Sun,
  Moon,
  Ban,
} from "lucide-react";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useTheme } from "@/lib/theme-context";
import { useNotify } from "@/components/ui/kz-confirm-dialog";
import { CANCEL_REASON_MIN_LENGTH, CANCEL_REASON_MAX_LENGTH } from "@/lib/task-lifecycle";
import { CommandPalette } from "@/components/desktop/command-palette";
import { ShortcutsModal } from "@/components/desktop/shortcuts-modal";
import { DesktopSplitView } from "@/components/desktop/desktop-split-view";
import { DesktopStatusBar } from "@/components/desktop/desktop-status-bar";
import { SmartWorkCalculator } from "@/components/desktop/smart-work-calculator";
import { DesktopScratchpad } from "@/components/desktop/desktop-scratchpad";

const DESKTOP_CANCEL_REASON_PRESETS = [
  "Trùng lặp đầu việc khác",
  "Khách hàng thay đổi yêu cầu",
  "Tạm hoãn sang giai đoạn sau",
  "Không còn thuộc phạm vi Sprint hiện tại",
];

export default function DesktopWorkstationPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const notifyToast = useNotify();

  // Data states
  const [projects, setProjects] = useState<any[]>([]);
  const [currentProject, setCurrentProject] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [sprints, setSprints] = useState<any[]>([]);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [, setIsLoading] = useState(true);

  // Modals & Panels states
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isScratchpadOpen, setIsScratchpadOpen] = useState(false);
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);

  // New task form state
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState("MEDIUM");

  // Cancel task reason modal state (bắt buộc 3-1000 ký tự)
  const [cancelModalTaskId, setCancelModalTaskId] = useState<string | null>(null);
  const [cancelReasonInput, setCancelReasonInput] = useState("");
  const [cancelReasonError, setCancelReasonError] = useState("");
  const [submittingCancel, setSubmittingCancel] = useState(false);

  const loadProjectDetails = async (projectId: string) => {
    try {
      const [resTasks, resSprints] = await Promise.all([
        fetch(`/api/projects/${projectId}/tasks`),
        fetch(`/api/projects/${projectId}/sprints`),
      ]);

      if (resTasks.ok) {
        const tasksData = await resTasks.json();
        const tList = Array.isArray(tasksData) ? tasksData : tasksData.tasks || [];
        setTasks(tList);
        if (tList.length > 0 && !selectedTask) {
          setSelectedTask(tList[0]);
        }
      }

      if (resSprints.ok) {
        const sprintsData = await resSprints.json();
        setSprints(Array.isArray(sprintsData) ? sprintsData : sprintsData.sprints || []);
      }
    } catch (err) {
      console.error("Error loading project details:", err);
    }
  };

  // Fetch initial data
  const fetchData = async () => {
    try {
      setIsLoading(true);
      const resProjects = await fetch("/api/projects");
      if (resProjects.ok) {
        const pData = await resProjects.json();
        const pList = Array.isArray(pData) ? pData : pData.projects || [];
        setProjects(pList);
        if (pList.length > 0 && !currentProject) {
          setCurrentProject(pList[0]);
          loadProjectDetails(pList[0].id);
        }
      }

      const resTickets = await fetch("/api/tickets");
      if (resTickets.ok) {
        const tData = await resTickets.json();
        setTickets(Array.isArray(tData) ? tData : tData.tickets || []);
      }
    } catch (err) {
      console.error("Error loading desktop data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount: setState chỉ chạy sau await
    fetchData();
  }, []);

  // Update task status handler
  const handleUpdateTaskStatus = async (taskId: string, newStatus: string) => {
    const targetTask =
      tasks.find((t) => t.id === taskId) || (selectedTask?.id === taskId ? selectedTask : null);

    if (newStatus === "CANCELLED") {
      setCancelModalTaskId(taskId);
      setCancelReasonInput(targetTask?.cancelReason || "");
      setCancelReasonError("");
      return;
    }

    const prevStatus = targetTask?.status;
    try {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId ? { ...t, status: newStatus, cancelReason: null, cancelledAt: null } : t
        )
      );
      if (selectedTask?.id === taskId) {
        setSelectedTask((prev: any) => ({
          ...prev,
          status: newStatus,
          cancelReason: null,
          cancelledAt: null,
        }));
      }

      const projectId = targetTask?.projectId || currentProject?.id;
      const patchUrl = projectId ? `/api/projects/${projectId}/tasks/${taskId}` : `/api/tasks/${taskId}`;

      const res = await fetch(patchUrl, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        if (prevStatus) {
          setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: prevStatus } : t)));
          if (selectedTask?.id === taskId) {
            setSelectedTask((prev: any) => ({ ...prev, status: prevStatus }));
          }
        }
        notifyToast(errData?.error || "Không thể cập nhật trạng thái công việc");
        return;
      }

      const resData = await res.json().catch(() => null);
      if (resData?.task) {
        setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...resData.task } : t)));
        if (selectedTask?.id === taskId) {
          setSelectedTask((prev: any) => ({ ...prev, ...resData.task }));
        }
      }
    } catch (err) {
      console.error("Error updating status:", err);
      notifyToast("Lỗi kết nối khi cập nhật trạng thái công việc");
    }
  };

  const handleConfirmCancelTask = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!cancelModalTaskId) return;

    const trimmed = cancelReasonInput.trim();
    if (trimmed.length < CANCEL_REASON_MIN_LENGTH) {
      setCancelReasonError(
        `Vui lòng nhập lý do hủy tối thiểu ${CANCEL_REASON_MIN_LENGTH} ký tự (không tính khoảng trắng).`
      );
      return;
    }
    if (trimmed.length > CANCEL_REASON_MAX_LENGTH) {
      setCancelReasonError(`Lý do hủy không được vượt quá ${CANCEL_REASON_MAX_LENGTH} ký tự.`);
      return;
    }

    setSubmittingCancel(true);
    setCancelReasonError("");
    const taskId = cancelModalTaskId;
    const targetTask =
      tasks.find((t) => t.id === taskId) || (selectedTask?.id === taskId ? selectedTask : null);
    const projectId = targetTask?.projectId || currentProject?.id;
    const patchUrl = projectId ? `/api/projects/${projectId}/tasks/${taskId}` : `/api/tasks/${taskId}`;

    try {
      const res = await fetch(patchUrl, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED", cancelReason: trimmed }),
      });

      const resData = await res.json().catch(() => null);
      if (!res.ok) {
        setCancelReasonError(resData?.error || "Không thể hủy công việc này");
        return;
      }

      const updatedFields = resData?.task || {
        status: "CANCELLED",
        cancelReason: trimmed,
        cancelledAt: new Date().toISOString(),
      };
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...updatedFields } : t)));
      if (selectedTask?.id === taskId) {
        setSelectedTask((prev: any) => ({ ...prev, ...updatedFields }));
      }
      setCancelModalTaskId(null);
      setCancelReasonInput("");
      notifyToast({ message: "Đã chuyển công việc sang trạng thái Đã hủy", variant: "success" });
    } catch {
      setCancelReasonError("Lỗi kết nối máy chủ khi hủy công việc");
    } finally {
      setSubmittingCancel(false);
    }
  };

  // Create new task handler
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !currentProject) return;

    try {
      const res = await fetch(`/api/projects/${currentProject.id}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTaskTitle.trim(),
          description: newTaskDesc.trim(),
          priority: newTaskPriority,
          status: "TODO",
        }),
      });

      if (res.ok) {
        const resData = await res.json();
        const created = resData.task || resData;
        setTasks((prev) => [created, ...prev]);
        setSelectedTask(created);
        setNewTaskTitle("");
        setNewTaskDesc("");
        setIsCreateTaskModalOpen(false);
      } else {
        const errData = await res.json().catch(() => null);
        notifyToast(errData?.error || "Không thể tạo công việc mới");
      }
    } catch (err) {
      console.error("Error creating task:", err);
      notifyToast("Lỗi kết nối máy chủ khi tạo công việc");
    }
  };

  // Global Keyboard Shortcuts Event Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      const isInput =
        targetTag === "input" ||
        targetTag === "textarea" ||
        (e.target as HTMLElement)?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      if (e.altKey && e.key.toLowerCase() === "c") {
        e.preventDefault();
        setIsCalculatorOpen((prev) => !prev);
        return;
      }

      if (e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        setIsScratchpadOpen((prev) => !prev);
        return;
      }

      if ((e.key === "?" && !isInput) || ((e.ctrlKey || e.metaKey) && e.key === "/")) {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
        return;
      }

      if (
        e.key.toLowerCase() === "c" &&
        !isInput &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        !cancelModalTaskId
      ) {
        e.preventDefault();
        setIsCreateTaskModalOpen(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cancelModalTaskId]);

  return (
    <div className="h-screen w-screen flex flex-col bg-background text-foreground overflow-hidden select-none font-sans">
      {/* Top Workstation Header */}
      <header className="h-12 bg-surface border-b border-line px-4 flex items-center justify-between z-20 flex-shrink-0">
        {/* Brand & Project Selector */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-2 text-muted hover:text-foreground transition-colors cursor-pointer"
            title="Quay lại giao diện thông thường"
          >
            <div className="w-7 h-7 rounded-lg bg-[#251C53] flex items-center justify-center text-white font-bold text-xs shadow-sm border border-line">
              KZ
            </div>
            <span className="font-bold text-sm text-foreground hidden sm:inline">KZTEK Work</span>
          </button>

          <span className="text-muted/50">/</span>

          {/* Desktop Workstation Badge */}
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-2 border border-line text-foreground text-xs font-semibold shadow-2xs">
            <Monitor className="w-3.5 h-3.5 text-accent" />
            <span>Desktop Workstation</span>
          </div>

          {/* Project Dropdown */}
          {projects.length > 0 && (
            <Dropdown
              value={currentProject?.id || ""}
              options={projects.map((p) => ({
                label: `${p.name} (${p.key || "KZ"})`,
                value: p.id,
              }))}
              onChange={(e) => {
                const found = projects.find((p) => p.id === e.value);
                if (found) {
                  setCurrentProject(found);
                  loadProjectDetails(found.id);
                }
              }}
              placeholder="Chọn dự án"
              className="p-inputtext-sm h-8 text-xs font-medium bg-surface-2 border border-line rounded-lg"
            />
          )}
        </div>

        {/* Global Search / Command Palette Bar */}
        <div className="hidden md:flex items-center flex-1 max-w-md mx-4">
          <button
            type="button"
            onClick={() => setIsCommandPaletteOpen(true)}
            className="w-full inline-flex items-center justify-between px-3 py-1.5 bg-surface-2 hover:bg-surface-3 border border-line rounded-xl text-xs text-muted hover:text-foreground transition-all cursor-pointer"
            title="Mở bảng lệnh nhanh (Ctrl+K)"
          >
            <div className="inline-flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-accent" />
              <span>Tìm kiếm tác vụ, dự án, tickets hoặc gõ lệnh...</span>
            </div>
            <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-surface border border-line rounded text-foreground">
              Ctrl+K
            </kbd>
          </button>
        </div>

        {/* Right Tools Action Bar */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsCreateTaskModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--kz-accent-aa,var(--accent))] hover:bg-accent-hover text-white rounded-lg text-xs font-bold shadow-sm transition-colors cursor-pointer"
            title="Tạo công việc mới (Phím C)"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Việc mới</span>
            <kbd className="hidden lg:inline-block px-1 bg-white/20 border border-white/30 rounded text-[9px] font-mono text-white">
              C
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setIsCalculatorOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1 p-2 rounded-lg border transition-all cursor-pointer ${
              isCalculatorOpen
                ? "bg-accent-subtle border-accent/40 text-accent"
                : "bg-surface-2 border-line text-muted hover:bg-surface-3 hover:text-foreground"
            }`}
            title="Mở Máy Tính Nổi (Alt+C)"
          >
            <Calculator className="w-4 h-4" />
            <kbd className="hidden xl:inline-block px-1 py-0.2 text-[9px] font-mono bg-surface border border-line rounded text-muted">
              Alt+C
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setIsScratchpadOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1 p-2 rounded-lg border transition-all cursor-pointer ${
              isScratchpadOpen
                ? "bg-blue-500/15 border-blue-500/40 text-blue-600 dark:text-blue-400"
                : "bg-surface-2 border-line text-muted hover:bg-surface-3 hover:text-foreground"
            }`}
            title="Mở Ghi Chú Nhanh (Alt+S)"
          >
            <FileText className="w-4 h-4" />
            <kbd className="hidden xl:inline-block px-1 py-0.2 text-[9px] font-mono bg-surface border border-line rounded text-muted">
              Alt+S
            </kbd>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center justify-center p-2 rounded-lg bg-surface-2 border border-line text-muted hover:bg-surface-3 hover:text-foreground transition-colors cursor-pointer"
            title={theme === "dark" ? "Chuyển sang Chế độ Sáng" : "Chuyển sang Chế độ Tối"}
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-[#251C53]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsShortcutsOpen(true)}
            className="inline-flex items-center gap-1 p-2 rounded-lg bg-surface-2 border border-line text-muted hover:bg-surface-3 hover:text-foreground transition-colors cursor-pointer"
            title="Trợ giúp phím tắt (? / Ctrl+/)"
          >
            <HelpCircle className="w-4 h-4" />
            <kbd className="hidden xl:inline-block px-1 py-0.2 text-[9px] font-mono bg-surface border border-line rounded text-muted">
              ?
            </kbd>
          </button>
        </div>
      </header>

      {/* Main Dual-Pane Workstation Area */}
      <main className="flex-1 overflow-hidden relative flex">
        <DesktopSplitView
          project={currentProject}
          tasks={tasks}
          tickets={tickets}
          sprints={sprints}
          onSelectTask={(task) => setSelectedTask(task)}
          selectedTask={selectedTask}
          onOpenNewTask={() => setIsCreateTaskModalOpen(true)}
          onUpdateTaskStatus={handleUpdateTaskStatus}
        />

        {isCalculatorOpen && (
          <SmartWorkCalculator onClose={() => setIsCalculatorOpen(false)} />
        )}

        {isScratchpadOpen && (
          <DesktopScratchpad onClose={() => setIsScratchpadOpen(false)} />
        )}
      </main>

      {/* System Status Bar & Dock at Bottom */}
      <DesktopStatusBar
        currentProjectName={
          currentProject ? `${currentProject.name} (${currentProject.key || "KZ"})` : "KZTEK Work"
        }
        onToggleCalculator={() => setIsCalculatorOpen((prev) => !prev)}
        onToggleScratchpad={() => setIsScratchpadOpen((prev) => !prev)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
      />

      {/* Command Palette Modal */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenCalculator={() => setIsCalculatorOpen(true)}
        onOpenScratchpad={() => setIsScratchpadOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onOpenNewTask={() => setIsCreateTaskModalOpen(true)}
        projects={projects}
      />

      {/* Shortcuts Cheat Sheet Modal */}
      <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />

      {/* Quick New Task Modal */}
      <Dialog
        dismissableMask={true}
        closeOnEscape={true}
        visible={isCreateTaskModalOpen}
        onHide={() => setIsCreateTaskModalOpen(false)}
        header={
          <div className="flex items-center gap-2 text-base font-bold text-foreground">
            <Plus className="w-4 h-4 text-accent" />
            <span>Tạo Công Việc Nhanh Trên Máy Tính</span>
          </div>
        }
        className="w-full max-w-lg border border-line bg-surface rounded-2xl shadow-2xl overflow-hidden"
        contentClassName="p-5"
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="quickTaskTitle" className="text-xs font-semibold text-foreground">
              Tiêu đề công việc *
            </Label>
            <Input
              id="quickTaskTitle"
              required
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Nhập tiêu đề công việc..."
              className="text-xs h-9"
              autoFocus
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="quickTaskDesc" className="text-xs font-semibold text-foreground">
              Mô tả chi tiết
            </Label>
            <Textarea
              id="quickTaskDesc"
              rows={3}
              value={newTaskDesc}
              onChange={(e) => setNewTaskDesc(e.target.value)}
              placeholder="Mô tả công việc cần làm..."
              className="text-xs"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="quickTaskPriority" className="text-xs font-semibold text-foreground">
              Độ ưu tiên
            </Label>
            <Dropdown
              id="quickTaskPriority"
              value={newTaskPriority}
              options={[
                { label: "Thấp (Low)", value: "LOW" },
                { label: "Trung bình (Medium)", value: "MEDIUM" },
                { label: "Cao (High)", value: "HIGH" },
                { label: "Khẩn cấp (Urgent)", value: "URGENT" },
              ]}
              onChange={(e) => setNewTaskPriority(e.value)}
              className="w-full h-9 text-xs bg-surface-2 border border-line rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCreateTaskModalOpen(false)}
              className="text-xs cursor-pointer"
            >
              <span>Hủy</span>
              <kbd className="px-1.5 py-0.5 text-[9px] font-mono bg-surface-2 border border-line rounded text-muted">
                Esc
              </kbd>
            </Button>
            <Button type="submit" size="sm" className="text-xs font-bold shadow-sm cursor-pointer">
              <span>Tạo công việc</span>
              <kbd className="px-1.5 py-0.5 text-[9px] font-mono bg-white/20 border border-white/30 rounded text-white">
                Enter
              </kbd>
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Cancel Task Reason Modal (Bắt buộc nhập cancelReason 3-1000 ký tự) */}
      <Dialog
        dismissableMask={true}
        closeOnEscape={true}
        visible={Boolean(cancelModalTaskId)}
        onHide={() => {
          if (!submittingCancel) {
            setCancelModalTaskId(null);
            setCancelReasonError("");
          }
        }}
        header={
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Ban className="w-4 h-4 text-[var(--danger)]" />
            <span>Xác Nhận Hủy Công Việc</span>
          </div>
        }
        className="w-full max-w-md border border-line bg-surface rounded-2xl shadow-2xl overflow-hidden"
        contentClassName="p-5"
      >
        <form onSubmit={handleConfirmCancelTask} className="space-y-3.5">
          <p className="text-xs text-muted leading-relaxed">
            Vui lòng nhập lý do hủy công việc ({CANCEL_REASON_MIN_LENGTH}–{CANCEL_REASON_MAX_LENGTH}{" "}
            ký tự). Công việc đã hủy sẽ được loại trừ khỏi chỉ số quá hạn &amp; KPI.
          </p>

          <div className="flex flex-wrap gap-1.5">
            {DESKTOP_CANCEL_REASON_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setCancelReasonInput(preset);
                  setCancelReasonError("");
                }}
                className="inline-flex items-center rounded-lg border border-line bg-surface-2 hover:bg-surface-3 px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <Label htmlFor="desktopCancelReason" className="text-xs font-semibold text-foreground">
              Lý do hủy *
            </Label>
            <Textarea
              id="desktopCancelReason"
              rows={3}
              value={cancelReasonInput}
              onChange={(e) => {
                setCancelReasonInput(e.target.value);
                if (cancelReasonError) setCancelReasonError("");
              }}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                  e.preventDefault();
                  handleConfirmCancelTask();
                }
              }}
              maxLength={CANCEL_REASON_MAX_LENGTH}
              placeholder="Nhập lý do hủy cụ thể..."
              className="text-xs"
              autoFocus
            />
            <div className="flex items-center justify-between text-[10px] text-muted">
              <span className="text-[var(--danger)] font-medium">{cancelReasonError}</span>
              <span className="font-mono">
                {cancelReasonInput.trim().length}/{CANCEL_REASON_MAX_LENGTH}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={submittingCancel}
              onClick={() => {
                setCancelModalTaskId(null);
                setCancelReasonError("");
              }}
              className="text-xs cursor-pointer"
            >
              <span>Quay lại</span>
              <kbd className="px-1.5 py-0.5 text-[9px] font-mono bg-surface-2 border border-line rounded text-muted">
                Esc
              </kbd>
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              disabled={submittingCancel}
              className="text-xs font-bold cursor-pointer"
            >
              <span>{submittingCancel ? "Đang hủy..." : "Xác nhận hủy"}</span>
              <kbd className="px-1.5 py-0.5 text-[9px] font-mono bg-white/20 border border-white/30 rounded text-white">
                Ctrl+Enter
              </kbd>
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
