import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withApiAuth } from "@/lib/api-guard";
import { getMaskedSystemConfigAsync, updateSystemConfigAsync } from "@/lib/system-config";

export const GET = withApiAuth(
  async (_req: NextRequest, _ctx, user) => {
    try {
      const config = await getMaskedSystemConfigAsync();
      return NextResponse.json({ config, currentUserRole: user.role });
    } catch (error) {
      console.error("Lỗi khi tải cấu hình hệ thống:", error);
      return NextResponse.json({ error: "Lỗi máy chủ khi lấy cấu hình" }, { status: 500 });
    }
  },
  { requiredRole: "ADMIN" }
);

const updateConfigSchema = z.object({
  smtp: z
    .object({
      host: z.string().optional(),
      port: z.number().int().min(1).max(65535).optional(),
      user: z.string().optional(),
      pass: z.string().optional(),
      secure: z.boolean().optional(),
      from: z.string().optional(),
      fromName: z.string().optional(),
    })
    .optional(),
  branding: z
    .object({
      systemName: z.string().optional(),
      companyName: z.string().optional(),
      hotline: z.string().optional(),
      supportEmail: z.string().optional(),
      website: z.string().optional(),
      appUrl: z.string().optional(),
    })
    .optional(),
  notifications: z
    .object({
      notifyOnAssign: z.boolean().optional(),
      notifyOnStatusChange: z.boolean().optional(),
      notifyOnComment: z.boolean().optional(),
      enableRealtimeSse: z.boolean().optional(),
    })
    .optional(),
  zalo: z
    .object({
      enabled: z.boolean().optional(),
      appId: z.string().optional(),
      appSecret: z.string().optional(),
      oaId: z.string().optional(),
      oaSecretKey: z.string().optional(),
      znsTemplateId: z.string().optional(),
      notifyOnAssign: z.boolean().optional(),
      notifyOnStatusChange: z.boolean().optional(),
      notifyOnComment: z.boolean().optional(),
    })
    .optional(),
  discord: z
    .object({
      enabled: z.boolean().optional(),
      clientId: z.string().optional(),
      clientSecret: z.string().optional(),
      botToken: z.string().optional(),
      webhookUrl: z
        .string()
        .optional()
        .refine(
          (url) => {
            if (!url || !url.trim()) return true;
            if (url === "******" || url.startsWith("••••")) return true;
            return (
              url.startsWith("https://discord.com/api/webhooks/") ||
              url.startsWith("https://discordapp.com/api/webhooks/")
            );
          },
          {
            message:
              "discordWebhookUrl chỉ cho phép URL webhook hợp lệ bắt đầu bằng https://discord.com/api/webhooks/ hoặc https://discordapp.com/api/webhooks/",
          }
        ),
      notifyOnAssign: z.boolean().optional(),
      notifyOnStatusChange: z.boolean().optional(),
      notifyOnComment: z.boolean().optional(),
      webhookOnAssign: z.boolean().optional(),
      webhookOnStatusChange: z.boolean().optional(),
      webhookOnComment: z.boolean().optional(),
    })
    .optional(),
});

export const POST = withApiAuth(
  async (req: NextRequest, _ctx, user) => {
    try {
      const body = await req.json().catch(() => ({}));

    const parsed = updateConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu cấu hình không hợp lệ", details: parsed.error.issues },
        { status: 400 }
      );
    }

    await updateSystemConfigAsync(parsed.data, user.name);
    const maskedConfig = await getMaskedSystemConfigAsync();

    return NextResponse.json({
      success: true,
      message: "Cập nhật cấu hình hệ thống thành công",
      config: maskedConfig,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Lỗi máy chủ khi lưu cấu hình";
    console.error("  ❌ Lỗi khi lưu cấu hình hệ thống:", msg);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi lưu cấu hình" },
      { status: 400 }
    );
  }
},
  { requiredRole: "ADMIN" }
);
