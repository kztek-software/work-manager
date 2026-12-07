import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { disableUserTwoFactor } from "@/lib/security/totp-service";
import { TwoFactorDisableRequestSchema } from "@/contracts/wave3-plan11-enterprise";
import { appendAuditLog } from "@/lib/security/audit-log";

export const POST = withApiAuth(async (req, _ctx, user) => {
  const body = await req.json().catch(() => ({}));
  const parsed = TwoFactorDisableRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dữ liệu tắt 2FA không hợp lệ" },
      { status: 400 }
    );
  }

  const result = await disableUserTwoFactor(user.id, {
    code: parsed.data.code,
    bypassCodeCheck: user.role.toUpperCase() === "ADMIN" && !parsed.data.code,
  });

  if (!result.disabled) {
    return NextResponse.json(
      { error: "Vui lòng nhập mã TOTP hợp lệ để tắt 2FA", code: result.reason },
      { status: 400 }
    );
  }

  await appendAuditLog({
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: "SECURITY_2FA_DISABLED",
    resourceType: "UserTwoFactor",
    resourceId: user.id,
  }).catch(() => undefined);

  return NextResponse.json({ disabled: true, isEnabled: false });
});
