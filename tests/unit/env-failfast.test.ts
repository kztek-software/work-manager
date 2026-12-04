import { describe, expect, it, afterEach } from "vitest";
import { getAuthSecretBytes, resetAuthSecretCacheForTests } from "@/lib/auth-edge";
import {
  decryptSecret,
  encryptSecret,
  getEncryptionKey,
  resetCryptoCacheForTests,
} from "@/lib/crypto-secrets";

describe("Production Runtime Fail-Fast Secrets & Build-Phase Safety", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    resetAuthSecretCacheForTests();
    resetCryptoCacheForTests();
  });

  it("throws FATAL_SECURITY_CONFIG at production runtime when AUTH_SECRET or ENCRYPTION_KEY is missing, short, or default", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    delete process.env.NEXT_PHASE;

    delete process.env.AUTH_SECRET;
    expect(() => getAuthSecretBytes()).toThrow(/\[FATAL_SECURITY_CONFIG\].*AUTH_SECRET/);

    resetAuthSecretCacheForTests();
    process.env.AUTH_SECRET = "too-short-secret";
    expect(() => getAuthSecretBytes()).toThrow(/\[FATAL_SECURITY_CONFIG\].*AUTH_SECRET/);

    resetAuthSecretCacheForTests();
    process.env.AUTH_SECRET = "flowboard-dev-secret-change-me-in-production";
    expect(() => getAuthSecretBytes()).toThrow(/\[FATAL_SECURITY_CONFIG\].*AUTH_SECRET/);

    delete process.env.ENCRYPTION_KEY;
    expect(() => getEncryptionKey()).toThrow(/\[FATAL_SECURITY_CONFIG\].*ENCRYPTION_KEY/);

    resetCryptoCacheForTests();
    process.env.ENCRYPTION_KEY = "short-key";
    expect(() => getEncryptionKey()).toThrow(/\[FATAL_SECURITY_CONFIG\].*ENCRYPTION_KEY/);
  });

  it("allows Next.js static build phase (NEXT_PHASE=phase-production-build) without throwing when runtime secrets are absent", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.NEXT_PHASE = "phase-production-build";
    delete process.env.AUTH_SECRET;
    delete process.env.ENCRYPTION_KEY;

    expect(() => getAuthSecretBytes()).not.toThrow();
    expect(() => getEncryptionKey()).not.toThrow();
  });

  it("memoizes strong production secrets and performs AES-256-GCM round-trip encryption", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    delete process.env.NEXT_PHASE;
    process.env.AUTH_SECRET = "prod-auth-secret-with-at-least-32-characters-2026!";
    process.env.ENCRYPTION_KEY = "prod-encryption-key-with-at-least-32-chars-2026!";

    const authBytes1 = getAuthSecretBytes();
    const authBytes2 = getAuthSecretBytes();
    expect(authBytes1).toBe(authBytes2);
    expect(authBytes1.byteLength).toBeGreaterThanOrEqual(32);

    const encKey1 = getEncryptionKey();
    const encKey2 = getEncryptionKey();
    expect(encKey1).toBe(encKey2);
    expect(encKey1.length).toBe(32);

    const cipher = encryptSecret("smtp-super-secret-pass");
    expect(cipher.startsWith("enc:v1:")).toBe(true);
    expect(decryptSecret(cipher)).toBe("smtp-super-secret-pass");
  });
});
