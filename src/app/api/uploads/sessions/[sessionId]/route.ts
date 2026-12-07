import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import {
  assembleAndVerifyChunkedFile,
  ChunkedUploadError,
  cleanupChunkSessionTempDir,
  computeMissingChunks,
  computeUploadProgressPercent,
  parseReceivedChunks,
} from "@/lib/chunked-upload";

async function loadOwnedSession(sessionId: string, userId: string, role?: string) {
  const session = await prisma.uploadSession.findUnique({ where: { id: sessionId } });
  if (!session) return { error: NextResponse.json({ error: "Không tìm thấy phiên tải lên" }, { status: 404 }) };
  if (session.userId && session.userId !== userId && role?.toUpperCase() !== "ADMIN") {
    return {
      error: NextResponse.json(
        { error: "Bạn không có quyền truy cập phiên tải lên này", code: "FORBIDDEN_SESSION" },
        { status: 403 }
      ),
    };
  }
  return { session };
}

/**
 * HEAD /api/uploads/sessions/[sessionId]: trả metadata tiến độ qua headers để client nối lại sau khi đứt mạng (60%).
 */
export const HEAD = withApiAuth<{ sessionId: string }>(async (_req, ctx, user) => {
  const { sessionId } = await ctx.params;
  const loaded = await loadOwnedSession(sessionId, user.id, user.role);
  if (loaded.error) return loaded.error;
  const { session } = loaded;

  const received = parseReceivedChunks(session.receivedChunksJson);
  const missing = computeMissingChunks(session.totalChunks, received);
  const progress = computeUploadProgressPercent(session.totalChunks, received);

  return new NextResponse(null, {
    status: 200,
    headers: {
      "X-Upload-Status": session.status,
      "X-Upload-Total-Chunks": String(session.totalChunks),
      "X-Upload-Received-Chunks": received.join(","),
      "X-Upload-Missing-Chunks": missing.join(","),
      "X-Upload-Progress": String(progress),
    },
  });
});

export const GET = withApiAuth<{ sessionId: string }>(async (_req, ctx, user) => {
  const { sessionId } = await ctx.params;
  const loaded = await loadOwnedSession(sessionId, user.id, user.role);
  if (loaded.error) return loaded.error;
  const { session } = loaded;

  const receivedChunks = parseReceivedChunks(session.receivedChunksJson);
  return NextResponse.json({
    session: {
      id: session.id,
      idempotencyKey: session.idempotencyKey,
      fileName: session.fileName,
      mimeType: session.mimeType,
      totalSizeBytes: session.totalSizeBytes,
      chunkSizeBytes: session.chunkSizeBytes,
      totalChunks: session.totalChunks,
      receivedChunks,
      missingChunks: computeMissingChunks(session.totalChunks, receivedChunks),
      progressPercent: computeUploadProgressPercent(session.totalChunks, receivedChunks),
      status: session.status,
      finalAttachmentId: session.finalAttachmentId,
      expiresAt: session.expiresAt.toISOString(),
    },
  });
});

/**
 * POST /api/uploads/sessions/[sessionId]: Hoàn tất ghép nối phân mảnh, kiểm định SHA-256 + Magic Bytes và lưu Attachment.
 */
export const POST = withApiAuth<{ sessionId: string }>(async (req: NextRequest, ctx, user) => {
  const { sessionId } = await ctx.params;
  const loaded = await loadOwnedSession(sessionId, user.id, user.role);
  if (loaded.error) return loaded.error;
  const { session } = loaded;

  if (session.status === "COMPLETED" && session.finalAttachmentId) {
    const existingAttachment = await prisma.attachment.findUnique({
      where: { id: session.finalAttachmentId },
    });
    return NextResponse.json({
      idempotentReplay: true,
      sessionId: session.id,
      status: "COMPLETED",
      attachment: existingAttachment,
    });
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.uploadSession.update({ where: { id: session.id }, data: { status: "EXPIRED" } });
    return NextResponse.json(
      { error: "Phiên tải lên đã hết hạn 72 giờ", code: "SESSION_EXPIRED" },
      { status: 410 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as { expectedSha256?: string | null };

  try {
    const assembled = await assembleAndVerifyChunkedFile({
      sessionId: session.id,
      fileName: session.fileName,
      totalChunks: session.totalChunks,
      totalSizeBytes: session.totalSizeBytes,
      expectedFileSha256: body?.expectedSha256 ?? null,
    });

    const attachment = await prisma.attachment.create({
      data: {
        projectId: session.projectId,
        taskId: session.taskId,
        ticketId: session.ticketId,
        uploaderId: user.id,
        fileName: session.fileName,
        fileUrl: assembled.publicUrl,
        fileType: assembled.fileType,
        fileSize: assembled.sizeBytes,
        mimeType: assembled.mimeType,
      },
    });

    await prisma.uploadSession.update({
      where: { id: session.id },
      data: {
        status: "COMPLETED",
        finalAttachmentId: attachment.id,
      },
    });

    return NextResponse.json(
      {
        idempotentReplay: false,
        sessionId: session.id,
        status: "COMPLETED",
        sha256: assembled.sha256,
        attachment,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof ChunkedUploadError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    throw err;
  }
});

export const DELETE = withApiAuth<{ sessionId: string }>(async (_req, ctx, user) => {
  const { sessionId } = await ctx.params;
  const loaded = await loadOwnedSession(sessionId, user.id, user.role);
  if (loaded.error) return loaded.error;

  await cleanupChunkSessionTempDir(sessionId);
  await prisma.uploadSession.delete({ where: { id: sessionId } });
  return NextResponse.json({ deleted: true, sessionId });
});
