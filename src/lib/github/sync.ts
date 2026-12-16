import { prisma } from "@/lib/prisma";
import { githubPaginate, githubRequest } from "@/lib/github/client";
import {
  loadRepoContext,
  normalizePullRequest,
  processBranch,
  processBranchDeleted,
  processCommit,
  processPullRequest,
  refreshRepoMeta,
  type GithubPullPayload,
} from "@/lib/github/processor";

/**
 * Đồng bộ bù qua REST API — chạy định kỳ (lỡ webhook, hoặc server không có URL public) và khi vừa gắn repo (backfill).
 * Phạm vi: toàn bộ branch, PR cập nhật từ `since`, commit có mã task trên MỌI branch từ `since`.
 * Tiết kiệm quota: chỉ quét commit của branch có head đổi kể từ lần quét trước (nhớ trong tiến trình; khởi động lại
 * thì quét lại hết 1 lần), tối đa MAX_BRANCH_SCANS branch / lần — phần còn lại để lần sau.
 */

const BACKFILL_DAYS = 90;
const MAX_BRANCH_SCANS = 50;

const g = globalThis as unknown as { __githubBranchHeads?: Map<string, Map<string, string>> };
function branchHeads(repositoryId: string): Map<string, string> {
  g.__githubBranchHeads ??= new Map();
  let m = g.__githubBranchHeads.get(repositoryId);
  if (!m) g.__githubBranchHeads.set(repositoryId, (m = new Map()));
  return m;
}

type RepoApi = { id: number; full_name: string; default_branch: string; html_url: string; private: boolean };
type BranchApi = { name: string; commit: { sha: string } };
type CommitApi = {
  sha: string;
  html_url: string;
  commit: { message: string; author: { name?: string; email?: string; date: string } | null };
  author: { login: string } | null;
};

export async function syncRepository(repositoryId: string, opts: { since?: Date; silent?: boolean } = {}) {
  const repo = await prisma.gitRepository.findUnique({ where: { id: repositoryId } });
  if (!repo) return;
  const since = opts.since ?? new Date(Date.now() - BACKFILL_DAYS * 86_400_000);
  const startedAt = new Date();

  // Đọc repo theo id (vẫn đúng khi repo bị đổi tên)
  let meta: RepoApi;
  try {
    meta = (await githubRequest<RepoApi>(`/repositories/${repo.githubId}`)).data;
  } catch (err) {
    if ((err as { status?: number }).status === 404) {
      await prisma.gitRepository.update({ where: { id: repo.id }, data: { isActive: false } }); // App không còn quyền
      return;
    }
    throw err;
  }
  if (!repo.isActive) await prisma.gitRepository.update({ where: { id: repo.id }, data: { isActive: true } });

  const ctx = await loadRepoContext(repo.githubId, opts.silent ?? true);
  if (!ctx) return;
  await refreshRepoMeta(ctx, meta);
  const full = ctx.fullName.split("/").map(encodeURIComponent).join("/");

  // 1. Branch: gắn branch có mã task; branch đã lưu mà không còn trên GitHub → đánh dấu đã xóa
  const branches = await githubPaginate<BranchApi>(`/repos/${full}/branches`, { maxPages: 10 });
  const names = new Set(branches.map((b) => b.name));
  for (const b of branches) await processBranch(ctx, b.name, b.commit.sha);
  // Chỉ đánh dấu xóa khi đã lấy đủ danh sách (chưa chạm giới hạn 10 trang × 100)
  if (branches.length < 1000) {
    const known = await prisma.gitBranch.findMany({
      where: { repositoryId: ctx.repositoryId, deletedAt: null },
      select: { name: true },
    });
    for (const k of known) if (!names.has(k.name)) await processBranchDeleted(ctx, k.name);
  }

  // 2. Pull request cập nhật từ `since` (sắp theo updated giảm dần → dừng khi gặp trang cũ hơn)
  const pulls = await githubPaginate<GithubPullPayload & { updated_at: string }>(
    `/repos/${full}/pulls?state=all&sort=updated&direction=desc`,
    { maxPages: 5, stop: (page) => page.some((p) => new Date(p.updated_at) < since) },
  );
  for (const p of pulls) {
    if (new Date(p.updated_at) < since) continue;
    await processPullRequest(ctx, normalizePullRequest(p));
  }

  // 3. Commit trên mọi branch từ `since` — nhánh chính trước (commit "fixes KEY-n" lên nhánh chính → DONE),
  //    commit đã xử lý ở branch trước thì bỏ qua.
  const heads = branchHeads(ctx.repositoryId);
  const defaultHead = branches.find((b) => b.name === ctx.defaultBranch);
  const changed = branches.filter((b) => b.name !== ctx.defaultBranch && heads.get(b.name) !== b.commit.sha);
  const toScan = [
    ...(defaultHead ? [defaultHead] : [{ name: ctx.defaultBranch, commit: { sha: "" } }]),
    ...changed.slice(0, MAX_BRANCH_SCANS),
  ];
  const seen = new Set<string>();
  for (const b of toScan) {
    const isDefault = b.name === ctx.defaultBranch;
    const commits = await githubPaginate<CommitApi>(
      `/repos/${full}/commits?sha=${encodeURIComponent(b.name)}&since=${since.toISOString()}`,
      { maxPages: isDefault ? 3 : 1 },
    );
    for (const c of commits.reverse()) {
      if (seen.has(c.sha)) continue;
      seen.add(c.sha);
      await processCommit(
        ctx,
        {
          sha: c.sha,
          message: c.commit.message,
          authorName: c.commit.author?.name,
          authorEmail: c.commit.author?.email,
          authorLogin: c.author?.login,
          htmlUrl: c.html_url,
          committedAt: new Date(c.commit.author?.date ?? Date.now()),
        },
        b.name,
      );
    }
    if (b.commit.sha) heads.set(b.name, b.commit.sha);
  }
  for (const name of heads.keys()) if (!names.has(name)) heads.delete(name);

  await prisma.gitRepository.update({ where: { id: repo.id }, data: { lastSyncedAt: startedAt } });
}

