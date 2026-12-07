/**
 * timer-pill.js
 * Pure SRP helpers for Floating Mini-Timer Pill (190x36px, No Focus Steal, Snap-to-Edge)
 * and Windows Taskbar Overlay Badge PNG generator (1..99+) using built-in node:zlib.
 */

const zlib = require("node:zlib");
const { buildHardenedWebPreferences } = require("./security-policy");

const TIMER_PILL_WIDTH = 190;
const TIMER_PILL_HEIGHT = 36;
const SNAP_THRESHOLD_PX = 24;

/**
 * Computes Snap-to-Edge position across all 4 screen edges and clamps within workArea.
 *
 * @param {{ x: number, y: number, width?: number, height?: number }} bounds
 * @param {{ x: number, y: number, width: number, height: number }} workArea
 * @param {number} [threshold]
 * @returns {{ x: number, y: number, snappedEdges: string[] }}
 */
function computeSnapToEdgePosition(bounds, workArea, threshold = SNAP_THRESHOLD_PX) {
  const width = Number.isFinite(bounds.width) ? bounds.width : TIMER_PILL_WIDTH;
  const height = Number.isFinite(bounds.height) ? bounds.height : TIMER_PILL_HEIGHT;

  const minX = workArea.x;
  const maxX = Math.max(workArea.x, workArea.x + workArea.width - width);
  const minY = workArea.y;
  const maxY = Math.max(workArea.y, workArea.y + workArea.height - height);

  let x = Math.min(Math.max(Math.round(bounds.x), minX), maxX);
  let y = Math.min(Math.max(Math.round(bounds.y), minY), maxY);
  const snappedEdges = [];

  if (Math.abs(x - minX) <= threshold) {
    x = minX;
    snappedEdges.push("left");
  } else if (Math.abs(maxX - x) <= threshold) {
    x = maxX;
    snappedEdges.push("right");
  }

  if (Math.abs(y - minY) <= threshold) {
    y = minY;
    snappedEdges.push("top");
  } else if (Math.abs(maxY - y) <= threshold) {
    y = maxY;
    snappedEdges.push("bottom");
  }

  return { x, y, snappedEdges };
}

/**
 * Builds hardened BrowserWindow options for the 190x36px Floating Mini-Timer Pill.
 * Enforces focusable: false (No Focus Steal) and sandbox/contextIsolation security policy.
 *
 * @param {string} preloadPath
 * @param {{ x?: number, y?: number }} [pos]
 */
function buildTimerPillWindowOptions(preloadPath, pos = {}) {
  return {
    width: TIMER_PILL_WIDTH,
    height: TIMER_PILL_HEIGHT,
    ...(Number.isFinite(pos.x) ? { x: Math.round(pos.x) } : {}),
    ...(Number.isFinite(pos.y) ? { y: Math.round(pos.y) } : {}),
    frame: false,
    transparent: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: false,
    hasShadow: true,
    show: false,
    webPreferences: buildHardenedWebPreferences(preloadPath),
  };
}

// Minimal 3x5 pixel bitmap font for crisp 16x16 Taskbar Overlay Badge digits & '+'
const DIGIT_GLYPHS = {
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "111", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
  "+": ["000", "010", "111", "010", "000"],
};

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

/**
 * Generates a crisp 16x16 RGBA PNG buffer with red badge (#DC2626) and white count (1..99+).
 * Returns null if count <= 0.
 *
 * @param {number} rawCount
 * @returns {{ buffer: Buffer, label: string, description: string } | null}
 */
function generateOverlayBadgePngBuffer(rawCount) {
  const count = Number.isFinite(Number(rawCount)) ? Math.floor(Number(rawCount)) : 0;
  if (count <= 0) return null;

  const label = count > 99 ? "99+" : String(count);
  const size = 16;
  const rgba = Buffer.alloc(size * size * 4, 0);
  const cx = 7.5;
  const cy = 7.5;
  const radius = 7.3;

  // Draw crisp red circle (#DC2626) with subtle dark border
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist <= radius) {
        const idx = (y * size + x) * 4;
        const isEdge = dist > radius - 1.0;
        rgba[idx] = isEdge ? 185 : 220;     // R
        rgba[idx + 1] = isEdge ? 28 : 38;   // G
        rgba[idx + 2] = isEdge ? 28 : 38;   // B
        rgba[idx + 3] = 255;                // A
      }
    }
  }

  // Render centered white digits
  const chars = label.split("");
  const glyphW = 3;
  const glyphH = 5;
  const gap = 1;
  const totalW = chars.length * glyphW + (chars.length - 1) * gap;
  let startX = Math.floor((size - totalW) / 2);
  const startY = Math.floor((size - glyphH) / 2);

  for (const ch of chars) {
    const glyph = DIGIT_GLYPHS[ch];
    if (glyph) {
      for (let gy = 0; gy < glyphH; gy++) {
        for (let gx = 0; gx < glyphW; gx++) {
          if (glyph[gy][gx] === "1") {
            const px = startX + gx;
            const py = startY + gy;
            if (px >= 0 && px < size && py >= 0 && py < size) {
              const idx = (py * size + px) * 4;
              rgba[idx] = 255;
              rgba[idx + 1] = 255;
              rgba[idx + 2] = 255;
              rgba[idx + 3] = 255;
            }
          }
        }
      }
    }
    startX += glyphW + gap;
  }

  // Encode 16x16 RGBA raw scanlines into standard PNG
  const rawScanlines = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    rawScanlines[rowStart] = 0; // Filter type 0 (None)
    rgba.copy(rawScanlines, rowStart + 1, y * size * 4, (y + 1) * size * 4);
  }

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(rawScanlines);
  const pngBuffer = Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);

  return {
    buffer: pngBuffer,
    label,
    description: `${label} thông báo chưa đọc`,
  };
}

module.exports = {
  TIMER_PILL_WIDTH,
  TIMER_PILL_HEIGHT,
  SNAP_THRESHOLD_PX,
  computeSnapToEdgePosition,
  buildTimerPillWindowOptions,
  generateOverlayBadgePngBuffer,
};
