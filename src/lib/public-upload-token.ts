import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { SignJWT, jwtVerify } from "jose";
import { getAuthSecretBytes } from "./auth-edge";

export const PUBLIC_UPLOAD_SCOPE = "portal_ticket_upload" as const;
export const PUBLIC_UPLOAD_MAX_FILES = 5 as const;
export const PUBLIC_UPLOAD_TOKEN_TTL_SECONDS = 15 * 60; // 15 phút
export const PUBLIC_UPLOAD_MAX_IMAGE_OR_PDF_BYTES = 15 * 1024 * 1024; // 15 MB
export const PUBLIC_UPLOAD_MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB
export const PORTAL_QUARANTINE_SUBDIR = "portal-quarantine";
export const PORTAL_QUARANTINE_URL_PREFIX = `/uploads/${PORTAL_QUARANTINE_SUBDIR}/`;

export interface PublicUploadTokenPayload {
  scope: "portal_ticket_upload";
  maxFiles: 5;
  ipHash: string;
  jti: string;
  iat: number;
  exp: number;
}

interface QuotaRecord {
  used: number;
  expiresAt: number;
}

const jtiQuotaStore = new Map<string, QuotaRecord>();
const QUOTA_CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
let lastQuotaCleanupAt = Date.now();

let lastQuarantineCleanupAt = 0;
const QUARANTINE_CLEANUP_INTERVAL_MS = 30 * 60 * 1000; // Tối đa 1 lần / 30 phút
const QUARANTINE_ORPHAN_MAX_AGE_MS = 2 * 60 * 60 * 1000; // 2 giờ

/**
 * Dẫn xuất khóa ký riêng biệt cho Scoped Public Upload Token bằng HKDF-SHA256
 * để không bao giờ dùng chung khóa ký trực tiếp với phiên đăng nhập flowboard_session.
 */
function getPublicUploadSigningKey(): Uint8Array {
  const baseSecret = Buffer.from(getAuthSecretBytes());
  const derived = crypto.hkdfSync(
    "sha256",
    baseSecret,
    Buffer.from("kztek-portal-upload-salt-v1", "utf-8"),
    Buffer.from("kztek-portal-upload-v1", "utf-8"),
    32
  );
  return new Uint8Array(derived);
}

export function hashClientIp(clientIp: string): string {
  const normalized = (clientIp || "127.0.0.1").trim();
  return crypto
    .createHash("sha256")
    .update(`${normalized}:portal-v1`, "utf-8")
    .digest("hex")
    .slice(0, 32);
}

