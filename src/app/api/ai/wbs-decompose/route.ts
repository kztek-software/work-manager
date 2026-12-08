import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { WbsDecomposeRequestSchema } from "@/contracts/wave3-plan09-ai";
import { decomposeWbs } from "@/lib/ai/skills";

export const POST = withApiAuth(async (req) => {
  const body = await req.json().catch(() => null);
  const parsed = WbsDecomposeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Yêu cầu bóc tách WBS không hợp lệ", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const result = await decomposeWbs({
    prompt: parsed.data.prompt,
    maxStories: parsed.data.maxStories,
  });

  return NextResponse.json(result);
});
