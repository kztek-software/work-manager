import { prisma } from "@/lib/prisma";
import { publish } from "@/lib/bus";
import { getGithubConfig, isGithubApiReady } from "@/lib/github/config";
import { GithubApiError, githubRequest } from "@/lib/github/client";
import {
  loadRepoContext,
  normalizePullRequest,
  processPullRequest,
  upsertBranch,
  upsertCommit,
  type GithubPullPayload,
} from "@/lib/github/processor";
import { buildBranchName } from "@/lib/github/task-ref";

/**
 * Khối "Phát triển" của task: branch / PR / commit đã liên kết + liên kết tay bằng URL GitHub.
 */

export class TaskLinkError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export type ParsedGithubUrl =
  | { fullName: string; kind: "PULL_REQUEST"; number: number }
  | { fullName: string; kind: "COMMIT"; sha: string }
  | { fullName: string; kind: "BRANCH"; branch: string };

/**
 * Nhận URL GitHub của PR / commit / branch (thuần, để test).
 *   {web}/owner/repo/pull/12[/files...]  |  {web}/owner/repo/commit/<sha>  |  {web}/owner/repo/tree/<branch>
 * Trả null nếu URL không thuộc GitHub đã cấu hình hoặc không đúng dạng.
 */
export function parseGithubUrl(input: string, webUrl: string): ParsedGithubUrl | null {
  let url: URL;
  let base: URL;
  try {
    url = new URL(input.trim());
    base = new URL(webUrl);
  } catch {
    return null;
  }
  if (url.host.toLowerCase() !== base.host.toLowerCase()) return null;
  const basePath = base.pathname.replace(/\/+$/, "");
  if (basePath && !url.pathname.startsWith(basePath + "/")) return null;
  const parts = url.pathname.slice(basePath.length).split("/").filter(Boolean).map((p) => decodeURIComponent(p));
  if (parts.length < 4) return null;
  const [owner, repo, type, ...rest] = parts;
  if (!/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(repo)) return null;
  const fullName = `${owner}/${repo.replace(/\.git$/, "")}`;
  if (type === "pull" && /^\d+$/.test(rest[0])) return { fullName, kind: "PULL_REQUEST", number: Number(rest[0]) };
  if (type === "commit" && /^[0-9a-f]{7,40}$/i.test(rest[0])) return { fullName, kind: "COMMIT", sha: rest[0].toLowerCase() };
  if (type === "tree" && rest.length > 0) return { fullName, kind: "BRANCH", branch: rest.join("/") };
  return null;
}

export type TaskDevInfo = {
  /** Dự án đã gắn repo và GitHub đang bật */
  enabled: boolean;
  suggestedBranch: string;
  repositories: { id: string; fullName: string; htmlUrl: string }[];
  branches: { linkId: string; source: string; name: string; htmlUrl: string; deleted: boolean; repoFullName: string }[];
  pullRequests: {
    linkId: string; source: string; closing: boolean; number: number; title: string; state: string; draft: boolean;
    reviewState: string | null; additions: number | null; deletions: number | null; htmlUrl: string;
    authorLogin: string | null; headRef: string; repoFullName: string; openedAt: string; mergedAt: string | null;
  }[];
  commits: {
    linkId: string; source: string; sha: string; message: string; htmlUrl: string; authorName: string | null;
    authorLogin: string | null; committedAt: string; repoFullName: string;
  }[];
  totalCommits: number;
};

const COMMIT_LIMIT = 10;

