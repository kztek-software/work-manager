import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { publish } from "@/lib/bus";
import { statusMeta } from "@/lib/constants";
import { getAppBaseUrl } from "@/lib/system-config";
import { notifyAdminGroup, notifyTaskStatusChanged } from "@/lib/notifications";
import { getGithubConfig, isGithubApiReady } from "@/lib/github/config";
import { GithubApiError, githubPaginate, githubRequest } from "@/lib/github/client";
import { loadRepoContext, upsertBranch } from "@/lib/github/processor";
import { buildBranchName } from "@/lib/github/task-ref";

/**
 * "Bắt đầu làm & tạo branch" từ link trong thông báo giao việc.
 * Link mở trang xác nhận (GET không thay đổi gì — tránh preview Zalo/Discord, máy quét mail tự kích hoạt);
 * người dùng bấm nút → POST /api/tasks/[taskId]/quick-start → performQuickStart.
 */

const TOKEN_TTL_MS = 7 * 86_400_000;
export type QuickStartChannel = "EMAIL" | "ZALO" | "DISCORD";

const hashToken = (raw: string) => crypto.createHash("sha256").update(raw).digest("hex");

/** Project có dùng được tính năng không: GitHub đã cấu hình + project gắn ít nhất 1 repo còn quyền. */
export async function isQuickStartAvailable(projectId: string): Promise<boolean> {
  const cfg = await getGithubConfig();
  if (!isGithubApiReady(cfg)) return false;
  const n = await prisma.projectRepository.count({ where: { projectId, repository: { isActive: true } } });
  return n > 0;
}

/** Tạo link cho người được giao. Trả null nếu project chưa dùng được GitHub (không gắn link vào thông báo). */
export async function createQuickStartLink(
  task: { id: string; projectId: string },
  userId: string,
  channel: QuickStartChannel,
): Promise<string | null> {
  if (!(await isQuickStartAvailable(task.projectId))) return null;
  const raw = crypto.randomBytes(24).toString("base64url");
  await prisma.taskQuickActionToken.create({
    data: { tokenHash: hashToken(raw), taskId: task.id, userId, channel, expiresAt: new Date(Date.now() + TOKEN_TTL_MS) },
  });
  return `${getAppBaseUrl()}/quick-start/${raw}`;
}

export async function cleanupQuickStartTokens() {
  await prisma.taskQuickActionToken.deleteMany({
    where: { OR: [{ expiresAt: { lt: new Date() } }, { usedAt: { lt: new Date(Date.now() - TOKEN_TTL_MS) } }] },
  });
}

// ---------------------------------------------------------------------------
// Đọc trạng thái link (cho trang xác nhận)
// ---------------------------------------------------------------------------

export type QuickStartProblem = "INVALID" | "EXPIRED" | "USED" | "NOT_YOURS" | "REASSIGNED" | "UNAVAILABLE";

export type QuickStartInfo =
  | { ok: false; problem: QuickStartProblem; taskUrl?: string }
  | {
      ok: true;
      tokenId: string;
      task: { id: string; key: string; number: number; title: string; status: string; type: string; projectId: string; projectName: string };
      taskUrl: string;
      repositories: { id: string; fullName: string; defaultBranch: string; htmlUrl: string }[];
      suggestedBranch: string;
    };

const taskUrlOf = (projectId: string, taskId: string) => `/board?projects=${projectId}&taskId=${taskId}`;

