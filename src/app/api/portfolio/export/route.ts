import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import {
  exportPortfolioReport,
  getExecutivePortfolioSummary,
} from "@/lib/portfolio-engine";
import { PortfolioExportFormatSchema } from "@/contracts/wave3-plan11-enterprise";

export const GET = withApiAuth(
  async (req, _ctx, user) => {
    const { searchParams } = new URL(req.url);
    const rawFormat = (searchParams.get("format") || "docx").toLowerCase();
    const parsed = PortfolioExportFormatSchema.safeParse(rawFormat);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Định dạng xuất phải là docx, pdf hoặc xlsx" },
        { status: 400 }
      );
    }

    const summary = await getExecutivePortfolioSummary({
      id: user.id,
      role: user.role,
    });

    const exported = exportPortfolioReport(summary, parsed.data, user.name);
    const dateStamp = summary.generatedAt.slice(0, 10);

    return new NextResponse(new Uint8Array(exported.buffer), {
      status: 200,
      headers: {
        "Content-Type": exported.contentType,
        "Content-Disposition": `attachment; filename="KZTEK-Executive-Portfolio-${dateStamp}.${exported.extension}"`,
        "Cache-Control": "no-store",
      },
    });
  },
  { requiredPermission: "portfolio.export" }
);