export async function getTaskDevInfo(taskId: string): Promise<TaskDevInfo | null> {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: {
      number: true, title: true, type: true,
      project: {
        select: {
          key: true,
          repositories: {
            where: { repository: { isActive: true } },
            select: { repository: { select: { id: true, fullName: true, htmlUrl: true } } },
          },
        },
      },
    },
  });
  if (!task) return null;

  const cfg = await getGithubConfig();
  const repositories = task.project.repositories.map((r) => r.repository);
  const repoSelect = { select: { fullName: true } } as const;

  const [links, commitLinks, totalCommits] = await Promise.all([
    prisma.taskGitLink.findMany({
      where: { taskId, kind: { in: ["BRANCH", "PULL_REQUEST"] } },
      orderBy: { createdAt: "desc" },
      include: {
        branch: { include: { repository: repoSelect } },
        pullRequest: { include: { repository: repoSelect } },
      },
    }),
    prisma.taskGitLink.findMany({
      where: { taskId, kind: "COMMIT", commitId: { not: null } },
      orderBy: { commit: { committedAt: "desc" } },
      take: COMMIT_LIMIT,
      include: { commit: { include: { repository: repoSelect } } },
    }),
    prisma.taskGitLink.count({ where: { taskId, kind: "COMMIT" } }),
  ]);

  const commits = commitLinks
    .filter((l) => l.commit)
    .map((l) => ({
      linkId: l.id, source: l.source, sha: l.commit!.sha, message: l.commit!.message.split("\n")[0].slice(0, 200),
      htmlUrl: l.commit!.htmlUrl, authorName: l.commit!.authorName, authorLogin: l.commit!.authorLogin,
      committedAt: l.commit!.committedAt.toISOString(), repoFullName: l.commit!.repository.fullName,
    }));

  const pullRequests = links
    .filter((l) => l.pullRequest)
    .map((l) => ({
      linkId: l.id, source: l.source, closing: l.closing, number: l.pullRequest!.number, title: l.pullRequest!.title,
      state: l.pullRequest!.state, draft: l.pullRequest!.draft, reviewState: l.pullRequest!.reviewState,
      additions: l.pullRequest!.additions, deletions: l.pullRequest!.deletions, htmlUrl: l.pullRequest!.htmlUrl,
      authorLogin: l.pullRequest!.authorLogin, headRef: l.pullRequest!.headRef, repoFullName: l.pullRequest!.repository.fullName,
      openedAt: l.pullRequest!.openedAt.toISOString(), mergedAt: l.pullRequest!.mergedAt?.toISOString() ?? null,
    }))
    // PR mở lên đầu, sau đó theo thời gian mở mới nhất
    .sort((a, b) => Number(b.state === "OPEN") - Number(a.state === "OPEN") || b.openedAt.localeCompare(a.openedAt));

  const branches = links
    .filter((l) => l.branch)
    .map((l) => ({
      linkId: l.id, source: l.source, name: l.branch!.name, htmlUrl: l.branch!.htmlUrl,
      deleted: !!l.branch!.deletedAt, repoFullName: l.branch!.repository.fullName,
    }))
    .sort((a, b) => Number(a.deleted) - Number(b.deleted));

  return {
    enabled: cfg.enabled && repositories.length > 0,
    suggestedBranch: buildBranchName(task, task.project.key),
    repositories,
    branches,
    pullRequests,
    commits,
    totalCommits,
  };
}

/** Gắn tay 1 PR / commit / branch (URL GitHub) vào task. Repo phải đang gắn với dự án của task. */
/** Mã commit dán tay: 7–40 ký tự hex (thuần, để test). */
export function parseCommitSha(input: string): string | null {
  const s = input.trim().toLowerCase();
  return /^[0-9a-f]{7,40}$/.test(s) ? s : null;
}

type CommitApi = {
  sha: string; html_url: string; author: { login: string } | null;
  commit: { message: string; author: { name?: string; email?: string; date?: string } | null };
};

const repoApiPath = (fullName: string) => `/repos/${fullName.split("/").map(encodeURIComponent).join("/")}`;

/**
 * Liên kết tay: dán link PR / commit / branch GitHub, hoặc chỉ mã commit (SHA, tối thiểu 7 ký tự).
 * Với mã commit: tìm trong mọi repo đang gắn với dự án; có ở nhiều repo → yêu cầu dán link đầy đủ.
 */
