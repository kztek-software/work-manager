import crypto from "node:crypto";
import { prisma } from "../prisma";
import { encryptSecret, decryptSecret } from "../crypto-secrets";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TOTP_PERIOD_SEC = 30;
const TOTP_DIGITS = 6;
const DEFAULT_ISSUER = "KZTEK Work";

export function encodeBase32(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (let i = 0; i < buffer.length; i += 1) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function decodeBase32(input: string): Buffer {
  const clean = input.toUpperCase().replace(/[\s=-]+/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < clean.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) {
      throw new Error(`Invalid Base32 character: ${clean[i]}`);
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/**
 * Sinh bí mật TOTP 160-bit (20 bytes) mã hóa Base32 chuẩn RFC 4648.
 */
export function generateTotpSecret(byteLength = 20): string {
  return encodeBase32(crypto.randomBytes(byteLength));
}

/**
 * Sinh URI chuẩn otpauth://totp/... cho Google Authenticator / Microsoft Authenticator.
 */
export function buildOtpAuthUri(
  accountEmail: string,
  secretBase32: string,
  issuer = DEFAULT_ISSUER
): string {
  const encIssuer = encodeURIComponent(issuer);
  const encAccount = encodeURIComponent(accountEmail);
  return `otpauth://totp/${encIssuer}:${encAccount}?secret=${secretBase32}&issuer=${encIssuer}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_PERIOD_SEC}`;
}

/**
 * Tính mã TOTP 6 chữ số theo RFC 6238 (HMAC-SHA1, bước 30 giây).
 */
export function generateTotpCode(
  secretBase32: string,
  timestampMs = Date.now(),
  stepOffset = 0
): string {
  const counter = Math.floor(timestampMs / 1000 / TOTP_PERIOD_SEC) + stepOffset;
  const key = decodeBase32(secretBase32);

  const counterBuf = Buffer.alloc(8);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  counterBuf.writeUInt32BE(high, 0);
  counterBuf.writeUInt32BE(low, 4);

  const hmac = crypto.createHmac("sha1", key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 10 ** TOTP_DIGITS;
  return String(otp).padStart(TOTP_DIGITS, "0");
}

/**
 * Xác thực mã TOTP 6 chữ số với dung sai trượt ±window bước (mặc định ±1 = ±30 giây).
 * Sử dụng timingSafeEqual chống timing attack.
 */
export function verifyTotpCode(
  secretBase32: string,
  candidateCode: string,
  timestampMs = Date.now(),
  window = 1
): boolean {
  const clean = candidateCode.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(clean)) return false;

  const candidateBuf = Buffer.from(clean, "utf8");
  for (let offset = -window; offset <= window; offset += 1) {
    const expected = generateTotpCode(secretBase32, timestampMs, offset);
    const expectedBuf = Buffer.from(expected, "utf8");
    if (
      candidateBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(candidateBuf, expectedBuf)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Sinh 8 mã dự phòng dùng 1 lần (dạng XXXX-XXXX) và bản băm SHA-256 lưu DB.
 */
export function generateBackupCodes(count = 8): {
  plainCodes: string[];
  hashedCodes: string[];
} {
  const plainCodes: string[] = [];
  const hashedCodes: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const raw = crypto.randomBytes(4).toString("hex").toUpperCase();
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    plainCodes.push(formatted);
    hashedCodes.push(hashBackupCode(formatted));
  }
  return { plainCodes, hashedCodes };
}

export function hashBackupCode(code: string): string {
  const normalized = code.trim().toUpperCase().replace(/\s+/g, "");
  return crypto.createHash("sha256").update(normalized, "utf8").digest("hex");
}

/**
 * Khởi tạo cấu hình TOTP 2FA cho người dùng (mã hóa AES-256-GCM trước khi lưu).
 */
export async function setupUserTwoFactor(userId: string, email: string) {
  const secretBase32 = generateTotpSecret();
  const otpauthUrl = buildOtpAuthUri(email, secretBase32);
  const { plainCodes, hashedCodes } = generateBackupCodes(8);

  const secretEncrypted = encryptSecret(secretBase32);

  await prisma.userTwoFactor.upsert({
    where: { userId },
    create: {
      userId,
      secretEncrypted,
      backupCodesHashJson: hashedCodes,
      isEnabled: false,
      verifiedAt: null,
    },
    update: {
      secretEncrypted,
      backupCodesHashJson: hashedCodes,
      isEnabled: false,
      verifiedAt: null,
    },
  });

  return {
    secretBase32,
    otpauthUrl,
    backupCodes: plainCodes,
    isEnabled: false,
  };
}

/**
 * Xác thực mã TOTP (hoặc mã dự phòng dùng 1 lần) và bật 2FA cho người dùng.
 */
export async function verifyAndEnableTwoFactor(userId: string, code: string) {
  const record = await prisma.userTwoFactor.findUnique({ where: { userId } });
  if (!record) {
    return { valid: false, reason: "TWO_FACTOR_NOT_INITIALIZED" as const };
  }

  const secretBase32 = decryptSecret(record.secretEncrypted);
  if (verifyTotpCode(secretBase32, code)) {
    await prisma.userTwoFactor.update({
      where: { userId },
      data: {
        isEnabled: true,
        verifiedAt: new Date(),
      },
    });
    return { valid: true, method: "TOTP" as const };
  }

  // Hỗ trợ xác thực bằng mã dự phòng dùng 1 lần nếu đã bật
  const storedHashes = Array.isArray(record.backupCodesHashJson)
    ? (record.backupCodesHashJson as string[])
    : [];
  const candidateHash = hashBackupCode(code);
  const matchIdx = storedHashes.findIndex((h) => h === candidateHash);
  if (matchIdx !== -1) {
    const remaining = storedHashes.filter((_, idx) => idx !== matchIdx);
    await prisma.userTwoFactor.update({
      where: { userId },
      data: {
        backupCodesHashJson: remaining,
        isEnabled: true,
        verifiedAt: record.verifiedAt ?? new Date(),
      },
    });
    return { valid: true, method: "BACKUP_CODE" as const, remainingBackupCodes: remaining.length };
  }

  return { valid: false, reason: "INVALID_TOTP_CODE" as const };
}

export async function disableUserTwoFactor(
  userId: string,
  options: { code?: string; bypassCodeCheck?: boolean }
) {
  const record = await prisma.userTwoFactor.findUnique({ where: { userId } });
  if (!record) {
    return { disabled: true };
  }

  if (!options.bypassCodeCheck) {
    if (!options.code) {
      return { disabled: false, reason: "CODE_REQUIRED" as const };
    }
    const secretBase32 = decryptSecret(record.secretEncrypted);
    const okTotp = verifyTotpCode(secretBase32, options.code);
    const storedHashes = Array.isArray(record.backupCodesHashJson)
      ? (record.backupCodesHashJson as string[])
      : [];
    const okBackup = storedHashes.includes(hashBackupCode(options.code));
    if (!okTotp && !okBackup) {
      return { disabled: false, reason: "INVALID_TOTP_CODE" as const };
    }
  }

  await prisma.userTwoFactor.delete({ where: { userId } });
  return { disabled: true };
}
