import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { generateZaloLinkCode, unlinkZalo } from "@/lib/zalo/link";
import { getEffectiveZaloConfig } from "@/lib/system-config";

export const GET = withApiAuth(async (_req: NextRequest, _ctx, currentUser) => {
  const user = await prisma.user.findUnique({
    where: { id: currentUser.id },
    select: { zaloUserId: true, zaloLinkedAt: true, phone: true },
  });

  const cfg = getEffectiveZaloConfig();

  return NextResponse.json({
    linked: !!user?.zaloUserId,
    linkedAt: user?.zaloLinkedAt,
    phone: user?.phone,
    integrationEnabled: cfg.enabled,
    oaId: cfg.oaId,
  });
});

export const POST = withApiAuth(async (_req: NextRequest, _ctx, currentUser) => {
  const cfg = getEffectiveZaloConfig();
  if (!cfg.enabled || !cfg.oaId) {
    return NextResponse.json(
      { error: "Hệ thống chưa bật tích hợp Zalo. Vui lòng liên hệ Quản trị viên." },
      { status: 400 }
    );
  }

  try {
    const { code, expiresAt } = await generateZaloLinkCode(currentUser.id);
    return NextResponse.json({ code, expiresAt, oaId: cfg.oaId });
  } catch (error) {
    console.error("Lỗi khi sinh mã liên kết Zalo:", error);
    return NextResponse.json(
      { error: "Không thể sinh mã liên kết, vui lòng thử lại" },
      { status: 500 }
    );
  }
});

export const DELETE = withApiAuth(async (_req: NextRequest, _ctx, currentUser) => {
  await unlinkZalo(currentUser.id);
  return NextResponse.json({ ok: true });
});