export async function addManualLink(taskId: string, rawUrl: string, userId: string) {
  const cfg = await getGithubConfig();
  if (!cfg.enabled || !isGithubApiReady(cfg)) throw new TaskLinkError(400, "Tích hợp GitHub chưa được bật hoặc chưa cấu hình đủ");
  const sha = parseCommitSha(rawUrl);
  const parsedUrl = sha ? null : parseGithubUrl(rawUrl, cfg.webUrl);
  if (!sha && !parsedUrl) {
    throw new TaskLinkError(400, `Không nhận ra. Dán mã commit (SHA) hoặc link pull request / commit / branch trên ${cfg.webUrl}`);
  }

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: {
      id: true, projectId: true,
      project: { select: { repositories: { select: { repository: { select: { githubId: true, fullName: true, isActive: true } } } } } },
    },
  });
  if (!task) throw new TaskLinkError(404, "Không tìm thấy công việc");
  const activeRepos = task.project.repositories.map((r) => r.repository).filter((r) => r.isActive);

  let parsed: ParsedGithubUrl;
  let prefetchedCommit: CommitApi | null = null;
  let ctx: NonNullable<Awaited<ReturnType<typeof loadRepoContext>>>;
  if (sha) {
    if (activeRepos.length === 0) throw new TaskLinkError(400, "Dự án chưa gắn repository GitHub nào");
    const hits: { ctx: typeof ctx; data: CommitApi }[] = [];
    for (const r of activeRepos) {
      const c = await loadRepoContext(r.githubId, true);
      if (!c) continue;
      try {
        const { data } = await githubRequest<CommitApi>(`${repoApiPath(c.fullName)}/commits/${encodeURIComponent(sha)}`, { cfg });
        hits.push({ ctx: c, data });
      } catch (e) {
        // 404: không có trong repo này; 422: mã quá ngắn / trùng nhiều commit; 403: App không có quyền đọc
        if (e instanceof GithubApiError && [403, 404, 409, 422].includes(e.status)) continue;
        throw e;
      }
    }
    if (hits.length === 0) {
      throw new TaskLinkError(404, `Không tìm thấy commit ${sha} trong ${activeRepos.map((r) => r.fullName).join(", ")}`);
    }
    if (hits.length > 1) {
      throw new TaskLinkError(409, `Mã ${sha} khớp commit ở nhiều repo (${hits.map((h) => h.ctx.fullName).join(", ")}) — hãy dán link commit đầy đủ`);
    }
    ctx = hits[0].ctx;
    prefetchedCommit = hits[0].data;
    parsed = { fullName: ctx.fullName, kind: "COMMIT", sha };
  } else {
    parsed = parsedUrl!;
    const repo = activeRepos.find((r) => r.fullName.toLowerCase() === parsed.fullName.toLowerCase());
    if (!repo) throw new TaskLinkError(400, `Repository ${parsed.fullName} chưa được gắn với dự án này`);
    const c = await loadRepoContext(repo.githubId, true);
    if (!c) throw new TaskLinkError(400, `Repository ${parsed.fullName} đang ngừng theo dõi`);
    ctx = c;
  }

  const repoPath = repoApiPath(ctx.fullName);
  let target: { branchId: string } | { commitId: string } | { pullRequestId: string };
  let label: string;
  try {
    if (parsed.kind === "PULL_REQUEST") {
      const { data } = await githubRequest<GithubPullPayload>(`${repoPath}/pulls/${parsed.number}`, { cfg });
      const row = await processPullRequest(ctx, normalizePullRequest(data));
      target = { pullRequestId: row.id };
      label = `pull request #${data.number} "${data.title}"`;
    } else if (parsed.kind === "COMMIT") {
      const data = prefetchedCommit ?? (await githubRequest<CommitApi>(`${repoPath}/commits/${encodeURIComponent(parsed.sha)}`, { cfg })).data;
      const row = await upsertCommit(ctx, {
        sha: data.sha, message: data.commit.message, authorName: data.commit.author?.name ?? null,
        authorEmail: data.commit.author?.email ?? null, authorLogin: data.author?.login ?? null,
        htmlUrl: data.html_url, committedAt: new Date(data.commit.author?.date ?? Date.now()),
      });
      target = { commitId: row.id };
      label = `commit ${data.sha.slice(0, 7)}`;
    } else {
      const { data } = await githubRequest<{ name: string; commit: { sha: string } }>(
        `${repoPath}/branches/${parsed.branch.split("/").map(encodeURIComponent).join("/")}`, { cfg },
      );
      const row = await upsertBranch(ctx, data.name, data.commit.sha);
      target = { branchId: row.id };
      label = `branch ${data.name}`;
    }
  } catch (e) {
    if (e instanceof GithubApiError && e.status === 404) throw new TaskLinkError(404, `Không tìm thấy trên GitHub: ${rawUrl}`);
    if (e instanceof GithubApiError && e.status === 403) throw new TaskLinkError(403, "GitHub App chưa có quyền đọc repository này");
    throw e;
  }

  const kind = parsed.kind;
  const existing = await prisma.taskGitLink.findFirst({ where: { taskId, ...target }, select: { id: true } });
  if (existing) throw new TaskLinkError(409, `Công việc đã liên kết ${label}`);
  try {
    await prisma.taskGitLink.create({ data: { taskId, kind, ...target, source: "MANUAL", createdById: userId } });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") throw new TaskLinkError(409, `Công việc đã liên kết ${label}`);
    throw err;
  }
  await prisma.activity.create({
    data: { taskId, actorId: userId, action: "UPDATED", detail: `đã liên kết ${label} (${ctx.fullName})` },
  });
  publish(task.projectId, { type: "TASK_CHANGED", taskId, actorId: userId });
  return { label };
}

/** Gỡ liên kết. Chỉ gỡ được liên kết MANUAL — liên kết AUTO sẽ tự tạo lại khi còn mã task trong tên/tiêu đề. */
export async function removeManualLink(taskId: string, linkId: string, userId: string) {
  const link = await prisma.taskGitLink.findFirst({
    where: { id: linkId, taskId },
    include: {
      task: { select: { projectId: true } },
      branch: { select: { name: true } },
      commit: { select: { sha: true } },
      pullRequest: { select: { number: true } },
    },
  });
  if (!link) throw new TaskLinkError(404, "Không tìm thấy liên kết");
  if (link.source !== "MANUAL") {
    throw new TaskLinkError(400, "Liên kết tự động (theo mã task) không gỡ được — hãy bỏ mã task khỏi tên branch / tiêu đề PR");
  }
  await prisma.taskGitLink.delete({ where: { id: link.id } });
  const label = link.branch ? `branch ${link.branch.name}` : link.commit ? `commit ${link.commit.sha.slice(0, 7)}` : `pull request #${link.pullRequest?.number}`;
  await prisma.activity.create({ data: { taskId, actorId: userId, action: "UPDATED", detail: `đã gỡ liên kết ${label}` } });
  publish(link.task.projectId, { type: "TASK_CHANGED", taskId, actorId: userId });
}