export async function issuePublicUploadToken(
  clientIp: string,
  options?: { expiresInSeconds?: number }
): Promise<{
  token: string;
  jti: string;
  ipHash: string;
  expiresInSeconds: number;
  maxFiles: 5;
}> {
  const expiresInSeconds = options?.expiresInSeconds ?? PUBLIC_UPLOAD_TOKEN_TTL_SECONDS;
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + expiresInSeconds;
  const jti = crypto.randomUUID();
  const ipHash = hashClientIp(clientIp);

  const token = await new SignJWT({
    scope: PUBLIC_UPLOAD_SCOPE,
    maxFiles: PUBLIC_UPLOAD_MAX_FILES,
    ipHash,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setJti(jti)
    .setIssuedAt(nowSec)
    .setExpirationTime(expSec)
    .sign(getPublicUploadSigningKey());

  return {
    token,
    jti,
    ipHash,
    expiresInSeconds,
    maxFiles: PUBLIC_UPLOAD_MAX_FILES,
  };
}

export async function verifyPublicUploadToken(
  token: string | null | undefined,
  clientIp: string
): Promise<
  | { ok: true; payload: PublicUploadTokenPayload }
  | { ok: false; status: 401 | 403; code: string; error: string }
> {
  if (!token || !token.trim()) {
    return {
      ok: false,
      status: 401,
      code: "MISSING_UPLOAD_TOKEN",
      error: "Thiếu mã xác thực phiên tải tệp công khai (X-Public-Upload-Token)",
    };
  }

  try {
    const { payload } = await jwtVerify(token.trim(), getPublicUploadSigningKey(), {
      algorithms: ["HS256"],
    });

    if (payload.scope !== PUBLIC_UPLOAD_SCOPE) {
      return {
        ok: false,
        status: 403,
        code: "INVALID_UPLOAD_SCOPE",
        error: "Phạm vi token tải tệp không hợp lệ",
      };
    }

    const expectedIpHash = hashClientIp(clientIp);
    if (typeof payload.ipHash !== "string" || payload.ipHash !== expectedIpHash) {
      return {
        ok: false,
        status: 403,
        code: "UPLOAD_TOKEN_IP_MISMATCH",
        error: "Địa chỉ mạng không khớp với phiên cấp phép tải tệp",
      };
    }

    if (typeof payload.jti !== "string" || !payload.jti) {
      return {
        ok: false,
        status: 403,
        code: "INVALID_TOKEN_JTI",
        error: "Định danh phiên tải tệp không hợp lệ",
      };
    }

    return {
      ok: true,
      payload: {
        scope: PUBLIC_UPLOAD_SCOPE,
        maxFiles: PUBLIC_UPLOAD_MAX_FILES,
        ipHash: payload.ipHash,
        jti: payload.jti,
        iat: typeof payload.iat === "number" ? payload.iat : 0,
        exp: typeof payload.exp === "number" ? payload.exp : 0,
      },
    };
  } catch {
    return {
      ok: false,
      status: 401,
      code: "INVALID_OR_EXPIRED_UPLOAD_TOKEN",
      error: "Phiên tải tệp công khai không hợp lệ hoặc đã hết hạn (15 phút)",
    };
  }
}

function cleanupExpiredQuotas(now: number): void {
  if (now - lastQuotaCleanupAt < QUOTA_CLEANUP_INTERVAL_MS && jtiQuotaStore.size < 2000) {
    return;
  }
  lastQuotaCleanupAt = now;
  for (const [jti, rec] of jtiQuotaStore.entries()) {
    if (rec.expiresAt <= now) {
      jtiQuotaStore.delete(jti);
    }
  }
}

export function consumePublicUploadQuota(
  jti: string,
  fileCount: number,
  maxFiles: number = PUBLIC_UPLOAD_MAX_FILES
):
  | { ok: true; used: number; remaining: number }
  | { ok: false; code: "UPLOAD_QUOTA_EXCEEDED"; error: string } {
  const now = Date.now();
  cleanupExpiredQuotas(now);

  if (fileCount <= 0) {
    return {
      ok: false,
      code: "UPLOAD_QUOTA_EXCEEDED",
      error: "Số lượng tệp tải lên không hợp lệ",
    };
  }

  const existing = jtiQuotaStore.get(jti);
  const currentUsed = existing && existing.expiresAt > now ? existing.used : 0;

  if (currentUsed + fileCount > maxFiles) {
    return {
      ok: false,
      code: "UPLOAD_QUOTA_EXCEEDED",
      error: `Mỗi phiên báo lỗi chỉ được tải lên tối đa ${maxFiles} tệp đính kèm (đã tải ${currentUsed}/${maxFiles}).`,
    };
  }

  const nextUsed = currentUsed + fileCount;
  jtiQuotaStore.set(jti, {
    used: nextUsed,
    expiresAt: existing && existing.expiresAt > now ? existing.expiresAt : now + PUBLIC_UPLOAD_TOKEN_TTL_SECONDS * 1000,
  });

  return {
    ok: true,
    used: nextUsed,
    remaining: Math.max(0, maxFiles - nextUsed),
  };
}

export type CanonicalPublicExt = ".png" | ".jpg" | ".gif" | ".webp" | ".pdf" | ".mp4" | ".webm";

export type MagicBytesValidationResult =
  | {
      ok: true;
      canonicalExt: CanonicalPublicExt;
      fileType: "image" | "video" | "document";
      mimeType: string;
    }
  | {
      ok: false;
      code: "INVALID_FILE_SIGNATURE";
      error: string;
    };

const ALLOWED_PUBLIC_EXT_GROUPS: Record<string, CanonicalPublicExt> = {
  ".png": ".png",
  ".jpg": ".jpg",
  ".jpeg": ".jpg",
  ".gif": ".gif",
  ".webp": ".webp",
  ".pdf": ".pdf",
  ".mp4": ".mp4",
  ".webm": ".webm",
};

/**
 * Kiểm định nghiêm ngặt chữ ký nhị phân (Magic Bytes) cho 7 định dạng được phép trên cổng /portal:
 * PNG, JPG/JPEG, GIF (87a/89a), WEBP, PDF (cấm /JavaScript & /JS), MP4 (ftyp), WEBM (EBML).
 * Mọi tệp giả mạo đuôi (.exe, .svg, .html đổi sang .png/.pdf/.mp4) đều bị bác bỏ với INVALID_FILE_SIGNATURE.
 */
export function validatePublicUploadMagicBytes(
  buffer: Buffer,
  originalFileName: string
): MagicBytesValidationResult {
  const rawExt = path.extname(originalFileName || "").toLowerCase();
  const expectedCanonical = ALLOWED_PUBLIC_EXT_GROUPS[rawExt];

  if (!expectedCanonical) {
    return {
      ok: false,
      code: "INVALID_FILE_SIGNATURE",
      error: `Định dạng tệp "${rawExt || "không rõ"}" không được hỗ trợ trên cổng khách hàng (chỉ cho phép PNG, JPG, GIF, WebP, PDF, MP4, WebM).`,
    };
  }

  if (!buffer || buffer.length < 4) {
    return {
      ok: false,
      code: "INVALID_FILE_SIGNATURE",
      error: `Tệp "${originalFileName}" rỗng hoặc chữ ký nhị phân không hợp lệ.`,
    };
  }

  // 1. PNG: 89 50 4E 47 0D 0A 1A 0A
  if (expectedCanonical === ".png") {
    const isValid =
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a;
    if (!isValid) {
      return {
        ok: false,
        code: "INVALID_FILE_SIGNATURE",
        error: `Nội dung nhị phân của tệp "${originalFileName}" không khớp chữ ký ảnh PNG chuẩn.`,
      };
    }
    return { ok: true, canonicalExt: ".png", fileType: "image", mimeType: "image/png" };
  }

  // 2. JPEG: FF D8 FF
  if (expectedCanonical === ".jpg") {
    const isValid =
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
    if (!isValid) {
      return {
        ok: false,
        code: "INVALID_FILE_SIGNATURE",
        error: `Nội dung nhị phân của tệp "${originalFileName}" không khớp chữ ký ảnh JPEG chuẩn.`,
      };
    }
    return { ok: true, canonicalExt: ".jpg", fileType: "image", mimeType: "image/jpeg" };
  }

  // 3. GIF: GIF87a (47 49 46 38 37 61) hoặc GIF89a (47 49 46 38 39 61)
  if (expectedCanonical === ".gif") {
    const isValid =
      buffer.length >= 6 &&
      buffer[0] === 0x47 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x38 &&
      (buffer[4] === 0x37 || buffer[4] === 0x39) &&
      buffer[5] === 0x61;
    if (!isValid) {
      return {
        ok: false,
        code: "INVALID_FILE_SIGNATURE",
        error: `Nội dung nhị phân của tệp "${originalFileName}" không khớp chữ ký ảnh GIF87a/GIF89a chuẩn.`,
      };
    }
    return { ok: true, canonicalExt: ".gif", fileType: "image", mimeType: "image/gif" };
  }

  // 4. WEBP: bytes 0..3 = "RIFF" (52 49 46 46) && bytes 8..11 = "WEBP" (57 45 42 50)
  if (expectedCanonical === ".webp") {
    const isValid =
      buffer.length >= 12 &&
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50;
    if (!isValid) {
      return {
        ok: false,
        code: "INVALID_FILE_SIGNATURE",
        error: `Nội dung nhị phân của tệp "${originalFileName}" không khớp chữ ký ảnh WebP chuẩn.`,
      };
    }
    return { ok: true, canonicalExt: ".webp", fileType: "image", mimeType: "image/webp" };
  }

  // 5. PDF: bytes 0..4 = "%PDF-" (25 50 44 46 2D) && không chứa /JavaScript hoặc /JS
  if (expectedCanonical === ".pdf") {
    const hasPdfHeader =
      buffer.length >= 5 &&
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46 &&
      buffer[4] === 0x2d;
    if (!hasPdfHeader) {
      return {
        ok: false,
        code: "INVALID_FILE_SIGNATURE",
        error: `Nội dung nhị phân của tệp "${originalFileName}" không khớp chữ ký tài liệu PDF chuẩn.`,
      };
    }

    const rawLatin1 = buffer.toString("latin1");
    if (/\/(?:JavaScript|JS)(?=[\s/<(\[\r\n]|$)/i.test(rawLatin1)) {
      return {
        ok: false,
        code: "INVALID_FILE_SIGNATURE",
        error: `Tệp PDF "${originalFileName}" chứa mã thực thi nhúng (/JavaScript) không an toàn và đã bị chặn.`,
      };
    }

    return { ok: true, canonicalExt: ".pdf", fileType: "document", mimeType: "application/pdf" };
  }

  // 6. MP4: bytes 4..7 = "ftyp" (66 74 79 70)
  if (expectedCanonical === ".mp4") {
    const isValid =
      buffer.length >= 8 &&
      buffer[4] === 0x66 &&
      buffer[5] === 0x74 &&
      buffer[6] === 0x79 &&
      buffer[7] === 0x70;
    if (!isValid) {
      return {
        ok: false,
        code: "INVALID_FILE_SIGNATURE",
        error: `Nội dung nhị phân của tệp "${originalFileName}" không khớp chữ ký video MP4 (ISO BMFF ftyp) chuẩn.`,
      };
    }
    return { ok: true, canonicalExt: ".mp4", fileType: "video", mimeType: "video/mp4" };
  }

  // 7. WEBM: bytes 0..3 = 1A 45 DF A3 (EBML header)
  if (expectedCanonical === ".webm") {
    const isValid =
      buffer.length >= 4 &&
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3;
    if (!isValid) {
      return {
        ok: false,
        code: "INVALID_FILE_SIGNATURE",
        error: `Nội dung nhị phân của tệp "${originalFileName}" không khớp chữ ký video WebM (EBML) chuẩn.`,
      };
    }
    return { ok: true, canonicalExt: ".webm", fileType: "video", mimeType: "video/webm" };
  }

  return {
    ok: false,
    code: "INVALID_FILE_SIGNATURE",
    error: "Không thể xác minh chữ ký nhị phân của tệp.",
  };
}

/**
 * Dọn dẹp bất đồng bộ các tệp mồ côi trong public/uploads/portal-quarantine/
 * cũ hơn 2 giờ mà không được gắn với bất kỳ bản ghi Attachment nào trong CSDL.
 */
export function triggerOrphanedQuarantineCleanup(): void {
  const now = Date.now();
  if (now - lastQuarantineCleanupAt < QUARANTINE_CLEANUP_INTERVAL_MS) {
    return;
  }
  lastQuarantineCleanupAt = now;

  void cleanupOrphanedQuarantineFiles().catch((err) => {
    console.warn("[PORTAL_QUARANTINE_CLEANUP_WARN]", err);
  });
}

export async function cleanupOrphanedQuarantineFiles(): Promise<number> {
  const quarantineDir = path.join(process.cwd(), "public", "uploads", PORTAL_QUARANTINE_SUBDIR);
  let entries: string[] = [];
  try {
    entries = await fs.readdir(quarantineDir);
  } catch {
    return 0;
  }

  const now = Date.now();
  let deletedCount = 0;
  let prismaClient: { attachment: { count: (args: { where: { fileUrl: string } }) => Promise<number> } } | null = null;

  for (const name of entries) {
    if (!name || name.startsWith(".")) continue;
    const fullPath = path.join(quarantineDir, name);
    try {
      const stat = await fs.stat(fullPath);
      if (!stat.isFile()) continue;
      if (now - stat.mtimeMs < QUARANTINE_ORPHAN_MAX_AGE_MS) continue;

      if (!prismaClient) {
        const mod = await import("./prisma");
        prismaClient = mod.prisma;
      }

      const fileUrl = `${PORTAL_QUARANTINE_URL_PREFIX}${name}`;
      const linkedCount = await prismaClient.attachment.count({
        where: { fileUrl },
      });

      if (linkedCount === 0) {
        await fs.unlink(fullPath);
        deletedCount += 1;
      }
    } catch {
      // Bỏ qua nếu tệp vừa bị xóa hoặc CSDL chưa sẵn sàng
    }
  }

  return deletedCount;
}

export function resetPublicUploadStateForTests(): void {
  jtiQuotaStore.clear();
  lastQuarantineCleanupAt = 0;
}
