export const SESSION_COOKIE_NAME = "flowboard_session";

const DEV_FALLBACK_AUTH_SECRET = "flowboard-dev-secret-change-me-in-production";

const INSECURE_KNOWN_SECRETS = new Set([
  DEV_FALLBACK_AUTH_SECRET,
  "changeme",
  "secret",
  "kztek-default-encryption-secret-change-in-production-32b",
  "kztek-default-encryption-secret-key-change-in-prod",
]);

export function isNextBuildPhase(): boolean {
  return (
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.NEXT_PHASE === "phase-export"
  );
}

let cachedAuthSecretBytes: Uint8Array | null = null;

export function resetAuthSecretCacheForTests(): void {
  cachedAuthSecretBytes = null;
}

export function getAuthSecretBytes(): Uint8Array {
  if (cachedAuthSecretBytes) return cachedAuthSecretBytes;

  const raw = process.env.AUTH_SECRET?.trim();
  const isProdRuntime = process.env.NODE_ENV === "production" && !isNextBuildPhase();

  if (isProdRuntime) {
    if (!raw || raw.length < 32 || INSECURE_KNOWN_SECRETS.has(raw)) {
      throw new Error(
        "[FATAL_SECURITY_CONFIG] Biến môi trường AUTH_SECRET bị thiếu, dùng giá trị mặc định hoặc ngắn hơn 32 ký tự trên môi trường Production!"
      );
    }
  }

  const effective = raw && raw.length > 0 ? raw : DEV_FALLBACK_AUTH_SECRET;
  cachedAuthSecretBytes = new TextEncoder().encode(effective);
  return cachedAuthSecretBytes;
}

export function extractTokenFromRequestHeaders(req: Request): string | undefined {
  const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.substring(7).trim();
    if (bearer) return bearer;
  }

  const cookieHeader = req.headers.get("cookie");
  if (cookieHeader) {
    const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]+)`));
    if (match?.[1]) return match[1].trim();
  }

  return undefined;
}
