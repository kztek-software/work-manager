/**
 * security-policy.js
 * Pure Zero-Trust security helpers for KZTEK Work Native Electron Shell.
 * Separated from Electron runtime bindings (SRP) so unit tests can verify 100% of edge cases.
 */

const ALLOWED_EXTERNAL_PROTOCOLS = new Set(["https:", "http:", "mailto:"]);

/**
 * Strips ASCII control characters and surrounding whitespace before URL parsing
 * to prevent protocol smuggling (e.g., "\u0000javascript:alert(1)").
 *
 * @param {unknown} rawUrl
 * @returns {string}
 */
function normalizeUrlCandidate(rawUrl) {
  if (typeof rawUrl !== "string") return "";
  return rawUrl.replace(/[\u0000-\u001F\u007F]+/g, "").trim();
}

/**
 * Validates and opens an external URL strictly when its protocol is in ALLOWED_EXTERNAL_PROTOCOLS.
 * Blocks file:, javascript:, data:, vbscript:, ms-msdt:, cmd:, powershell:, smb:, custom schemes, etc.
 *
 * @param {unknown} rawUrl
 * @param {(safeUrl: string) => unknown} openExternalFn
 * @param {(msg: string) => void} [warnFn]
 * @returns {boolean}
 */
function safeOpenExternalWith(rawUrl, openExternalFn, warnFn = console.warn) {
  const candidate = normalizeUrlCandidate(rawUrl);
  if (!candidate) {
    warnFn("[SECURITY_BLOCKED] URL bên ngoài rỗng hoặc không hợp lệ");
    return false;
  }

  try {
    const parsed = new URL(candidate);
    const protocol = parsed.protocol.toLowerCase();
    if (!ALLOWED_EXTERNAL_PROTOCOLS.has(protocol)) {
      warnFn(`[SECURITY_BLOCKED] Từ chối mở giao thức không an toàn: ${protocol}`);
      return false;
    }

    if ((protocol === "http:" || protocol === "https:") && !parsed.hostname) {
      warnFn("[SECURITY_BLOCKED] URL HTTP(S) thiếu hostname hợp lệ");
      return false;
    }

    openExternalFn(parsed.toString());
    return true;
  } catch {
    warnFn("[SECURITY_BLOCKED] URL bên ngoài không hợp lệ");
    return false;
  }
}

/**
 * Verifies whether a target navigation URL belongs to the exact configured SERVER_URL origin.
 * Prevents prefix-spoofing attacks such as http://localhost:3000.evil.com.
 *
 * @param {unknown} targetUrl
 * @param {string} serverUrl
 * @returns {boolean}
 */
function isAllowedNavigationOrigin(targetUrl, serverUrl) {
  const candidate = normalizeUrlCandidate(targetUrl);
  if (!candidate || typeof serverUrl !== "string") return false;

  try {
    const parsedTarget = new URL(candidate);
    const parsedServer = new URL(serverUrl);
    const targetProtocol = parsedTarget.protocol.toLowerCase();
    if (targetProtocol !== "http:" && targetProtocol !== "https:") {
      return false;
    }
    return parsedTarget.origin === parsedServer.origin;
  } catch {
    return false;
  }
}

/**
 * Sanitizes an IPC route string so navigate-route can only navigate to internal app paths
 * starting with a single "/" (blocks "//evil.com", "\\evil.com", full URLs, javascript:).
 *
 * @param {unknown} rawRoute
 * @returns {string | null}
 */
function sanitizeInternalRoute(rawRoute) {
  if (typeof rawRoute !== "string") return null;
  const cleaned = rawRoute.replace(/[\u0000-\u001F\u007F\s]+/g, "").trim();
  if (!cleaned) return null;

  const normalized = cleaned.startsWith("/") ? cleaned : `/${cleaned}`;
  if (normalized.startsWith("//") || normalized.includes("\\") || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(cleaned)) {
    return null;
  }

  return normalized;
}

/**
 * Returns hardened BrowserWindow webPreferences compliant with Electron Security Checklist.
 *
 * @param {string} preloadPath
 */
function buildHardenedWebPreferences(preloadPath) {
  return {
    preload: preloadPath,
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    webSecurity: true,
    allowRunningInsecureContent: false,
  };
}

module.exports = {
  ALLOWED_EXTERNAL_PROTOCOLS,
  normalizeUrlCandidate,
  safeOpenExternalWith,
  isAllowedNavigationOrigin,
  sanitizeInternalRoute,
  buildHardenedWebPreferences,
};
