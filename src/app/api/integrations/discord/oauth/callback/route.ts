import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { exchangeDiscordAuthCode, DiscordApiError } from "@/lib/discord/client";
import { getAppBaseUrl } from "@/lib/system-config";

function buildDiscordRedirect(
  req: NextRequest,
  status: "connected" | "error",
  message?: string
): NextResponse {
  const rawState = req.nextUrl.searchParams.get("state") || "/";
  const returnTo = rawState.startsWith("/") && !rawState.startsWith("//") ? rawState : "/";
  const url = new URL(returnTo, getAppBaseUrl());
  url.searchParams.set("discord_oauth", status);
  if (message) url.searchParams.set("discord_oauth_message", message);
  return NextResponse.redirect(url);
}

export const GET = withApiAuth(
  async (req: NextRequest, _ctx, currentUser) => {
    const code = req.nextUrl.searchParams.get("code");
    const oauthError = req.nextUrl.searchParams.get("error");
    if (oauthError) {
      return buildDiscordRedirect(req, "error", `Discord từ chối cấp quyền: ${oauthError}`);
    }
    if (!code) {
      return buildDiscordRedirect(req, "error", "Thiếu tham số code từ Discord callback");
    }

    try {
      const redirectUri = `${getAppBaseUrl()}/api/integrations/discord/oauth/callback`;
      const { discordUserId, discordUsername } = await exchangeDiscordAuthCode(code, redirectUri);

      await prisma.$transaction([
        prisma.user.updateMany({
          where: { discordUserId, id: { not: currentUser.id } },
          data: { discordUserId: null, discordUsername: null, discordLinkedAt: null },
        }),
        prisma.user.update({
          where: { id: currentUser.id },
          data: { discordUserId, discordUsername, discordLinkedAt: new Date() },
        }),
      ]);

      return buildDiscordRedirect(req, "connected");
    } catch (error) {
      const message =
        error instanceof DiscordApiError
          ? error.message
          : "Lỗi không xác định khi kết nối Discord";
      console.error("Lỗi khi xử lý Discord OAuth callback:", error);
      return buildDiscordRedirect(req, "error", message);
    }
  },
  {
    onAuthErrorRedirect: (req, reason) => buildDiscordRedirect(req, "error", reason),
  }
);
