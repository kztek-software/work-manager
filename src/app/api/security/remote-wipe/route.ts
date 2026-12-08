import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { prisma } from "@/lib/prisma";
import {
  acknowledgeRemoteWipe,
  issueRemoteWipe,
} from "@/lib/security/remote-wipe";
import {
  AcknowledgeRemoteWipeSchema,
  IssueRemoteWipeRequestSchema,
} from "@/contracts/wave3-plan11-enterprise";

export const GET = withApiAuth(
  async (req) => {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId") || undefined;
    const status = searchParams.get("status") || undefined;

    const tokens = await prisma.deviceRemoteWipeToken.findMany({
      where: {
        ...(userId ? { userId } : {}),
        ...(status ? { status } : {}),
      },
      include: {
        user: { select: { id: true, name: true, email: true, isActive: true } },
        issuedBy: { select: { id: true, name: true, email: true } },
      },
      orderBy: { issuedAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ tokens });
  },
  { requiredPermission: "security.remote_wipe" }
);

export const POST = withApiAuth(
  async (req, _ctx, user) => {
    const body = await req.json().catch(() => null);
    const parsed = IssueRemoteWipeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Yêu cầu Remote Wipe không hợp lệ", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    try {
      const token = await issueRemoteWipe(parsed.data, {
        id: user.id,
        email: user.email,
        role: user.role,
      });
      return NextResponse.json({ token }, { status: 201 });
    } catch (err) {
      if (err instanceof Error && err.message === "TARGET_USER_NOT_FOUND") {
        return NextResponse.json(
          { error: "Không tìm thấy tài khoản mục tiêu" },
          { status: 404 }
        );
      }
      return NextResponse.json(
        { error: "Không thể phát lệnh Remote Wipe" },
        { status: 500 }
      );
    }
  },
  { requiredPermission: "security.remote_wipe" }
);

export const PATCH = withApiAuth(async (req, _ctx, user) => {
  const body = await req.json().catch(() => null);
  const parsed = AcknowledgeRemoteWipeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Thiếu thông tin deviceId xác nhận xóa thiết bị" },
      { status: 400 }
    );
  }

  const ack = await acknowledgeRemoteWipe(
    user.id,
    parsed.data.deviceId,
    parsed.data.tokenId
  );
  return NextResponse.json({ ok: true, ...ack });
});
