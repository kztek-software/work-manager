import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { createCompanyOkr, listCompanyOkrs } from "@/lib/okr-service";
import { CreateCompanyOkrSchema } from "@/contracts/wave3-plan11-enterprise";
import { appendAuditLog } from "@/lib/security/audit-log";

export const GET = withApiAuth(
  async (req) => {
    const { searchParams } = new URL(req.url);
    const quarter = searchParams.get("quarter") || undefined;
    const rawYear = searchParams.get("year");
    const year = rawYear ? Number(rawYear) : undefined;

    const okrs = await listCompanyOkrs({
      quarter,
      year: year && Number.isFinite(year) ? year : undefined,
    });

    return NextResponse.json({ okrs });
  },
  { requiredPermission: "portfolio.view" }
);

export const POST = withApiAuth(
  async (req, _ctx, user) => {
    const body = await req.json().catch(() => null);
    const parsed = CreateCompanyOkrSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu OKR không hợp lệ", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const created = await createCompanyOkr(parsed.data, user.id);

    await appendAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "OKR_CREATED",
      resourceType: "CompanyOkr",
      resourceId: created.id,
      payloadJson: { title: created.title, quarter: created.quarter, year: created.year },
    }).catch(() => undefined);

    return NextResponse.json({ okr: created }, { status: 201 });
  },
  { requiredPermission: "portfolio.manage_okrs" }
);
