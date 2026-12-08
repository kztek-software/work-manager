import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { validatePublicUploadMagicBytes } from "@/lib/public-upload-token";
import { getStorageAdapter, type IStorageAdapter } from "@/lib/storage-adapter";

export const DEFAULT_CHUNK_SIZE_BYTES = 1_048_576; // 1 MB
export const MAX_CHUNKED_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
export const UPLOAD_SESSION_TTL_HOURS = 72; // EC-01: Idempotency-Key lưu vết 72h

const SAFE_SESSION_ID_REGEX = /^[a-zA-Z0-9_-]{6,64}$/;

export class ChunkedUploadError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ChunkedUploadError";
    this.status = status;
    this.code = code;
  }
}

export function isSafeSessionId(sessionId: string): boolean {
  return SAFE_SESSION_ID_REGEX.test(sessionId);
}

export function getChunkTempRootDir(customRootDir?: string): string {
  if (customRootDir) {
    return path.resolve(/*turbopackIgnore: true*/ customRootDir);
  }
  const base = process.env.LOCAL_UPLOADS_DIR
    ? path.resolve(/*turbopackIgnore: true*/ process.env.LOCAL_UPLOADS_DIR)
    : path.join(process.cwd(), "public", "uploads");
  return path.join(base, ".chunk-sessions");
}

export function resolveSafeChunkDir(sessionId: string, customRootDir?: string): string {
  if (!isSafeSessionId(sessionId)) {
    throw new ChunkedUploadError(400, "INVALID_SESSION_ID", "Mã phiên tải lên không hợp lệ");
  }
  const root = getChunkTempRootDir(customRootDir);
  const target = path.resolve(/*turbopackIgnore: true*/ root, sessionId);
  const rootWithSep = root.endsWith(path.sep) ? root : `${root}${path.sep}`;
  if (!target.startsWith(rootWithSep)) {
    throw new ChunkedUploadError(400, "UNSAFE_SESSION_PATH", "Đường dẫn phiên tải lên không an toàn");
  }
  return target;
}

export function resolveSafeChunkFilePath(
  sessionId: string,
  chunkIndex: number,
  customRootDir?: string
): string {
  if (!Number.isInteger(chunkIndex) || chunkIndex < 0 || chunkIndex > 10_000) {
    throw new ChunkedUploadError(400, "INVALID_CHUNK_INDEX", "Chỉ số phân mảnh không hợp lệ");
  }
  const dir = resolveSafeChunkDir(sessionId, customRootDir);
  return path.join(dir, `chunk-${String(chunkIndex).padStart(6, "0")}.part`);
}

export function parseReceivedChunks(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<number>();
  for (const item of raw) {
    if (typeof item === "number" && Number.isInteger(item) && item >= 0) {
      unique.add(item);
    }
  }
  return [...unique].sort((a, b) => a - b);
}

export function computeMissingChunks(totalChunks: number, receivedChunks: number[]): number[] {
  const received = new Set(receivedChunks);
  const missing: number[] = [];
  for (let i = 0; i < totalChunks; i += 1) {
    if (!received.has(i)) missing.push(i);
  }
  return missing;
}

export function computeUploadProgressPercent(totalChunks: number, receivedChunks: number[]): number {
  if (totalChunks <= 0) return 0;
  return Math.min(100, Math.round((receivedChunks.length / totalChunks) * 100));
}

export interface SaveChunkInput {
  sessionId: string;
  chunkIndex: number;
  totalChunks: number;
  chunkSizeBytes: number;
  buffer: Buffer;
  expectedChunkSha256?: string | null;
  tempRootDir?: string;
}

/**
 * Lưu 1 phân mảnh 1MB vào vùng tạm cô lập (chống Path Traversal + kiểm tra SHA-256 nếu có).
 */
export async function saveChunkBufferToDisk(input: SaveChunkInput): Promise<{
  chunkIndex: number;
  sizeBytes: number;
  sha256: string;
}> {
  if (input.chunkIndex < 0 || input.chunkIndex >= input.totalChunks) {
    throw new ChunkedUploadError(
      400,
      "CHUNK_INDEX_OUT_OF_RANGE",
      `Chỉ số mảnh ${input.chunkIndex} vượt quá giới hạn [0..${input.totalChunks - 1}]`
    );
  }

  if (input.buffer.byteLength <= 0 || input.buffer.byteLength > input.chunkSizeBytes) {
    throw new ChunkedUploadError(
      400,
      "INVALID_CHUNK_SIZE",
      `Kích thước phân mảnh (${input.buffer.byteLength} bytes) không hợp lệ (tối đa ${input.chunkSizeBytes} bytes)`
    );
  }

  const sha256 = crypto.createHash("sha256").update(input.buffer).digest("hex");
  if (
    input.expectedChunkSha256 &&
    input.expectedChunkSha256.trim().toLowerCase() !== sha256
  ) {
    throw new ChunkedUploadError(
      422,
      "CHUNK_CHECKSUM_MISMATCH",
      `SHA-256 của phân mảnh #${input.chunkIndex} không khớp dữ liệu truyền lên`
    );
  }

  const dir = resolveSafeChunkDir(input.sessionId, input.tempRootDir);
  await fs.mkdir(dir, { recursive: true });
  const filePath = resolveSafeChunkFilePath(input.sessionId, input.chunkIndex, input.tempRootDir);
  await fs.writeFile(filePath, input.buffer);

  return {
    chunkIndex: input.chunkIndex,
    sizeBytes: input.buffer.byteLength,
    sha256,
  };
}

