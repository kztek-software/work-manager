import { describe, expect, it } from "vitest";
import {
  buildQrOnboardingJson,
  buildQrOnboardingUri,
  generateQrMatrix,
  parseQrOnboardingUri,
  renderQrSvgString,
  validateOnboardingServerUrl,
} from "@/components/mobile-hub/qr-onboarding-uri";

describe("Wave 3 Mobile QR Hub — Onboarding URI & Pure SVG Generator", () => {
  it("validates and normalizes valid LAN/Cloud http(s) URLs", () => {
    const lan = validateOnboardingServerUrl("  http://192.168.1.50:3000/// ");
    expect(lan.valid).toBe(true);
    expect(lan.normalizedUrl).toBe("http://192.168.1.50:3000");

    const cloud = validateOnboardingServerUrl("https://work.kztek.net/portal/");
    expect(cloud.valid).toBe(true);
    expect(cloud.normalizedUrl).toBe("https://work.kztek.net/portal");
  });

  it("rejects empty or unsafe protocols (javascript:, file:, ftp:)", () => {
    expect(validateOnboardingServerUrl("").valid).toBe(false);
    expect(validateOnboardingServerUrl("javascript:alert(1)").valid).toBe(false);
    expect(validateOnboardingServerUrl("file:///etc/passwd").valid).toBe(false);
    expect(validateOnboardingServerUrl("ftp://192.168.1.50").valid).toBe(false);
    expect(validateOnboardingServerUrl("not-a-url").valid).toBe(false);
  });

  it("builds and roundtrip-parses kztek-work://onboard URI matching Avalonia QrServerOnboardingService", () => {
    const uri = buildQrOnboardingUri("http://192.168.1.50:3000/", "KZTEK Hầm B3");
    expect(uri.startsWith("kztek-work://onboard?")).toBe(true);

    const parsed = parseQrOnboardingUri(uri);
    expect(parsed.valid).toBe(true);
    expect(parsed.serverUrl).toBe("http://192.168.1.50:3000");
    expect(parsed.orgName).toBe("KZTEK Hầm B3");
  });

  it("builds JSON payload compatible with Avalonia QrServerOnboardingService", () => {
    const raw = buildQrOnboardingJson("https://work.kztek.net/", "KZTEK Cloud");
    const parsed = JSON.parse(raw);
    expect(parsed).toEqual({
      type: "kztek-onboard",
      serverUrl: "https://work.kztek.net",
      orgName: "KZTEK Cloud",
    });
  });

  it("generates deterministic 25x25 QR matrix and pure SVG markup with 0 external dependencies", () => {
    const uri = buildQrOnboardingUri("http://192.168.1.50:3000", "KZTEK LAN");
    const m1 = generateQrMatrix(uri);
    const m2 = generateQrMatrix(uri);

    expect(m1.length).toBe(25);
    expect(m1[0].length).toBe(25);
    expect(m1).toEqual(m2);
    // Top-left finder pattern center (3,3) must be filled
    expect(m1[3][3]).toBe(true);

    const svg = renderQrSvgString(uri, 200);
    expect(svg.startsWith("<svg ")).toBe(true);
    expect(svg).toContain('width="200"');
    expect(svg).toContain("<rect ");
    expect(svg.endsWith("</svg>")).toBe(true);
  });
});
