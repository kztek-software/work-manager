/**
 * screen-clipper.js
 * Pure SRP helpers for Screen-Clipping Annotator (Ctrl+Alt+B, <= 3s Bug Creation)
 * with PNG Magic Bytes validation, Blur redaction tool metadata & sandboxed BrowserWindow options.
 */

const os = require("node:os");
const { buildHardenedWebPreferences } = require("./security-policy");

const DEFAULT_SCREEN_CLIPPER_SHORTCUT = "CommandOrControl+Alt+B";
const PNG_MAGIC_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const SUPPORTED_ANNOTATION_TOOLS = Object.freeze(["crop", "rect", "arrow", "blur", "text"]);

/**
 * Kiểm tra Magic Bytes nhị phân 8 byte của định dạng PNG (89 50 4E 47 0D 0A 1A 0A).
 *
 * @param {Buffer | Uint8Array | unknown} candidate
 * @returns {boolean}
 */
function isValidPngBuffer(candidate) {
  if (!candidate) return false;
  const buf = Buffer.isBuffer(candidate)
    ? candidate
    : candidate instanceof Uint8Array
      ? Buffer.from(candidate)
      : null;

  if (!buf || buf.length < PNG_MAGIC_BYTES.length) return false;
  for (let i = 0; i < PNG_MAGIC_BYTES.length; i += 1) {
    if (buf[i] !== PNG_MAGIC_BYTES[i]) return false;
  }
  return true;
}

/**
 * Kiểm tra Data URL PNG (`data:image/png;base64,...`) bằng cách giải mã và đối chiếu Magic Bytes.
 *
 * @param {unknown} dataUrl
 * @returns {boolean}
 */
function isValidPngDataUrl(dataUrl) {
  if (typeof dataUrl !== "string") return false;
  const prefix = "data:image/png;base64,";
  if (!dataUrl.startsWith(prefix)) return false;
  const base64Body = dataUrl.slice(prefix.length).trim();
  if (base64Body.length < 12) return false;
  try {
    const headBuf = Buffer.from(base64Body.slice(0, 24), "base64");
    return isValidPngBuffer(headBuf);
  } catch {
    return false;
  }
}

/**
 * Xây dựng thông số OS / màn hình tự động đính kèm vào mô tả BUG (US-007).
 *
 * @param {{ width?: number, height?: number, scaleFactor?: number }} [displayInfo]
 */
function buildBugCaptureMetadata(displayInfo = {}) {
  return {
    osPlatform: process.platform,
    osRelease: os.release(),
    screenResolution: `${displayInfo.width || 1920}x${displayInfo.height || 1080}`,
    scaleFactor: Number(displayInfo.scaleFactor || 1),
    capturedAt: new Date().toISOString(),
    toolsAvailable: [...SUPPORTED_ANNOTATION_TOOLS],
  };
}

/**
 * Xây dựng cấu hình BrowserWindow cho lớp phủ Screen-Clipping Annotator.
 * Khóa cứng sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true.
 *
 * @param {string} preloadPath
 * @param {{ x: number, y: number, width: number, height: number }} [workArea]
 */
function buildScreenClipperWindowOptions(
  preloadPath,
  workArea = { x: 0, y: 0, width: 1920, height: 1040 }
) {
  return {
    x: Math.round(workArea.x),
    y: Math.round(workArea.y),
    width: Math.max(800, Math.round(workArea.width)),
    height: Math.max(600, Math.round(workArea.height)),
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    title: "KZTEK Screen-Clipping Annotator",
    webPreferences: buildHardenedWebPreferences(preloadPath),
  };
}

module.exports = {
  DEFAULT_SCREEN_CLIPPER_SHORTCUT,
  PNG_MAGIC_BYTES,
  SUPPORTED_ANNOTATION_TOOLS,
  isValidPngBuffer,
  isValidPngDataUrl,
  buildBugCaptureMetadata,
  buildScreenClipperWindowOptions,
};
