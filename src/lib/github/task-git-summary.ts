/**
 * Tóm tắt GitHub cho thẻ task trên board (Phase 3.2): trạng thái PR + số commit.
 * Dùng chung cho các `taskInclude` của API trả TaskDto — không import prisma để dùng được ở client.
 */

/** Chỉ lấy trạng thái các PR đã liên kết (nhẹ, không kéo tiêu đề/mô tả). */
export const TASK_GIT_PR_INCLUDE = {
  where: { kind: "PULL_REQUEST" },
  select: { pullRequest: { select: { state: true, draft: true, reviewState: true } } },
} as const;

/** Dùng trong `_count.select.gitLinks`: chỉ đếm liên kết commit. */
export const TASK_GIT_COMMIT_COUNT = { where: { kind: "COMMIT" } } as const;

export type TaskGitPrLite = { pullRequest: { state: string; draft: boolean; reviewState?: string | null } | null };

export type TaskGitSummary = {
  /** Trạng thái tiêu biểu: có PR mở (không nháp) > đã merge > nháp > đã đóng */
  prState: "OPEN" | "MERGED" | "DRAFT" | "CLOSED" | null;
  prCount: number;
  commits: number;
};

export function summarizeTaskGit(gitLinks: TaskGitPrLite[] | undefined, commitCount: number | undefined): TaskGitSummary {
  const prs = (gitLinks ?? []).map((l) => l.pullRequest).filter((p): p is NonNullable<typeof p> => !!p);
  const has = (fn: (p: (typeof prs)[number]) => boolean) => prs.some(fn);
  const prState = has((p) => p.state === "OPEN" && !p.draft)
    ? "OPEN"
    : has((p) => p.state === "MERGED")
      ? "MERGED"
      : has((p) => p.state === "OPEN")
        ? "DRAFT"
        : prs.length
          ? "CLOSED"
          : null;
  return { prState, prCount: prs.length, commits: commitCount ?? 0 };
}

type SprintTaskLite = { id: string; number: number; title: string; status: string; gitLinks?: TaskGitPrLite[] };

export type SprintGitSummary = {
  prOpen: number;
  prMerged: number;
  prDraft: number;
  /** PR mở (không nháp) chưa được duyệt */
  prAwaitingReview: number;
  /** PR mở đang bị yêu cầu sửa */
  prChangesRequested: number;
  /** Số task có ít nhất 1 PR liên kết */
  tasksWithPr: number;
  /** Task đã DONE nhưng còn PR mở → có thể đóng sớm / quên merge */
  doneWithOpenPr: SprintTaskLite[];
  /** Task có PR đã merge nhưng chưa DONE → có thể quên chuyển trạng thái */
  mergedNotDone: SprintTaskLite[];
};

/** Tổng hợp PR GitHub của các task trong sprint (Phase 3.3). PR gắn nhiều task chỉ đếm theo từng task. */
export function summarizeSprintGit(tasks: SprintTaskLite[]): SprintGitSummary {
  const out: SprintGitSummary = {
    prOpen: 0, prMerged: 0, prDraft: 0, prAwaitingReview: 0, prChangesRequested: 0, tasksWithPr: 0,
    doneWithOpenPr: [], mergedNotDone: [],
  };
  for (const t of tasks) {
    const prs = (t.gitLinks ?? []).map((l) => l.pullRequest).filter((p): p is NonNullable<typeof p> => !!p);
    if (!prs.length) continue;
    out.tasksWithPr++;
    let hasOpen = false;
    let hasMerged = false;
    for (const p of prs) {
      if (p.state === "MERGED") {
        out.prMerged++;
        hasMerged = true;
      } else if (p.state === "OPEN" && p.draft) {
        out.prDraft++;
        hasOpen = true;
      } else if (p.state === "OPEN") {
        out.prOpen++;
        hasOpen = true;
        if (p.reviewState === "CHANGES_REQUESTED") out.prChangesRequested++;
        else if (p.reviewState !== "APPROVED") out.prAwaitingReview++;
      }
    }
    if (t.status === "DONE" && hasOpen) out.doneWithOpenPr.push(t);
    if (t.status !== "DONE" && hasMerged && !hasOpen) out.mergedNotDone.push(t);
  }
  return out;
}
