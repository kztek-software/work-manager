import { memo } from "react";
import { Calendar, MessageSquare, CheckSquare, AlertTriangle, Plus, Phone, GitPullRequest, GitMerge, GitPullRequestDraft, GitPullRequestClosed, GitCommitHorizontal } from "lucide-react";
import { summarizeTaskGit } from "@/lib/github/task-git-summary";
import { descriptionToPlainText } from "@/lib/task-description";
import { format } from "date-fns";
import type { TaskDto, MemberDto, TaskProjectTag } from "@/lib/types";
import { priorityMeta, typeMeta } from "@/lib/constants";
import { Avatar, AvatarFallback, initials } from "@/components/ui/avatar";
import { isTaskOverdue } from "./list-view/list-model";
import { PriorityIcon } from "./priority-icon";
import { TypeIcon } from "./type-icon";
import { AssigneeQuickSelect } from "./assignee-quick-select";
import { isTicketTask } from "@/lib/ticket-status";

function TaskCardComponent({
  task,
  overlay,
  members,
  onAssign,
  projectTag,
}: {
  task: TaskDto;
  overlay?: boolean;
  members?: MemberDto[];
  onAssign?: (taskId: string, userId: string | null) => void;
  // Chỉ truyền khi Board đang xem nhiều dự án — hiển thị mã dự án để phân biệt
  projectTag?: TaskProjectTag;
}) {
  const priority = priorityMeta(task.priority);
  const type = typeMeta(task.type);
  const subtasks = task.subtasks ?? [];
  const labels = task.labels ?? [];
  const doneSubtasks = subtasks.filter((s) => s.done).length;
  const isOverdue = isTaskOverdue(task);
  const isTicket = isTicketTask(task);
  const description = descriptionToPlainText(task.description);

  const taskKey = projectTag ? `${projectTag.key}-${task.number}` : `#${task.number}`;
  const isDone = task.status === "DONE";

  // The avatar/assignee slot doubles as a quick-assign trigger when members + onAssign are wired in.
  const assigneeSlot = task.assignee ? (
    <Avatar className="h-6 w-6 shrink-0" title={`Phụ trách: ${task.assignee.name}`}>
      <AvatarFallback color={task.assignee.avatarColor} className="text-[9.5px] font-bold">
        {initials(task.assignee.name)}
      </AvatarFallback>
    </Avatar>
  ) : (
    <div
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-dashed border-line-strong text-muted/70"
      title="Chưa giao"
    >
      <Plus className="h-3 w-3" />
    </div>
  );

  const metaChip = "inline-flex items-center gap-0.5 text-[11px] font-semibold text-muted";

  return (
    <div
      className={`group relative rounded-md p-3 transition-colors ${
        overlay
          ? "rotate-2 bg-board-card shadow-2xl shadow-black/60 ring-2 ring-accent cursor-grabbing z-50"
          : "bg-board-card hover:bg-board-card-hover shadow-[0_1px_1px_rgba(0,0,0,0.25),0_0_1px_rgba(0,0,0,0.31)] cursor-grab active:cursor-grabbing"
      }`}
    >
      {/* Tiêu đề — dòng đầu thẻ như Jira */}
      <h3
        className="text-[13px] sm:text-[13.5px] font-normal text-foreground leading-snug line-clamp-3 [overflow-wrap:anywhere]"
        title={
          description
            ? `${task.title}\n\n📄 Mô tả: ${description.length > 250 ? description.slice(0, 250) + "..." : description}`
            : task.title
        }
      >
        {task.title}
      </h3>

      {/* Nhãn dạng lozenge viết hoa */}
      {(isTicket || labels.length > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-1">
          {isTicket && (
            <span className="rounded-[3px] px-1 py-px text-[10px] font-bold uppercase leading-4 bg-kz-orange text-white">Ticket KH</span>
          )}
          {labels.slice(0, 3).map(({ label }) => (
            <span
              key={label.id}
              title={label.name}
              className="max-w-full truncate rounded-[3px] px-1 py-px text-[10px] font-bold uppercase leading-4 tracking-wide"
              style={{ backgroundColor: `${label.color}33`, color: label.color }}
            >
              {label.name}
            </span>
          ))}
          {labels.length > 3 && <span className="text-[10px] font-bold text-muted">+{labels.length - 3}</span>}
        </div>
      )}

      {(task.contactName || task.contactPhone) && (
        <div
          className="mt-2 flex items-center gap-1 text-[11px] text-muted"
          title={`Người liên hệ: ${task.contactName || ""} ${task.contactPhone ? `(${task.contactPhone})` : ""}`}
        >
          <Phone className="h-3 w-3 shrink-0" />
          <span className="truncate">{task.contactName || task.contactPhone}</span>
        </div>
      )}

      {/* Hàng dưới: loại + mã việc | chỉ số + ưu tiên + người phụ trách */}
      <div className="mt-2.5 flex items-center gap-2">
        <div className="flex min-w-0 items-center gap-1.5" title={`Loại công việc: ${type.label}`}>
          <TypeIcon type={task.type} size="md" />
          <span
            className={`truncate text-[11.5px] font-semibold text-muted ${isDone ? "line-through" : ""}`}
            title={projectTag ? `${projectTag.name} · ${taskKey}` : taskKey}
          >
            {taskKey}
          </span>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {task.dueDate && (
            <span
              className={`inline-flex items-center gap-0.5 rounded-[3px] px-1 text-[11px] font-semibold ${
                isOverdue ? "bg-accent-subtle text-accent" : "text-muted"
              }`}
              title={isOverdue ? "Quá hạn" : "Hạn chót"}
            >
              {isOverdue ? <AlertTriangle className="h-3 w-3" /> : <Calendar className="h-3 w-3" />}
              {format(new Date(task.dueDate), "dd/MM")}
            </span>
          )}

          {task._count.comments > 0 && (
            <span className={metaChip} title={`${task._count.comments} bình luận`}>
              <MessageSquare className="h-3 w-3" />
              {task._count.comments}
            </span>
          )}

          {subtasks.length > 0 && (
            <span
              className={`${metaChip} ${doneSubtasks === subtasks.length ? "text-emerald-500" : ""}`}
              title={`Việc con: ${doneSubtasks}/${subtasks.length}`}
            >
              <CheckSquare className="h-3 w-3" />
              {doneSubtasks}/{subtasks.length}
            </span>
          )}

          <GitChips task={task} />

          {task.storyPoints != null && (
            <span
              className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-surface-3 px-1.5 text-[10.5px] font-bold text-muted-light"
              title={`${task.storyPoints} story points`}
            >
              {task.storyPoints}
            </span>
          )}

          <span title={`Độ ưu tiên: ${priority.label}`} className="inline-flex">
            <PriorityIcon priority={task.priority} className="h-4 w-4" />
          </span>

          {members && onAssign ? (
            <AssigneeQuickSelect
              taskId={task.id}
              currentAssigneeId={task.assigneeId ?? null}
              currentAssignee={task.assignee ?? null}
              members={members}
              onAssign={onAssign}
            />
          ) : (
            assigneeSlot
          )}
        </div>
      </div>
    </div>
  );
}

