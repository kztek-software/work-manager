import type { AiSovereignMode } from "@/contracts/wave3-plan09-ai";

export class SovereignEgressError extends Error {
  readonly code = "SOVEREIGN_EGRESS_BLOCKED";
  readonly targetUrl: string;
  readonly mode: AiSovereignMode;

  constructor(targetUrl: string, mode: AiSovereignMode, reason: string) {
    super(`[SovereignEgressGuard] Chặn kết nối ngoài vùng chủ quyền (${mode}): ${reason}`);
    this.name = "SovereignEgressError";
    this.targetUrl = targetUrl;
    this.mode = mode;
  }
}

export interface EgressTelemetryStats {
  allowedLocalCalls: number;
  allowedCloudCalls: number;
  blockedEgressAttempts: number;
  externalBytesSent: number;
}

const telemetry: EgressTelemetryStats = {
  allowedLocalCalls: 0,
  allowedCloudCalls: 0,
  blockedEgressAttempts: 0,
  externalBytesSent: 0,
};

let runtimeModeOverride: AiSovereignMode | null = null;

/**
 * Đọc chế độ chủ quyền AI hiện tại. Mặc định an toàn tuyệt đối là LOCAL_ONLY (BR-11).
 */
export function getSovereignMode(): AiSovereignMode {
  if (runtimeModeOverride) return runtimeModeOverride;
  const raw = (process.env.AI_SOVEREIGN_MODE || "LOCAL_ONLY").toUpperCase();
  if (raw === "HYBRID_CLOUD" || raw === "HEURISTIC_ONLY" || raw === "LOCAL_ONLY") {
    return raw;
  }
  return "LOCAL_ONLY";
}

export function setRuntimeSovereignMode(mode: AiSovereignMode | null): void {
  runtimeModeOverride = mode;
}

export function getEgressTelemetryStats(): EgressTelemetryStats {
  return { ...telemetry };
}

export function resetEgressTelemetryStats(): void {
  telemetry.allowedLocalCalls = 0;
  telemetry.allowedCloudCalls = 0;
  telemetry.blockedEgressAttempts = 0;
  telemetry.externalBytesSent = 0;
}

const BLOCKED_CLOUD_METADATA_HOSTS = new Set([
  "169.254.169.254",
  "169.254.170.2",
  "169.254.169.253",
  "100.100.100.200",
  "metadata.google.internal",
  "metadata.goog",
  "fd00:ec2::254",
]);

/**
 * Kiểm tra hostname/IP có thuộc loopback, RFC 1918 Private LAN hoặc tên nội bộ Docker/LAN hay không.
 * TL-FIX-G3-01 (OWASP ASVS V12.6): Chặn cứng Cloud Metadata SSRF (169.254.169.254, metadata.google.internal...).
 */
export function isLocalOrPrivateHost(rawHost: string): boolean {
  const host = rawHost.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return false;
  if (BLOCKED_CLOUD_METADATA_HOSTS.has(host)) return false;

  if (host === "localhost" || host === "::1" || host === "0.0.0.0") {
    return true;
  }

  // IPv4 check
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const [a, b, c, d] = ipv4Match.slice(1).map(Number);
    if ([a, b, c, d].some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return false;
    }
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 10) return true; // 10.0.0.0/8 RFC1918
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 RFC1918
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 RFC1918
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local
    return false;
  }

  // IPv6 link-local / ULA
  if (host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd")) {
    return true;
  }

  // Tên nội bộ không có TLD công cộng (Docker service name: ollama, vllm, whisper...)
  if (!host.includes(".")) {
    return /^[a-z0-9-]+$/.test(host);
  }

  // Suffix LAN nội bộ chuẩn RFC 6762 / RFC 8375
  if (
    host.endsWith(".local") ||
    host.endsWith(".lan") ||
    host.endsWith(".internal") ||
    host.endsWith(".home.arpa")
  ) {
    return true;
  }

  return false;
}

/**
 * Chốt chặn Sovereign Egress Guard chạy TRƯỚC MỌI lệnh fetch() ra ngoài (BR-11).
 * Đảm bảo 0-byte egress ngoài LAN ở chế độ LOCAL_ONLY.
 */
export function assertSovereignEndpointAllowed(
  targetUrl: string,
  mode: AiSovereignMode = getSovereignMode(),
  payloadBytes = 0
): { isLocal: boolean; hostname: string } {
  let parsed: URL;
  try {
    parsed = new URL(targetUrl);
  } catch {
    telemetry.blockedEgressAttempts += 1;
    throw new SovereignEgressError(targetUrl, mode, "URL đích không hợp lệ");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    telemetry.blockedEgressAttempts += 1;
    throw new SovereignEgressError(targetUrl, mode, `Giao thức ${parsed.protocol} bị cấm`);
  }

  if (mode === "HEURISTIC_ONLY") {
    telemetry.blockedEgressAttempts += 1;
    throw new SovereignEgressError(
      targetUrl,
      mode,
      "Hệ thống đang ở chế độ HEURISTIC_ONLY (cấm mọi kết nối mạng AI)"
    );
  }

  const isLocal = isLocalOrPrivateHost(parsed.hostname);

  if (isLocal) {
    telemetry.allowedLocalCalls += 1;
    return { isLocal: true, hostname: parsed.hostname };
  }

  if (mode === "LOCAL_ONLY") {
    telemetry.blockedEgressAttempts += 1;
    throw new SovereignEgressError(
      targetUrl,
      mode,
      `Host "${parsed.hostname}" nằm ngoài LAN/RFC1918 — bị chặn cứng để giữ 0-byte Egress (BR-11)`
    );
  }

  // HYBRID_CLOUD yêu cầu bật tường minh AI_ALLOW_CLOUD_EGRESS=true và HTTPS
  const cloudApproved = process.env.AI_ALLOW_CLOUD_EGRESS === "true";
  if (!cloudApproved || parsed.protocol !== "https:") {
    telemetry.blockedEgressAttempts += 1;
    throw new SovereignEgressError(
      targetUrl,
      mode,
      "Cloud Egress chưa được quản trị viên phê duyệt (AI_ALLOW_CLOUD_EGRESS=true + HTTPS)"
    );
  }

  telemetry.allowedCloudCalls += 1;
  telemetry.externalBytesSent += Math.max(0, payloadBytes);
  return { isLocal: false, hostname: parsed.hostname };
}