/** Đồng bộ mọi repo đang gắn project. Mỗi repo lỗi riêng không chặn repo khác. */
export async function syncAllRepositories(): Promise<{ ok: number; failed: number }> {
  const repos = await prisma.gitRepository.findMany({
    where: { isActive: true, projects: { some: {} } },
    select: { id: true, fullName: true, lastSyncedAt: true },
  });
  let ok = 0;
  let failed = 0;
  for (const r of repos) {
    try {
      // Lùi 1 giờ so với lần trước để không lọt sự kiện sát mốc
      const since = r.lastSyncedAt ? new Date(r.lastSyncedAt.getTime() - 3_600_000) : undefined;
      await syncRepository(r.id, { since, silent: true });
      ok++;
    } catch (err) {
      failed++;
      console.error(`[GitHub] Đồng bộ ${r.fullName} lỗi:`, (err as Error).message);
    }
  }
  await prisma.systemSetting.update({ where: { id: "default" }, data: { githubLastSyncAt: new Date() } }).catch(() => {});
  return { ok, failed };
}

/**
 * Gắn repo (owner/repo) vào project: kiểm tra GitHub App có quyền đọc repo, lưu repo, tạo liên kết.
 * Bên gọi (API Phase 2.4) chạy tiếp `syncRepository(repo.id)` trong `after()` để backfill 90 ngày
 * (silent: không bắn thông báo hàng loạt).
 */
export async function linkRepositoryToProject(projectId: string, fullName: string, autoTransition = true) {
  const name = fullName.trim().replace(/^https?:\/\/[^/]+\//, "").replace(/\.git$/, "").replace(/\/+$/, "");
  if (!/^[\w.-]+\/[\w.-]+$/.test(name)) throw new Error("Tên repository phải có dạng owner/repo");
  const [owner, repoName] = name.split("/");
  const meta = (await githubRequest<RepoApi>(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`)).data;

  const repo = await prisma.gitRepository.upsert({
    where: { githubId: String(meta.id) },
    update: { fullName: meta.full_name, defaultBranch: meta.default_branch, htmlUrl: meta.html_url, isPrivate: meta.private, isActive: true },
    create: {
      githubId: String(meta.id),
      fullName: meta.full_name,
      defaultBranch: meta.default_branch,
      htmlUrl: meta.html_url,
      isPrivate: meta.private,
    },
  });
  await prisma.projectRepository.upsert({
    where: { projectId_repositoryId: { projectId, repositoryId: repo.id } },
    update: { autoTransition },
    create: { projectId, repositoryId: repo.id, autoTransition },
  });
  return repo;
}

/** Repo mà GitHub App được cấp quyền (để chọn gắn vào project). Tối đa 500 repo, bỏ repo đã archive. */
export async function listInstallationRepositories(): Promise<{ fullName: string; isPrivate: boolean }[]> {
  const out: { fullName: string; isPrivate: boolean }[] = [];
  for (let page = 1; page <= 5; page++) {
    const { data } = await githubRequest<{ repositories: { full_name: string; private: boolean; archived: boolean }[] }>(
      `/installation/repositories?per_page=100&page=${page}`,
    );
    for (const r of data.repositories) if (!r.archived) out.push({ fullName: r.full_name, isPrivate: r.private });
    if (data.repositories.length < 100) break;
  }
  return out.sort((a, b) => a.fullName.localeCompare(b.fullName));
}
