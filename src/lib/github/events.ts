import { prisma } from "@/lib/prisma";
import { clearInstallationTokenCache } from "@/lib/github/auth";
import {
  loadRepoContext,
  normalizePullRequest,
  processBranch,
  processBranchDeleted,
  processCommit,
  processPullRequest,
  processReview,
  refreshRepoMeta,
  type GithubPullPayload,
} from "@/lib/github/processor";

/** Sự kiện webhook được nhận và lưu. Branch tạo/xóa đi theo `push` (created/deleted) nên không cần `create`/`delete`. */
export const HANDLED_EVENTS = new Set([
  "push",
  "pull_request",
  "pull_request_review",
  "installation",
  "installation_repositories",
]);

type RepoPayload = { id: number; full_name: string; default_branch?: string; html_url: string; private?: boolean };

type PushPayload = {
  ref: string;
  after: string;
  created: boolean;
  deleted: boolean;
  repository: RepoPayload;
  sender?: { login: string };
  commits?: {
    id: string;
    message: string;
    timestamp: string;
    url: string;
    distinct?: boolean;
    author?: { name?: string; email?: string; username?: string };
  }[];
};

type PullPayload = { action: string; pull_request: GithubPullPayload; repository: RepoPayload };
type ReviewPayload = {
  action: string;
  review: { state: string; user?: { login: string } | null };
  pull_request: GithubPullPayload;
  repository: RepoPayload;
};
type InstallationReposPayload = {
  action: "added" | "removed";
  repositories_added?: { id: number }[];
  repositories_removed?: { id: number }[];
};

/** Kết quả: DONE (đã xử lý) | IGNORED (không liên quan, vd repo chưa gắn project). Lỗi → throw để worker thử lại. */
export async function dispatchGithubEvent(event: string, payload: unknown): Promise<"DONE" | "IGNORED"> {
  switch (event) {
    case "push":
      return handlePush(payload as PushPayload);
    case "pull_request":
      return handlePull(payload as PullPayload);
    case "pull_request_review":
      return handleReview(payload as ReviewPayload);
    case "installation_repositories":
      return handleInstallationRepos(payload as InstallationReposPayload);
    case "installation":
      return handleInstallation(payload as { action: string });
    default:
      return "IGNORED";
  }
}

async function handlePush(p: PushPayload): Promise<"DONE" | "IGNORED"> {
  if (!p.ref?.startsWith("refs/heads/")) return "IGNORED"; // bỏ qua tag
  const ctx = await loadRepoContext(p.repository.id);
  if (!ctx) return "IGNORED";
  await refreshRepoMeta(ctx, p.repository);
  const branch = p.ref.slice("refs/heads/".length);

  if (p.deleted) {
    await processBranchDeleted(ctx, branch);
    return "DONE";
  }
  const branchTasks = await processBranch(ctx, branch, p.after, p.sender?.login);
  for (const c of p.commits ?? []) {
    if (c.distinct === false) continue; // commit đã có ở branch khác (merge/rebase) → không tính lại
    await processCommit(
      ctx,
      {
        sha: c.id,
        message: c.message,
        authorName: c.author?.name,
        authorEmail: c.author?.email,
        authorLogin: c.author?.username,
        htmlUrl: c.url,
        committedAt: new Date(c.timestamp),
      },
      branch,
      branchTasks,
    );
  }
  return "DONE";
}

const PR_ACTIONS = new Set(["opened", "reopened", "edited", "closed", "ready_for_review", "converted_to_draft", "synchronize"]);

async function handlePull(p: PullPayload): Promise<"DONE" | "IGNORED"> {
  if (!PR_ACTIONS.has(p.action)) return "IGNORED";
  const ctx = await loadRepoContext(p.repository.id);
  if (!ctx) return "IGNORED";
  await refreshRepoMeta(ctx, p.repository);
  await processPullRequest(ctx, normalizePullRequest(p.pull_request), p.pull_request.merged_by?.login ?? null);
  return "DONE";
}

async function handleReview(p: ReviewPayload): Promise<"DONE" | "IGNORED"> {
  if (p.action !== "submitted") return "IGNORED";
  const ctx = await loadRepoContext(p.repository.id);
  if (!ctx) return "IGNORED";
  await processReview(ctx, normalizePullRequest(p.pull_request), p.review.state, p.review.user?.login ?? null);
  return "DONE";
}

async function handleInstallationRepos(p: InstallationReposPayload): Promise<"DONE" | "IGNORED"> {
  const removed = (p.repositories_removed ?? []).map((r) => String(r.id));
  const added = (p.repositories_added ?? []).map((r) => String(r.id));
  if (removed.length) await prisma.gitRepository.updateMany({ where: { githubId: { in: removed } }, data: { isActive: false } });
  if (added.length) await prisma.gitRepository.updateMany({ where: { githubId: { in: added } }, data: { isActive: true } });
  return "DONE";
}

async function handleInstallation(p: { action: string }): Promise<"DONE" | "IGNORED"> {
  if (p.action === "deleted" || p.action === "suspend") {
    await prisma.gitRepository.updateMany({ data: { isActive: false } });
    await prisma.systemSetting.update({ where: { id: "default" }, data: { githubInstallationId: null } }).catch(() => {});
    clearInstallationTokenCache();
    return "DONE";
  }
  if (p.action === "unsuspend") {
    clearInstallationTokenCache();
    return "DONE";
  }
  return "IGNORED";
}
