import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, createRateLimitResponse, getClientIp } from "@/lib/rate-limit";
import {
  PUBLIC_UPLOAD_MAX_FILES,
  PUBLIC_UPLOAD_MAX_IMAGE_OR_PDF_BYTES,
  PUBLIC_UPLOAD_MAX_VIDEO_BYTES,
  issuePublicUploadToken,
} from "@/lib/public-upload-token";

function isAllowedSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const parsedOrigin = new URL(origin);
    const expectedHost =
      req.headers.get("x-forwarded-host") || req.headers.get("host") || req.nextUrl.host;
    return parsedOrigin.host === expectedHost || parsedOrigin.host === req.nextUrl.host;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (!isAllowedSameOrigin(req)) {
    return NextResponse.json(
      { error: "Yêu cầu cấp mã tải tệp bị từ chối do khác tên miền nguồn (Cross-Origin)", code: "FORBIDDEN_ORIGIN" },
      { status: 403 }
    );
  }

  const clientIp = getClientIp(req);
  const rl = checkRateLimit(`pub_upload_tok:${clientIp}`, {
    maxRequests: 10,
    windowMs: 10 * 60 * 1000,
  });

  if (!rl.success) {
    return createRateLimitResponse(
      "Bạn đã yêu cầu cấp phiên tải tệp quá nhiều lần. Vui lòng thử lại sau ít phút.",
      rl
    );
  }

  const issued = await issuePublicUploadToken(clientIp);

  return NextResponse.json(
    {
      token: issued.token,
      expiresInSeconds: issued.expiresInSeconds,
      maxFiles: PUBLIC_UPLOAD_MAX_FILES,
      maxImageOrPdfBytes: PUBLIC_UPLOAD_MAX_IMAGE_OR_PDF_BYTES,
      maxVideoBytes: PUBLIC_UPLOAD_MAX_VIDEO_BYTES,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}

export const GET = POST;
