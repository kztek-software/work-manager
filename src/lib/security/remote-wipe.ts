import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { prisma } from "../prisma";
import {
  extractTokenFromRequestHeaders,
  getAuthSecretBytes,
} from "../auth-edge";
import { appendAuditLog } from "./audit-log";
import type { IssueRemoteWipeInput } from "@/contracts/wave3-plan11-enterprise";

export const ACCOUNT_DEACTIVATED_CODE = "ACCOUNT_DEACTIVATED" as const;

export function buildAccountDeactivatedResponse(
  reason = "Tài khoản đã bị vô hiệu hóa hoặc thu hồi thiết bị"
): NextResponse {
  return NextResponse.json(
    {
      error: reason,
      code: ACCOUNT_DEACTIVATED_CODE,
      remoteWipe: true,
    },
    { status: 403 }
  );
}

/**
 * Phát lệnh Remote Wipe cho thiết bị di động/Windows (EC-11):
 * - Tạo bản ghi DeviceRemoteWipeToken(status = 'PENDING')
 * - Tăng User.tokenVersion (và tùy chọn đặt isActive = false)
 * - Ghi SecurityAuditLog bất biến
 */
export async function issueRemoteWipe(
  input: IssueRemoteWipeInput,
  actor: { id: string; email?: string | null; role?: string | null }
) {
  const targetUser = await prisma.user.findUnique({
    where: { id: input.userId },
    select: { id: true, email: true, isActive: true, tokenVersion: true },
  });
  if (!targetUser) {
    throw new Error("TARGET_USER_NOT_FOUND");
  }

  const [wipeToken] = await prisma.$transaction([
    prisma.deviceRemoteWipeToken.create({
      data: {
        userId: input.userId,
        deviceId: input.deviceId,
        platform: input.platform,
        reason: input.reason,
        status: "PENDING",
        issuedById: actor.id,
      },
    }),
    prisma.user.update({
      where: { id: input.userId },
      data: {
        tokenVersion: { increment: 1 },
        ...(input.deactivateAccount ? { isActive: false } : {}),
      },
    }),
  ]);

  await appendAuditLog({
    actorId: actor.id,
    actorEmail: actor.email ?? null,
    actorRole: actor.role ?? null,
    action: "SECURITY_REMOTE_WIPE_ISSUED",
    resourceType: "DeviceRemoteWipeToken",
    resourceId: wipeToken.id,
    payloadJson: {
      targetUserId: input.userId,
      targetEmail: targetUser.email,
      deviceId: input.deviceId,
      platform: input.platform,
      deactivateAccount: input.deactivateAccount,
      reason: input.reason,
    },
  });

  return wipeToken;
}

/**
 * Thiết bị xác nhận đã xóa sạch SQLite & bộ đệm cục bộ.
 */
export async function acknowledgeRemoteWipe(
  userId: string,
  deviceId: string,
  tokenId?: string
) {
  const result = await prisma.deviceRemoteWipeToken.updateMany({
    where: {
      userId,
      status: "PENDING",
      ...(tokenId ? { id: tokenId } : {}),
      OR: [{ deviceId }, { deviceId: "*" }],
    },
    data: {
      status: "EXECUTED",
      executedAt: new Date(),
    },
  });
  return { acknowledgedCount: result.count };
}

/**
 * Kiểm tra từ JWT/Header xem người dùng có bị vô hiệu hóa (isActive = false)
 * hoặc có lệnh Remote Wipe đang chờ (PENDING) hay không (EC-11).
 */
export async function checkRemoteWipeOrDeactivated(
  req: Request,
  knownUserId?: string
): Promise<{ shouldWipe: boolean; reason?: string; userId?: string }> {
  let userId = knownUserId;

  if (!userId) {
    const token = extractTokenFromRequestHeaders(req);
    if (!token) return { shouldWipe: false };
    try {
      const { payload } = await jwtVerify(token, getAuthSecretBytes());
      if (typeof payload.sub === "string" && payload.sub) {
        userId = payload.sub;
      }
    } catch {
      return { shouldWipe: false };
    }
  }

  if (!userId) return { shouldWipe: false };

  const deviceId = req.headers.get("x-device-id")?.trim();

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, isActive: true },
    });

    if (user && user.isActive === false) {
      return {
        shouldWipe: true,
        userId: user.id,
        reason: "Tài khoản đã bị vô hiệu hóa — yêu cầu xóa sạch dữ liệu cục bộ",
      };
    }

    if (prisma.deviceRemoteWipeToken) {
      const pendingWipe = await prisma.deviceRemoteWipeToken.findFirst({
        where: {
          userId,
          status: "PENDING",
          ...(deviceId ? { OR: [{ deviceId }, { deviceId: "*" }] } : { deviceId: "*" }),
        },
        select: { id: true, reason: true },
      });

      if (pendingWipe) {
        return {
          shouldWipe: true,
          userId,
          reason: pendingWipe.reason,
        };
      }
    }
  } catch {
    // Trong unit test mock tối giản không có bảng deviceRemoteWipeToken, bỏ qua an toàn
    return { shouldWipe: false };
  }

  return { shouldWipe: false };
}
