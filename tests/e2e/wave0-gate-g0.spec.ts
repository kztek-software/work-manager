import { test, expect } from "@playwright/test";
import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";

if (fs.existsSync(".env")) {
  process.loadEnvFile(".env");
}

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3011";
const TEST_PASSWORD = "KzTestWave0@2026";
const ADMIN_EMAIL = "test_wave0_admin@test.internal";
const VIEWER_EMAIL = "test_wave0_viewer@test.internal";
const CUSTOMER_EMAIL = "test_wave0_customer@test.internal";

// 1x1 transparent PNG (67 bytes) with authentic PNG signature 89 50 4E 47 0D 0A 1A 0A
const VALID_PNG_BUFFER = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

function hashScryptPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function cuidLike(prefix: string): string {
  return `${prefix}${crypto.randomBytes(10).toString("hex")}`;
}

let pool: Pool;
let adminUserId = "";
let viewerUserId = "";
let testProjectId = "";
let testTaskId = "";
let testNotificationId = "";
let adminToken = "";
let viewerToken = "";
const uploadedQuarantinePaths = new Set<string>();

async function cleanupWave0TestRecords(db: Pool) {
  // 1. Delete uploaded quarantine files created during test session
  for (const relUrl of uploadedQuarantinePaths) {
    const cleanRel = relUrl.replace(/^\/+/, "");
    const absPath = path.join(process.cwd(), "public", cleanRel);
    await fsp.unlink(absPath).catch(() => undefined);
  }

  // Also remove any DB-linked quarantine files from [TEST] tickets
  const attRows = await db.query<{ fileUrl: string }>(
    `SELECT a."fileUrl"
     FROM "Attachment" a
     LEFT JOIN "CustomerTicket" ct ON ct.id = a."ticketId"
     WHERE a."fileName" LIKE '[TEST]%'
        OR ct.title LIKE '[TEST]%'
        OR ct."customerEmail" LIKE 'test_wave0%@test.internal'`
  );
  for (const row of attRows.rows) {
    if (row.fileUrl?.startsWith("/uploads/portal-quarantine/")) {
      const absPath = path.join(process.cwd(), "public", row.fileUrl.replace(/^\/+/, ""));
      await fsp.unlink(absPath).catch(() => undefined);
    }
  }

  // 2. Delete DB rows in strict FK child -> parent order
  await db.query(
    `DELETE FROM "Attachment"
     WHERE "fileName" LIKE '[TEST]%'
        OR "ticketId" IN (
          SELECT id FROM "CustomerTicket"
          WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_wave0%@test.internal'
        )
        OR "taskId" IN (
          SELECT id FROM "Task" WHERE title LIKE '[TEST]%'
        )
        OR "projectId" IN (
          SELECT id FROM "Project" WHERE name LIKE '[TEST]%'
        )
        OR "uploaderId" IN (
          SELECT id FROM "User" WHERE email LIKE 'test_wave0%@test.internal' OR name LIKE '[TEST]%'
        )`
  );

  await db.query(
    `DELETE FROM "TicketComment"
     WHERE "ticketId" IN (
       SELECT id FROM "CustomerTicket"
       WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_wave0%@test.internal'
     ) OR message LIKE '[TEST%'`
  );

  await db.query(
    `DELETE FROM "CustomerTicket"
     WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_wave0%@test.internal'`
  );

  await db.query(
    `DELETE FROM "Activity"
     WHERE "taskId" IN (SELECT id FROM "Task" WHERE title LIKE '[TEST]%')
        OR "actorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave0%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "Comment"
     WHERE "taskId" IN (SELECT id FROM "Task" WHERE title LIKE '[TEST]%')
        OR "authorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave0%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "Subtask"
     WHERE "taskId" IN (SELECT id FROM "Task" WHERE title LIKE '[TEST]%')
        OR title LIKE '[TEST]%'`
  );

  await db.query(
    `DELETE FROM "TransactionalOutbox"
     WHERE "aggregateId" IN (
       SELECT id FROM "Task"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG0')
     )
        OR "coalesceKey" LIKE 'task-burst:cqaprj%'
        OR payload::text LIKE '%cqaadm%'
        OR payload::text LIKE '%[TEST]%'`
  );

  await db.query(
    `DELETE FROM "Task"
     WHERE title LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "ProjectMember"
     WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%')
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave0%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(`DELETE FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG0'`);

  await db.query(
    `DELETE FROM "Notification"
     WHERE title LIKE '%[TEST]%'
        OR message LIKE '%[TEST]%'
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave0%@test.internal' OR name LIKE '[TEST]%')
        OR "actorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave0%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "User"
     WHERE email LIKE 'test_wave0%@test.internal' OR name LIKE '[TEST]%'`
  );
}

test.describe.serial("Wave 0 Gate G0 — Real Application E2E Verification Suite", () => {
  test.beforeAll(async ({ request }) => {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
    await cleanupWave0TestRecords(pool);

    adminUserId = cuidLike("cqaadm");
    viewerUserId = cuidLike("cqavwr");
    testProjectId = cuidLike("cqaprj");
    testTaskId = cuidLike("cqatsk");
    testNotificationId = cuidLike("cqantf");

    const pwHash = hashScryptPassword(TEST_PASSWORD);

    await pool.query(
      `INSERT INTO "User" (id, name, email, "passwordHash", "mustChangePassword", "isActive", "tokenVersion", "avatarColor", title, role)
       VALUES
         ($1, '[TEST] Wave0 Admin', $2, $3, false, true, 1, '#D14412', 'QA Automation Admin', 'ADMIN'),
         ($4, '[TEST] Wave0 Viewer', $5, $3, false, true, 1, '#5B5478', 'QA Automation Viewer', 'VIEWER')`,
      [adminUserId, ADMIN_EMAIL, pwHash, viewerUserId, VIEWER_EMAIL]
    );

    await pool.query(
      `INSERT INTO "Project" (id, name, key, description, status, "ownerId", "updatedAt")
       VALUES ($1, '[TEST] Wave0 Gate G0 Project', 'TSTG0', '[TEST] Dự án kiểm thử E2E Gate G0', 'IN_PROGRESS', $2, NOW())`,
      [testProjectId, adminUserId]
    );

    await pool.query(
      `INSERT INTO "ProjectMember" (id, "projectId", "userId", role)
       VALUES
         ($1, $2, $3, 'OWNER'),
         ($4, $2, $5, 'VIEWER')`,
      [cuidLike("cqapm1"), testProjectId, adminUserId, cuidLike("cqapm2"), viewerUserId]
    );

    await pool.query(
      `INSERT INTO "Task" (id, "projectId", number, title, description, type, status, priority, position, "assigneeId", "creatorId", "updatedAt")
       VALUES ($1, $2, 1, '[TEST] Wave0 Gate G0 Task', '[TEST] Đầu việc kiểm thử thực tế Desktop & Mobile REST', 'TASK', 'TODO', 'HIGH', 1000, $3, $3, NOW())`,
      [testTaskId, testProjectId, adminUserId]
    );

    await pool.query(
      `INSERT INTO "Notification" (id, "userId", "actorId", type, title, message, read)
       VALUES ($1, $2, $2, 'ASSIGNED', '[TEST] Wave0 Gate G0 Notification', '[TEST] Kiểm thử PATCH /api/notifications/[id] cho Mobile Avalonia', false)`,
      [testNotificationId, adminUserId]
    );

    const adminLoginRes = await request.post(`${BASE_URL}/api/auth/login`, {
      data: { email: ADMIN_EMAIL, password: TEST_PASSWORD },
    });
    expect(adminLoginRes.status()).toBe(200);
    const adminLoginJson = await adminLoginRes.json();
    adminToken = adminLoginJson.token;
    expect(typeof adminToken).toBe("string");

    const viewerLoginRes = await request.post(`${BASE_URL}/api/auth/login`, {
      data: { email: VIEWER_EMAIL, password: TEST_PASSWORD },
    });
    expect(viewerLoginRes.status()).toBe(200);
    const viewerLoginJson = await viewerLoginRes.json();
    viewerToken = viewerLoginJson.token;
    expect(typeof viewerToken).toBe("string");
  });

  test.afterAll(async () => {
    if (!pool) return;
    await new Promise((r) => setTimeout(r, 250));
    await cleanupWave0TestRecords(pool);

    const verifyRes = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM "CustomerTicket" WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_wave0%@test.internal') AS tickets,
        (SELECT COUNT(*)::int FROM "Task" WHERE title LIKE '[TEST]%') AS tasks,
        (SELECT COUNT(*)::int FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG0') AS projects,
        (SELECT COUNT(*)::int FROM "Notification" WHERE title LIKE '[TEST]%') AS notifications,
        (SELECT COUNT(*)::int FROM "Attachment" WHERE "fileName" LIKE '[TEST]%') AS attachments,
        (SELECT COUNT(*)::int FROM "User" WHERE email LIKE 'test_wave0%@test.internal' OR name LIKE '[TEST]%') AS users
    `);

    const counts = verifyRes.rows[0];
    console.log("[CLEANUP_VERIFY_COUNTS]", JSON.stringify(counts));
    expect(counts).toEqual({
      tickets: 0,
      tasks: 0,
      projects: 0,
      notifications: 0,
      attachments: 0,
      users: 0,
    });

    await pool.end();
  });

  test("TC-G0-01: Zero-Trust Middleware, Unauthenticated 401 Guard, RBAC & OWASP Security Headers", async ({
    request,
  }) => {
    const protectedEndpoints = [
      "/api/projects",
      "/api/attachments",
      "/api/tickets",
      "/api/admin/projects",
    ];

    for (const endpoint of protectedEndpoints) {
      const res = await request.get(`${BASE_URL}${endpoint}`);
      expect(res.status(), `GET ${endpoint} without session must return 401`).toBe(401);

      const body = await res.json();
      expect(body.code).toBe("UNAUTHENTICATED");

      const headers = res.headers();
      expect(headers["x-content-type-options"]).toBe("nosniff");
      expect(["DENY", "SAMEORIGIN"]).toContain(headers["x-frame-options"]);
      expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
      expect(headers["x-dns-prefetch-control"]).toBe("off");
      expect(headers["permissions-policy"]).toContain("camera=(self)");
    }

    // POST /api/attachments without session -> 401 UNAUTHENTICATED
    const postAttachRes = await request.post(`${BASE_URL}/api/attachments`, {
      data: { fileName: "[TEST] anon.png", fileUrl: "/uploads/anon.png", fileType: "image" },
    });
    expect(postAttachRes.status()).toBe(401);
    expect((await postAttachRes.json()).code).toBe("UNAUTHENTICATED");

    // Unauthenticated page navigation to /board -> 307/302 redirect to /login
    const boardAnonRes = await request.get(`${BASE_URL}/board`, { maxRedirects: 0 });
    expect([302, 307, 308]).toContain(boardAnonRes.status());
    expect(boardAnonRes.headers()["location"]).toContain("/login");

    // Authenticated VIEWER accessing /api/admin/projects -> 403 FORBIDDEN_ROLE
    const viewerAdminRes = await request.get(`${BASE_URL}/api/admin/projects`, {
      headers: { Authorization: `Bearer ${viewerToken}` },
    });
    expect(viewerAdminRes.status()).toBe(403);
    expect((await viewerAdminRes.json()).code).toBe("FORBIDDEN_ROLE");
  });

  test("TC-G0-02: Customer Portal Scoped Upload, Magic Bytes Rejection & BR-16 0% Internal Leak (< 30s)", async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    const startTime = Date.now();
    const portalRes = await page.goto("/portal", { waitUntil: "domcontentloaded" });
    expect(portalRes?.status()).toBe(200);

    // 1. Valid PNG upload through real FileUploadZone on /portal
    const uploadResponsePromise = page.waitForResponse(
      (r) => r.url().includes("/api/upload/public") && !r.url().includes("public-token") && r.request().method() === "POST"
    );

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: "[TEST]-wave0-evidence.png",
      mimeType: "image/png",
      buffer: VALID_PNG_BUFFER,
    });

    const uploadRes = await uploadResponsePromise;
    expect(uploadRes.status()).toBe(200);
    const uploadJson = await uploadRes.json();
    expect(uploadJson.success).toBe(true);
    expect(Array.isArray(uploadJson.files)).toBe(true);
    expect(uploadJson.files.length).toBe(1);

    const uploadedUrl: string = uploadJson.files[0].fileUrl;
    expect(uploadedUrl.startsWith("/uploads/portal-quarantine/")).toBe(true);
    uploadedQuarantinePaths.add(uploadedUrl);

    // Verify file physically quarantined on disk + strict /uploads/* security headers (X-Frame-Options: DENY + CSP sandbox + nosniff)
    const diskPath = path.join(process.cwd(), "public", uploadedUrl.replace(/^\/+/, ""));
    expect(fs.existsSync(diskPath)).toBe(true);
    expect(fs.readFileSync(diskPath).equals(VALID_PNG_BUFFER)).toBe(true);

    const staticFileRes = await request.get(`${BASE_URL}${uploadedUrl}`);
    expect(staticFileRes.headers()["x-frame-options"]).toBe("DENY");
    expect(staticFileRes.headers()["x-content-type-options"]).toBe("nosniff");
    expect(staticFileRes.headers()["content-security-policy"]).toContain("sandbox");

    // 2. Spoofed .exe and .html disguised as .png -> blocked with 400/415 INVALID_FILE_SIGNATURE
    const tokenRes = await request.post(`${BASE_URL}/api/upload/public-token`, {
      headers: { Origin: BASE_URL },
    });
    expect(tokenRes.status()).toBe(200);
    const { token: scopedToken } = await tokenRes.json();
    expect(typeof scopedToken).toBe("string");

    const spoofedExeRes = await request.post(`${BASE_URL}/api/upload/public`, {
      headers: { "X-Public-Upload-Token": scopedToken },
      multipart: {
        files: {
          name: "malware-disguised.png",
          mimeType: "image/png",
          buffer: Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00]),
        },
      },
    });
    expect([400, 415]).toContain(spoofedExeRes.status());
    expect((await spoofedExeRes.json()).code).toBe("INVALID_FILE_SIGNATURE");

    const spoofedHtmlRes = await request.post(`${BASE_URL}/api/upload/public`, {
      headers: { "X-Public-Upload-Token": scopedToken },
      multipart: {
        files: {
          name: "xss-disguised.png",
          mimeType: "image/png",
          buffer: Buffer.from("<!DOCTYPE html><html><body><script>alert(1)</script></body></html>", "utf8"),
        },
      },
    });
    expect([400, 415]).toContain(spoofedHtmlRes.status());
    expect((await spoofedHtmlRes.json()).code).toBe("INVALID_FILE_SIGNATURE");

    // Without X-Public-Upload-Token -> 401
    const noTokenUploadRes = await request.post(`${BASE_URL}/api/upload/public`, {
      multipart: {
        files: {
          name: "valid.png",
          mimeType: "image/png",
          buffer: VALID_PNG_BUFFER,
        },
      },
    });
    expect(noTokenUploadRes.status()).toBe(401);

    // 3. Submit [TEST] Wave0 Gate G0 Ticket on /portal (< 30s total)
    await page.getByPlaceholder("Nguyễn Văn A...").fill("[TEST] Khách Hàng Gate G0");
    await page.getByPlaceholder("nguyenvana@company.com...").fill(CUSTOMER_EMAIL);
    await page
      .getByPlaceholder(/Ví dụ: Không thể xuất báo cáo/)
      .fill("[TEST] Wave0 Gate G0 Ticket");

    const editor = page.locator('[contenteditable="true"]').first();
    await editor.click();
    await page.keyboard.type("[TEST] Mô tả sự cố kiểm thử tự động Gate G0 trên cổng khách hàng");

    const ticketSubmitPromise = page.waitForResponse(
      (r) => r.url().includes("/api/tickets/public") && r.request().method() === "POST"
    );
    await page.getByRole("button", { name: /Gửi Báo Lỗi Ngay/i }).click();

    const ticketSubmitRes = await ticketSubmitPromise;
    expect([200, 201]).toContain(ticketSubmitRes.status());
    const ticketSubmitJson = await ticketSubmitRes.json();
    const createdTicket = ticketSubmitJson.ticket;
    expect(createdTicket?.trackingCode).toMatch(/^TK-\d{8}-[A-Z0-9]{4,10}$/);

    const elapsedMs = Date.now() - startTime;
    expect(elapsedMs).toBeLessThan(30_000);
    expect(consoleErrors).toEqual([]);

    const ticketId: string = createdTicket.id;
    const trackingCode: string = createdTicket.trackingCode;

    // 4. Inject internalNotes & internal staff comments, verify VIEWER 403 & BR-16 0% leak
    const viewerPatchRes = await request.patch(`${BASE_URL}/api/tickets/${ticketId}`, {
      headers: { Authorization: `Bearer ${viewerToken}` },
      data: { status: "CLOSED" },
    });
    expect(viewerPatchRes.status()).toBe(403);
    expect((await viewerPatchRes.json()).code).toBe("FORBIDDEN_VIEWER");

    const adminPatchRes = await request.patch(`${BASE_URL}/api/tickets/${ticketId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        status: "IN_PROGRESS",
        internalNotes: "[TEST_SECRET_INTERNAL_NOTES_DO_NOT_LEAK]",
      },
    });
    expect(adminPatchRes.status()).toBe(200);

    await pool.query(
      `INSERT INTO "TicketComment" (id, "ticketId", "authorName", "authorEmail", "isStaff", "isInternalOnly", message)
       VALUES
         ($1, $2, 'Kỹ sư Nội bộ', 'internal_engineer@kztek.net', true, true, '[TEST_INTERNAL_ONLY_COMMENT_SECRET]'),
         ($3, $2, 'Kỹ sư Hỗ trợ KZTEK', 'staff_private_email@kztek.net', true, false, '[TEST] Đã tiếp nhận xử lý phiếu hỗ trợ')`,
      [cuidLike("cqatc1"), ticketId, cuidLike("cqatc2")]
    );

    const trackRes = await request.get(`${BASE_URL}/api/tickets/track/${trackingCode}`);
    expect(trackRes.status()).toBe(200);
    const rawTrackText = await trackRes.text();
    expect(rawTrackText).not.toContain("internalNotes");
    expect(rawTrackText).not.toContain("[TEST_SECRET_INTERNAL_NOTES_DO_NOT_LEAK]");
    expect(rawTrackText).not.toContain("[TEST_INTERNAL_ONLY_COMMENT_SECRET]");
    expect(rawTrackText).not.toContain("internal_engineer@kztek.net");
    expect(rawTrackText).not.toContain("staff_private_email@kztek.net");

    const trackJson = JSON.parse(rawTrackText);
    expect(trackJson.ticket.trackingCode).toBe(trackingCode);
    expect(trackJson.ticket.comments.length).toBe(1);
    expect(trackJson.ticket.comments[0].authorEmail).toBeNull();

    // Anonymous CUID enumeration on /api/tickets/[cuid] -> blocked 401
    const anonTicketByIdRes = await request.get(`${BASE_URL}/api/tickets/${ticketId}`);
    expect(anonTicketByIdRes.status()).toBe(401);
  });

  test("TC-G0-03: Mobile Ergonomics Suite on 390x844 & 360x800 (/my-work & /board >= 44px, Zero Horizontal Overflow)", async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    // Real UI login on mobile viewport
    await page.locator("#email").fill(ADMIN_EMAIL);
    await page.locator("#password").fill(TEST_PASSWORD);
    await page.locator('form button[type="submit"]').click();
    await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 20_000 });

    await context.addCookies([
      {
        name: "flowboard_active_project",
        value: testProjectId,
        domain: "127.0.0.1",
        path: "/",
      },
    ]);

    const mobileViewports = [
      { width: 390, height: 844 },
      { width: 360, height: 800 },
    ];

    for (const vp of mobileViewports) {
      await page.setViewportSize(vp);

      // 1. /my-work ergonomics & overflow check
      await page.goto("/my-work", { waitUntil: "networkidle" });
      const hamburgerMyWork = page.locator('button[aria-label="Mở menu điều hướng"]');
      await expect(hamburgerMyWork).toBeVisible();

      const hamRect1 = await hamburgerMyWork.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { width: r.width, height: r.height };
      });
      expect(hamRect1.height, `/my-work hamburger height @ ${vp.width}px`).toBeGreaterThanOrEqual(44);
      expect(hamRect1.width, `/my-work hamburger width @ ${vp.width}px`).toBeGreaterThanOrEqual(44);

      const myWorkProjectSelect = page.locator("main select").first();
      await expect(myWorkProjectSelect).toBeVisible();
      const selectHeight = await myWorkProjectSelect.evaluate((el) => el.getBoundingClientRect().height);
      expect(selectHeight, `/my-work filter select height @ ${vp.width}px`).toBeGreaterThanOrEqual(44);

      const myWorkOverflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(
        myWorkOverflow.scrollWidth,
        `/my-work must not overflow horizontally @ ${vp.width}px`
      ).toBeLessThanOrEqual(myWorkOverflow.innerWidth);

      // 2. /board ergonomics & overflow check
      await page.goto(`/board?projectId=${testProjectId}`, { waitUntil: "networkidle" });
      const hamburgerBoard = page.locator('button[aria-label="Mở menu điều hướng"]');
      await expect(hamburgerBoard).toBeVisible();
      const hamRect2 = await hamburgerBoard.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { width: r.width, height: r.height };
      });
      expect(hamRect2.height, `/board hamburger height @ ${vp.width}px`).toBeGreaterThanOrEqual(44);
      expect(hamRect2.width, `/board hamburger width @ ${vp.width}px`).toBeGreaterThanOrEqual(44);

      const filterBtn = page.locator('button[aria-label="Bộ lọc và sắp xếp"]');
      await expect(filterBtn).toBeVisible();
      const filterRect = await filterBtn.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { width: r.width, height: r.height };
      });
      expect(filterRect.height, `/board filter button height @ ${vp.width}px`).toBeGreaterThanOrEqual(44);
      expect(filterRect.width, `/board filter button width @ ${vp.width}px`).toBeGreaterThanOrEqual(44);

      // Mobile column chip >= 44px height
      const mobileColChip = page
        .locator("button")
        .filter({ hasText: /Cần làm|Đang làm/ })
        .first();
      await expect(mobileColChip).toBeVisible();
      const chipHeight = await mobileColChip.evaluate((el) => el.getBoundingClientRect().height);
      expect(chipHeight, `/board column chip height @ ${vp.width}px`).toBeGreaterThanOrEqual(44);

      const boardOverflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(
        boardOverflow.scrollWidth,
        `/board must not overflow horizontally @ ${vp.width}px`
      ).toBeLessThanOrEqual(boardOverflow.innerWidth);
    }
  });

  test("TC-G0-04: Light/Dark Theme Sync (.dark + data-theme), Rule R14.3 Auto-Size Table & /desktop Mandatory cancelReason", async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await context.addCookies([
      {
        name: "flowboard_session",
        value: adminToken,
        domain: "127.0.0.1",
        path: "/",
      },
      {
        name: "flowboard_active_project",
        value: testProjectId,
        domain: "127.0.0.1",
        path: "/",
      },
    ]);

    // 1. /projects/[id]/users DataTable Auto-Size * (Rule R14.3) & Theme Toggle Sync
    await page.goto(`/projects/${testProjectId}/users`, { waitUntil: "networkidle" });
    const dataTable = page.locator(".p-datatable-table").first();
    await expect(dataTable).toBeVisible();

    const tableMetrics = await page.evaluate(() => {
      const table = document.querySelector(".p-datatable-table") as HTMLElement | null;
      const wrapper = table?.parentElement as HTMLElement | null;
      return {
        tableLayout: table ? window.getComputedStyle(table).tableLayout : "",
        tableWidth: table ? Math.round(table.getBoundingClientRect().width) : 0,
        wrapperWidth: wrapper ? Math.round(wrapper.getBoundingClientRect().width) : 0,
        docScrollWidth: document.documentElement.scrollWidth,
        winInnerWidth: window.innerWidth,
      };
    });
    expect(tableMetrics.tableLayout).toBe("fixed");
    expect(tableMetrics.tableWidth).toBeLessThanOrEqual(tableMetrics.wrapperWidth + 1);
    expect(tableMetrics.docScrollWidth).toBeLessThanOrEqual(tableMetrics.winInnerWidth);

    const appShellThemeBtn = page.locator('button[title*="Chuyển sang chế độ"]').first();
    await expect(appShellThemeBtn).toBeVisible();

    const readRootThemeState = () =>
      page.evaluate(() => ({
        dataTheme: document.documentElement.getAttribute("data-theme"),
        hasDarkClass: document.documentElement.classList.contains("dark"),
        dangerToken: getComputedStyle(document.documentElement).getPropertyValue("--danger").trim().toUpperCase(),
      }));

    const stateBefore = await readRootThemeState();
    expect(stateBefore.dataTheme === "dark").toBe(stateBefore.hasDarkClass);

    await appShellThemeBtn.click();
    const stateAfterFirstToggle = await readRootThemeState();
    expect(stateAfterFirstToggle.dataTheme).not.toBe(stateBefore.dataTheme);
    expect(stateAfterFirstToggle.dataTheme === "dark").toBe(stateAfterFirstToggle.hasDarkClass);

    await appShellThemeBtn.click();
    const stateAfterSecondToggle = await readRootThemeState();
    expect(stateAfterSecondToggle.dataTheme).toBe(stateBefore.dataTheme);
    expect(stateAfterSecondToggle.dataTheme === "dark").toBe(stateAfterSecondToggle.hasDarkClass);

    // 2. /desktop Workstation Light/Dark & Mandatory cancelReason (3-1000 chars)
    await page.goto("/desktop", { waitUntil: "networkidle" });
    await expect(page.getByText("Desktop Workstation")).toBeVisible();

    // Switch project dropdown if needed or locate [TEST] Wave0 Gate G0 Task
    const taskCard = page.getByText("[TEST] Wave0 Gate G0 Task").first();
    if (!(await taskCard.isVisible().catch(() => false))) {
      const headerProjectDropdown = page.locator("header .p-dropdown").first();
      await headerProjectDropdown.click();
      await page.locator(".p-dropdown-item").filter({ hasText: "TSTG0" }).first().click();
    }
    await expect(taskCard).toBeVisible();
    await taskCard.click();

    // Toggle theme on /desktop to verify both Light & Dark work cleanly
    const desktopThemeBtn = page.locator('button[title*="Chuyển sang Chế độ"]').first();
    await desktopThemeBtn.click();
    const desktopTheme1 = await readRootThemeState();
    expect(desktopTheme1.dataTheme === "dark").toBe(desktopTheme1.hasDarkClass);

    await desktopThemeBtn.click();
    const desktopTheme2 = await readRootThemeState();
    expect(desktopTheme2.dataTheme === "dark").toBe(desktopTheme2.hasDarkClass);

    // Trigger status -> CANCELLED ("Đã hủy") on Inspector Dropdown
    const inspectorStatusDropdown = page
      .locator("main")
      .locator(".p-dropdown")
      .last();
    await inspectorStatusDropdown.click();
    await page.locator(".p-dropdown-item").filter({ hasText: "Đã hủy" }).first().click();

    // Mandatory Cancel Reason Dialog opens
    await expect(page.getByText("Xác Nhận Hủy Công Việc")).toBeVisible();
    const reasonTextarea = page.locator("#desktopCancelReason");
    await expect(reasonTextarea).toBeVisible();

    // Invalid (< 3 chars) blocked client-side
    await reasonTextarea.fill("ab");
    await page.getByRole("button", { name: /Xác nhận hủy/i }).click();
    await expect(page.getByText(/tối thiểu 3 ký tự/i)).toBeVisible();

    // Valid (3-1000 chars) persists CANCELLED + cancelReason
    const patchCancelPromise = page.waitForResponse(
      (r) => r.url().includes(`/tasks/${testTaskId}`) && r.request().method() === "PATCH"
    );
    await reasonTextarea.fill("[TEST] Khách hàng thống nhất dời hạng mục sang Sprint kế tiếp");
    await page.getByRole("button", { name: /Xác nhận hủy/i }).click();

    const patchCancelRes = await patchCancelPromise;
    expect(patchCancelRes.status()).toBe(200);
    const patchCancelJson = await patchCancelRes.json();
    expect(patchCancelJson.task.status).toBe("CANCELLED");
    expect(patchCancelJson.task.cancelReason).toContain("[TEST] Khách hàng thống nhất");
  });

  test("TC-G0-05: Live Mobile REST Endpoints (Bearer JWT GET Task Detail, PATCH Notification & Full Task CRUD)", async ({
    request,
  }) => {
    const authHeaders = { Authorization: `Bearer ${adminToken}` };

    // 1. GET /api/projects/[projectId]/tasks/[taskId] -> 200 OK { task } (no longer 405)
    const getTaskRes = await request.get(
      `${BASE_URL}/api/projects/${testProjectId}/tasks/${testTaskId}`,
      { headers: authHeaders }
    );
    expect(getTaskRes.status()).toBe(200);
    const getTaskJson = await getTaskRes.json();
    expect(getTaskJson.task.id).toBe(testTaskId);
    expect(getTaskJson.task.title).toBe("[TEST] Wave0 Gate G0 Task");
    expect(Array.isArray(getTaskJson.task.comments)).toBe(true);

    // 2. PATCH /api/notifications/[id] -> 200 OK { ok: true, unreadCount } (no longer 404)
    const patchNotifRes = await request.patch(
      `${BASE_URL}/api/notifications/${testNotificationId}`,
      {
        headers: authHeaders,
        data: { read: true },
      }
    );
    expect(patchNotifRes.status()).toBe(200);
    const patchNotifJson = await patchNotifRes.json();
    expect(patchNotifJson.ok).toBe(true);
    expect(typeof patchNotifJson.unreadCount).toBe("number");

    const dbNotifCheck = await pool.query<{ read: boolean }>(
      `SELECT read FROM "Notification" WHERE id = $1`,
      [testNotificationId]
    );
    expect(dbNotifCheck.rows[0]?.read).toBe(true);

    // 3. Full Task CRUD coverage (CREATE -> READ -> UPDATE -> DELETE -> READ 404)
    const createRes = await request.post(`${BASE_URL}/api/projects/${testProjectId}/tasks`, {
      headers: authHeaders,
      data: {
        title: "[TEST] Wave0 Mobile CRUD Verification Task",
        description: "[TEST] Kiểm thử đầy đủ vòng đời CRUD qua Bearer JWT",
        priority: "MEDIUM",
        status: "TODO",
      },
    });
    expect([200, 201]).toContain(createRes.status());
    const createdCrudTask = (await createRes.json()).task;
    expect(createdCrudTask?.id).toBeTruthy();

    const updateRes = await request.patch(
      `${BASE_URL}/api/projects/${testProjectId}/tasks/${createdCrudTask.id}`,
      {
        headers: authHeaders,
        data: { status: "IN_PROGRESS" },
      }
    );
    expect(updateRes.status()).toBe(200);
    expect((await updateRes.json()).task.status).toBe("IN_PROGRESS");

    const deleteRes = await request.delete(
      `${BASE_URL}/api/projects/${testProjectId}/tasks/${createdCrudTask.id}`,
      { headers: authHeaders }
    );
    expect(deleteRes.status()).toBe(200);

    const readAfterDeleteRes = await request.get(
      `${BASE_URL}/api/projects/${testProjectId}/tasks/${createdCrudTask.id}`,
      { headers: authHeaders }
    );
    expect(readAfterDeleteRes.status()).toBe(404);
  });
});
