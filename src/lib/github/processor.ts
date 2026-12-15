import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { publish } from "@/lib/bus";
import { statusMeta } from "@/lib/constants";
import { notifyAdminGroup, notifyTaskGitEvent, notifyTaskStatusChanged } from "@/lib/notifications";
import { extractTaskRefs, type TaskRef } from "@/lib/github/task-ref";

/**
 * Xử lý dữ liệu GitHub (từ webhook hoặc đồng bộ định kỳ) → upsert branch/commit/PR, gắn với task, tự chuyển trạng thái.
 * Mọi thao tác idempotent: webhook gửi lại hoặc đồng bộ chạy chồng lên webhook không tạo bản ghi trùng.
 *
 * Rule chuyển trạng thái (chỉ tiến, không bao giờ lùi; tắt được theo từng cặp project–repo bằng autoTransition):
 *  - Branch / commit nhắc tới task      → IN_PROGRESS
 *  - PR mở (không draft)                 → IN_REVIEW
 *  - PR merge vào default branch có "fixes KEY-n", hoặc commit "fixes KEY-n" lên default branch → DONE
 */

// ---------------------------------------------------------------------------
// Kiểu dữ liệu chuẩn hóa (dùng chung cho payload webhook và REST API)
// ---------------------------------------------------------------------------

export type NormalizedCommit = {
  sha: string;
  message: string;
  authorName?: string | null;
  authorEmail?: string | null;
  authorLogin?: string | null;
  htmlUrl: string;
  committedAt: Date;
};

export type NormalizedPullRequest = {
  githubId: string;
  number: number;
  title: string;
  body: string | null;
  state: "OPEN" | "CLOSED" | "MERGED";
  draft: boolean;
  headRef: string;
  baseRef: string;
  authorLogin: string | null;
  htmlUrl: string;
  additions?: number | null;
  deletions?: number | null;
  openedAt: Date;
  mergedAt: Date | null;
  closedAt: Date | null;
};

/** Pull request ở dạng GitHub trả về (webhook `pull_request` và REST `/pulls` giống nhau). */
export type GithubPullPayload = {
  id: number;
  number: number;
  title: string;
  body: string | null;
  state: "open" | "closed";
  draft?: boolean;
  merged?: boolean;
  merged_at: string | null;
  closed_at: string | null;
  created_at: string;
  html_url: string;
  head: { ref: string };
  base: { ref: string };
  user: { login: string } | null;
  /** Chỉ có ở webhook khi PR đã merge */
  merged_by?: { login: string } | null;
  additions?: number;
  deletions?: number;
};

export function normalizePullRequest(p: GithubPullPayload): NormalizedPullRequest {
  return {
    githubId: String(p.id),
    number: p.number,
    title: p.title,
    body: p.body,
    state: p.merged_at || p.merged ? "MERGED" : p.state === "closed" ? "CLOSED" : "OPEN",
    draft: !!p.draft,
    headRef: p.head.ref,
    baseRef: p.base.ref,
    authorLogin: p.user?.login ?? null,
    htmlUrl: p.html_url,
    additions: p.additions ?? null,
    deletions: p.deletions ?? null,
    openedAt: new Date(p.created_at),
    mergedAt: p.merged_at ? new Date(p.merged_at) : null,
    closedAt: p.closed_at ? new Date(p.closed_at) : null,
  };
}

// ---------------------------------------------------------------------------
// Ngữ cảnh repo: repo đã gắn với project nào, key nào được nhận diện
// ---------------------------------------------------------------------------

export type RepoContext = {
  repositoryId: string;
  fullName: string;
  defaultBranch: string;
  htmlUrl: string;
  /** KEY (viết hoa) → project */
  projectsByKey: Map<string, { id: string; autoTransition: boolean }>;
  /** true khi là đồng bộ bù/backfill: vẫn chuyển trạng thái + ghi Activity nhưng không gửi thông báo cá nhân/nhóm */
  silent: boolean;
  /** cache tra user theo GitHub login trong 1 lần xử lý */
  userCache: Map<string, string | null>;
};

