import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { verifyAuditHashChain } from "@/lib/security/audit-log";

export const GET = withApiAuth(
  async (req) => {
    const { searchParams } = new URL(req.url);
    const rawLimit = Number(searchParams.get("limit") || 5000);
    const limit = Number.isFinite(rawLimit)
      ? Math.min(20000, Math.max(1, Math.round(rawLimit)))
      : 5000;

    const result = await verifyAuditHashChain(limit);
    return NextResponse.json(result, { status: result.valid ? 200 : 409 });
  },
  { requiredPermission: "security.view_audit" }
);
