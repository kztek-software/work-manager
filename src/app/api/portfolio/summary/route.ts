import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { getExecutivePortfolioSummary } from "@/lib/portfolio-engine";
import { HealthStatusSchema } from "@/contracts/wave3-plan11-enterprise";

export const GET = withApiAuth(
  async (req, _ctx, user) => {
    const { searchParams } = new URL(req.url);
    const statusFilter = searchParams.get("status") || undefined;
    const rawHealth = searchParams.get("health") || undefined;
    const healthParsed = rawHealth ? HealthStatusSchema.safeParse(rawHealth.toUpperCase()) : null;

    const summary = await getExecutivePortfolioSummary(
      { id: user.id, role: user.role },
      {
        statusFilter,
        healthFilter: healthParsed?.success ? healthParsed.data : undefined,
      }
    );

    return NextResponse.json(summary);
  },
  { requiredPermission: "portfolio.view" }
);
