import { prisma } from "@/lib/prisma";
import { decryptSecret, encryptSecret, isMasked } from "@/lib/crypto-secrets";
import { clearInstallationTokenCache } from "@/lib/github/auth";

const SETTING_ID = "default";

export type GithubConfig = {
  enabled: boolean;
  /** REST API gốc, không có "/" cuối. GitHub.com: https://api.github.com; GHES: https://<host>/api/v3 */
  apiBaseUrl: string;
  /** Trang web GitHub (để dựng link), không có "/" cuối. */
  webUrl: string;
  org: string;
  appId: string;
  privateKey: string;
  webhookSecret: string;
  installationId: string;
  clientId: string;
  clientSecret: string;
  lastSyncAt: Date | null;
};

const trimSlash = (s: string) => s.trim().replace(/\/+$/, "");

/** Đọc cấu hình GitHub từ SystemSetting (giải mã secret). Không cache: dữ liệu nhỏ, đổi được bất cứ lúc nào. */
export async function getGithubConfig(): Promise<GithubConfig> {
  const s = await prisma.systemSetting.findUnique({
    where: { id: SETTING_ID },
    select: {
      enableGithub: true, githubApiBaseUrl: true, githubWebUrl: true, githubOrg: true, githubAppId: true,
      githubAppPrivateKey: true, githubWebhookSecret: true, githubInstallationId: true,
      githubClientId: true, githubClientSecret: true, githubLastSyncAt: true,
    },
  });
  return {
    enabled: !!s?.enableGithub,
    apiBaseUrl: trimSlash(s?.githubApiBaseUrl || "https://api.github.com"),
    webUrl: trimSlash(s?.githubWebUrl || "https://github.com"),
    org: (s?.githubOrg || "").trim(),
    appId: (s?.githubAppId || "").trim(),
    privateKey: decryptSecret(s?.githubAppPrivateKey),
    webhookSecret: decryptSecret(s?.githubWebhookSecret),
    installationId: (s?.githubInstallationId || "").trim(),
    clientId: (s?.githubClientId || "").trim(),
    clientSecret: decryptSecret(s?.githubClientSecret),
    lastSyncAt: s?.githubLastSyncAt ?? null,
  };
}

/** Đủ thông tin để gọi API GitHub bằng danh nghĩa GitHub App. */
export function isGithubApiReady(c: GithubConfig): boolean {
  return c.enabled && !!c.appId && !!c.privateKey && !!c.org;
}

/** Đủ thông tin để nhận webhook (bắt buộc có secret để kiểm tra chữ ký). */
export function isGithubWebhookReady(c: GithubConfig): boolean {
  return c.enabled && !!c.webhookSecret;
}

/** Dữ liệu trả cho UI: không bao giờ lộ private key / secret, chỉ cờ "đã lưu". */
export async function getGithubPublicConfig() {
  const c = await getGithubConfig();
  return {
    enabled: c.enabled,
    apiBaseUrl: c.apiBaseUrl,
    webUrl: c.webUrl,
    org: c.org,
    appId: c.appId,
    installationId: c.installationId,
    clientId: c.clientId,
    hasPrivateKey: !!c.privateKey,
    hasWebhookSecret: !!c.webhookSecret,
    hasClientSecret: !!c.clientSecret,
    lastSyncAt: c.lastSyncAt,
  };
}

export type GithubConfigUpdate = {
  enabled?: boolean;
  apiBaseUrl?: string;
  webUrl?: string;
  org?: string;
  appId?: string;
  privateKey?: string; // rỗng = giữ nguyên
  webhookSecret?: string; // rỗng = giữ nguyên
  clientId?: string;
  clientSecret?: string; // rỗng = giữ nguyên
};

export async function updateGithubConfig(u: GithubConfigUpdate): Promise<void> {
  const before = await getGithubConfig();
  const data: Record<string, unknown> = {};
  if (u.enabled !== undefined) data.enableGithub = u.enabled;
  if (u.apiBaseUrl !== undefined) data.githubApiBaseUrl = trimSlash(u.apiBaseUrl) || null;
  if (u.webUrl !== undefined) data.githubWebUrl = trimSlash(u.webUrl) || null;
  if (u.org !== undefined) data.githubOrg = u.org.trim() || null;
  if (u.appId !== undefined) data.githubAppId = u.appId.trim() || null;
  if (u.clientId !== undefined) data.githubClientId = u.clientId.trim() || null;
  if (u.privateKey?.trim() && !isMasked(u.privateKey)) data.githubAppPrivateKey = encryptSecret(u.privateKey.trim());
  if (u.webhookSecret?.trim() && !isMasked(u.webhookSecret)) data.githubWebhookSecret = encryptSecret(u.webhookSecret.trim());
  if (u.clientSecret?.trim() && !isMasked(u.clientSecret)) data.githubClientSecret = encryptSecret(u.clientSecret.trim());

  // Đổi App / org / máy chủ → installation cũ không còn đúng, dò lại ở lần gọi API kế tiếp
  const changedTarget =
    (u.appId !== undefined && u.appId.trim() !== before.appId) ||
    (u.org !== undefined && u.org.trim() !== before.org) ||
    (u.apiBaseUrl !== undefined && (trimSlash(u.apiBaseUrl) || "https://api.github.com") !== before.apiBaseUrl) ||
    data.githubAppPrivateKey !== undefined;
  if (changedTarget) data.githubInstallationId = null;

  await prisma.systemSetting.upsert({
    where: { id: SETTING_ID },
    update: data,
    create: { id: SETTING_ID, ...data },
  });
  if (changedTarget) clearInstallationTokenCache();
}
