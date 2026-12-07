import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { VoiceToTaskRequestSchema } from "@/contracts/wave3-plan09-ai";
import { voiceToTask } from "@/lib/ai/skills";

export const POST = withApiAuth(async (req) => {
  const body = await req.json().catch(() => null);
  const parsed = VoiceToTaskRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dữ liệu giọng nói / transcript không hợp lệ", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  if (!parsed.data.transcript && !parsed.data.audioBase64) {
    return NextResponse.json(
      { error: "Cần cung cấp transcript hoặc audioBase64" },
      { status: 400 }
    );
  }

  const result = await voiceToTask(parsed.data);
  return NextResponse.json(result);
});
