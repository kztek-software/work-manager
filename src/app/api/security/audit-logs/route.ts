import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { listSecurityAuditLogs } from "@/lib/security/audit-log";
import { SecurityAuditLogQuerySchema } from "@/contracts/wave3-plan11-enterprise";

export const GET = withApiAuth(
  async (req) => {
    const { searchParams } = new URL(req.url);
    const parsed = SecurityAuditLogQuerySchema.safeParse({
      action: searchParams.get("action") || undefined,
      actorId: searchParams.get("actorId") || undefined,
      resourceType: searchParams.get("resourceType") || undefined,
      limit: searchParams.get("limit") || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Tham số truy vấn nhật ký bảo mật không hợp lệ" },
        { status: 400 }
      );
    }

    const logs = await listSecurityAuditLogs(parsed.data);
    return NextResponse.json({ logs, count: logs.length });
  },
  { requiredPermission: "security.view_audit" }
);
