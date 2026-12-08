import crypto from "node:crypto";
import { isNextBuildPhase } from "./auth-edge";

const ALGORITHM = "aes-256-gcm";
const PREFIX = "enc:v1:";
const DEV_FALLBACK_ENCRYPTION_SECRET = "kztek-default-encryption-secret-key-change-in-prod";

const INSECURE_KNOWN_ENCRYPTION_SECRETS = new Set([
  DEV_FALLBACK_ENCRYPTION_SECRET,
  "kztek-default-encryption-secret-change-in-production-32b",
  "flowboard-dev-secret-change-me-in-production",
  "changeme",
  "secret",
]);

let cachedEncryptionKey: Buffer | null = null;

export function resetCryptoCacheForTests(): void {
  cachedEncryptionKey = null;
}

/**
 * Lấy khóa mã hóa AES-256 (32 bytes) theo cơ chế Lazy Memoized Getter.
 * - Trên runtime Production (ngoài pha build tĩnh): bắt buộc khai báo ENCRYPTION_KEY >= 32 ký tự và không trùng khóa mặc định.
 * - Khóa dẫn xuất chỉ tính đúng 01 lần duy nhất trong vòng đời tiến trình Node.js.
 */
export function getEncryptionKey(): Buffer {
  if (cachedEncryptionKey) return cachedEncryptionKey;

  const rawEnvKey = process.env.ENCRYPTION_KEY?.trim();
  const isProdRuntime = process.env.NODE_ENV === "production" && !isNextBuildPhase();

  if (isProdRuntime) {
    if (!rawEnvKey || rawEnvKey.length < 32 || INSECURE_KNOWN_ENCRYPTION_SECRETS.has(rawEnvKey)) {
      throw new Error(
        "[FATAL_SECURITY_CONFIG] Biến môi trường ENCRYPTION_KEY không hợp lệ trên môi trường Production!"
      );
    }
  }

  if (rawEnvKey && rawEnvKey.length === 64 && /^[0-9a-fA-F]{64}$/.test(rawEnvKey)) {
    const buf = Buffer.from(rawEnvKey, "hex");
    if (buf.length === 32) {
      cachedEncryptionKey = buf;
      return cachedEncryptionKey;
    }
  }

  if (rawEnvKey && Buffer.byteLength(rawEnvKey, "utf-8") === 32) {
    cachedEncryptionKey = Buffer.from(rawEnvKey, "utf-8");
    return cachedEncryptionKey;
  }

  const secret =
    rawEnvKey ||
    process.env.AUTH_SECRET?.trim() ||
    DEV_FALLBACK_ENCRYPTION_SECRET;

  cachedEncryptionKey = crypto.scryptSync(secret, "kztek-system-salt", 32);
  return cachedEncryptionKey;
}

/**
 * Kiểm tra chuỗi đã được mã hóa theo chuẩn enc:v1:... chưa
 */
export function isEncrypted(value: string | null | undefined): boolean {
  if (!value) return false;
  return value.startsWith(PREFIX);
}

/**
 * Kiểm tra chuỗi có phải là chuỗi mặt nạ do frontend gửi lên không
 */
export function isMasked(value: string | null | undefined): boolean {
  if (!value) return false;
  return value === "******" || value === "••••••••••••" || value === "••••••••";
}

/**
 * Trả về mặt nạ "******" nếu chuỗi có giá trị, ngược lại trả về rỗng.
 */
export function maskSecret(value: string | null | undefined): string {
  if (!value || !value.trim()) return "";
  return "******";
}

/**
 * Mã hóa chuỗi nhạy cảm bằng AES-256-GCM.
 * Định dạng đầu ra: enc:v1:<iv_hex>:<tag_hex>:<ciphertext_hex>
 */
export function encryptSecret(plaintext: string | null | undefined): string {
  if (!plaintext) return "";
  if (plaintext.startsWith(PREFIX)) return plaintext;
  if (isMasked(plaintext)) return plaintext;

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString("hex")}:${tag.toString("hex")}:${ciphertext.toString("hex")}`;
}

/**
 * Giải mã an toàn chuỗi đã mã hóa bằng AES-256-GCM.
 * Nếu chuỗi là plaintext cũ (không có tiền tố enc:v1:) thì trả về nguyên bản (backward compatible).
 */
export function decryptSecret(cipherText: string | null | undefined): string {
  if (!cipherText) return "";
  if (!cipherText.startsWith(PREFIX)) {
    return cipherText;
  }

  try {
    const parts = cipherText.slice(PREFIX.length).split(":");
    if (parts.length !== 3) {
      return cipherText;
    }
    const [ivHex, tagHex, dataHex] = parts;
    const key = getEncryptionKey();
    const iv = Buffer.from(ivHex, "hex");
    const tag = Buffer.from(tagHex, "hex");
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, "hex")),
      decipher.final(),
    ]);

    return decrypted.toString("utf8");
  } catch (err) {
    console.error("⚠️ decryptSecret thất bại:", err);
    return "";
  }
}
