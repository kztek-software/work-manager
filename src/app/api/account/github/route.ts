import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getAppBaseUrl } from "@/lib/system-config";
import { getGithubConfig } from "@/lib/github/config";
import { buildGithubAuthorizeUrl, createOauthState, OAUTH_CALLBACK_PATH, OAUTH_COOKIE } from "@/lib/github/oauth";

/**
 * GET: trạng thái liên kết GitHub của user hiện tại + URL "Kết nối GitHub".
 * Mỗi lần gọi đặt cookie state mới (httpOnly, 10 phút) để callback chống CSRF.
 */
export async function GET(req: NextRequest) {
  const currentUser = await getSessionUser(req);
  if (!currentUser) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const [user, cfg] = await Promise.all([
    prisma.user.findUnique({ where: { id: currentUser.id }, select: { githubLogin: true, githubUserId: true, githubLinkedAt: true } }),
    getGithubConfig(),
  ]);

  const canOauth = cfg.enabled && !!cfg.clientId && !!cfg.clientSecret;
  const body = {
    linked: !!user?.githubLogin,
    login: user?.githubLogin ?? null,
    verified: !!user?.githubUserId, // false = Admin nhập tay, chưa xác thực qua OAuth
    linkedAt: user?.githubLinkedAt ?? null,
    integrationEnabled: cfg.enabled,
    profileUrl: user?.githubLogin ? `${cfg.webUrl}/${user.githubLogin}` : null,
    authorizeUrl: null as string | null,
  };
  if (!canOauth) return NextResponse.json(body);

  const { state, cookieValue } = createOauthState(req.nextUrl.searchParams.get("returnTo") || "/");
  body.authorizeUrl = buildGithubAuthorizeUrl(cfg, `${getAppBaseUrl()}${OAUTH_CALLBACK_PATH}`, state);
  const res = NextResponse.json(body);
  res.cookies.set(OAUTH_COOKIE, cookieValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: getAppBaseUrl().startsWith("https://"),
    path: OAUTH_CALLBACK_PATH,
    maxAge: 600,
  });
  return res;
}

/** DELETE: hủy liên kết GitHub của user hiện tại. */
export async function DELETE() {
  const currentUser = await getSessionUser();
  if (!currentUser) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  await prisma.user.update({
    where: { id: currentUser.id },
    data: { githubLogin: null, githubUserId: null, githubLinkedAt: null },
  });
  return NextResponse.json({ ok: true });
}
