import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
  project: {
    findMany: vi.fn(),
  },
  projectMember: {
    findMany: vi.fn(),
  },
  $queryRaw: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

import { createJwtToken } from "@/lib/auth";
import { GET as getSearchHandler } from "@/app/api/search/route";
import {
  buildSafePrefixTsQuery,
  stripVietnameseAccents,
} from "@/lib/vietnamese-fts";
import {
  LocalFsStorageAdapter,
  S3MinioStorageAdapter,
  StorageSecurityError,
} from "@/lib/storage-adapter";

describe("IStorageAdapter: LocalFs Path-Traversal Guard & S3/MinIO AWS Signature V4", () => {
  let tempDir = "";

  beforeEach(async () => {
    vi.clearAllMocks();
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "kztek-storage-test-"));
  });

  afterEach(async () => {
    if (tempDir) {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });

  it("performs put/get/exists/delete/presign on LocalFsStorageAdapter and blocks Path Traversal (OWASP A01)", async () => {
    const adapter = new LocalFsStorageAdapter({
      rootDir: tempDir,
      publicUrlPrefix: "/uploads",
      signingSecret: "kztek-unit-secret",
    });

    const payload = Buffer.from("Báo cáo nghiệm thu cổng Barrier Đống Đa", "utf8");
    const putRes = await adapter.putObject({
      key: "2026/12/nghiem-thu.txt",
      body: payload,
      contentType: "text/plain; charset=utf-8",
    });

    expect(putRes.key).toBe("2026/12/nghiem-thu.txt");
    expect(putRes.publicUrl).toBe("/uploads/2026/12/nghiem-thu.txt");
    expect(putRes.size).toBe(payload.byteLength);

    expect(await adapter.exists("2026/12/nghiem-thu.txt")).toBe(true);
    const readBack = await adapter.getObject("2026/12/nghiem-thu.txt");
    expect(readBack).not.toBeNull();
    expect(readBack?.body.toString("utf8")).toBe(
      "Báo cáo nghiệm thu cổng Barrier Đống Đa"
    );

    const signedPut = await adapter.createPresignedPutUrl("2026/12/upload.png", 600);
    expect(signedPut).toContain("/uploads/2026/12/upload.png?method=PUT&expires=");

    await adapter.deleteObject("2026/12/nghiem-thu.txt");
    expect(await adapter.exists("2026/12/nghiem-thu.txt")).toBe(false);
    expect(await adapter.getObject("2026/12/nghiem-thu.txt")).toBeNull();

    // Tấn công Path Traversal phải bị chặn đứng ngay lập tức
    const maliciousKeys = [
      "../../etc/passwd",
      "attachments/../../../package.json",
      "..\\windows\\system32\\cmd.exe",
      "C:/Windows/win.ini",
      "safe/name\0.png",
    ];
    for (const badKey of maliciousKeys) {
      await expect(
        adapter.putObject({
          key: badKey,
          body: Buffer.from("x"),
          contentType: "text/plain",
        })
      ).rejects.toBeInstanceOf(StorageSecurityError);
    }
  });

  it("matches official AWS S3 Signature Version 4 test vector 100% and executes S3/MinIO operations", async () => {
    // Vector kiểm thử chính thức từ tài liệu AWS S3 Signature Version 4 (Authenticating Requests: Using Query Parameters)
    const awsReferenceAdapter = new S3MinioStorageAdapter({
      endpoint: "https://s3.amazonaws.com",
      bucket: "examplebucket",
      accessKeyId: "AKIAIOSFODNN7EXAMPLE",
      secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
      region: "us-east-1",
      forcePathStyle: false,
      nowProvider: () => new Date("2013-05-24T00:00:00.000Z"),
    });

    const presignedGet = await awsReferenceAdapter.getSignedUrl({
      key: "test.txt",
      method: "GET",
      expiresInSeconds: 86400,
    });

    expect(presignedGet).toBe(
      "https://examplebucket.s3.amazonaws.com/test.txt" +
        "?X-Amz-Algorithm=AWS4-HMAC-SHA256" +
        "&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request" +
        "&X-Amz-Date=20130524T000000Z" +
        "&X-Amz-Expires=86400" +
        "&X-Amz-SignedHeaders=host" +
        "&X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404"
    );

    // Kiểm thử Path-Style MinIO On-Premise cho PUT / GET / HEAD / DELETE / Presigned PUT
    const recordedCalls: Array<{ url: string; method: string; auth: string }> = [];
    const memoryBucket = new Map<string, { body: Buffer; contentType: string }>();

    const mockFetch: typeof fetch = async (input, init) => {
      const urlStr = String(input);
      const method = (init?.method ?? "GET").toUpperCase();
      const headers = new Headers(init?.headers);
      recordedCalls.push({
        url: urlStr,
        method,
        auth: headers.get("Authorization") ?? headers.get("authorization") ?? "",
      });

      if (method === "PUT") {
        const buf = Buffer.from(init?.body as Uint8Array);
        memoryBucket.set(urlStr, {
          body: buf,
          contentType: headers.get("content-type") ?? "application/octet-stream",
        });
        return new Response(null, { status: 200, headers: { etag: '"etag-minio-1"' } });
      }
      if (method === "HEAD") {
        return new Response(null, { status: memoryBucket.has(urlStr) ? 200 : 404 });
      }
      if (method === "GET") {
        const entry = memoryBucket.get(urlStr);
        if (!entry) return new Response("Not Found", { status: 404 });
        return new Response(new Uint8Array(entry.body), {
          status: 200,
          headers: { "content-type": entry.contentType },
        });
      }
      if (method === "DELETE") {
        memoryBucket.delete(urlStr);
        return new Response(null, { status: 204 });
      }
      return new Response(null, { status: 500 });
    };

    const minio = new S3MinioStorageAdapter({
      endpoint: "http://minio.local:9000",
      bucket: "kztek-uploads",
      accessKeyId: "minioadmin",
      secretAccessKey: "miniosecret123",
      region: "ap-southeast-1",
      forcePathStyle: true,
      fetchImpl: mockFetch,
      nowProvider: () => new Date("2026-12-04T08:30:00.000Z"),
    });

    const putOut = await minio.putObject({
      key: "portal-quarantine/evidence-01.png",
      body: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
      contentType: "image/png",
      metadata: { uploader: "customer\r\nx-injected: evil" },
    });

    expect(putOut.etag).toBe("etag-minio-1");
    expect(putOut.publicUrl).toBe(
      "http://minio.local:9000/kztek-uploads/portal-quarantine/evidence-01.png"
    );
    expect(recordedCalls[0].auth).toContain(
      "AWS4-HMAC-SHA256 Credential=minioadmin/20261204/ap-southeast-1/s3/aws4_request"
    );

    expect(await minio.exists("portal-quarantine/evidence-01.png")).toBe(true);
    const got = await minio.getObject("portal-quarantine/evidence-01.png");
    expect(got?.contentType).toBe("image/png");
    expect(got?.body).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));

    const presignedPut = await minio.createPresignedPutUrl(
      "attachments/video.mp4",
      900,
      "video/mp4"
    );
    expect(presignedPut).toContain(
      "http://minio.local:9000/kztek-uploads/attachments/video.mp4?X-Amz-Algorithm=AWS4-HMAC-SHA256"
    );

    const presignedGetMinio = await minio.createPresignedGetUrl("attachments/video.mp4", 900);
    expect(presignedGetMinio).toContain("X-Amz-Signature=");

    await minio.deleteObject("portal-quarantine/evidence-01.png");
    expect(await minio.exists("portal-quarantine/evidence-01.png")).toBe(false);
  });
});

