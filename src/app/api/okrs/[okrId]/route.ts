import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { prisma } from "@/lib/prisma";
import { recalculateOkrRollup, updateCompanyOkr } from "@/lib/okr-service";
import { UpdateCompanyOkrSchema } from "@/contracts/wave3-plan11-enterprise";

export const GET = withApiAuth<{ okrId: string }>(
  async (_req, ctx) => {
    const { okrId } = await ctx.params;
    const okr = await recalculateOkrRollup(okrId);
    if (!okr) {
      return NextResponse.json({ error: "Không tìm thấy OKR" }, { status: 404 });
    }
    return NextResponse.json({ okr });
  },
  { requiredPermission: "portfolio.view" }
);

export const PATCH = withApiAuth<{ okrId: string }>(
  async (req, ctx) => {
    const { okrId } = await ctx.params;
    const body = await req.json().catch(() => null);
    const parsed = UpdateCompanyOkrSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu cập nhật OKR không hợp lệ", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const updated = await updateCompanyOkr(okrId, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Không tìm thấy OKR" }, { status: 404 });
    }
    return NextResponse.json({ okr: updated });
  },
  { requiredPermission: "portfolio.manage_okrs" }
);

export const DELETE = withApiAuth<{ okrId: string }>(
  async (_req, ctx) => {
    const { okrId } = await ctx.params;
    const existing = await prisma.companyOkr.findUnique({ where: { id: okrId } });
    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy OKR" }, { status: 404 });
    }
    await prisma.companyOkr.delete({ where: { id: okrId } });
    return NextResponse.json({ deleted: true, id: okrId });
  },
  { requiredPermission: "portfolio.manage_okrs" }
);