/** Trả null nếu repo chưa được gắn với project nào (sự kiện sẽ bị bỏ qua). */
export async function loadRepoContext(githubRepoId: string | number, silent = false): Promise<RepoContext | null> {
  const repo = await prisma.gitRepository.findUnique({
    where: { githubId: String(githubRepoId) },
    include: { projects: { include: { project: { select: { id: true, key: true } } } } },
  });
  if (!repo || !repo.isActive || repo.projects.length === 0) return null;
  return {
    repositoryId: repo.id,
    fullName: repo.fullName,
    defaultBranch: repo.defaultBranch,
    htmlUrl: repo.htmlUrl,
    projectsByKey: new Map(
      repo.projects.map((pr) => [pr.project.key.toUpperCase(), { id: pr.project.id, autoTransition: pr.autoTransition }]),
    ),
    silent,
    userCache: new Map(),
  };
}

/** Cập nhật tên / default branch khi repo đổi (payload webhook luôn kèm `repository`). */
export async function refreshRepoMeta(
  ctx: RepoContext,
  repo: { full_name: string; default_branch?: string; html_url: string; private?: boolean },
) {
  const defaultBranch = repo.default_branch || ctx.defaultBranch;
  if (repo.full_name === ctx.fullName && defaultBranch === ctx.defaultBranch && repo.html_url === ctx.htmlUrl) return;
  await prisma.gitRepository.update({
    where: { id: ctx.repositoryId },
    data: { fullName: repo.full_name, defaultBranch, htmlUrl: repo.html_url, isPrivate: repo.private ?? undefined },
  });
  ctx.fullName = repo.full_name;
  ctx.defaultBranch = defaultBranch;
  ctx.htmlUrl = repo.html_url;
}

// ---------------------------------------------------------------------------
// Tra cứu
// ---------------------------------------------------------------------------

type TaskHit = { id: string; projectId: string; number: number; status: string; key: string; closing: boolean };

async function resolveTasks(ctx: RepoContext, refs: TaskRef[]): Promise<TaskHit[]> {
  const conds = refs
    .map((r) => ({ r, p: ctx.projectsByKey.get(r.key) }))
    .filter((x): x is { r: TaskRef; p: { id: string; autoTransition: boolean } } => !!x.p);
  if (conds.length === 0) return [];
  const tasks = await prisma.task.findMany({
    where: { OR: conds.map(({ r, p }) => ({ projectId: p.id, number: r.number })) },
    select: { id: true, projectId: true, number: true, status: true },
  });
  return tasks.map((t) => {
    const c = conds.find(({ r, p }) => p.id === t.projectId && r.number === t.number)!;
    return { ...t, key: c.r.key, closing: c.r.closing };
  });
}

function refsIn(ctx: RepoContext, texts: (string | null | undefined)[]) {
  return extractTaskRefs(texts, ctx.projectsByKey.keys());
}

/** User work-manager theo GitHub login (githubLogin lưu chữ thường). */
async function userIdByLogin(ctx: RepoContext, login: string | null | undefined): Promise<string | null> {
  if (!login) return null;
  const k = login.toLowerCase();
  if (!ctx.userCache.has(k)) {
    const u = await prisma.user.findUnique({ where: { githubLogin: k }, select: { id: true, isActive: true } });
    ctx.userCache.set(k, u?.isActive ? u.id : null);
  }
  return ctx.userCache.get(k) ?? null;
}

const BOT_EMAIL = "github-bot@system.local";
let botUserId: string | null = null;

/**
 * User hệ thống đứng tên các thay đổi tự động khi tác giả chưa liên kết GitHub (Activity.actorId bắt buộc).
 * Tạo lười lần đầu cần; bị khóa (isActive=false) và mật khẩu không dùng được → không đăng nhập được.
 */
