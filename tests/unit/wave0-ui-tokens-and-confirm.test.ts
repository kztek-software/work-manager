import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SRC_ROOT = path.resolve(ROOT, "src");

function collectSourceFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "generated") continue;
      files.push(...collectSourceFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files.sort();
}

/**
 * Công thức W3C WCAG 2.1 Relative Luminance chính thức cho không gian màu sRGB.
 */
function srgbChannelToLinear(channel8Bit: number): number {
  const normalized = channel8Bit / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hexColor: string): number {
  const clean = hexColor.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Mã màu HEX không hợp lệ: ${hexColor}`);
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (
    0.2126 * srgbChannelToLinear(r) +
    0.7152 * srgbChannelToLinear(g) +
    0.0722 * srgbChannelToLinear(b)
  );
}

function wcagContrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function extractCssBlock(css: string, selector: string): string {
  const idx = css.indexOf(selector);
  if (idx === -1) return "";
  const openBrace = css.indexOf("{", idx);
  const closeBrace = css.indexOf("}", openBrace);
  if (openBrace === -1 || closeBrace === -1) return "";
  return css.slice(openBrace + 1, closeBrace);
}

function extractCssVar(block: string, varName: string): string | null {
  const regex = new RegExp(`${varName}\\s*:\\s*(#[0-9a-fA-F]{6})\\b`);
  const match = block.match(regex);
  return match ? match[1].toUpperCase() : null;
}

describe("Wave 0 Step 2.2 — WCAG 2.1 AA Design Tokens, Zero Native Confirm/Alert & Multi-Surface UI", () => {
  it("(a) eliminates 100% of window.confirm / window.alert / bare confirm() / alert() calls across src/**", () => {
    const files = collectSourceFiles(SRC_ROOT);
    expect(files.length).toBeGreaterThan(80);

    const violations: string[] = [];
    const dialogRegex = /(?<![.\w])(window\.)?(confirm|alert)\s*\(/g;

    for (const filePath of files) {
      const content = fs.readFileSync(filePath, "utf8");
      const lines = content.split(/\r?\n/);
      lines.forEach((line, index) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;
        dialogRegex.lastIndex = 0;
        if (dialogRegex.test(line)) {
          const rel = path.relative(ROOT, filePath).replace(/\\/g, "/");
          violations.push(`${rel}:${index + 1}: ${trimmed}`);
        }
      });
    }

    expect(violations).toEqual([]);

    // Kiểm tra component KzConfirmDialogProvider hỗ trợ phím Enter & Esc (Rule R14.2)
    const confirmDialogSource = fs.readFileSync(
      path.resolve(ROOT, "src/components/ui/kz-confirm-dialog.tsx"),
      "utf8"
    );
    expect(confirmDialogSource).toContain("KzConfirmDialogProvider");
    expect(confirmDialogSource).toContain("export function useConfirm");
    expect(confirmDialogSource).toContain("export function useNotify");
    expect(confirmDialogSource).toContain('e.key === "Escape"');
    expect(confirmDialogSource).toContain('e.key === "Enter"');
    expect(confirmDialogSource).toContain("<kbd");
  });

  it("(b) enforces WCAG 2.1 AA contrast >= 4.5:1 in globals.css & separates semantic danger #DC2626 in button.tsx", () => {
    const globalsCss = fs.readFileSync(path.resolve(ROOT, "src/app/globals.css"), "utf8");

    // Không còn mã cam nhạt #FFAA80 gây mù chữ trắng (1.78:1) trong globals.css
    expect(globalsCss.toUpperCase()).not.toContain("#FFAA80");
    // Có đầy đủ token thiết kế --kz-accent-strong: #D94814 và --danger: #DC2626
    expect(globalsCss.toUpperCase()).toContain("#D94814");
    expect(globalsCss.toUpperCase()).toContain("#DC2626");
    expect(globalsCss.toUpperCase()).toContain("#B91C1C");

    const lightBlock = extractCssBlock(globalsCss, '[data-theme="light"]');
    expect(lightBlock.length).toBeGreaterThan(50);

    const lightBg = extractCssVar(lightBlock, "--background");
    const lightSurface = extractCssVar(lightBlock, "--surface");
    const lightFg = extractCssVar(lightBlock, "--foreground");
    const lightMuted = extractCssVar(lightBlock, "--muted");
    const lightAccent = extractCssVar(lightBlock, "--accent");
    const lightAccentHover = extractCssVar(lightBlock, "--accent-hover");
    const lightDanger = extractCssVar(lightBlock, "--danger");
    const lightDangerHover = extractCssVar(lightBlock, "--danger-hover");

    expect(lightBg).toBe("#FFFFFF");
    expect(lightSurface).toBe("#F7F6FB");
    expect(lightFg).toBe("#251C53");
    expect(lightMuted).toBe("#5B5478");
    expect(lightDanger).toBe("#DC2626");
    expect(lightDangerHover).toBe("#B91C1C");
    expect(lightAccent).toBeTruthy();
    expect(lightAccentHover).toBeTruthy();

    // Kiểm toán toán học bằng công thức W3C Relative Luminance thật
    expect(wcagContrastRatio("#FFFFFF", lightAccent!)).toBeGreaterThanOrEqual(4.5);
    expect(wcagContrastRatio("#FFFFFF", lightAccentHover!)).toBeGreaterThanOrEqual(4.5);
    expect(wcagContrastRatio("#FFFFFF", lightDanger!)).toBeGreaterThanOrEqual(4.5);
    expect(wcagContrastRatio("#FFFFFF", lightDangerHover!)).toBeGreaterThanOrEqual(4.5);
    expect(wcagContrastRatio(lightFg!, lightBg!)).toBeGreaterThanOrEqual(12.0);
    expect(wcagContrastRatio(lightMuted!, lightBg!)).toBeGreaterThanOrEqual(6.0);
    expect(wcagContrastRatio(lightMuted!, lightSurface!)).toBeGreaterThanOrEqual(6.0);

    // Kiểm tra Button tách biến thể danger sang --danger và căn giữa dọc inline-flex items-center (Rule R14.1)
    const buttonSource = fs.readFileSync(
      path.resolve(ROOT, "src/components/ui/button.tsx"),
      "utf8"
    );
    expect(buttonSource).toContain("inline-flex items-center justify-center");
    expect(buttonSource).toContain("bg-[var(--danger)]");
    expect(buttonSource).toContain("hover:bg-[var(--danger-hover)]");
  });

  it("(c) synchronizes both .dark class and data-theme attribute in theme-context.tsx and layout.tsx", () => {
    const themeContextSource = fs.readFileSync(
      path.resolve(ROOT, "src/lib/theme-context.tsx"),
      "utf8"
    );
    expect(themeContextSource).toContain('setAttribute("data-theme", theme)');
    expect(themeContextSource).toContain('classList.toggle("dark", theme === "dark")');
    expect(themeContextSource).toContain("colorScheme = theme");

    const layoutSource = fs.readFileSync(path.resolve(ROOT, "src/app/layout.tsx"), "utf8");
    expect(layoutSource).toContain('viewportFit: "cover"');
    expect(layoutSource).toContain("KzConfirmDialogProvider");
    expect(layoutSource).toContain("classList.remove('dark')");
    expect(layoutSource).toContain("classList.add('dark')");
  });

  it("(d) validates public/manifest.json standalone PWA configuration and >= 44x44px mobile touch targets", () => {
    const manifestRaw = fs.readFileSync(path.resolve(ROOT, "public/manifest.json"), "utf8");
    const manifest = JSON.parse(manifestRaw);

    expect(manifest.display).toBe("standalone");
    expect(manifest.theme_color).toBe("#251C53");
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.some((i: { sizes: string }) => i.sizes === "192x192")).toBe(true);
    expect(manifest.icons.some((i: { sizes: string }) => i.sizes === "512x512")).toBe(true);

    const shortcutUrls = (manifest.shortcuts || []).map((s: { url: string }) => s.url);
    expect(shortcutUrls).toContain("/my-work");
    expect(shortcutUrls).toContain("/board");

    const appShellSource =
      fs.readFileSync(path.resolve(ROOT, "src/components/app-shell.tsx"), "utf8") +
      "\n" +
      fs.readFileSync(path.resolve(ROOT, "src/components/shell/top-header.tsx"), "utf8");
    const boardViewSource = fs.readFileSync(
      path.resolve(ROOT, "src/app/board/board-view.tsx"),
      "utf8"
    );
    expect(appShellSource).toContain("min-h-[44px] min-w-[44px]");
    expect(boardViewSource).toContain("min-h-[44px] min-w-[44px]");
  });

  it("(e) enforces Rule R14.3 100% Auto-Size table on users/page.tsx, Portal light-mode legibility & /desktop cancelReason", () => {
    const usersPageSource =
      fs.readFileSync(path.resolve(ROOT, "src/app/projects/[projectId]/users/page.tsx"), "utf8") +
      "\n" +
      fs.readFileSync(
        path.resolve(ROOT, "src/components/projects/users/users-table-tab.tsx"),
        "utf8"
      );
    expect(usersPageSource).toContain('tableLayout: "fixed"');
    expect(usersPageSource).not.toContain('minWidth: "50rem"');

    const trackingPageSource = fs.readFileSync(
      path.resolve(ROOT, "src/app/portal/tickets/[trackingCode]/page.tsx"),
      "utf8"
    );
    expect(trackingPageSource).toContain("/api/tickets/track/");
    expect(trackingPageSource).toContain("dark:bg-emerald-950/40");

    const portalPageSource = fs.readFileSync(
      path.resolve(ROOT, "src/app/portal/page.tsx"),
      "utf8"
    );
    expect(portalPageSource).toContain('uploadMode="public-portal"');
    expect(portalPageSource).toContain("maxFiles={5}");

    const desktopPageSource = fs.readFileSync(
      path.resolve(ROOT, "src/app/desktop/page.tsx"),
      "utf8"
    );
    expect(desktopPageSource).not.toContain("bg-[#1A1438]");
    expect(desktopPageSource).not.toContain("bg-zinc-900/70");
    expect(desktopPageSource).toContain("CANCEL_REASON_MIN_LENGTH");
    expect(desktopPageSource).toContain("cancelReason: trimmed");

    const desktopTabManagerSource = fs.readFileSync(
      path.resolve(ROOT, "src/components/desktop/desktop-tab-manager.ts"),
      "utf8"
    );
    expect(desktopTabManagerSource).toContain("BACKLOG:");
    expect(desktopTabManagerSource).toContain("IN_REVIEW:");
    expect(desktopTabManagerSource).toContain("st.done === true");
    expect(desktopTabManagerSource).not.toContain("st.isCompleted");
  });
});