export interface AssembleSessionInput {
  sessionId: string;
  fileName: string;
  totalChunks: number;
  totalSizeBytes: number;
  expectedFileSha256?: string | null;
  tempRootDir?: string;
  storageAdapter?: IStorageAdapter;
}

export interface AssembledFileResult {
  storageKey: string;
  publicUrl: string;
  sizeBytes: number;
  sha256: string;
  fileType: "image" | "video" | "document";
  mimeType: string;
  canonicalExt: string;
}

/**
 * Ghép nối toàn bộ phân mảnh `0..totalChunks-1`, kiểm tra SHA-256 & chữ ký nhị phân Magic Bytes
 * (chặn tuyệt đối tệp giả mạo đuôi / PDF chứa /JavaScript), sau đó lưu qua `IStorageAdapter`
 * và dọn sạch thư mục tạm.
 */
export async function assembleAndVerifyChunkedFile(
  input: AssembleSessionInput
): Promise<AssembledFileResult> {
  const parts: Buffer[] = [];
  for (let idx = 0; idx < input.totalChunks; idx += 1) {
    const chunkPath = resolveSafeChunkFilePath(input.sessionId, idx, input.tempRootDir);
    try {
      const buf = await fs.readFile(chunkPath);
      parts.push(buf);
    } catch {
      throw new ChunkedUploadError(
        409,
        "MISSING_CHUNKS",
        `Thiếu phân mảnh #${idx}. Vui lòng tải tiếp phân mảnh còn thiếu trước khi hoàn tất.`
      );
    }
  }

  const merged = Buffer.concat(parts);
  if (merged.byteLength !== input.totalSizeBytes) {
    throw new ChunkedUploadError(
      422,
      "FILE_SIZE_MISMATCH",
      `Tổng dung lượng sau ghép (${merged.byteLength} bytes) không khớp khai báo (${input.totalSizeBytes} bytes)`
    );
  }

  const sha256 = crypto.createHash("sha256").update(merged).digest("hex");
  if (
    input.expectedFileSha256 &&
    input.expectedFileSha256.trim().toLowerCase() !== sha256
  ) {
    throw new ChunkedUploadError(
      422,
      "FILE_CHECKSUM_MISMATCH",
      "Mã băm SHA-256 của tệp sau khi ghép nối không khớp"
    );
  }

  // Kiểm định Magic Bytes nhị phân (7 định dạng an toàn + quét chặn /JavaScript trong PDF)
  const magicCheck = validatePublicUploadMagicBytes(merged, input.fileName);
  if (!magicCheck.ok) {
    throw new ChunkedUploadError(400, magicCheck.code, magicCheck.error);
  }

  const adapter = input.storageAdapter ?? getStorageAdapter();
  const safeFileName = `${crypto.randomUUID()}${magicCheck.canonicalExt}`;
  const storageKey = `field-uploads/${safeFileName}`;

  const stored = await adapter.putObject({
    key: storageKey,
    body: merged,
    contentType: magicCheck.mimeType,
    metadata: {
      sessionId: input.sessionId,
      sha256,
    },
  });

  // Dọn dẹp thư mục mảnh tạm sau khi lưu bền vững thành công
  await cleanupChunkSessionTempDir(input.sessionId, input.tempRootDir);

  return {
    storageKey: stored.key,
    publicUrl: stored.publicUrl,
    sizeBytes: stored.size,
    sha256,
    fileType: magicCheck.fileType,
    mimeType: magicCheck.mimeType,
    canonicalExt: magicCheck.canonicalExt,
  };
}

export async function cleanupChunkSessionTempDir(
  sessionId: string,
  customRootDir?: string
): Promise<void> {
  try {
    const dir = resolveSafeChunkDir(sessionId, customRootDir);
    await fs.rm(dir, { recursive: true, force: true });
  } catch {
    // Bỏ qua lỗi dọn dẹp nếu thư mục không tồn tại
  }
}