export async function getGithubBotUserId(): Promise<string> {
  if (botUserId) return botUserId;
  const u = await prisma.user.upsert({
    where: { email: BOT_EMAIL },
    update: {},
    create: {
      name: "GitHub",
      email: BOT_EMAIL,
      passwordHash: `disabled:${crypto.randomBytes(24).toString("hex")}`,
      isActive: false,
      role: "VIEWER",
      title: "Tài khoản hệ thống (tích hợp GitHub)",
      avatarColor: "#251C53",
    },
    select: { id: true },
  });
  botUserId = u.id;
  return u.id;
}

// ---------------------------------------------------------------------------
// Upsert dữ liệu git
// ---------------------------------------------------------------------------

export async function upsertBranch(ctx: RepoContext, name: string, headSha: string | null) {
  return prisma.gitBranch.upsert({
    where: { repositoryId_name: { repositoryId: ctx.repositoryId, name } },
    update: { headSha: headSha ?? undefined, deletedAt: null },
    create: {
      repositoryId: ctx.repositoryId,
      name,
      headSha,
      htmlUrl: `${ctx.htmlUrl}/tree/${name.split("/").map(encodeURIComponent).join("/")}`,
    },
    select: { id: true },
  });
}

export async function upsertCommit(ctx: RepoContext, c: NormalizedCommit) {
  const userId = await userIdByLogin(ctx, c.authorLogin);
  return prisma.gitCommit.upsert({
    where: { repositoryId_sha: { repositoryId: ctx.repositoryId, sha: c.sha } },
    update: { userId: userId ?? undefined },
    create: {
      repositoryId: ctx.repositoryId,
      sha: c.sha,
      message: c.message.slice(0, 10_000),
      authorName: c.authorName ?? null,
      authorEmail: c.authorEmail ?? null,
      authorLogin: c.authorLogin ?? null,
      userId,
      htmlUrl: c.htmlUrl,
      committedAt: c.committedAt,
    },
    select: { id: true, userId: true },
  });
}

type LinkTarget = { kind: "BRANCH"; branchId: string } | { kind: "COMMIT"; commitId: string } | { kind: "PULL_REQUEST"; pullRequestId: string };

