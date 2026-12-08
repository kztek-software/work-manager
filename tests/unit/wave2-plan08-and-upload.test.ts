import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const prismaMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  uploadSession: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  customerTicket: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  ticketCsatReview: {
    create: vi.fn(),
  },
  ticketComment: {
    create: vi.fn(),
  },
  task: {
    findFirst: vi.fn(),
    update: vi.fn(),
  },
  activity: {
    create: vi.fn(),
  },
  project: {
    findFirst: vi.fn(),
  },
  b2bOrganization: {
    findUnique: vi.fn(),
  },
  publicKbArticle: {
    findMany: vi.fn(),
  },
  $transaction: vi.fn(),
}));

const publishMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

vi.mock("@/lib/bus", () => ({
  publish: publishMock,
}));

import {
  addWorkingMinutes,
  calculateWorkingSecondsBetween,
  computeSlaResumeUpdate,
  computeTicketSlaDeadlines,
  DEFAULT_WORKING_CALENDAR,
  evaluateSlaStatus,
} from "@/lib/sla-calendar";
import {
  assembleAndVerifyChunkedFile,
  ChunkedUploadError,
  computeMissingChunks,
  computeUploadProgressPercent,
  resolveSafeChunkDir,
  saveChunkBufferToDisk,
} from "@/lib/chunked-upload";
import { LocalFsStorageAdapter } from "@/lib/storage-adapter";
import {
  storeAcceptancePdfAndNotifyZns,
  verifyMagicTrackingToken,
} from "@/lib/acceptance-pdf";
import { MockZnsProvider } from "@/lib/zalo/mock-zns";
import { resetZaloZnsQuotaForTests } from "@/lib/durable-queue";
import { evaluateCsatReopenDecision } from "@/lib/csat-reopen";
import {
  extractClosingTaskKeys,
  verifyGitHubHmacSignature,
  verifyGitLabWebhookToken,
} from "@/lib/git-webhook";
import { createJwtToken } from "@/lib/auth";
import { POST as postUploadSession } from "@/app/api/uploads/sessions/route";
import { POST as postTicketCsat } from "@/app/api/tickets/track/[code]/csat/route";
import { GET as getB2bTickets } from "@/app/api/portal/b2b/tickets/route";
import { GET as getPublicFaq } from "@/app/api/portal/faq/route";
import { POST as postGitWebhook } from "@/app/api/webhooks/git/[provider]/route";

