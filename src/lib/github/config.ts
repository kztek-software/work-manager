import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/crypto-secrets";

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
