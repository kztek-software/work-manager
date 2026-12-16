import { prisma } from "@/lib/prisma";

/**
 * Hoạt động code của dự án (Phase 3.4) — chỉ tính commit / PR đã liên kết với task của dự án
 * (hệ thống chỉ lưu commit có mã task, nên đây là "hoạt động có gắn việc", không phải toàn bộ repo).
 */

const VN_OFFSET_MS = 7 * 3_600_000;

/** Ngày (YYYY-MM-DD) theo giờ Việt Nam. */
export function vnDay(d: Date): string {
  return new Date(d.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

export type ActivityDay = { date: string; commits: number; prOpened: number; prMerged: number };

/** Chia sự kiện theo ngày, đủ `days` ngày gần nhất tính đến `now` (kể cả ngày không có gì). Hàm thuần. */
export function bucketByDay(
  days: number,
  now: Date,
  events: { commits: Date[]; prOpened: Date[]; prMerged: Date[] },
): ActivityDay[] {
  const out = new Map<string, ActivityDay>();
  for (let i = days - 1; i >= 0; i--) {
    const date = vnDay(new Date(now.getTime() - i * 86_400_000));
    out.set(date, { date, commits: 0, prOpened: 0, prMerged: 0 });
  }
  const add = (list: Date[], key: "commits" | "prOpened" | "prMerged") => {
    for (const d of list) {
      const row = out.get(vnDay(d));
      if (row) row[key]++;
    }
  };
  add(events.commits, "commits");
  add(events.prOpened, "prOpened");
  add(events.prMerged, "prMerged");
  return [...out.values()];
}

export type StalePullRequest = {
  number: number;
  title: string;
  htmlUrl: string;
  repoFullName: string;
  authorLogin: string | null;
  reviewState: string | null;
  openedAt: string;
  ageDays: number;
  tasks: { id: string; number: number; title: string; status: string }[];
};

export type ProjectGitActivity = {
  days: ActivityDay[];
  totals: { commits: number; prOpened: number; prMerged: number; contributors: number };
  staleDays: number;
  stalePullRequests: StalePullRequest[];
};

export async function getProjectGitActivity(projectId: string, opts: { days?: number; staleDays?: number } = {}): Promise<ProjectGitActivity> {
  const days = opts.days ?? 30;
  const staleDays = opts.staleDays ?? 7;
  const now = new Date();
  const since = new Date(now.getTime() - days * 86_400_000);
  const staleBefore = new Date(now.getTime() - staleDays * 86_400_000);
  const ofProject = { taskLinks: { some: { task: { projectId } } } };

  const [commits, prs, stale] = await Promise.all([
    prisma.gitCommit.findMany({
      where: { ...ofProject, committedAt: { gte: since } },
      select: { committedAt: true, authorLogin: true, authorEmail: true, userId: true },
    }),
    prisma.gitPullRequest.findMany({
      where: { ...ofProject, OR: [{ openedAt: { gte: since } }, { mergedAt: { gte: since } }] },
      select: { openedAt: true, mergedAt: true, authorLogin: true, userId: true },
    }),
    prisma.gitPullRequest.findMany({
      where: { ...ofProject, state: "OPEN", draft: false, openedAt: { lt: staleBefore } },
      orderBy: { openedAt: "asc" },
      take: 20,
      select: {
        number: true, title: true, htmlUrl: true, authorLogin: true, reviewState: true, openedAt: true,
        repository: { select: { fullName: true } },
        taskLinks: {
          where: { task: { projectId } },
          select: { task: { select: { id: true, number: true, title: true, status: true } } },
        },
      },
    }),
  ]);

  const contributors = new Set<string>();
  for (const c of commits) contributors.add(c.userId ?? c.authorLogin?.toLowerCase() ?? c.authorEmail?.toLowerCase() ?? "?");
  for (const p of prs) if (p.openedAt >= since) contributors.add(p.userId ?? p.authorLogin?.toLowerCase() ?? "?");
  contributors.delete("?");

  const prOpened = prs.filter((p) => p.openedAt >= since).map((p) => p.openedAt);
  const prMerged = prs.filter((p) => p.mergedAt && p.mergedAt >= since).map((p) => p.mergedAt!);

  return {
    days: bucketByDay(days, now, { commits: commits.map((c) => c.committedAt), prOpened, prMerged }),
    totals: { commits: commits.length, prOpened: prOpened.length, prMerged: prMerged.length, contributors: contributors.size },
    staleDays,
    stalePullRequests: stale.map((p) => ({
      number: p.number,
      title: p.title,
      htmlUrl: p.htmlUrl,
      repoFullName: p.repository.fullName,
      authorLogin: p.authorLogin,
      reviewState: p.reviewState,
      openedAt: p.openedAt.toISOString(),
      ageDays: Math.floor((now.getTime() - p.openedAt.getTime()) / 86_400_000),
      tasks: p.taskLinks.map((l) => l.task),
    })),
  };
}
