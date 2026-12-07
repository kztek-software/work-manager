import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { verifyAndEnableTwoFactor } from "@/lib/security/totp-service";
import { TwoFactorVerifyRequestSchema } from "@/contracts/wave3-plan11-enterprise";
import { appendAuditLog } from "@/lib/security/audit-log";

export const POST = withApiAuth(async (req, _ctx, user) => {
  const body = await req.json().catch(() => null);
  const parsed = TwoFactorVerifyRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Mã xác thực 2FA không hợp lệ" },
      { status: 400 }
    );
  }

  const result = await verifyAndEnableTwoFactor(user.id, parsed.data.code);
  if (!result.valid) {
    return NextResponse.json(
      { error: "Mã TOTP không đúng hoặc đã hết hạn", code: result.reason },
      { status: 400 }
    );
  }

  await appendAuditLog({
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: "SECURITY_2FA_ENABLED",
    resourceType: "UserTwoFactor",
    resourceId: user.id,
    payloadJson: { method: result.method },
  }).catch(() => undefined);

  return NextResponse.json({
    verified: true,
    isEnabled: true,
    method: result.method,
  });
});
