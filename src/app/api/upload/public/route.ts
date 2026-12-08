import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import path from "node:path";
import { checkRateLimit, createRateLimitResponse, getClientIp } from "@/lib/rate-limit";
import { getStorageAdapter } from "@/lib/storage-adapter";
import {
  PORTAL_QUARANTINE_SUBDIR,
  PORTAL_QUARANTINE_URL_PREFIX,
  PUBLIC_UPLOAD_MAX_FILES,
  PUBLIC_UPLOAD_MAX_IMAGE_OR_PDF_BYTES,
  PUBLIC_UPLOAD_MAX_VIDEO_BYTES,
  consumePublicUploadQuota,
  triggerOrphanedQuarantineCleanup,
  validatePublicUploadMagicBytes,
  verifyPublicUploadToken,
} from "@/lib/public-upload-token";

export async function POST(req: NextRequest) {
  try {
    // 1. Rate-limit theo IP: 10 requests / 10 phút / IP
    const clientIp = getClientIp(req);
    const rl = checkRateLimit(`pub_upload_bin:${clientIp}`, {
      maxRequests: 10,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.success) {
      return createRateLimitResponse(
        "Bạn đã tải lên quá nhiều tệp trong thời gian ngắn. Vui lòng thử lại sau ít phút.",
        rl
      );
    }

    // 2. Xác thực Header X-Public-Upload-Token (scope + ipHash + TTL 15m)
    const uploadToken = req.headers.get("x-public-upload-token");
    const tokenVerification = await verifyPublicUploadToken(uploadToken, clientIp);
    if (!tokenVerification.ok) {
      return NextResponse.json(
        { error: tokenVerification.error, code: tokenVerification.code },
        { status: tokenVerification.status }
      );
    }

    const formData = await req.formData();
    const rawFiles = [
      ...(formData.getAll("files") as File[]),
      ...(formData.getAll("file") as File[]),
      ...(formData.getAll("attachments") as File[]),
    ].filter((f): f is File => f instanceof File && f.size > 0);

    if (rawFiles.length === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy tệp hợp lệ để tải lên" },
        { status: 400 }
      );
    }

    if (rawFiles.length > PUBLIC_UPLOAD_MAX_FILES) {
      return NextResponse.json(
        {
          error: `Chỉ được tải lên tối đa ${PUBLIC_UPLOAD_MAX_FILES} tệp đính kèm`,
          code: "UPLOAD_QUOTA_EXCEEDED",
        },
        { status: 400 }
      );
    }

    // 3. Kiểm tra kích thước & chữ ký Magic Bytes TRƯỚC khi ghi đĩa
    const validatedPayloads: Array<{
      buffer: Buffer;
      safeDisplayName: string;
      canonicalExt: string;
      fileType: "image" | "video" | "document";
      mimeType: string;
      fileSize: number;
    }> = [];

    for (const file of rawFiles) {
      const originalName = file.name || "evidence";
      const extLower = path.extname(originalName).toLowerCase();
      const isLikelyVideo = extLower === ".mp4" || extLower === ".webm" || file.type.startsWith("video/");
      const maxAllowedBytes = isLikelyVideo
        ? PUBLIC_UPLOAD_MAX_VIDEO_BYTES
        : PUBLIC_UPLOAD_MAX_IMAGE_OR_PDF_BYTES;

      if (file.size > maxAllowedBytes) {
        return NextResponse.json(
          {
            error: `Tệp "${originalName}" vượt quá dung lượng cho phép (${
              isLikelyVideo ? "50MB cho video" : "15MB cho ảnh/PDF"
            }).`,
            code: "PAYLOAD_TOO_LARGE",
          },
          { status: 413 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const magicCheck = validatePublicUploadMagicBytes(buffer, originalName);
      if (!magicCheck.ok) {
        return NextResponse.json(
          { error: magicCheck.error, code: magicCheck.code },
          { status: 400 }
        );
      }

      // Kiểm tra chéo kích thước theo fileType thực tế từ Magic Bytes
      const exactMaxBytes =
        magicCheck.fileType === "video"
          ? PUBLIC_UPLOAD_MAX_VIDEO_BYTES
          : PUBLIC_UPLOAD_MAX_IMAGE_OR_PDF_BYTES;
      if (buffer.length > exactMaxBytes) {
        return NextResponse.json(
          {
            error: `Tệp "${originalName}" vượt quá giới hạn dung lượng cho phép.`,
            code: "PAYLOAD_TOO_LARGE",
          },
          { status: 413 }
        );
      }

      validatedPayloads.push({
        buffer,
        safeDisplayName: path.basename(originalName).replace(/[\u0000-\u001F\u007F]/g, "").slice(0, 100),
        canonicalExt: magicCheck.canonicalExt,
        fileType: magicCheck.fileType,
        mimeType: magicCheck.mimeType,
        fileSize: buffer.length,
      });
    }

    // 4. Trừ hạn mức số tệp theo jti (tối đa 5 tệp / phiên token)
    const quota = consumePublicUploadQuota(
      tokenVerification.payload.jti,
      validatedPayloads.length,
      tokenVerification.payload.maxFiles
    );
    if (!quota.ok) {
      return NextResponse.json(
        { error: quota.error, code: quota.code },
        { status: 400 }
      );
    }

    // 5. Ghi cô lập vào vùng cách ly portal-quarantine qua IStorageAdapter (LocalFs <-> S3/MinIO)
    const storage = getStorageAdapter();

    const uploadedResults = [];
    for (const item of validatedPayloads) {
      const savedFileName = `${Date.now()}-${crypto.randomUUID()}${item.canonicalExt}`;
      const stored = await storage.putObject({
        key: `${PORTAL_QUARANTINE_SUBDIR}/${savedFileName}`,
        body: item.buffer,
        contentType: item.mimeType,
      });

      uploadedResults.push({
        fileName: item.safeDisplayName,
        savedFileName,
        fileUrl:
          storage.driver === "local"
            ? `${PORTAL_QUARANTINE_URL_PREFIX}${savedFileName}`
            : stored.publicUrl,
        fileType: item.fileType,
        fileSize: item.fileSize,
        mimeType: item.mimeType,
      });
    }

    // 6. Kích hoạt dọn tệp mồ côi nền (không chặn luồng)
    triggerOrphanedQuarantineCleanup();

    return NextResponse.json({
      success: true,
      files: uploadedResults,
      remainingQuota: quota.remaining,
    });
  } catch (err) {
    console.error("POST /api/upload/public error:", err);
    return NextResponse.json(
      { error: "Lỗi hệ thống khi tải tệp đính kèm lên cổng hỗ trợ" },
      { status: 500 }
    );
  }
}
