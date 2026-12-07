import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import {
  ChunkedUploadError,
  computeMissingChunks,
  computeUploadProgressPercent,
  parseReceivedChunks,
  saveChunkBufferToDisk,
} from "@/lib/chunked-upload";

/**
 * PUT /api/uploads/sessions/[sessionId]/chunk?chunkIndex=0 (hoặc header `X-Chunk-Index`)
 * Nhận 1 phân mảnh nhị phân (tối đa chunkSizeBytes, mặc định 1MB) + kiểm tra SHA-256 tùy chọn.
 */
export const PUT = withApiAuth<{ sessionId: string }>(async (req: NextRequest, ctx, user) => {
  if (user.role?.toUpperCase() === "VIEWER") {
    return NextResponse.json(
      { error: "Tài khoản VIEWER không có quyền tải lên tệp tin", code: "FORBIDDEN_VIEWER" },
      { status: 403 }
    );
  }

  const { sessionId } = await ctx.params;

  const session = await prisma.uploadSession.findUnique({ where: { id: sessionId } });
  if (!session) {
    return NextResponse.json({ error: "Không tìm thấy phiên tải lên" }, { status: 404 });
  }
  if (session.userId && session.userId !== user.id && user.role?.toUpperCase() !== "ADMIN") {
    return NextResponse.json(
      { error: "Bạn không có quyền tải mảnh vào phiên này", code: "FORBIDDEN_SESSION" },
      { status: 403 }
    );
  }
  if (session.status === "COMPLETED") {
    return NextResponse.json(
      { error: "Phiên tải lên đã hoàn tất trước đó", code: "SESSION_ALREADY_COMPLETED" },
      { status: 409 }
    );
  }
  if (session.expiresAt.getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "Phiên tải lên đã hết hạn 72 giờ", code: "SESSION_EXPIRED" },
      { status: 410 }
    );
  }

  // TL-FIX-G2-02: Chặn sớm payload vượt chunkSizeBytes trước khi nạp vào RAM (chống OOM DoS)
  const rawContentLength = req.headers.get("content-length");
  if (rawContentLength !== null) {
    const declaredLength = Number.parseInt(rawContentLength, 10);
    if (Number.isFinite(declaredLength) && declaredLength > session.chunkSizeBytes) {
      return NextResponse.json(
        {
          error: `Kích thước phân mảnh (${declaredLength} bytes) vượt ngưỡng cho phép (${session.chunkSizeBytes} bytes)`,
          code: "CHUNK_TOO_LARGE",
        },
        { status: 413 }
      );
    }
  }

  const rawIndex =
    req.nextUrl.searchParams.get("chunkIndex") ?? req.headers.get("x-chunk-index") ?? "";
  const chunkIndex = Number.parseInt(rawIndex, 10);
  if (!Number.isInteger(chunkIndex) || chunkIndex < 0) {
    return NextResponse.json(
      { error: "Thiếu hoặc sai tham số chunkIndex", code: "INVALID_CHUNK_INDEX" },
      { status: 400 }
    );
  }

  const arrayBuffer = await req.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const expectedSha256 = req.headers.get("x-chunk-sha256");

  try {
    const saved = await saveChunkBufferToDisk({
      sessionId: session.id,
      chunkIndex,
      totalChunks: session.totalChunks,
      chunkSizeBytes: session.chunkSizeBytes,
      buffer,
      expectedChunkSha256: expectedSha256,
    });

    const receivedSet = new Set(parseReceivedChunks(session.receivedChunksJson));
    receivedSet.add(chunkIndex);
    const receivedChunks = [...receivedSet].sort((a, b) => a - b);

    await prisma.uploadSession.update({
      where: { id: session.id },
      data: {
        receivedChunksJson: receivedChunks as unknown as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({
      sessionId: session.id,
      chunkIndex: saved.chunkIndex,
      sizeBytes: saved.sizeBytes,
      sha256: saved.sha256,
      receivedChunks,
      missingChunks: computeMissingChunks(session.totalChunks, receivedChunks),
      progressPercent: computeUploadProgressPercent(session.totalChunks, receivedChunks),
    });
  } catch (err) {
    if (err instanceof ChunkedUploadError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    throw err;
  }
});
