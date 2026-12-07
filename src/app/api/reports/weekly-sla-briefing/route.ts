import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { generateWeeklySlaBriefing } from "@/lib/weekly-sla-briefing";

export const GET = withApiAuth(async (req, _ctx, user) => {
  const { searchParams } = new URL(req.url);
  const rawDays = Number(searchParams.get("days") || 7);
  const periodDays = Number.isFinite(rawDays)
    ? Math.min(90, Math.max(1, Math.round(rawDays)))
    : 7;

  const briefing = await generateWeeklySlaBriefing(
    { id: user.id, role: user.role },
    periodDays
  );

  return NextResponse.json(briefing);
});
