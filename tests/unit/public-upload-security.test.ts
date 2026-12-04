import { describe, expect, it, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { clearAllRateLimits } from "@/lib/rate-limit";
import {
  consumePublicUploadQuota,
  issuePublicUploadToken,
  resetPublicUploadStateForTests,
  validatePublicUploadMagicBytes,
  verifyPublicUploadToken,
} from "@/lib/public-upload-token";
import { GET as getPublicToken, POST as postPublicToken } from "@/app/api/upload/public-token/route";
import { POST as postPublicUpload } from "@/app/api/upload/public/route";

describe("Scoped Public Upload Token & Portal Quarantine Security", () => {
  beforeEach(() => {
    clearAllRateLimits();
    resetPublicUploadStateForTests();
  });

  it("issues 15m scoped token via POST and GET alias, verifies matching IP, and rejects mismatched IP or expired token", async () => {
    const postReq = new NextRequest("http://localhost:3000/api/upload/public-token", {
      method: "POST",
      headers: { "x-forwarded-for": "203.0.113.10" },
    });
    const postRes = await postPublicToken(postReq);
    expect(postRes.status).toBe(200);
    const postData = await postRes.json();
    expect(postData.expiresInSeconds).toBe(900);
    expect(postData.maxFiles).toBe(5);

    const getReq = new NextRequest("http://localhost:3000/api/upload/public-token", {
      method: "GET",
      headers: { "x-forwarded-for": "203.0.113.10" },
    });
    const getRes = await getPublicToken(getReq);
    expect(getRes.status).toBe(200);

    const validCheck = await verifyPublicUploadToken(postData.token, "203.0.113.10");
    expect(validCheck.ok).toBe(true);

    // Lệch địa chỉ IP -> 403 UPLOAD_TOKEN_IP_MISMATCH
    const wrongIpCheck = await verifyPublicUploadToken(postData.token, "198.51.100.77");
    expect(wrongIpCheck.ok).toBe(false);
    if (!wrongIpCheck.ok) {
      expect(wrongIpCheck.status).toBe(403);
      expect(wrongIpCheck.code).toBe("UPLOAD_TOKEN_IP_MISMATCH");
    }

    // Token đã hết hạn -> 401 INVALID_OR_EXPIRED_UPLOAD_TOKEN
    const expired = await issuePublicUploadToken("203.0.113.10", { expiresInSeconds: -10 });
    const expiredCheck = await verifyPublicUploadToken(expired.token, "203.0.113.10");
    expect(expiredCheck.ok).toBe(false);
    if (!expiredCheck.ok) {
      expect(expiredCheck.status).toBe(401);
      expect(expiredCheck.code).toBe("INVALID_OR_EXPIRED_UPLOAD_TOKEN");
    }

    // Cross-origin request -> 403 FORBIDDEN_ORIGIN
    const crossOriginReq = new NextRequest("http://localhost:3000/api/upload/public-token", {
      method: "POST",
      headers: { origin: "https://attacker.example.com" },
    });
    const crossRes = await postPublicToken(crossOriginReq);
    expect(crossRes.status).toBe(403);
  });

  it("enforces per-token maxFiles=5 quota across multiple requests", () => {
    const jti = "jti-quota-test-1";
    const r1 = consumePublicUploadQuota(jti, 3, 5);
    expect(r1).toEqual({ ok: true, used: 3, remaining: 2 });

    const r2 = consumePublicUploadQuota(jti, 2, 5);
    expect(r2).toEqual({ ok: true, used: 5, remaining: 0 });

    const r3 = consumePublicUploadQuota(jti, 1, 5);
    expect(r3.ok).toBe(false);
    if (!r3.ok) {
      expect(r3.code).toBe("UPLOAD_QUOTA_EXCEEDED");
    }
  });

  it("validates genuine binary Magic Bytes and rejects .exe/.svg/.html/JS-PDF spoofing", () => {
    // Hợp lệ: PNG, JPEG, GIF89a, WEBP, PDF sạch, MP4 ftyp, WEBM EBML
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(validatePublicUploadMagicBytes(validPng, "error-screen.png")).toEqual({
      ok: true,
      canonicalExt: ".png",
      fileType: "image",
      mimeType: "image/png",
    });

    const validJpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    expect(validatePublicUploadMagicBytes(validJpg, "photo.jpeg")).toEqual({
      ok: true,
      canonicalExt: ".jpg",
      fileType: "image",
      mimeType: "image/jpeg",
    });

    const validGif = Buffer.from("GIF89a\x01\x00\x01\x00", "ascii");
    expect(validatePublicUploadMagicBytes(validGif, "anim.gif").ok).toBe(true);

    const validWebp = Buffer.from("RIFF\x24\x00\x00\x00WEBPVP8 ", "ascii");
    expect(validatePublicUploadMagicBytes(validWebp, "shot.webp").ok).toBe(true);

    const cleanPdf = Buffer.from("%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\n%%EOF", "ascii");
    expect(validatePublicUploadMagicBytes(cleanPdf, "report.pdf").ok).toBe(true);

    const validMp4 = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);
    expect(validatePublicUploadMagicBytes(validMp4, "capture.mp4").ok).toBe(true);

    const validWebm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81]);
    expect(validatePublicUploadMagicBytes(validWebm, "clip.webm").ok).toBe(true);

    // Giả mạo: PE/MZ .exe đổi tên thành .png
    const exeSpoofAsPng = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00]);
    const rExe = validatePublicUploadMagicBytes(exeSpoofAsPng, "anh-loi.png");
    expect(rExe).toMatchObject({ ok: false, code: "INVALID_FILE_SIGNATURE" });

    // Giả mạo: SVG chứa <script> đổi tên thành .png
    const svgSpoofAsPng = Buffer.from('<svg onload="alert(1)" xmlns="http://www.w3.org/2000/svg"></svg>');
    const rSvg = validatePublicUploadMagicBytes(svgSpoofAsPng, "avatar.png");
    expect(rSvg).toMatchObject({ ok: false, code: "INVALID_FILE_SIGNATURE" });

    // Giả mạo: HTML chứa XSS đổi tên thành .pdf / .mp4
    const htmlSpoof = Buffer.from("<!DOCTYPE html><script>fetch('/api/users')</script>");
    expect(validatePublicUploadMagicBytes(htmlSpoof, "invoice.pdf")).toMatchObject({
      ok: false,
      code: "INVALID_FILE_SIGNATURE",
    });
    expect(validatePublicUploadMagicBytes(htmlSpoof, "video.mp4")).toMatchObject({
      ok: false,
      code: "INVALID_FILE_SIGNATURE",
    });

    // PDF chứa /JavaScript nhúng độc hại -> chặn cứng
    const maliciousPdf = Buffer.from(
      "%PDF-1.7\n1 0 obj << /Type /Action /S /JavaScript /JS (app.alert(1)) >> endobj",
      "ascii"
    );
    expect(validatePublicUploadMagicBytes(maliciousPdf, "evil.pdf")).toMatchObject({
      ok: false,
      code: "INVALID_FILE_SIGNATURE",
    });
  });

  it("blocks spoofed .exe disguised as .png on POST /api/upload/public with HTTP 400 INVALID_FILE_SIGNATURE", async () => {
    const clientIp = "192.0.2.55";
    const { token } = await issuePublicUploadToken(clientIp);

    const fakePngBytes = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
    const spoofedFile = new File([fakePngBytes], "malware-disguised.png", {
      type: "image/png",
    });

    const formData = new FormData();
    formData.append("files", spoofedFile);

    const req = new NextRequest("http://localhost:3000/api/upload/public", {
      method: "POST",
      headers: {
        "x-forwarded-for": clientIp,
        "x-public-upload-token": token,
      },
      body: formData,
    });

    const res = await postPublicUpload(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.code).toBe("INVALID_FILE_SIGNATURE");
  });
});