describe("Vietnamese Unaccented Full-Text Search & Project RBAC Isolation (/api/search)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("strips Vietnamese accents (including đ/Đ) and sanitizes hostile SQL / tsquery operators", () => {
    expect(stripVietnameseAccents("Sửa chữa cổng Barrier tòa nhà Đống Đa")).toBe(
      "Sua chua cong Barrier toa nha Dong Da"
    );
    expect(buildSafePrefixTsQuery("Lắp đặt đầu đọc Đống Đa")).toBe(
      "lap:* & dat:* & dau:* & doc:* & dong:* & da:*"
    );

    // Chống tuyệt đối lỗi cú pháp tsquery & SQL Injection payload
    expect(
      buildSafePrefixTsQuery("barrier'); DROP TABLE \"Task\"; -- & ! | :* ()")
    ).toBe("barrier:* & drop:* & table:* & task:*");
    expect(buildSafePrefixTsQuery("   !@#$%^&*()   ")).toBeNull();
  });

  it("enforces strict project-level RBAC isolation on GET /api/search (ADMIN vs MEMBER)", async () => {
    // 1. MEMBER tìm kiếm dự án không thuộc quyền -> 403 FORBIDDEN_PROJECT, không chạm $queryRaw
    const memberToken = await createJwtToken("u-mem-1", {
      role: "MEMBER",
      tokenVersion: 1,
      mustChangePassword: false,
    });
    prismaMock.user.findUnique.mockResolvedValue({
      id: "u-mem-1",
      name: "Kỹ sư hiện trường",
      email: "mem@kztek.net",
      avatarColor: "#22c55e",
      title: "Field Engineer",
      role: "MEMBER",
      mustChangePassword: false,
      isActive: true,
      tokenVersion: 1,
    });
    prismaMock.project.findMany.mockResolvedValueOnce([]);

    const forbiddenRes = await getSearchHandler(
      new NextRequest("http://localhost:3000/api/search?q=barrier&projectId=proj-secret", {
        headers: { authorization: `Bearer ${memberToken}` },
      })
    );
    expect(forbiddenRes.status).toBe(403);
    const forbiddenJson = await forbiddenRes.json();
    expect(forbiddenJson.code).toBe("FORBIDDEN_PROJECT");
    expect(prismaMock.$queryRaw).not.toHaveBeenCalled();

    // 2. MEMBER tìm kiếm toàn cục -> chỉ truy vấn trên danh sách projectId là thành viên
    prismaMock.project.findMany.mockResolvedValueOnce([{ id: "proj-joined-1" }]);
    prismaMock.$queryRaw
      .mockResolvedValueOnce([
        {
          id: "t-205",
          projectId: "proj-joined-1",
          projectKey: "KZ",
          number: 205,
          code: "KZ-205",
          title: "Lắp đặt Barrier hầm B2 Đống Đa",
          type: "TASK",
          status: "IN_PROGRESS",
          priority: "HIGH",
          hierarchyLevel: 3,
          assigneeId: "u-mem-1",
          score: 12.45,
        },
      ])
      .mockResolvedValueOnce([
        {
          id: "tk-88",
          projectId: "proj-joined-1",
          projectKey: "KZ",
          trackingCode: "TK-20261204-0088",
          title: "Kẹt thanh chắn Barrier cổng ra",
          type: "BUG",
          status: "OPEN",
          priority: "URGENT",
          score: 9.8,
        },
      ]);

    const memberOkRes = await getSearchHandler(
      new NextRequest("http://localhost:3000/api/search?q=lap+dat+barrier+dong+da", {
        headers: { authorization: `Bearer ${memberToken}` },
      })
    );
    expect(memberOkRes.status).toBe(200);
    const memberData = await memberOkRes.json();
    expect(memberData.total).toBe(2);
    expect(memberData.hits[0].code).toBe("KZ-205");
    expect(memberData.hits[1].code).toBe("TK-20261204-0088");
    // Xác nhận không rò rỉ internalNotes trong bất kỳ hit nào
    expect("internalNotes" in memberData.hits[1]).toBe(false);

    // 3. ADMIN tìm kiếm toàn cục -> được phép tra cứu trên tất cả dự án hệ thống
    const adminToken = await createJwtToken("u-admin", {
      role: "ADMIN",
      tokenVersion: 1,
      mustChangePassword: false,
    });
    prismaMock.user.findUnique.mockResolvedValue({
      id: "u-admin",
      name: "System Admin",
      email: "admin@kztek.net",
      avatarColor: "#f97316",
      title: "Admin",
      role: "ADMIN",
      mustChangePassword: false,
      isActive: true,
      tokenVersion: 1,
    });
    prismaMock.project.findMany.mockResolvedValueOnce([
      { id: "proj-joined-1" },
      { id: "proj-secret" },
    ]);
    prismaMock.$queryRaw.mockResolvedValueOnce([]).mockResolvedValueOnce([]);

    const adminRes = await getSearchHandler(
      new NextRequest("http://localhost:3000/api/search?q=hop+dong", {
        headers: { authorization: `Bearer ${adminToken}` },
      })
    );
    expect(adminRes.status).toBe(200);
    expect(prismaMock.project.findMany).toHaveBeenLastCalledWith({
      select: { id: true },
      orderBy: { createdAt: "asc" },
    });
  });
});