describe("Wave 2 — PLAN-08 & Chunked Upload 1MB Backend Suite", () => {
  const originalGitSecret = process.env.GIT_WEBHOOK_SECRET;
  let tempDir: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    resetZaloZnsQuotaForTests();
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "kztek-wave2-test-"));
  });

  afterEach(async () => {
    if (originalGitSecret === undefined) {
      delete process.env.GIT_WEBHOOK_SECRET;
    } else {
      process.env.GIT_WEBHOOK_SECRET = originalGitSecret;
    }
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  });

  // ==========================================================================
  // 1. SLA Calendar VN Holidays (EC-04) + PAUSE (BR-09) + Escalation 75%/100%
  // ==========================================================================
  describe("SLA Calendar VN Holidays (EC-04) & Pause/Resume (BR-09)", () => {
    it("skips Saturday, Sunday, and VN holidays (Giỗ Tổ 27/04 & 30/04–01/05) when calculating due dates", () => {
      // 17:25 Thứ Bảy 25/04/2026 (UTC+7): CN 26/04 nghỉ, T2 27/04 nghỉ bù Giỗ Tổ -> bắt đầu đếm từ 08:00 T3 28/04/2026
      const satLate = new Date("2026-04-25T17:25:00+07:00");
      const deadlines = computeTicketSlaDeadlines(satLate, "URGENT", DEFAULT_WORKING_CALENDAR);

      // URGENT firstResponse = 120 phút -> 10:00 sáng Thứ Ba 28/04/2026 (UTC+7)
      expect(deadlines.slaFirstResponseDueAt.toISOString()).toBe(
        new Date("2026-04-28T10:00:00+07:00").toISOString()
      );
      // URGENT resolution = 480 phút (1 ngày làm việc trọn vẹn) -> 17:30 Thứ Ba 28/04/2026 (UTC+7)
      expect(deadlines.slaResolutionDueAt.toISOString()).toBe(
        new Date("2026-04-28T17:30:00+07:00").toISOString()
      );

      // Phiếu gửi 17:00 Thứ Tư 29/04/2026 (còn 30 phút làm việc) xuyên lễ 30/04, 01/05, T7 02/05, CN 03/05
      // Cộng 120 phút: 30p chiều 29/04 + 90p sáng T2 04/05 -> 09:30 Thứ Hai 04/05/2026
      const beforeApr30 = new Date("2026-04-29T17:00:00+07:00");
      const dueAfterHoliday = addWorkingMinutes(beforeApr30, 120, DEFAULT_WORKING_CALENDAR);
      expect(dueAfterHoliday.toISOString()).toBe(
        new Date("2026-05-04T09:30:00+07:00").toISOString()
      );
    });

    it("pauses SLA during WAITING_CUSTOMER (BR-09) and escalates accurately at 75% and 100%", () => {
      const createdAt = new Date("2026-05-04T08:00:00+07:00"); // Thứ Hai
      const initialDue = addWorkingMinutes(createdAt, 480, DEFAULT_WORKING_CALENDAR); // 17:30 cùng ngày

      // Tạm dừng từ 10:00 đến 11:00 (3600s làm việc) -> đẩy hạn thêm 60 phút sang 09:00 sáng Thứ Ba 05/05
      const pausedAt = new Date("2026-05-04T10:00:00+07:00");
      const resumedAt = new Date("2026-05-04T11:00:00+07:00");
      const resumed = computeSlaResumeUpdate({
        slaPausedAt: pausedAt,
        slaAccumulatedPauseSec: 0,
        slaResolutionDueAt: initialDue,
        calendar: DEFAULT_WORKING_CALENDAR,
        now: resumedAt,
      });

      expect(resumed.addedPauseWorkingSec).toBe(3600);
      expect(resumed.slaAccumulatedPauseSec).toBe(3600);
      expect(resumed.slaResolutionDueAt?.toISOString()).toBe(
        new Date("2026-05-05T09:00:00+07:00").toISOString()
      );

      // Đánh giá ở mốc 75% (6h = 360 phút làm việc trong target 480 phút, trừ 1h pause => tại 16:30)
      const warningEval = evaluateSlaStatus(
        {
          createdAt,
          status: "IN_PROGRESS",
          priority: "URGENT",
          slaAccumulatedPauseSec: 3600,
        },
        DEFAULT_WORKING_CALENDAR,
        new Date("2026-05-04T16:30:00+07:00")
      );
      expect(warningEval.state).toBe("WARNING_75");
      expect(warningEval.percentUsed).toBe(75);
      expect(warningEval.shouldTriggerWarning75).toBe(true);
      expect(warningEval.shouldTriggerBreach100).toBe(false);

      // Khi đang WAITING_CUSTOMER -> PAUSED
      const pausedEval = evaluateSlaStatus(
        {
          createdAt,
          status: "WAITING_CUSTOMER",
          priority: "URGENT",
          slaPausedAt: pausedAt,
        },
        DEFAULT_WORKING_CALENDAR,
        new Date("2026-05-06T15:00:00+07:00")
      );
      expect(pausedEval.state).toBe("PAUSED");
      expect(pausedEval.isPaused).toBe(true);

      // Quá 100% -> BREACHED_100
      const breachedEval = evaluateSlaStatus(
        {
          createdAt,
          status: "IN_PROGRESS",
          priority: "URGENT",
          slaAccumulatedPauseSec: 0,
        },
        DEFAULT_WORKING_CALENDAR,
        new Date("2026-05-05T10:00:00+07:00")
      );
      expect(breachedEval.state).toBe("BREACHED_100");
      expect(breachedEval.shouldTriggerBreach100).toBe(true);

      // Kiểm tra calculateWorkingSecondsBetween trong ngày nghỉ lễ = 0
      expect(
        calculateWorkingSecondsBetween(
          new Date("2026-04-30T08:00:00+07:00"),
          new Date("2026-05-01T17:30:00+07:00"),
          DEFAULT_WORKING_CALENDAR
        )
      ).toBe(0);
    });
  });

  // ==========================================================================
  // 2. Chunked Resumable Upload 1MB + Disconnect at 60% + Idempotency-Key 72h
  // ==========================================================================
  describe("Chunked Resumable Upload 1MB (EC-01), Resume 60% & Magic Bytes", () => {
    it("resumes cleanly after disconnect at 60% (3/5 chunks), verifies SHA-256 & PNG Magic Bytes", async () => {
      // Tạo ảnh PNG hợp lệ (8 bytes header + payload) chia thành 5 mảnh
      const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      const fullPayload = Buffer.concat([pngHeader, Buffer.alloc(500 - pngHeader.length, 0x41)]);
      const fullSha256 = crypto.createHash("sha256").update(fullPayload).digest("hex");
      const chunkSize = 100;
      const totalChunks = 5;
      const sessionId = "sess_resume_60_test";
      const chunkTempRoot = path.join(tempDir, "chunks");
      const storageRoot = path.join(tempDir, "storage");
      const storage = new LocalFsStorageAdapter({ rootDir: storageRoot });

      // Giai đoạn 1: Tải 3 mảnh đầu (0, 1, 2 = 60%) rồi đứt mạng
      for (const idx of [0, 1, 2]) {
        const slice = fullPayload.subarray(idx * chunkSize, (idx + 1) * chunkSize);
        await saveChunkBufferToDisk({
          sessionId,
          chunkIndex: idx,
          totalChunks,
          chunkSizeBytes: chunkSize,
          buffer: slice,
          tempRootDir: chunkTempRoot,
        });
      }

      const missingAfterDrop = computeMissingChunks(totalChunks, [0, 1, 2]);
      expect(missingAfterDrop).toEqual([3, 4]);
      expect(computeUploadProgressPercent(totalChunks, [0, 1, 2])).toBe(60);

      // Giai đoạn 2: Nối lại chỉ tải 2 mảnh còn thiếu (3, 4 = 40%)
      for (const idx of missingAfterDrop) {
        const slice = fullPayload.subarray(idx * chunkSize, (idx + 1) * chunkSize);
        await saveChunkBufferToDisk({
          sessionId,
          chunkIndex: idx,
          totalChunks,
          chunkSizeBytes: chunkSize,
          buffer: slice,
          tempRootDir: chunkTempRoot,
        });
      }

      const assembled = await assembleAndVerifyChunkedFile({
        sessionId,
        fileName: "hien-truong-b3.png",
        totalChunks,
        totalSizeBytes: fullPayload.byteLength,
        expectedFileSha256: fullSha256,
        tempRootDir: chunkTempRoot,
        storageAdapter: storage,
      });

      expect(assembled.sha256).toBe(fullSha256);
      expect(assembled.mimeType).toBe("image/png");
      expect(assembled.fileType).toBe("image");
      expect(await storage.exists(assembled.storageKey)).toBe(true);
    });

    it("rejects spoofed extension (Magic Bytes mismatch) and blocks Path Traversal sessionId", async () => {
      expect(() => resolveSafeChunkDir("../escape")).toThrow(ChunkedUploadError);

      const fakePng = Buffer.from("<script>alert('xss')</script>", "utf8");
      const sessionId = "sess_spoofed_png";
      const chunkTempRoot = path.join(tempDir, "chunks-spoof");
      const storage = new LocalFsStorageAdapter({ rootDir: path.join(tempDir, "storage-spoof") });

      await saveChunkBufferToDisk({
        sessionId,
        chunkIndex: 0,
        totalChunks: 1,
        chunkSizeBytes: 1024,
        buffer: fakePng,
        tempRootDir: chunkTempRoot,
      });

      await expect(
        assembleAndVerifyChunkedFile({
          sessionId,
          fileName: "malware.png",
          totalChunks: 1,
          totalSizeBytes: fakePng.byteLength,
          tempRootDir: chunkTempRoot,
          storageAdapter: storage,
        })
      ).rejects.toMatchObject({
        status: 400,
        code: "INVALID_FILE_SIGNATURE",
      });
    });

    it("replays existing UploadSession when same Idempotency-Key arrives within 72h (EC-01)", async () => {
      const token = await createJwtToken("u-tech-1", {
        role: "MEMBER",
        tokenVersion: 1,
        mustChangePassword: false,
      });
      prismaMock.user.findUnique.mockResolvedValue({
        id: "u-tech-1",
        email: "tech@kztek.net",
        name: "Kỹ thuật viên",
        role: "MEMBER",
        isActive: true,
        tokenVersion: 1,
        mustChangePassword: false,
      });
      prismaMock.uploadSession.findUnique.mockResolvedValue({
        id: "sess_existing_72h",
        idempotencyKey: "idem-key-b3-001",
        userId: "u-tech-1",
        fileName: "photo.jpg",
        mimeType: "image/jpeg",
        totalSizeBytes: 3_145_728,
        chunkSizeBytes: 1_048_576,
        totalChunks: 3,
        receivedChunksJson: [0, 1],
        status: "UPLOADING",
        finalAttachmentId: null,
        expiresAt: new Date(Date.now() + 48 * 3600 * 1000),
      });

      const req = new NextRequest("http://localhost:3000/api/uploads/sessions", {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
          "idempotency-key": "idem-key-b3-001",
        },
        body: JSON.stringify({
          fileName: "photo.jpg",
          mimeType: "image/jpeg",
          totalSizeBytes: 3_145_728,
        }),
      });

      const res = await postUploadSession(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.idempotentReplay).toBe(true);
      expect(data.session.id).toBe("sess_existing_72h");
      expect(data.session.missingChunks).toEqual([2]);
      expect(prismaMock.uploadSession.create).not.toHaveBeenCalled();
    });
  });

  // ==========================================================================
  // 3. Acceptance PDF + Zalo ZNS Quota (BR-08) + CSAT <= 2 Auto-REOPEN (BR-15)
  // ==========================================================================
  describe("Acceptance PDF + Zalo ZNS (BR-08) & CSAT <= 2 Auto-REOPEN (BR-15)", () => {
    it("generates valid PDF without /JavaScript and enforces Zalo ZNS 15-minute rate quota", async () => {
      const storage = new LocalFsStorageAdapter({ rootDir: path.join(tempDir, "pdfs") });
      const mockZns = new MockZnsProvider(100);
      const nowMs = Date.now();

      const first = await storeAcceptancePdfAndNotifyZns({
        storageAdapter: storage,
        znsProvider: mockZns,
        nowMs,
        input: {
          trackingCode: "TK-20261207-AB12",
          title: "Sửa barrier cổng B2",
          projectName: "Dự án Bãi xe Thông minh",
          customerName: "Nguyễn Văn Khách",
          customerPhone: "0912345678",
          signedAt: new Date(nowMs),
          photos: [
            { fileName: "barrier-ok.jpg", gpsLat: 21.028511, gpsLng: 105.804817, clockTampered: false },
          ],
          signatureSha256: "abc123def456",
        },
      });

      expect(first.znsDispatched).toBe(true);
      expect(first.znsRateLimited).toBe(false);
      expect(mockZns.getHistory().length).toBe(1);

      const savedPdf = await storage.getObject(first.storageKey);
      expect(savedPdf).not.toBeNull();
      const pdfText = savedPdf!.body.toString("latin1");
      expect(pdfText.startsWith("%PDF-1.4")).toBe(true);
      expect(pdfText).not.toContain("/JavaScript");

      // Kiểm tra magicToken khớp hash bằng timingSafeEqual
      const tokenParam = new URL(first.magicTrackingUrl).searchParams.get("token");
      expect(verifyMagicTrackingToken(tokenParam, first.magicTokenHash)).toBe(true);
      expect(verifyMagicTrackingToken("wrong-token", first.magicTokenHash)).toBe(false);

      // Lần 2 trong vòng 5 phút -> bị chặn BR-08 (<= 1 tin / 15 phút)
      const second = await storeAcceptancePdfAndNotifyZns({
        storageAdapter: storage,
        znsProvider: mockZns,
        nowMs: nowMs + 5 * 60 * 1000,
        input: {
          trackingCode: "TK-20261207-AB12",
          title: "Sửa barrier cổng B2",
          customerName: "Nguyễn Văn Khách",
          customerPhone: "0912345678",
          signedAt: new Date(nowMs + 5 * 60 * 1000),
        },
      });

      expect(second.znsDispatched).toBe(false);
      expect(second.znsRateLimited).toBe(true);
      expect(mockZns.getHistory().length).toBe(1);
    });

    it("automatically REOPENs both CustomerTicket and linked Task as URGENT when CSAT <= 2 (BR-15)", async () => {
      expect(evaluateCsatReopenDecision(2).shouldAutoReopen).toBe(true);
      expect(evaluateCsatReopenDecision(5).shouldAutoReopen).toBe(false);

      prismaMock.customerTicket.findUnique.mockResolvedValue({
        id: "tkt-1",
        trackingCode: "TK-20261207-CS01",
        projectId: "proj-1",
        customerName: "Anh Hùng",
        status: "RESOLVED",
        priority: "MEDIUM",
        magicTokenHash: null,
        csatReview: null,
        convertedTask: {
          id: "task-99",
          projectId: "proj-1",
          creatorId: "u-lead",
          status: "DONE",
          priority: "MEDIUM",
        },
      });

      prismaMock.$transaction.mockImplementation(async (fn: (tx: typeof prismaMock) => Promise<unknown>) => {
        prismaMock.ticketCsatReview.create.mockResolvedValue({ id: "rev-1" });
        prismaMock.customerTicket.update.mockResolvedValue({
          id: "tkt-1",
          status: "OPEN",
          priority: "URGENT",
        });
        prismaMock.ticketComment.create.mockResolvedValue({ id: "cmt-1" });
        prismaMock.task.update.mockResolvedValue({ id: "task-99", status: "TODO", priority: "URGENT" });
        prismaMock.activity.create.mockResolvedValue({ id: "act-1" });
        return fn(prismaMock);
      });

      const req = new NextRequest("http://localhost:3000/api/tickets/track/TK-20261207-CS01/csat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating: 1, comment: "Barrier vẫn kẹt sau 10 phút" }),
      });

      const res = await postTicketCsat(req, { params: Promise.resolve({ code: "TK-20261207-CS01" }) });
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.autoReopened).toBe(true);
      expect(data.ticketStatus).toBe("OPEN");
      expect(data.ticketPriority).toBe("URGENT");
      expect(data.reopenedTaskId).toBe("task-99");
      expect(data.elapsedMs).toBeLessThan(2000);
      expect(prismaMock.task.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "task-99" },
          data: expect.objectContaining({ status: "TODO", priority: "URGENT" }),
        })
      );
      expect(publishMock).toHaveBeenCalledTimes(2);
    });
  });

  // ==========================================================================
  // 4. B2B Organization Portal Tenant Isolation (BR-16) & Public FAQ
  // ==========================================================================
  describe("B2B Portal Tenant Isolation (BR-16) & Public FAQ", () => {
    it("isolates tickets strictly by b2bOrgId and never selects internalNotes", async () => {
      const missingRes = await getB2bTickets(
        new NextRequest("http://localhost:3000/api/portal/b2b/tickets")
      );
      expect(missingRes.status).toBe(401);

      const rawKey = "kz_b2b_enterprise_secret_key_123";
      prismaMock.b2bOrganization.findUnique.mockResolvedValue({
        id: "org-vingroup",
        name: "Tập đoàn B2B Demo",
        code: "B2B_DEMO",
        slaTier: "ENTERPRISE",
        isActive: true,
      });
      prismaMock.customerTicket.findMany.mockResolvedValue([
        {
          id: "tkt-b2b-1",
          trackingCode: "TK-20261207-B2B1",
          title: "Lỗi camera làn ra",
          status: "IN_PROGRESS",
          priority: "HIGH",
          comments: [{ id: "c1", authorName: "Kỹ sư", isStaff: true, message: "Đang kiểm tra" }],
        },
      ]);

      const req = new NextRequest("http://localhost:3000/api/portal/b2b/tickets", {
        headers: { "x-portal-api-key": rawKey },
      });
      const res = await getB2bTickets(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.organization.id).toBe("org-vingroup");
      expect(data.tickets).toHaveLength(1);
      expect(data.tickets[0]).not.toHaveProperty("internalNotes");

      // Kiểm chứng chặt truy vấn Prisma cô lập b2bOrgId và không lấy internalNotes / isInternalOnly
      const findManyArg = prismaMock.customerTicket.findMany.mock.calls[0][0];
      expect(findManyArg.where.b2bOrgId).toBe("org-vingroup");
      expect(findManyArg.select.internalNotes).toBeUndefined();
      expect(findManyArg.select.comments.where).toEqual({ isInternalOnly: false });
    });

    it("returns published FAQ articles with Vietnamese diacritic-insensitive search", async () => {
      prismaMock.publicKbArticle.findMany.mockResolvedValue([
        {
          id: "kb-1",
          slug: "huong-dan-xem-bien-ban-nghiem-thu",
          category: "Hướng dẫn",
          title: "Hướng dẫn tải Biên bản Nghiệm thu PDF",
          summary: "Cách tải PDF và chấm sao CSAT",
          contentMarkdown: "Mở link tra cứu...",
          tagsJson: ["pdf", "csat"],
          viewCount: 12,
          helpfulCount: 5,
          isPublished: true,
          updatedAt: new Date(),
        },
        {
          id: "kb-2",
          slug: "cau-hinh-barrier",
          category: "Kỹ thuật",
          title: "Cấu hình barrier tự động",
          summary: "Thông số nguồn 24V",
          contentMarkdown: "Kiểm tra cầu chì...",
          tagsJson: ["barrier"],
          viewCount: 8,
          helpfulCount: 2,
          isPublished: true,
          updatedAt: new Date(),
        },
      ]);

      const res = await getPublicFaq(
        new NextRequest("http://localhost:3000/api/portal/faq?q=bien ban nghiem thu")
      );
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.articles).toHaveLength(1);
      expect(data.articles[0].slug).toBe("huong-dan-xem-bien-ban-nghiem-thu");
    });
  });

  // ==========================================================================
  // 5. GitHub / GitLab PR Webhook HMAC (Fail-Closed 403 & Auto-Close Task < 3s)
  // ==========================================================================
  describe("GitHub / GitLab PR Webhook HMAC (US-011)", () => {
    it("enforces Fail-Closed 403 when secret missing or signature invalid, and closes [Closes KZ-101] on valid merged PR", async () => {
      expect(extractClosingTaskKeys("feat: xong [Closes KZ-101] và Fixes APP-42")).toEqual([
        { projectKey: "KZ", taskNumber: 101, fullKey: "KZ-101" },
        { projectKey: "APP", taskNumber: 42, fullKey: "APP-42" },
      ]);
      expect(verifyGitLabWebhookToken("secret-gl", "secret-gl")).toBe(true);
      expect(verifyGitLabWebhookToken("wrong-gl", "secret-gl")).toBe(false);

      // 1. Fail-Closed 403 khi thiếu GIT_WEBHOOK_SECRET
      delete process.env.GIT_WEBHOOK_SECRET;
      const noSecretReq = new NextRequest("http://localhost:3000/api/webhooks/git/github", {
        method: "POST",
        body: "{}",
      });
      const noSecretRes = await postGitWebhook(noSecretReq, {
        params: Promise.resolve({ provider: "github" }),
      });
      expect(noSecretRes.status).toBe(403);

      // 2. Sai chữ ký HMAC -> 403 INVALID_SIGNATURE
      process.env.GIT_WEBHOOK_SECRET = "kztek-git-webhook-test-secret";
      const payloadStr = JSON.stringify({
        action: "closed",
        pull_request: {
          merged: true,
          number: 88,
          title: "fix: ổn định cảm biến [Closes KZ-101]",
          body: "Đã kiểm thử xong trên staging",
          html_url: "https://github.com/kztek/work/pull/88",
          merged_by: { login: "dev-senior" },
        },
      });

      const badSigReq = new NextRequest("http://localhost:3000/api/webhooks/git/github", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": "sha256=" + "0".repeat(64),
        },
        body: payloadStr,
      });
      const badSigRes = await postGitWebhook(badSigReq, {
        params: Promise.resolve({ provider: "github" }),
      });
      expect(badSigRes.status).toBe(403);

      // 3. Chữ ký HMAC-SHA256 hợp lệ -> tự động chuyển KZ-101 sang DONE < 3s
      const validSig =
        "sha256=" +
        crypto
          .createHmac("sha256", process.env.GIT_WEBHOOK_SECRET)
          .update(payloadStr, "utf8")
          .digest("hex");
      expect(verifyGitHubHmacSignature(payloadStr, validSig, process.env.GIT_WEBHOOK_SECRET)).toBe(true);

      prismaMock.project.findFirst.mockResolvedValue({ id: "proj-kz", key: "KZ" });
      prismaMock.task.findFirst.mockResolvedValue({
        id: "task-kz-101",
        status: "IN_PROGRESS",
        creatorId: "u-dev",
        projectId: "proj-kz",
      });
      prismaMock.$transaction.mockImplementation(async (fn: (tx: typeof prismaMock) => Promise<unknown>) => {
        prismaMock.task.update.mockResolvedValue({ id: "task-kz-101", status: "DONE" });
        prismaMock.activity.create.mockResolvedValue({ id: "act-git-1" });
        return fn(prismaMock);
      });
      prismaMock.customerTicket.findFirst.mockResolvedValue(null);

      const validReq = new NextRequest("http://localhost:3000/api/webhooks/git/github", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": validSig,
        },
        body: payloadStr,
      });
      const validRes = await postGitWebhook(validReq, {
        params: Promise.resolve({ provider: "github" }),
      });
      expect(validRes.status).toBe(200);
      const data = await validRes.json();
      expect(data.processed).toBe(true);
      expect(data.closedTaskKeys).toEqual(["KZ-101"]);
      expect(data.elapsedMs).toBeLessThan(3000);
      expect(prismaMock.task.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "task-kz-101" },
          data: expect.objectContaining({ status: "DONE" }),
        })
      );

      // TL-FIX-G2-03: Chặn Replay khi X-GitHub-Delivery bị gửi lặp lại sau khi xác thực HMAC
      const deliveryId = "gh-delivery-uuid-g2-replay-001";
      const firstDeliveryReq = new NextRequest("http://localhost:3000/api/webhooks/git/github", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": validSig,
          "x-github-delivery": deliveryId,
        },
        body: payloadStr,
      });
      const firstDeliveryRes = await postGitWebhook(firstDeliveryReq, {
        params: Promise.resolve({ provider: "github" }),
      });
      expect(firstDeliveryRes.status).toBe(200);

      const replayDeliveryReq = new NextRequest("http://localhost:3000/api/webhooks/git/github", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": validSig,
          "x-github-delivery": deliveryId,
        },
        body: payloadStr,
      });
      const replayDeliveryRes = await postGitWebhook(replayDeliveryReq, {
        params: Promise.resolve({ provider: "github" }),
      });
      expect(replayDeliveryRes.status).toBe(409);
      const replayJson = await replayDeliveryRes.json();
      expect(replayJson.code).toBe("REPLAY_DUPLICATE");
    });

    it("TL-FIX-G2-04: rejects CSAT submission when ticket has magicTokenHash but magicToken is omitted", async () => {
      const { hashMagicToken } = await import("@/lib/acceptance-pdf");
      const { submitTicketCsatReview } = await import("@/lib/csat-reopen");

      prismaMock.customerTicket.findUnique.mockResolvedValue({
        id: "t-csat-magic-1",
        trackingCode: "TK-20261207-MAG1",
        projectId: "proj-1",
        customerName: "Nguyễn Văn A",
        magicTokenHash: hashMagicToken("secret-magic-token-2026"),
        csatReview: null,
        convertedTask: null,
      });

      await expect(
        submitTicketCsatReview({
          trackingCode: "TK-20261207-MAG1",
          rating: 1,
          comment: "Attempt bypass without magicToken",
        })
      ).rejects.toMatchObject({
        status: 403,
        code: "INVALID_MAGIC_TOKEN",
      });
    });
  });
});