/** Gắn task với branch/commit/PR. Trả true nếu là liên kết mới. Không hạ `closing` của liên kết đã có. */
async function linkTask(taskId: string, target: LinkTarget, closing = false): Promise<boolean> {
  const where =
    target.kind === "BRANCH"
      ? { taskId_branchId: { taskId, branchId: target.branchId } }
      : target.kind === "COMMIT"
        ? { taskId_commitId: { taskId, commitId: target.commitId } }
        : { taskId_pullRequestId: { taskId, pullRequestId: target.pullRequestId } };
  const existing = await prisma.taskGitLink.findUnique({ where, select: { id: true, closing: true } });
  if (existing) {
    if (closing && !existing.closing) await prisma.taskGitLink.update({ where: { id: existing.id }, data: { closing: true } });
    return false;
  }
  try {
    await prisma.taskGitLink.create({ data: { taskId, ...target, closing, source: "AUTO" } });
    return true;
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") return false; // chạy đồng thời với webhook khác
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Chuyển trạng thái
// ---------------------------------------------------------------------------

const STATUS_RANK: Record<string, number> = { BACKLOG: 0, TODO: 1, IN_PROGRESS: 2, IN_REVIEW: 3, DONE: 4 };

async function advanceTask(
  ctx: RepoContext,
  task: TaskHit,
  target: "IN_PROGRESS" | "IN_REVIEW" | "DONE",
  actorUserId: string | null,
  reason: string,
) {
  const project = [...ctx.projectsByKey.values()].find((p) => p.id === task.projectId);
  if (!project?.autoTransition) return;
  const current = await prisma.task.findUnique({ where: { id: task.id }, select: { status: true } });
  if (!current || (STATUS_RANK[current.status] ?? 0) >= STATUS_RANK[target]) return;

  const actorId = actorUserId ?? (await getGithubBotUserId());
  // updateMany có điều kiện status cũ: nếu người dùng vừa đổi tay thì không ghi đè
  const res = await prisma.task.updateMany({
    where: { id: task.id, status: current.status },
    data: { status: target, completedAt: target === "DONE" ? new Date() : null },
  });
  if (res.count === 0) return;

  await prisma.activity.create({
    data: {
      taskId: task.id,
      actorId,
      action: "STATUS_CHANGED",
      detail: `chuyển trạng thái từ ${statusMeta(current.status).label} sang ${statusMeta(target).label} (GitHub: ${reason})`,
    },
  });
  publish(task.projectId, { type: "TASK_CHANGED", taskId: task.id, actorId });
  if (!ctx.silent) {
    notifyAdminGroup({ kind: "TASK_STATUS", changes: [{ taskId: task.id, oldStatus: current.status, newStatus: target }], actorId });
    notifyTaskStatusChanged({ taskId: task.id, actorId, oldStatus: current.status, newStatus: target, projectId: task.projectId });
  }
  task.status = target;
}

async function logLinked(task: TaskHit, actorUserId: string | null, detail: string) {
  const actorId = actorUserId ?? (await getGithubBotUserId());
  await prisma.activity.create({ data: { taskId: task.id, actorId, action: "UPDATED", detail } });
  publish(task.projectId, { type: "TASK_CHANGED", taskId: task.id, actorId });
}

// ---------------------------------------------------------------------------
// Xử lý từng loại dữ liệu
// ---------------------------------------------------------------------------

/** Branch tồn tại / được push. Branch có mã task → gắn + IN_PROGRESS. Bỏ qua default branch. */
export async function processBranch(ctx: RepoContext, name: string, headSha: string | null, actorLogin?: string | null) {
  if (name === ctx.defaultBranch) return [];
  const tasks = await resolveTasks(ctx, refsIn(ctx, [name]));
  if (tasks.length === 0) return [];
  const branch = await upsertBranch(ctx, name, headSha);
  const actor = await userIdByLogin(ctx, actorLogin);
  for (const t of tasks) {
    if (await linkTask(t.id, { kind: "BRANCH", branchId: branch.id })) {
      await logLinked(t, actor, `đã liên kết branch ${name} (${ctx.fullName})`);
    }
    await advanceTask(ctx, t, "IN_PROGRESS", actor, `branch ${name}`);
  }
  return tasks;
}

export async function processBranchDeleted(ctx: RepoContext, name: string) {
  await prisma.gitBranch.updateMany({
    where: { repositoryId: ctx.repositoryId, name, deletedAt: null },
    data: { deletedAt: new Date() },
  });
}

/**
 * Commit (từ push hoặc đồng bộ). Chỉ lưu commit có liên quan task: nhắc mã trong message,
 * hoặc nằm trên branch có mã task (`branchTasks`). Commit "fixes KEY-n" lên default branch → DONE.
 */
export async function processCommit(ctx: RepoContext, c: NormalizedCommit, branch: string, branchTasks: TaskHit[] = []) {
  const msgRefs = refsIn(ctx, [c.message]);
  const msgTasks = await resolveTasks(ctx, msgRefs);
  const all = new Map<string, TaskHit>();
  for (const t of [...branchTasks, ...msgTasks]) all.set(t.id, { ...t, closing: all.get(t.id)?.closing || t.closing });
  if (all.size === 0) return;

  const commit = await upsertCommit(ctx, c);
  const onDefault = branch === ctx.defaultBranch;
  const shortSha = c.sha.slice(0, 7);
  for (const t of all.values()) {
    await linkTask(t.id, { kind: "COMMIT", commitId: commit.id });
    const mentioned = msgTasks.find((m) => m.id === t.id);
    if (onDefault && mentioned?.closing) {
      await advanceTask(ctx, t, "DONE", commit.userId, `commit ${shortSha} lên ${branch}`);
    } else {
      await advanceTask(ctx, t, "IN_PROGRESS", commit.userId, `commit ${shortSha}`);
    }
  }
}

/**
 * Pull request (mở / sửa / đóng / merge / đồng bộ).
 * `mergedBy`: GitHub login người merge (webhook có `merged_by`) — dùng cho thông báo.
 */
export async function processPullRequest(ctx: RepoContext, pr: NormalizedPullRequest, mergedBy?: string | null) {
  const userId = await userIdByLogin(ctx, pr.authorLogin);
  const prev = await prisma.gitPullRequest.findUnique({ where: { githubId: pr.githubId }, select: { state: true } });
  const data = {
    number: pr.number,
    title: pr.title.slice(0, 500),
    body: pr.body?.slice(0, 20_000) ?? null,
    state: pr.state,
    draft: pr.draft,
    headRef: pr.headRef,
    baseRef: pr.baseRef,
    authorLogin: pr.authorLogin,
    userId,
    htmlUrl: pr.htmlUrl,
    additions: pr.additions ?? undefined,
    deletions: pr.deletions ?? undefined,
    openedAt: pr.openedAt,
    mergedAt: pr.mergedAt,
    closedAt: pr.closedAt,
  };
  const row = await prisma.gitPullRequest.upsert({
    where: { githubId: pr.githubId },
    update: data,
    create: { repositoryId: ctx.repositoryId, githubId: pr.githubId, ...data },
    select: { id: true },
  });

  const tasks = await resolveTasks(ctx, refsIn(ctx, [pr.title, pr.body, pr.headRef]));
  // Sửa tiêu đề/mô tả bỏ mã task → gỡ liên kết AUTO cũ (liên kết MANUAL giữ nguyên)
  await prisma.taskGitLink.deleteMany({
    where: { pullRequestId: row.id, source: "AUTO", taskId: { notIn: tasks.map((t) => t.id) } },
  });

  for (const t of tasks) {
    if (await linkTask(t.id, { kind: "PULL_REQUEST", pullRequestId: row.id }, t.closing)) {
      await logLinked(t, userId, `đã liên kết pull request #${pr.number} "${pr.title}" (${ctx.fullName})`);
    }
    if (pr.state === "OPEN" && !pr.draft) {
      await advanceTask(ctx, t, "IN_REVIEW", userId, `mở PR #${pr.number}`);
    } else if (pr.state === "MERGED" && pr.baseRef === ctx.defaultBranch && t.closing) {
      await advanceTask(ctx, t, "DONE", userId, `merge PR #${pr.number}`);
    }
  }
  // Báo người được giao khi PR vừa được merge (không báo khi đồng bộ bù / liên kết tay)
  if (!ctx.silent && pr.state === "MERGED" && prev?.state !== "MERGED") {
    notifyTaskGitEvent({ pullRequestId: row.id, event: "PR_MERGED", actorLogin: mergedBy ?? null });
  }
  return row;
}


/** Review PR: chỉ cập nhật trạng thái review. APPROVED / CHANGES_REQUESTED ghi đè; COMMENTED chỉ khi chưa có. */
export async function processReview(ctx: RepoContext, pr: NormalizedPullRequest, reviewState: string, reviewerLogin?: string | null) {
  const before = await prisma.gitPullRequest.findUnique({ where: { githubId: pr.githubId }, select: { reviewState: true } });
  const row = await processPullRequest(ctx, pr);
  const state = reviewState.toUpperCase();
  if (state === "APPROVED" || state === "CHANGES_REQUESTED") {
    await prisma.gitPullRequest.update({ where: { id: row.id }, data: { reviewState: state } });
    if (state === "CHANGES_REQUESTED" && before?.reviewState !== "CHANGES_REQUESTED" && !ctx.silent && pr.state === "OPEN") {
      notifyTaskGitEvent({ pullRequestId: row.id, event: "CHANGES_REQUESTED", actorLogin: reviewerLogin ?? null });
    }
  } else if (state === "COMMENTED") {
    await prisma.gitPullRequest.updateMany({ where: { id: row.id, reviewState: null }, data: { reviewState: state } });
  }
}
