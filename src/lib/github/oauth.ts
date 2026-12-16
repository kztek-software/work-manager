import crypto from "node:crypto";
import type { GithubConfig } from "@/lib/github/config";

/**
 * Liên kết tài khoản GitHub cá nhân qua "user authorization" của chính GitHub App (không cần scope).
 * Chỉ dùng token của user 1 lần để đọc login/id rồi bỏ — không lưu token.
 *
 * Chống CSRF: `state` là nonce ngẫu nhiên, nonce + returnTo nằm trong cookie httpOnly; callback phải khớp.
 */

export const OAUTH_COOKIE = "gh_oauth_state";
export const OAUTH_CALLBACK_PATH = "/api/integrations/github/oauth/callback";

/** Chỉ nhận đường dẫn nội bộ: "/..." nhưng không "//", không "\\" (trình duyệt coi "/\\host" như "//host"), không ký tự điều khiển. */
function safeReturnPath(p: string): string {
  return p.startsWith("/") && !p.startsWith("//") && !/[\\\u0000-\u001f\u007f]/.test(p) ? p : "/";
}

export function createOauthState(returnTo: string): { state: string; cookieValue: string } {
  const state = crypto.randomBytes(16).toString("hex");
  const safeReturn = safeReturnPath(returnTo);
  return { state, cookieValue: `${state}.${Buffer.from(safeReturn, "utf8").toString("base64url")}` };
}

/** Trả returnTo nếu state khớp cookie, ngược lại null. */
export function verifyOauthState(state: string | null, cookieValue: string | undefined): string | null {
  if (!state || !cookieValue) return null;
  const [nonce, encoded] = cookieValue.split(".");
  if (!nonce || nonce.length !== state.length || !crypto.timingSafeEqual(Buffer.from(nonce), Buffer.from(state))) return null;
  const returnTo = Buffer.from(encoded || "", "base64url").toString("utf8");
  return safeReturnPath(returnTo);
}

export function buildGithubAuthorizeUrl(cfg: GithubConfig, redirectUri: string, state: string): string {
  const u = new URL(`${cfg.webUrl}/login/oauth/authorize`);
  u.searchParams.set("client_id", cfg.clientId);
  u.searchParams.set("redirect_uri", redirectUri);
  u.searchParams.set("state", state);
  u.searchParams.set("allow_signup", "false");
  return u.toString();
}

export async function exchangeGithubCode(
  cfg: GithubConfig,
  code: string,
  redirectUri: string,
): Promise<{ login: string; id: string }> {
  const tokenRes = await fetch(`${cfg.webUrl}/login/oauth/access_token`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "kztek-work-manager" },
    body: JSON.stringify({ client_id: cfg.clientId, client_secret: cfg.clientSecret, code, redirect_uri: redirectUri }),
    signal: AbortSignal.timeout(15_000),
  });
  const tokenData = (await tokenRes.json().catch(() => ({}))) as { access_token?: string; error_description?: string };
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(tokenData.error_description || "GitHub không cấp được token xác thực");
  }

  const userRes = await fetch(`${cfg.apiBaseUrl}/user`, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${tokenData.access_token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "kztek-work-manager",
    },
    signal: AbortSignal.timeout(15_000),
  });
  const user = (await userRes.json().catch(() => ({}))) as { login?: string; id?: number };
  if (!userRes.ok || !user.login || !user.id) throw new Error("Không đọc được thông tin tài khoản GitHub");
  return { login: user.login.toLowerCase(), id: String(user.id) };
}
