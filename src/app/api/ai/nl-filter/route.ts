import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { NlFilterRequestSchema } from "@/contracts/wave3-plan09-ai";
import { compileNlFilter } from "@/lib/ai/skills";

export const POST = withApiAuth(async (req) => {
  const body = await req.json().catch(() => null);
  const parsed = NlFilterRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Truy vấn lọc tự nhiên không hợp lệ", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const result = compileNlFilter(parsed.data.query);
  return NextResponse.json(result);
});
