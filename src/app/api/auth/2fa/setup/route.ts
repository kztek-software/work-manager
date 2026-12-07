import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { setupUserTwoFactor } from "@/lib/security/totp-service";
import { appendAuditLog } from "@/lib/security/audit-log";

export const POST = withApiAuth(async (_req, _ctx, user) => {
  const setup = await setupUserTwoFactor(user.id, user.email);

  await appendAuditLog({
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: "SECURITY_2FA_SETUP_INITIATED",
    resourceType: "UserTwoFactor",
    resourceId: user.id,
  }).catch(() => undefined);

  return NextResponse.json(setup);
});