export async function loadQuickStart(rawToken: string, userId: string): Promise<QuickStartInfo> {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(rawToken)) return { ok: false, problem: "INVALID" };
  const tok = await prisma.taskQuickActionToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: {
      task: {
        select: {
          id: true, number: true, title: true, status: true, type: true, assigneeId: true, projectId: true,
          project: { select: { name: true, key: true } },
        },
      },
    },
  });
  if (!tok) return { ok: false, problem: "INVALID" };
  const taskUrl = taskUrlOf(tok.task.projectId, tok.task.id);
  if (tok.userId !== userId) return { ok: false, problem: "NOT_YOURS" };
  if (tok.usedAt) return { ok: false, problem: "USED", taskUrl };
  if (tok.expiresAt < new Date()) return { ok: false, problem: "EXPIRED", taskUrl };
  if (tok.task.assigneeId !== userId) return { ok: false, problem: "REASSIGNED", taskUrl };

  const repos = await prisma.projectRepository.findMany({
    where: { projectId: tok.task.projectId, repository: { isActive: true } },
    orderBy: { createdAt: "asc" },
    select: { repository: { select: { id: true, fullName: true, defaultBranch: true, htmlUrl: true } } },
  });
  if (repos.length === 0 || !isGithubApiReady(await getGithubConfig())) return { ok: false, problem: "UNAVAILABLE", taskUrl };

  return {
    ok: true,
    tokenId: tok.id,
    task: {
      id: tok.task.id, key: tok.task.project.key, number: tok.task.number, title: tok.task.title,
      status: tok.task.status, type: tok.task.type, projectId: tok.task.projectId, projectName: tok.task.project.name,
    },
    taskUrl,
    repositories: repos.map((r) => r.repository),
    suggestedBranch: buildBranchName(tok.task, tok.task.project.key),
  };
}

// ---------------------------------------------------------------------------
// Thực hiện
// ---------------------------------------------------------------------------

