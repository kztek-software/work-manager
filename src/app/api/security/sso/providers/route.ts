import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { prisma } from "@/lib/prisma";
import { listSsoProviders, upsertSsoProvider } from "@/lib/security/sso-service";
import { UpsertSsoProviderSchema } from "@/contracts/wave3-plan11-enterprise";
import { appendAuditLog } from "@/lib/security/audit-log";

export const GET = withApiAuth(
  async () => {
    const providers = await listSsoProviders();
    return NextResponse.json({ providers });
  },
  { requiredPermission: "security.manage_sso" }
);

export const POST = withApiAuth(
  async (req, _ctx, user) => {
    const body = await req.json().catch(() => null);
    const parsed = UpsertSsoProviderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Cấu hình SSO không hợp lệ", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    try {
      const provider = await upsertSsoProvider(parsed.data);
      await appendAuditLog({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: parsed.data.id ? "SECURITY_SSO_UPDATED" : "SECURITY_SSO_CREATED",
        resourceType: "SsoProviderConfig",
        resourceId: provider.id,
        payloadJson: {
          providerType: provider.providerType,
          slug: provider.slug,
          isEnabled: provider.isEnabled,
        },
      }).catch(() => undefined);

      return NextResponse.json({ provider }, { status: parsed.data.id ? 200 : 201 });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Lỗi lưu cấu hình SSO" },
        { status: 400 }
      );
    }
  },
  { requiredPermission: "security.manage_sso" }
);

export const DELETE = withApiAuth(
  async (req, _ctx, user) => {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Thiếu tham số id" }, { status: 400 });
    }

    await prisma.ssoProviderConfig.delete({ where: { id } });
    await appendAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "SECURITY_SSO_DELETED",
      resourceType: "SsoProviderConfig",
      resourceId: id,
    }).catch(() => undefined);

    return NextResponse.json({ deleted: true, id });
  },
  { requiredPermission: "security.manage_sso" }
);
