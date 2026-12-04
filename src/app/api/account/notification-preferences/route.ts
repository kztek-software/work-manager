import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withApiAuth } from "@/lib/api-guard";
import {
  getUserNotificationPreference,
  updateUserNotificationPreference,
} from "@/lib/notification-preferences";
import { getSystemConfigAsync } from "@/lib/system-config";

export const GET = withApiAuth(async (_req: NextRequest, _ctx, user) => {
  const [preference, systemConfig] = await Promise.all([
    getUserNotificationPreference(user.id),
    getSystemConfigAsync(),
  ]);

  return NextResponse.json({
    preference,
    systemDefaults: {
      email: systemConfig.notifications,
      zaloEnabled: systemConfig.zalo.enabled,
      zalo: {
        notifyOnAssign: systemConfig.zalo.notifyOnAssign,
        notifyOnStatusChange: systemConfig.zalo.notifyOnStatusChange,
        notifyOnComment: systemConfig.zalo.notifyOnComment,
      },
      discordEnabled: systemConfig.discord.enabled,
      discord: {
        notifyOnAssign: systemConfig.discord.notifyOnAssign,
        notifyOnStatusChange: systemConfig.discord.notifyOnStatusChange,
        notifyOnComment: systemConfig.discord.notifyOnComment,
      },
    },
  });
});

const updatePreferenceSchema = z.object({
  emailOnAssign: z.boolean().optional(),
  emailOnStatusChange: z.boolean().optional(),
  emailOnComment: z.boolean().optional(),
  emailOnMention: z.boolean().optional(),
  zaloOnAssign: z.boolean().optional(),
  zaloOnStatusChange: z.boolean().optional(),
  zaloOnComment: z.boolean().optional(),
  zaloOnMention: z.boolean().optional(),
  inAppOnAssign: z.boolean().optional(),
  inAppOnStatusChange: z.boolean().optional(),
  inAppOnComment: z.boolean().optional(),
  inAppOnMention: z.boolean().optional(),
  discordOnAssign: z.boolean().optional(),
  discordOnStatusChange: z.boolean().optional(),
  discordOnComment: z.boolean().optional(),
  discordOnMention: z.boolean().optional(),
});

export const PATCH = withApiAuth(async (req: NextRequest, _ctx, user) => {
  const body = await req.json().catch(() => null);
  const parsed = updatePreferenceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu tùy chọn không hợp lệ" }, { status: 400 });
  }

  const preference = await updateUserNotificationPreference(user.id, parsed.data);
  return NextResponse.json({ success: true, preference });
});
