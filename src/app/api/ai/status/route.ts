import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { AiConfigUpdateSchema } from "@/contracts/wave3-plan09-ai";
import { sovereignAi } from "@/lib/ai/providers";
import { setRuntimeSovereignMode } from "@/lib/ai/egress-guard";

export const GET = withApiAuth(async () => {
  return NextResponse.json(sovereignAi.getStatus());
});

export const PUT = withApiAuth(
  async (req) => {
    const body = await req.json().catch(() => null);
    const parsed = AiConfigUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu cấu hình AI không hợp lệ", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    setRuntimeSovereignMode(parsed.data.mode);
    return NextResponse.json(sovereignAi.getStatus());
  },
  { requiredRole: "ADMIN" }
);
