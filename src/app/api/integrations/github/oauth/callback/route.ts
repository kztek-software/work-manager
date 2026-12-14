import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getAppBaseUrl } from "@/lib/system-config";
import { getGithubConfig } from "@/lib/github/config";
import { exchangeGithubCode, OAUTH_CALLBACK_PATH, OAUTH_COOKIE, verifyOauthState } from "@/lib/github/oauth";

/**
 * GitHub redirect về đây sau khi user đồng ý (`?code=&state=`). Kiểm tra state khớp cookie, đổi code lấy
 * login/id GitHub rồi gắn vào tài khoản đang đăng nhập. Một tài khoản GitHub chỉ gắn với 1 user.
 */
export async function GET(req: NextRequest) {
  const returnTo = verifyOauthState(req.nextUrl.searchParams.get("state"), req.cookies.get(OAUTH_COOKIE)?.value);

  const redirectTo = (status: "connected" | "error", message?: string) => {
    const url = new URL(returnTo ?? "/", getAppBaseUrl());
    url.searchParams.set("github_oauth", status);
    if (message) url.searchParams.set("github_oauth_message", message);
    const res = NextResponse.redirect(url);
    res.cookies.set(OAUTH_COOKIE, "", { path: OAUTH_CALLBACK_PATH, maxAge: 0 });
    return res;
  };

  if (!returnTo) return redirectTo("error", "Phiên kết nối GitHub đã hết hạn hoặc không hợp lệ, vui lòng thử lại");

  const currentUser = await getSessionUser(req);
  if (!currentUser) return redirectTo("error", "Bạn cần đăng nhập trước khi kết nối GitHub");

  const oauthError = req.nextUrl.searchParams.get("error");
  if (oauthError) return redirectTo("error", `GitHub từ chối cấp quyền: ${oauthError}`);
  const code = req.nextUrl.searchParams.get("code");
  if (!code) return redirectTo("error", "Thiếu tham số code từ GitHub");

  const cfg = await getGithubConfig();
  if (!cfg.enabled || !cfg.clientId || !cfg.clientSecret) return redirectTo("error", "Hệ thống chưa cấu hình đăng nhập GitHub");

  try {
    const { login, id } = await exchangeGithubCode(cfg, code, `${getAppBaseUrl()}${OAUTH_CALLBACK_PATH}`);
    await prisma.$transaction([
      prisma.user.updateMany({
        where: { OR: [{ githubLogin: login }, { githubUserId: id }], id: { not: currentUser.id } },
        data: { githubLogin: null, githubUserId: null, githubLinkedAt: null },
      }),
      prisma.user.update({
        where: { id: currentUser.id },
        data: { githubLogin: login, githubUserId: id, githubLinkedAt: new Date() },
      }),
    ]);
    return redirectTo("connected");
  } catch (e) {
    console.error("[GitHub] OAuth callback lỗi:", e);
    return redirectTo("error", e instanceof Error ? e.message : "Lỗi không xác định khi kết nối GitHub");
  }
}
