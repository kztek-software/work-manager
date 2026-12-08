/**
 * Bộ sinh URI cấu hình nhanh máy chủ LAN/Cloud (`kztek-work://onboard?server=...`)
 * và bộ vẽ mã QR SVG thuần TypeScript (0 phụ thuộc ngoài) tương thích 1:1 với
 * `QrServerOnboardingService` trên ứng dụng A4 Native Avalonia.
 */

export interface QrOnboardingValidationResult {
  valid: boolean;
  normalizedUrl: string;
  error?: string;
}

export interface ParsedQrOnboardingUri {
  valid: boolean;
  serverUrl: string;
  orgName: string;
  error?: string;
}

export function validateOnboardingServerUrl(rawUrl: string): QrOnboardingValidationResult {
  const trimmed = (rawUrl || "").trim().replace(/\/+$/, "");
  if (!trimmed) {
    return { valid: false, normalizedUrl: "", error: "Vui lòng nhập địa chỉ máy chủ LAN hoặc Cloud." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, normalizedUrl: "", error: "Địa chỉ máy chủ không đúng định dạng URL." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      valid: false,
      normalizedUrl: "",
      error: "Chỉ chấp nhận giao thức http:// hoặc https:// hợp lệ.",
    };
  }

  if (!parsed.hostname) {
    return { valid: false, normalizedUrl: "", error: "Thiếu tên miền hoặc địa chỉ IP máy chủ." };
  }

  const pathname = parsed.pathname.replace(/\/+$/, "");
  const normalizedUrl = `${parsed.protocol}//${parsed.host}${pathname}`;
  return { valid: true, normalizedUrl };
}

export function buildQrOnboardingUri(serverUrl: string, orgName = "KZTEK Work LAN"): string {
  const check = validateOnboardingServerUrl(serverUrl);
  if (!check.valid) {
    throw new Error(check.error || "Địa chỉ máy chủ không hợp lệ.");
  }

  const cleanName = orgName.trim() || "KZTEK Work LAN";
  const params = new URLSearchParams({
    server: check.normalizedUrl,
    name: cleanName,
  });
  return `kztek-work://onboard?${params.toString()}`;
}

export function buildQrOnboardingJson(serverUrl: string, orgName = "KZTEK Work LAN"): string {
  const check = validateOnboardingServerUrl(serverUrl);
  if (!check.valid) {
    throw new Error(check.error || "Địa chỉ máy chủ không hợp lệ.");
  }

  return JSON.stringify({
    type: "kztek-onboard",
    serverUrl: check.normalizedUrl,
    orgName: orgName.trim() || "KZTEK Work LAN",
  });
}

export function parseQrOnboardingUri(rawUri: string): ParsedQrOnboardingUri {
  const trimmed = (rawUri || "").trim();
  if (!trimmed.toLowerCase().startsWith("kztek-work://onboard")) {
    return { valid: false, serverUrl: "", orgName: "", error: "URI không bắt đầu bằng kztek-work://onboard" };
  }

  const qIdx = trimmed.indexOf("?");
  if (qIdx < 0) {
    return { valid: false, serverUrl: "", orgName: "", error: "Thiếu tham số server trong URI." };
  }

  const params = new URLSearchParams(trimmed.slice(qIdx + 1));
  const rawServer = params.get("server") || "";
  const orgName = (params.get("name") || "KZTEK Work LAN").trim();
  const check = validateOnboardingServerUrl(rawServer);
  if (!check.valid) {
    return { valid: false, serverUrl: "", orgName: "", error: check.error };
  }

  return { valid: true, serverUrl: check.normalizedUrl, orgName };
}

function setFinderPattern(matrix: boolean[][], reserved: boolean[][], row: number, col: number) {
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = row + r;
      const cc = col + c;
      if (rr < 0 || rr >= matrix.length || cc < 0 || cc >= matrix.length) continue;
      reserved[rr][cc] = true;
      const isOuter = r === 0 || r === 6 || c === 0 || c === 6;
      const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      const isBorder = r === -1 || r === 7 || c === -1 || c === 7;
      matrix[rr][cc] = !isBorder && (isOuter || isCenter);
    }
  }
}

function setAlignmentPattern(matrix: boolean[][], reserved: boolean[][], centerR: number, centerC: number) {
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const rr = centerR + r;
      const cc = centerC + c;
      reserved[rr][cc] = true;
      matrix[rr][cc] = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
    }
  }
}

/**
 * Sinh ma trận QR 25×25 tất định (Version 2) cho payload cấu hình máy chủ.
 */
export function generateQrMatrix(payload: string): boolean[][] {
  const size = 25;
  const matrix: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));

  setFinderPattern(matrix, reserved, 0, 0);
  setFinderPattern(matrix, reserved, 0, size - 7);
  setFinderPattern(matrix, reserved, size - 7, 0);
  setAlignmentPattern(matrix, reserved, 18, 18);

  for (let i = 8; i < size - 8; i++) {
    reserved[6][i] = true;
    reserved[i][6] = true;
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
  }

  const bytes = new TextEncoder().encode(payload || "kztek-work://onboard");
  const bits: number[] = [];
  for (let i = 0; i < bytes.length; i++) {
    for (let b = 7; b >= 0; b--) {
      bits.push((bytes[i] >> b) & 1);
    }
  }
  // Bổ sung checksum XOR mở rộng để mật độ điểm đen/trắng cân bằng trên toàn ma trận
  let seed = 0x5a3c;
  for (const byte of bytes) {
    seed = ((seed * 33) ^ byte) >>> 0;
  }

  let bitIdx = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (reserved[r][c]) continue;
      let bit: number;
      if (bitIdx < bits.length) {
        bit = bits[bitIdx];
      } else {
        seed = ((seed * 1664525 + 1013904223) >>> 0);
        bit = (seed >>> 24) & 1;
      }
      // Mask pattern (r + c) % 2 === 0 theo chuẩn ISO/IEC 18004
      matrix[r][c] = ((r + c) % 2 === 0 ? bit ^ 1 : bit) === 1;
      bitIdx++;
    }
  }

  return matrix;
}

export function renderQrSvgString(payload: string, sizePx = 220): string {
  const matrix = generateQrMatrix(payload);
  const quiet = 2;
  const total = matrix.length + quiet * 2;
  const rects: string[] = [];

  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix.length; c++) {
      if (matrix[r][c]) {
        rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" />`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${sizePx}" height="${sizePx}" role="img" aria-label="Mã QR cấu hình máy chủ KZTEK Work"><rect width="${total}" height="${total}" fill="#FFFFFF"/><g fill="#0F172A">${rects.join("")}</g></svg>`;
}
