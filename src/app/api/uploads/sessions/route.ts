import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { CreateUploadSessionRequestSchema } from "@/contracts/wave2-plan07-08";
import {
  cleanupChunkSessionTempDir,
  computeMissingChunks,
  computeUploadProgressPercent,
  DEFAULT_CHUNK_SIZE_BYTES,
  parseReceivedChunks,
  UPLOAD_SESSION_TTL_HOURS,
} from "@/lib/chunked-upload";

export const POST = withApiAuth(async (req: NextRequest, _ctx, user) => {
  if (user.role?.toUpperCase() === "VIEWER") {
    return NextResponse.json(
      { error: "Tài khoản VIEWER không có quyền tải lên tệp tin", code: "FORBIDDEN_VIEWER" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateUploadSessionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Thông số khởi tạo phiên tải lên không hợp lệ", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const headerKey = req.headers.get("idempotency-key")?.trim();
  const idempotencyKey = (headerKey || data.idempotencyKey || crypto.randomUUID()).slice(0, 128);

  // EC-01: Tra cứu Idempotency-Key còn hạn 72h để nối lại phiên, chống nhân bản tuyệt đối
  const existing = await prisma.uploadSession.findUnique({
    where: { idempotencyKey },
  });

  const now = new Date();
  // TL-FIX-G2-01: Kiểm tra quyền sở hữu Idempotency-Key kể cả khi phiên đã hết hạn để chống chiếm quyền phiên người dùng khác
  if (existing && existing.userId && existing.userId !== user.id && user.role?.toUpperCase() !== "ADMIN") {
    return NextResponse.json(
      { error: "Idempotency-Key thuộc về phiên tải của người dùng khác", code: "FORBIDDEN_SESSION" },
      { status: 403 }
    );
  }

  if (existing && existing.expiresAt.getTime() > now.getTime()) {
    const receivedChunks = parseReceivedChunks(existing.receivedChunksJson);
    return NextResponse.json(
      {
        idempotentReplay: true,
        session: {
          id: existing.id,
          idempotencyKey: existing.idempotencyKey,
          fileName: existing.fileName,
          mimeType: existing.mimeType,
          totalSizeBytes: existing.totalSizeBytes,
          chunkSizeBytes: existing.chunkSizeBytes,
          totalChunks: existing.totalChunks,
          receivedChunks,
          missingChunks: computeMissingChunks(existing.totalChunks, receivedChunks),
          progressPercent: computeUploadProgressPercent(existing.totalChunks, receivedChunks),
          status: existing.status,
          finalAttachmentId: existing.finalAttachmentId,
          expiresAt: existing.expiresAt.toISOString(),
        },
      },
      { status: 200 }
    );
  }

  // Dọn sạch các mảnh .part cũ trên đĩa nếu phiên hết hạn được khởi tạo lại
  if (existing) {
    await cleanupChunkSessionTempDir(existing.id);
  }

  const chunkSizeBytes = data.chunkSizeBytes || DEFAULT_CHUNK_SIZE_BYTES;
  const totalChunks = Math.max(1, Math.ceil(data.totalSizeBytes / chunkSizeBytes));
  const expiresAt = new Date(now.getTime() + UPLOAD_SESSION_TTL_HOURS * 60 * 60 * 1000);

  const created = existing
    ? await prisma.uploadSession.update({
        where: { id: existing.id },
        data: {
          userId: user.id,
          projectId: data.projectId ?? null,
          taskId: data.taskId ?? null,
          ticketId: data.ticketId ?? null,
          fileName: data.fileName,
          mimeType: data.mimeType,
          totalSizeBytes: data.totalSizeBytes,
          chunkSizeBytes,
          totalChunks,
          receivedChunksJson: [] as unknown as Prisma.InputJsonValue,
          status: "UPLOADING",
          finalAttachmentId: null,
          metadataJson: (data.metadataJson ?? Prisma.JsonNull) as Prisma.InputJsonValue,
          expiresAt,
        },
      })
    : await prisma.uploadSession.create({
        data: {
          idempotencyKey,
          userId: user.id,
          projectId: data.projectId ?? null,
          taskId: data.taskId ?? null,
          ticketId: data.ticketId ?? null,
          fileName: data.fileName,
          mimeType: data.mimeType,
          totalSizeBytes: data.totalSizeBytes,
          chunkSizeBytes,
          totalChunks,
          receivedChunksJson: [] as unknown as Prisma.InputJsonValue,
          status: "UPLOADING",
          metadataJson: (data.metadataJson ?? Prisma.JsonNull) as Prisma.InputJsonValue,
          expiresAt,
        },
      });

  return NextResponse.json(
    {
      idempotentReplay: false,
      session: {
        id: created.id,
        idempotencyKey: created.idempotencyKey,
        fileName: created.fileName,
        mimeType: created.mimeType,
        totalSizeBytes: created.totalSizeBytes,
        chunkSizeBytes: created.chunkSizeBytes,
        totalChunks: created.totalChunks,
        receivedChunks: [],
        missingChunks: computeMissingChunks(created.totalChunks, []),
        progressPercent: 0,
        status: created.status,
        finalAttachmentId: created.finalAttachmentId,
        expiresAt: created.expiresAt.toISOString(),
      },
    },
    { status: 201 }
  );
});
