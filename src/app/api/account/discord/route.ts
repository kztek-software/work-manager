import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { getEffectiveDiscordConfig, getAppBaseUrl } from "@/lib/system-config";
import { buildDiscordAuthorizationUrl } from "@/lib/discord/client";

export const GET = withApiAuth(async (req: NextRequest, _ctx, currentUser) => {
  const user = await prisma.user.findUnique({
    where: { id: currentUser.id },
    select: { discordUserId: true, discordUsername: true, discordLinkedAt: true },
  });

  const cfg = getEffectiveDiscordConfig();
  const rawReturnTo = req.nextUrl.searchParams.get("returnTo") || "/";
  const returnTo = rawReturnTo.startsWith("/") && !rawReturnTo.startsWith("//") ? rawReturnTo : "/";
  const redirectUri = `${getAppBaseUrl()}/api/integrations/discord/oauth/callback`;

  return NextResponse.json({
    linked: !!user?.discordUserId,
    username: user?.discordUsername,
    linkedAt: user?.discordLinkedAt,
    integrationEnabled: cfg.enabled,
    authorizeUrl:
      cfg.enabled && cfg.clientId ? buildDiscordAuthorizationUrl(redirectUri, returnTo) : null,
  });
});

export const DELETE = withApiAuth(async (_req: NextRequest, _ctx, currentUser) => {
  await prisma.user.update({
    where: { id: currentUser.id },
    data: { discordUserId: null, discordUsername: null, discordLinkedAt: null },
  });

  return NextResponse.json({ ok: true });
});
