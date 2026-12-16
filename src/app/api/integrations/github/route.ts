import { NextRequest, NextResponse, after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getSettingsAccess } from "@/lib/settings-access";
import { getGithubConfig, getGithubPublicConfig, isGithubApiReady, updateGithubConfig } from "@/lib/github/config";
import { githubRequest } from "@/lib/github/client";
import { getInstallationInfo } from "@/lib/github/auth";
import { evaluateGithubSetup, summarizeChecks, type ConnectionCheck } from "@/lib/github/diagnose";
import { syncAllRepositories } from "@/lib/github/sync";
import { processPendingDeliveries } from "@/lib/github/worker";

async function guard(write: boolean) {
  const user = await getSessionUser();
  if (!user) return { error: NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 }) };
  const access = await getSettingsAccess(user);
  if (write ? !access.canEdit.github : !access.canView) {
    return { error: NextResponse.json({ error: "Bạn chưa được cấp quyền Tích hợp GitHub" }, { status: 403 }) };
  }
  return { user };
}

type ConnectionResult = { ok: boolean; message: string; checks: ConnectionCheck[] };

/** Kết nối + chẩn đoán quyền/sự kiện của App. null khi tích hợp đang tắt. */
async function checkConnection(): Promise<ConnectionResult | null> {
  const cfg = await getGithubConfig();
  if (!cfg.enabled) return null;
  if (!isGithubApiReady(cfg)) return { ok: false, message: "Chưa nhập đủ Organization, App ID và Private key", checks: [] };
  try {
    const [{ data }, info, linkedRepos] = await Promise.all([
      githubRequest<{ total_count: number }>("/installation/repositories?per_page=1", { cfg }),
      getInstallationInfo(cfg),
      prisma.gitRepository.count({ where: { isActive: true, projects: { some: {} } } }),
    ]);
    const checks = evaluateGithubSetup(cfg, info, { repoCount: data.total_count, linkedRepos });
    return { ...summarizeChecks(checks), checks };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Không kết nối được GitHub", checks: [] };
  }
}

/** GET: cấu hình công khai + trạng thái kết nối + thống kê/nhật ký webhook gần đây (không kèm payload). */
export async function GET() {
  const g = await guard(false);
  if (g.error) return g.error;

  const since = new Date(Date.now() - 24 * 3_600_000);
  const [config, connection, stats, deliveries, linkedRepos] = await Promise.all([
    getGithubPublicConfig(),
    checkConnection(),
    prisma.githubWebhookDelivery.groupBy({ by: ["status"], where: { receivedAt: { gte: since } }, _count: { _all: true } }),
    prisma.githubWebhookDelivery.findMany({
      orderBy: { receivedAt: "desc" },
      take: 30,
      select: {
        id: true, event: true, action: true, repoFullName: true, status: true,
        attempts: true, error: true, receivedAt: true, processedAt: true,
      },
    }),
    prisma.gitRepository.count({ where: { projects: { some: {} } } }),
  ]);

  return NextResponse.json({
    config,
    connection,
    stats24h: Object.fromEntries(stats.map((s) => [s.status, s._count._all])),
    deliveries,
    linkedRepos,
  });
}

const updateSchema = z.object({
  enabled: z.boolean().optional(),
  apiBaseUrl: z.string().max(300).refine((u) => !u || /^https:\/\//i.test(u), "API URL phải bắt đầu bằng https://").optional(),
  webUrl: z.string().max(300).refine((u) => !u || /^https:\/\//i.test(u), "Web URL phải bắt đầu bằng https://").optional(),
  org: z.string().max(100).regex(/^[\w.-]*$/, "Tên organization không hợp lệ").optional(),
  appId: z.string().max(20).regex(/^\d*$/, "App ID chỉ gồm chữ số").optional(),
  privateKey: z.string().max(10_000).optional(),
  webhookSecret: z.string().max(300).optional(),
  clientId: z.string().max(100).optional(),
  clientSecret: z.string().max(300).optional(),
});

export async function PUT(req: NextRequest) {
  const g = await guard(true);
  if (g.error) return g.error;
  const parsed = updateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" }, { status: 400 });
  }
  const pk = parsed.data.privateKey?.trim();
  if (pk && !/-----BEGIN (RSA )?PRIVATE KEY-----/.test(pk)) {
    return NextResponse.json({ error: "Private key phải là nội dung file .pem GitHub cấp (BEGIN RSA PRIVATE KEY)" }, { status: 400 });
  }
  // Đổi máy chủ GitHub → secret đã lưu sẽ được gửi tới máy chủ mới; bắt buộc người sửa nhập lại secret
  // (tránh người có quyền sửa nhưng không biết secret trỏ URL sang máy chủ khác để lấy JWT App / client secret).
  const current = await getGithubConfig();
  const norm = (u: string | undefined, dflt: string) => (u ?? "").trim().replace(/\/+$/, "") || dflt;
  const fresh = (v: string | undefined) => !!v?.trim() && !/^[•*]+$/.test(v.trim());
  const d = parsed.data;
  if (d.apiBaseUrl !== undefined && norm(d.apiBaseUrl, "https://api.github.com") !== current.apiBaseUrl && current.privateKey && !fresh(d.privateKey)) {
    return NextResponse.json({ error: "Đổi API URL cần nhập lại Private key" }, { status: 400 });
  }
  if (d.webUrl !== undefined && norm(d.webUrl, "https://github.com") !== current.webUrl && current.clientSecret && !fresh(d.clientSecret)) {
    return NextResponse.json({ error: "Đổi Web URL cần nhập lại Client secret" }, { status: 400 });
  }
  await updateGithubConfig(parsed.data);
  return NextResponse.json({ success: true, config: await getGithubPublicConfig() });
}

const actionSchema = z.object({ action: z.enum(["test", "sync", "retryFailed"]) });

/** POST: kiểm tra kết nối | đồng bộ ngay mọi repo | xử lý lại webhook đã hết lượt thử. */
export async function POST(req: NextRequest) {
  const g = await guard(true);
  if (g.error) return g.error;
  const parsed = actionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Thao tác không hợp lệ" }, { status: 400 });

  const cfg = await getGithubConfig();
  if (!cfg.enabled) return NextResponse.json({ error: "Tích hợp GitHub đang tắt" }, { status: 400 });

  switch (parsed.data.action) {
    case "test": {
      const c = await checkConnection();
      // Luôn 200 để UI hiển thị danh sách kiểm tra kể cả khi có lỗi
      return NextResponse.json({ success: !!c?.ok, message: c?.message ?? "Tích hợp GitHub đang tắt", connection: c });
    }
    case "sync": {
      if (!isGithubApiReady(cfg)) return NextResponse.json({ error: "Chưa cấu hình đủ GitHub App" }, { status: 400 });
      after(() => syncAllRepositories().catch((e) => console.error("[GitHub] Đồng bộ thủ công lỗi:", e)));
      return NextResponse.json({ success: true, message: "Đã bắt đầu đồng bộ toàn bộ repository (chạy nền)" });
    }
    case "retryFailed": {
      const r = await prisma.githubWebhookDelivery.updateMany({
        where: { status: "FAILED" },
        data: { status: "PENDING", attempts: 0, nextAttemptAt: new Date() },
      });
      after(() => processPendingDeliveries().catch((e) => console.error("[GitHub] Xử lý lại webhook lỗi:", e)));
      return NextResponse.json({ success: true, message: `Đã đưa ${r.count} webhook lỗi vào hàng chờ xử lý lại` });
    }
  }
}
