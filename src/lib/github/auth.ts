import crypto from "node:crypto";
import { SignJWT } from "jose";
import { prisma } from "@/lib/prisma";
import type { GithubConfig } from "@/lib/github/config";

/**
 * Xác thực GitHub App:
 *  1. Ký JWT RS256 bằng private key của App (sống tối đa 10 phút, lùi iat 60s để chịu lệch giờ).
 *  2. Đổi JWT lấy installation access token (sống 1 giờ) cho installation của org → cache tới khi còn 5 phút.
 * Private key GitHub cấp ở dạng PKCS#1 ("BEGIN RSA PRIVATE KEY"); node:crypto đọc được cả PKCS#1 lẫn PKCS#8.
 */

type CachedToken = { key: string; token: string; expiresAt: number };
const g = globalThis as unknown as { __githubInstallationToken?: CachedToken };

export class GithubAuthError extends Error {}

function normalizePem(pem: string): string {
  // Cho phép dán key có "\n" dạng chữ (khi nhập qua ô 1 dòng)
  return pem.includes("\\n") && !pem.includes("\n") ? pem.replace(/\\n/g, "\n") : pem;
}

export async function createAppJwt(cfg: Pick<GithubConfig, "appId" | "privateKey">): Promise<string> {
  let key: crypto.KeyObject;
  try {
    key = crypto.createPrivateKey(normalizePem(cfg.privateKey));
  } catch {
    throw new GithubAuthError("Private key của GitHub App không hợp lệ (cần file .pem do GitHub cấp)");
  }
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "RS256" })
    .setIssuer(cfg.appId)
    .setIssuedAt(now - 60)
    .setExpirationTime(now + 9 * 60)
    .sign(key);
}

async function appRequest<T>(cfg: GithubConfig, jwt: string, path: string, method = "GET"): Promise<T> {
  const res = await fetch(`${cfg.apiBaseUrl}${path}`, {
    method,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${jwt}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "kztek-work-manager",
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new GithubAuthError(`GitHub App ${method} ${path} → ${res.status}: ${text.slice(0, 200)}`);
  }
  return (await res.json()) as T;
}

/** Tìm installation của App trên org đã cấu hình; lưu lại id để lần sau không phải dò. */
async function resolveInstallationId(cfg: GithubConfig, jwt: string): Promise<string> {
  if (cfg.installationId) return cfg.installationId;
  const inst = await appRequest<{ id: number }>(cfg, jwt, `/orgs/${encodeURIComponent(cfg.org)}/installation`);
  const id = String(inst.id);
  await prisma.systemSetting.update({ where: { id: "default" }, data: { githubInstallationId: id } }).catch(() => {});
  return id;
}

/** Installation token còn hạn ít nhất 5 phút. `force` bỏ cache (dùng khi gặp 401). */
export async function getInstallationToken(cfg: GithubConfig, force = false): Promise<string> {
  const cacheKey = `${cfg.apiBaseUrl}|${cfg.appId}|${cfg.org}|${cfg.installationId}`;
  const cached = g.__githubInstallationToken;
  if (!force && cached && cached.key === cacheKey && cached.expiresAt - Date.now() > 5 * 60_000) {
    return cached.token;
  }
  const jwt = await createAppJwt(cfg);
  const installationId = await resolveInstallationId(cfg, jwt);
  const res = await appRequest<{ token: string; expires_at: string }>(
    cfg,
    jwt,
    `/app/installations/${encodeURIComponent(installationId)}/access_tokens`,
    "POST",
  );
  g.__githubInstallationToken = { key: cacheKey, token: res.token, expiresAt: Date.parse(res.expires_at) };
  return res.token;
}

export function clearInstallationTokenCache() {
  g.__githubInstallationToken = undefined;
}

export type AppPermissions = Record<string, string>;
export type InstallationInfo = {
  /** Quyền org owner đã duyệt cho installation (quyền thực tế đang dùng) */
  permissions: AppPermissions;
  events: string[];
  repositorySelection: string;
  /** Quyền/sự kiện App khai báo — khác installation nghĩa là còn yêu cầu quyền chưa được duyệt */
  appPermissions: AppPermissions;
  appEvents: string[];
  appSlug: string;
};

/** Đọc quyền & sự kiện của App và của installation (dùng cho "Kiểm tra kết nối"). */
export async function getInstallationInfo(cfg: GithubConfig): Promise<InstallationInfo> {
  const jwt = await createAppJwt(cfg);
  const installationId = await resolveInstallationId(cfg, jwt);
  const [inst, app] = await Promise.all([
    appRequest<{ permissions?: AppPermissions; events?: string[]; repository_selection?: string }>(
      cfg, jwt, `/app/installations/${encodeURIComponent(installationId)}`,
    ),
    appRequest<{ permissions?: AppPermissions; events?: string[]; slug?: string }>(cfg, jwt, "/app"),
  ]);
  return {
    permissions: inst.permissions ?? {},
    events: inst.events ?? [],
    repositorySelection: inst.repository_selection ?? "",
    appPermissions: app.permissions ?? {},
    appEvents: app.events ?? [],
    appSlug: app.slug ?? "",
  };
}