export class QuickStartError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Quy tắc tên ref của git (rút gọn). Dùng cho cả nhánh mới và nhánh gốc. */
export function validateRefName(name: string): string | null {
  if (name.length < 1 || name.length > 200) return "Tên nhánh phải từ 1 đến 200 ký tự";
  if (!/^[A-Za-z0-9._\/-]+$/.test(name)) return "Tên nhánh chỉ gồm chữ không dấu, số và . _ / -";
  if (/(^[\/.-])|([\/.]$)|\.\.|\/\/|\/\.|\.lock$|@\{/.test(name)) return "Tên nhánh không hợp lệ theo quy tắc của git";
  return null;
}

/** Tên nhánh mới: quy tắc git + bắt buộc chứa mã task để webhook/đồng bộ tự liên kết lại. */
export function validateBranchName(name: string, taskCode: string): string | null {
  if (name.length < 3 || name.length > 200) return "Tên branch phải từ 3 đến 200 ký tự";
  const ref = validateRefName(name);
  if (ref) return ref.replace("Tên nhánh", "Tên branch");
  if (!name.toUpperCase().includes(taskCode.toUpperCase())) return `Tên branch phải chứa mã task ${taskCode} để tự liên kết`;
  return null;
}

const BRANCH_LIST_PAGES = 5; // tối đa 500 nhánh — đủ cho gợi ý, nhánh khác vẫn gõ tay được

/**
 * Danh sách nhánh của 1 repo để chọn làm nhánh gốc (nhánh chính đứng đầu).
 * Chỉ người đang dùng được link (token hợp lệ, đúng người được giao) mới xem được.
 */
export async function listQuickStartBranches(rawToken: string, userId: string, repositoryId: string) {
  const info = await loadQuickStart(rawToken, userId);
  if (!info.ok) throw new QuickStartError(409, "Link không còn dùng được");
  const repo = info.repositories.find((r) => r.id === repositoryId);
  if (!repo) throw new QuickStartError(400, "Repository không thuộc dự án");
  try {
    const rows = await githubPaginate<{ name: string }>(`/repos/${encPath(repo.fullName)}/branches`, { maxPages: BRANCH_LIST_PAGES });
    const names = rows.map((b) => b.name).filter((n) => n !== repo.defaultBranch).sort((a, b) => a.localeCompare(b));
    return { defaultBranch: repo.defaultBranch, branches: [repo.defaultBranch, ...names], truncated: rows.length >= BRANCH_LIST_PAGES * 100 };
  } catch (e) {
    if (e instanceof GithubApiError && (e.status === 403 || e.status === 404)) {
      throw new QuickStartError(502, `GitHub App chưa có quyền đọc ${repo.fullName}`);
    }
    throw e;
  }
}

export type QuickStartResult = {
  branchName: string;
  baseBranch: string;
  branchUrl: string;
  repoFullName: string;
  alreadyExisted: boolean;
  statusChanged: boolean;
  checkoutCommand: string;
  taskUrl: string;
};

const encPath = (s: string) => s.split("/").map(encodeURIComponent).join("/");

class BaseBranchMissing extends Error {}

/** Tạo branch từ nhánh gốc. Branch đã có → dùng lại (không lỗi). */
async function ensureBranch(fullName: string, baseBranch: string, branchName: string): Promise<{ sha: string; existed: boolean }> {
  const repoPath = encPath(fullName);
  try {
    const { data: existing } = await githubRequest<{ object: { sha: string } }>(`/repos/${repoPath}/git/ref/heads/${encPath(branchName)}`);
    return { sha: existing.object.sha, existed: true };
  } catch (e) {
    if (!(e instanceof GithubApiError && e.status === 404)) throw e;
  }
  let base: { object: { sha: string } };
  try {
    ({ data: base } = await githubRequest<{ object: { sha: string } }>(`/repos/${repoPath}/git/ref/heads/${encPath(baseBranch)}`));
  } catch (e) {
    if (e instanceof GithubApiError && e.status === 404) throw new BaseBranchMissing(baseBranch);
    throw e;
  }
  try {
    await githubRequest(`/repos/${repoPath}/git/refs`, { method: "POST", body: { ref: `refs/heads/${branchName}`, sha: base.object.sha } });
    return { sha: base.object.sha, existed: false };
  } catch (e) {
    // Tạo đồng thời (bấm 2 lần / người khác vừa tạo) → GitHub trả 422 "Reference already exists"
    if (e instanceof GithubApiError && e.status === 422) return { sha: base.object.sha, existed: true };
    throw e;
  }
}

export async function performQuickStart(params: {
  rawToken: string;
  taskId: string;
  userId: string;
  repositoryId: string;
  branchName: string;
  /** Nhánh gốc để tạo nhánh mới; bỏ trống = nhánh chính của repo */
  baseBranch?: string | null;
}): Promise<QuickStartResult> {
  const info = await loadQuickStart(params.rawToken, params.userId);
  if (!info.ok) {
    const messages: Record<QuickStartProblem, string> = {
      INVALID: "Link không hợp lệ",
      EXPIRED: "Link đã hết hạn",
      USED: "Link đã được dùng",
      NOT_YOURS: "Link này dành cho người được giao việc",
      REASSIGNED: "Việc đã được giao cho người khác",
      UNAVAILABLE: "Dự án chưa gắn repository GitHub",
    };
    throw new QuickStartError(info.problem === "INVALID" ? 404 : 409, messages[info.problem]);
  }
  if (info.task.id !== params.taskId) throw new QuickStartError(400, "Link không khớp với công việc");

  const repo = info.repositories.find((r) => r.id === params.repositoryId);
  if (!repo) throw new QuickStartError(400, "Repository không thuộc dự án");
  const taskCode = `${info.task.key}-${info.task.number}`;
  const branchName = params.branchName.trim();
  const invalid = validateBranchName(branchName, taskCode);
  if (invalid) throw new QuickStartError(400, invalid);
  const baseBranch = params.baseBranch?.trim() || repo.defaultBranch;
  const invalidBase = validateRefName(baseBranch);
  if (invalidBase) throw new QuickStartError(400, `Nhánh gốc: ${invalidBase}`);
  if (baseBranch === branchName) throw new QuickStartError(400, "Nhánh mới phải khác nhánh gốc");

  // Giữ chỗ token trước khi gọi GitHub: bấm 2 lần chỉ 1 lần chạy. Lỗi GitHub → trả token để thử lại.
  const claimed = await prisma.taskQuickActionToken.updateMany({
    where: { id: info.tokenId, usedAt: null },
    data: { usedAt: new Date() },
  });
  if (claimed.count === 0) throw new QuickStartError(409, "Link đã được dùng");

  let created: { sha: string; existed: boolean };
  try {
    created = await ensureBranch(repo.fullName, baseBranch, branchName);
  } catch (e) {
    await prisma.taskQuickActionToken.update({ where: { id: info.tokenId }, data: { usedAt: null } });
    if (e instanceof BaseBranchMissing) throw new QuickStartError(400, `Không tìm thấy nhánh gốc "${baseBranch}" trong ${repo.fullName}`);
    const msg =
      e instanceof GithubApiError && e.status === 404
        ? `GitHub App không có quyền ghi vào ${repo.fullName}`
        : e instanceof GithubApiError && e.status === 403
          ? `GitHub App chưa được cấp quyền Contents: Read & write cho ${repo.fullName}`
          : `Không tạo được branch: ${e instanceof Error ? e.message : "lỗi không xác định"}`;
    throw new QuickStartError(502, msg);
  }

  // Ghi nhận branch + liên kết MANUAL (webhook "push" đến sau sẽ dùng lại bản ghi này, không trùng)
  const githubRepo = await prisma.gitRepository.findUniqueOrThrow({ where: { id: repo.id }, select: { githubId: true } });
  const ctx = await loadRepoContext(githubRepo.githubId, true);
  if (!ctx) throw new QuickStartError(409, "Repository không còn gắn với dự án");
  const branch = await upsertBranch(ctx, branchName, created.sha);
  await prisma.taskGitLink.upsert({
    where: { taskId_branchId: { taskId: info.task.id, branchId: branch.id } },
    update: {},
    create: { taskId: info.task.id, kind: "BRANCH", branchId: branch.id, source: "MANUAL", createdById: params.userId },
  });

  // Chuyển IN_PROGRESS nếu đang ở Backlog / Cần làm (người dùng chủ động bấm → không phụ thuộc autoTransition)
  const oldStatus = info.task.status;
  let statusChanged = false;
  if (oldStatus === "BACKLOG" || oldStatus === "TODO") {
    const res = await prisma.task.updateMany({ where: { id: info.task.id, status: oldStatus }, data: { status: "IN_PROGRESS", completedAt: null } });
    statusChanged = res.count === 1;
  }
  const branchPhrase = created.existed ? `dùng branch có sẵn ${branchName}` : `tạo branch ${branchName} từ ${baseBranch}`;
  await prisma.activity.create({
    data: {
      taskId: info.task.id,
      actorId: params.userId,
      action: statusChanged ? "STATUS_CHANGED" : "UPDATED",
      detail: statusChanged
        ? `bắt đầu làm: chuyển từ ${statusMeta(oldStatus).label} sang ${statusMeta("IN_PROGRESS").label}, ${branchPhrase} (${repo.fullName})`
        : `${created.existed ? "liên kết" : "tạo"} branch ${branchName}${created.existed ? "" : ` từ ${baseBranch}`} (${repo.fullName})`,
    },
  });

  publish(info.task.projectId, { type: "TASK_CHANGED", taskId: info.task.id, actorId: params.userId });
  if (statusChanged) {
    notifyAdminGroup({ kind: "TASK_STATUS", changes: [{ taskId: info.task.id, oldStatus, newStatus: "IN_PROGRESS" }], actorId: params.userId });
    notifyTaskStatusChanged({
      taskId: info.task.id, actorId: params.userId, oldStatus, newStatus: "IN_PROGRESS", projectId: info.task.projectId,
    });
  }

  return {
    branchName,
    baseBranch,
    branchUrl: `${repo.htmlUrl}/tree/${encPath(branchName)}`,
    repoFullName: repo.fullName,
    alreadyExisted: created.existed,
    statusChanged,
    checkoutCommand: `git fetch origin && git checkout ${branchName}`,
    taskUrl: info.taskUrl,
  };
}
