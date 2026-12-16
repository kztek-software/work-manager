import { NextRequest, NextResponse, after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { checkUserPermission } from "@/lib/permissions-server";
import { getSettingsAccess } from "@/lib/settings-access";
import { getGithubConfig, isGithubApiReady } from "@/lib/github/config";
import { GithubApiError } from "@/lib/github/client";
import { linkRepositoryToProject, listInstallationRepositories, syncRepository } from "@/lib/github/sync";

/**
 * Repository GitHub gắn với project.
 *  - Xem: thành viên dự án (hoặc người có quyền xem tất cả dự án).
 *  - Bật/tắt tự chuyển trạng thái, đồng bộ lại: quyền "projects.edit" trên dự án.
 *  - Gắn / gỡ repo (và xem danh sách repo của org): quyền hệ thống "settings.github" — repo private của nhóm khác
 *    không được tự gắn vào dự án bất kỳ (gắn xong là đọc được PR/commit và tạo được branch trên repo đó).
 */

type Ctx = { params: Promise<{ projectId: string }> };

async function access(projectId: string) {
  const user = await getSessionUser();
  if (!user) return { error: NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 }) };
  const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true } });
  if (!project) return { error: NextResponse.json({ error: "Không tìm thấy dự án" }, { status: 404 }) };

  const [edit, viewAll, member, settings] = await Promise.all([
    checkUserPermission(user.id, "projects.edit", projectId, user.role),
    checkUserPermission(user.id, "projects.view_all", projectId, user.role),
    prisma.projectMember.findUnique({ where: { projectId_userId: { projectId, userId: user.id } }, select: { id: true } }),
    getSettingsAccess(user),
  ]);
  const canView = edit.allowed || viewAll.allowed || !!member;
  if (!canView) return { error: NextResponse.json({ error: "Không có quyền truy cập dự án này" }, { status: 403 }) };
  return { user, canManage: edit.allowed, canLink: settings.canEdit.github };
}

function denyLink() {
  return NextResponse.json({ error: "Chỉ người có quyền Tích hợp GitHub mới gắn hoặc gỡ được repository" }, { status: 403 });
}

function denyManage() {
  return NextResponse.json({ error: "Bạn cần quyền Chỉnh sửa thông tin dự án để quản lý repository" }, { status: 403 });
}

async function listLinked(projectId: string) {
  const rows = await prisma.projectRepository.findMany({
    where: { projectId },
    orderBy: { createdAt: "asc" },
    include: {
      repository: {
        select: {
          id: true, fullName: true, htmlUrl: true, defaultBranch: true, isPrivate: true, isActive: true, lastSyncedAt: true,
          _count: { select: { pullRequests: { where: { state: "OPEN" } } } },
        },
      },
    },
  });
  return rows.map((r) => ({
    repositoryId: r.repositoryId,
    autoTransition: r.autoTransition,
    linkedAt: r.createdAt,
    ...r.repository,
    openPullRequests: r.repository._count.pullRequests,
    _count: undefined,
  }));
}

/** GET: repo đã gắn. `?available=1` kèm danh sách repo GitHub App được cấp quyền (để chọn gắn). */
export async function GET(req: NextRequest, { params }: Ctx) {
  const { projectId } = await params;
  const a = await access(projectId);
  if (a.error) return a.error;

  const cfg = await getGithubConfig();
  const body: Record<string, unknown> = {
    enabled: cfg.enabled,
    ready: isGithubApiReady(cfg),
    canManage: a.canManage,
    canLink: a.canLink,
    repositories: await listLinked(projectId),
  };

  if (req.nextUrl.searchParams.get("available") === "1" && a.canLink && isGithubApiReady(cfg)) {
    try {
      body.available = await listInstallationRepositories();
    } catch (e) {
      body.availableError = e instanceof Error ? e.message : "Không lấy được danh sách repository";
    }
  }
  return NextResponse.json(body);
}

const linkSchema = z.object({ fullName: z.string().min(3).max(200), autoTransition: z.boolean().optional() });

/** POST: gắn repo vào dự án rồi backfill 90 ngày ở nền. */
export async function POST(req: NextRequest, { params }: Ctx) {
  const { projectId } = await params;
  const a = await access(projectId);
  if (a.error) return a.error;
  if (!a.canLink) return denyLink();

  const parsed = linkSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Tên repository không hợp lệ" }, { status: 400 });
  const cfg = await getGithubConfig();
  if (!isGithubApiReady(cfg)) return NextResponse.json({ error: "Hệ thống chưa cấu hình GitHub App" }, { status: 400 });

  try {
    const repo = await linkRepositoryToProject(projectId, parsed.data.fullName, parsed.data.autoTransition ?? true);
    after(() => syncRepository(repo.id, { silent: true }).catch((e) => console.error(`[GitHub] Backfill ${repo.fullName} lỗi:`, e)));
    return NextResponse.json({ success: true, repositories: await listLinked(projectId) });
  } catch (e) {
    const notFound = e instanceof GithubApiError && e.status === 404;
    return NextResponse.json(
      { error: notFound ? "Không tìm thấy repository hoặc GitHub App chưa được cấp quyền vào repo này" : e instanceof Error ? e.message : "Không gắn được repository" },
      { status: 400 },
    );
  }
}

const patchSchema = z.object({
  repositoryId: z.string().min(1),
  autoTransition: z.boolean().optional(),
  resync: z.boolean().optional(),
});

/** PATCH: bật/tắt tự chuyển trạng thái, hoặc đồng bộ lại ngay (`resync`). */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { projectId } = await params;
  const a = await access(projectId);
  if (a.error) return a.error;
  if (!a.canManage) return denyManage();

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const { repositoryId, autoTransition, resync } = parsed.data;

  const link = await prisma.projectRepository.findUnique({ where: { projectId_repositoryId: { projectId, repositoryId } } });
  if (!link) return NextResponse.json({ error: "Repository chưa gắn với dự án" }, { status: 404 });

  if (autoTransition !== undefined) {
    await prisma.projectRepository.update({ where: { projectId_repositoryId: { projectId, repositoryId } }, data: { autoTransition } });
  }
  if (resync) {
    after(() => syncRepository(repositoryId, { silent: true }).catch((e) => console.error("[GitHub] Đồng bộ lại lỗi:", e)));
  }
  return NextResponse.json({ success: true, repositories: await listLinked(projectId) });
}

/** DELETE ?repositoryId=...: gỡ repo khỏi dự án và gỡ liên kết task của dự án với dữ liệu repo đó. */
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const { projectId } = await params;
  const a = await access(projectId);
  if (a.error) return a.error;
  if (!a.canLink) return denyLink();

  const repositoryId = req.nextUrl.searchParams.get("repositoryId") || "";
  const link = await prisma.projectRepository.findUnique({ where: { projectId_repositoryId: { projectId, repositoryId } } });
  if (!link) return NextResponse.json({ error: "Repository chưa gắn với dự án" }, { status: 404 });

  await prisma.$transaction([
    prisma.taskGitLink.deleteMany({
      where: {
        task: { projectId },
        OR: [
          { branch: { repositoryId } },
          { commit: { repositoryId } },
          { pullRequest: { repositoryId } },
        ],
      },
    }),
    prisma.projectRepository.delete({ where: { projectId_repositoryId: { projectId, repositoryId } } }),
  ]);
  return NextResponse.json({ success: true, repositories: await listLinked(projectId) });
}