const PR_CHIP = {
  OPEN: { Icon: GitPullRequest, label: "PR đang mở", cls: "bg-kz-navy-2 text-white" },
  MERGED: { Icon: GitMerge, label: "PR đã merge", cls: "bg-kz-lavender text-kz-navy" },
  DRAFT: { Icon: GitPullRequestDraft, label: "PR nháp", cls: "text-muted" },
  CLOSED: { Icon: GitPullRequestClosed, label: "PR đã đóng", cls: "text-muted" },
} as const;

/** Chip GitHub trên thẻ: trạng thái PR tiêu biểu + số commit đã liên kết. */
function GitChips({ task }: { task: TaskDto }) {
  const g = summarizeTaskGit(task.gitLinks, task._count?.gitLinks);
  if (!g.prState && !g.commits) return null;
  const chip = g.prState ? PR_CHIP[g.prState] : null;
  return (
    <>
      {chip && (
        <span
          title={`${chip.label}${g.prCount > 1 ? ` (${g.prCount} PR)` : ""}`}
          className={`inline-flex items-center gap-0.5 rounded-[3px] px-1 text-[11px] font-semibold ${chip.cls}`}
        >
          <chip.Icon className="h-3 w-3" />
          {g.prCount > 1 ? g.prCount : null}
        </span>
      )}
      {g.commits > 0 && (
        <span
          title={`${g.commits} commit GitHub`}
          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-muted"
        >
          <GitCommitHorizontal className="h-3 w-3" />
          {g.commits}
        </span>
      )}
    </>
  );
}

const gitKey = (t: TaskDto) =>
  `${(t.gitLinks ?? []).map((l) => `${l.pullRequest?.state}${l.pullRequest?.draft ? "d" : ""}`).join(",")}|${t._count?.gitLinks ?? 0}`;

export const TaskCard = memo(TaskCardComponent, (prev, next) => {
  return (
    prev.overlay === next.overlay &&
    prev.task.id === next.task.id &&
    prev.task.title === next.task.title &&
    prev.task.status === next.task.status &&
    prev.task.priority === next.task.priority &&
    prev.task.position === next.task.position &&
    prev.task.dueDate === next.task.dueDate &&
    prev.task.storyPoints === next.task.storyPoints &&
    prev.task.assigneeId === next.task.assigneeId &&
    prev.task.contactName === next.task.contactName &&
    prev.task.contactPhone === next.task.contactPhone &&
    prev.task._count?.comments === next.task._count?.comments &&
    gitKey(prev.task) === gitKey(next.task) &&
    prev.task.subtasks?.length === next.task.subtasks?.length &&
    prev.task.labels?.length === next.task.labels?.length &&
    prev.members === next.members &&
    prev.onAssign === next.onAssign &&
    prev.projectTag === next.projectTag
  );
});
