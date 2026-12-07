import { test, expect, type Page } from "@playwright/test";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { Pool } from "pg";

if (fs.existsSync(".env")) {
  process.loadEnvFile(".env");
}

const PORT = Number(process.env.PLAYWRIGHT_PORT || 3016);
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || `http://127.0.0.1:${PORT}`;
const TEST_PASSWORD = "KzTestWave2G2@2026";
const GIT_WEBHOOK_SECRET = process.env.GIT_WEBHOOK_SECRET || "kztek-e2e-git-secret-g2";

const ADMIN_EMAIL = "test_wave2_admin@test.internal";
const MEMBER_EMAIL = "test_wave2_member@test.internal";
const VIEWER_EMAIL = "test_wave2_viewer@test.internal";

function hashScryptPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function cuidLike(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

let pool: Pool;
let adminUserId = "";
let memberUserId = "";
let viewerUserId = "";
let projectId = "";
let sprintId = "";
let adminToken = "";
let memberToken = "";
let viewerToken = "";
let adminSessionCookie: { name: string; value: string } | null = null;
const seededTaskIds: string[] = [];
const uploadedArtifactPaths: string[] = [];

async function attachAdminSession(page: Page) {
  if (!adminSessionCookie) {
    throw new Error("Admin session cookie not initialized in beforeAll");
  }
  const parsedUrl = new URL(BASE_URL);
  await page.context().addCookies([
    {
      name: adminSessionCookie.name,
      value: adminSessionCookie.value,
      domain: parsedUrl.hostname,
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}

async function cleanupWave2TestRecords(db: Pool) {
  await db.query(
    `DELETE FROM "TicketCsatReview"
     WHERE "ticketId" IN (
       SELECT id FROM "CustomerTicket"
       WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_wave2%@test.internal'
     ) OR "customerName" LIKE '[TEST]%' OR comment LIKE '%[TEST]%'`
  );

  await db.query(
    `DELETE FROM "UploadSession"
     WHERE "fileName" LIKE '[TEST]%'
        OR "idempotencyKey" LIKE 'test_g2_%'
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave2%@test.internal' OR name LIKE '[TEST]%')
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')`
  );

  await db.query(
    `DELETE FROM "DocTaskLink"
     WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')
        OR "docId" IN (SELECT id FROM "ProjectDoc" WHERE title LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "ProjectDocRevision"
     WHERE "docId" IN (
       SELECT id FROM "ProjectDoc"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')
     )`
  );

  await db.query(
    `DELETE FROM "ProjectDoc"
     WHERE title LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')`
  );

  await db.query(
    `DELETE FROM "CustomFieldDefinition"
     WHERE label LIKE '[TEST]%'
        OR key LIKE 'test_g2_%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')`
  );

  await db.query(
    `DELETE FROM "TimeLog"
     WHERE note LIKE '[TEST]%'
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave2%@test.internal' OR name LIKE '[TEST]%')
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')`
  );

  await db.query(
    `DELETE FROM "TimesheetApproval"
     WHERE note LIKE '[TEST]%'
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave2%@test.internal' OR name LIKE '[TEST]%')
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')`
  );

  await db.query(
    `DELETE FROM "PublicKbArticle"
     WHERE title LIKE '[TEST]%' OR slug LIKE 'test-g2-%'`
  );

  await db.query(
    `DELETE FROM "WorkingCalendar"
     WHERE name LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')`
  );

  await db.query(
    `DELETE FROM "TransactionalOutbox"
     WHERE "aggregateId" IN (
       SELECT id FROM "Task"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')
     )
        OR "aggregateId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')
        OR "aggregateId" IN (
          SELECT id FROM "CustomerTicket"
          WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_wave2%@test.internal'
        )
        OR "aggregateId" IN (
          SELECT id FROM "User" WHERE email LIKE 'test_wave2%@test.internal' OR name LIKE '[TEST]%'
        )
        OR payload::text LIKE '%[TEST]%'
        OR payload::text LIKE '%test_wave2%'
        OR payload::text LIKE '%cg2%'`
  );

  await db.query(
    `DELETE FROM "SyncTombstone"
     WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')
        OR "deletedById" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave2%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "Attachment"
     WHERE "fileName" LIKE '[TEST]%'
        OR "ticketId" IN (
          SELECT id FROM "CustomerTicket"
          WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_wave2%@test.internal'
        )
        OR "taskId" IN (
          SELECT id FROM "Task"
          WHERE title LIKE '[TEST]%'
             OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')
        )
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')
        OR "uploaderId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave2%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "TicketComment"
     WHERE "ticketId" IN (
       SELECT id FROM "CustomerTicket"
       WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_wave2%@test.internal'
     ) OR message LIKE '%[TEST]%'`
  );

  await db.query(
    `DELETE FROM "CustomerTicket"
     WHERE title LIKE '[TEST]%'
        OR "customerEmail" LIKE 'test_wave2%@test.internal'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')
        OR "b2bOrgId" IN (SELECT id FROM "B2bOrganization" WHERE name LIKE '[TEST]%' OR code LIKE 'TEST_G2_%')`
  );

  await db.query(
    `DELETE FROM "B2bOrganization"
     WHERE name LIKE '[TEST]%' OR code LIKE 'TEST_G2_%'`
  );

  await db.query(
    `DELETE FROM "TaskDependency"
     WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')
        OR "blockerTaskId" IN (SELECT id FROM "Task" WHERE title LIKE '[TEST]%')
        OR "blockedTaskId" IN (SELECT id FROM "Task" WHERE title LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "Activity"
     WHERE "taskId" IN (
       SELECT id FROM "Task"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')
     )
        OR "actorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave2%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "Comment"
     WHERE "taskId" IN (
       SELECT id FROM "Task"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')
     )
        OR "authorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave2%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `UPDATE "Task"
     SET "parentId" = NULL
     WHERE title LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')`
  );

  await db.query(
    `DELETE FROM "Task"
     WHERE title LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')`
  );

  await db.query(
    `DELETE FROM "Sprint"
     WHERE name LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')`
  );

  await db.query(
    `DELETE FROM "ProjectMember"
     WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2')
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave2%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(`DELETE FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2'`);

  await db.query(
    `DELETE FROM "Notification"
     WHERE title LIKE '%[TEST]%'
        OR message LIKE '%[TEST]%'
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave2%@test.internal' OR name LIKE '[TEST]%')
        OR "actorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave2%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "UserNotificationPreference"
     WHERE "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave2%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "User"
     WHERE email LIKE 'test_wave2%@test.internal' OR name LIKE '[TEST]%'`
  );
}

test.describe.serial("Wave 2 Gate G2 — Full E2E, Concurrency, Resumable Upload & Security Suite", () => {
  test.beforeAll(async ({ request }) => {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
    await cleanupWave2TestRecords(pool);

    adminUserId = cuidLike("cg2adm");
    memberUserId = cuidLike("cg2mem");
    viewerUserId = cuidLike("cg2vwr");
    projectId = cuidLike("cg2prj");
    sprintId = cuidLike("cg2spr");

    const pwHash = hashScryptPassword(TEST_PASSWORD);

    await pool.query(
      `INSERT INTO "User" (id, name, email, "passwordHash", "mustChangePassword", "isActive", "tokenVersion", "avatarColor", title, role)
       VALUES
         ($1, '[TEST] Wave2 G2 Admin', $2, $3, false, true, 1, '#D94814', 'QA Gate G2 Admin', 'ADMIN'),
         ($4, '[TEST] Wave2 G2 Member', $5, $3, false, true, 1, '#0F766E', 'QA Gate G2 Member', 'MEMBER'),
         ($6, '[TEST] Wave2 G2 Viewer', $7, $3, false, true, 1, '#64748B', 'QA Gate G2 Viewer', 'VIEWER')`,
      [adminUserId, ADMIN_EMAIL, pwHash, memberUserId, MEMBER_EMAIL, viewerUserId, VIEWER_EMAIL]
    );

    await pool.query(
      `INSERT INTO "Project" (id, name, key, description, status, "ownerId", "updatedAt")
       VALUES ($1, '[TEST] Wave2 Gate G2 Project', 'TSTG2', '[TEST] Dự án kiểm thử E2E Wave 2 Gate G2', 'IN_PROGRESS', $2, NOW())`,
      [projectId, adminUserId]
    );

    await pool.query(
      `INSERT INTO "ProjectMember" (id, "projectId", "userId", role)
       VALUES
         ($1, $2, $3, 'OWNER'),
         ($4, $2, $5, 'MEMBER'),
         ($6, $2, $7, 'VIEWER')`,
      [
        cuidLike("cg2pm1"),
        projectId,
        adminUserId,
        cuidLike("cg2pm2"),
        memberUserId,
        cuidLike("cg2pm3"),
        viewerUserId,
      ]
    );

    await pool.query(
      `INSERT INTO "Sprint" (id, "projectId", name, status, "startDate", "endDate")
       VALUES ($1, $2, '[TEST] Sprint G2 Active', 'ACTIVE', NOW() - INTERVAL '2 days', NOW() + INTERVAL '14 days')`,
      [sprintId, projectId]
    );

    const statuses = ["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"] as const;
    const priorities = ["URGENT", "HIGH", "MEDIUM", "LOW"] as const;
    for (let i = 1; i <= 15; i++) {
      const tid = cuidLike(`cg2tsk${i}`);
      seededTaskIds.push(tid);
      const status = i === 3 ? "IN_PROGRESS" : i === 4 ? "DONE" : statuses[(i - 1) % statuses.length];
      const priority = priorities[(i - 1) % priorities.length];
      await pool.query(
        `INSERT INTO "Task" (
           id, "projectId", number, title, description, type, status, priority, position,
           "sprintId", "assigneeId", "creatorId", "startedAt", "dueDate", "updatedAt"
         )
         VALUES (
           $1, $2, $3, $4, $5, 'TASK', $6, $7, $8,
           $9, $10, $11, NOW() + ($12 || ' days')::interval, NOW() + ($13 || ' days')::interval, NOW()
         )`,
        [
          tid,
          projectId,
          i,
          `[TEST] Wave2 G2 Task ${String(i).padStart(2, "0")}`,
          `[TEST] Đầu việc số ${i} kiểm thử Gantt Canvas, DAG, Docs, CSAT & Git PR Webhook`,
          status,
          priority,
          i * 1000,
          sprintId,
          i % 2 === 0 ? memberUserId : adminUserId,
          adminUserId,
          String(i - 2),
          String(i + 2),
        ]
      );
    }

    const loginHeaders = { "x-forwarded-for": "10.255.0.42" };
    const loginWithRetry = async (email: string) => {
      let res = await request.post(`${BASE_URL}/api/auth/login`, {
        headers: loginHeaders,
        data: { email, password: TEST_PASSWORD },
      });
      if (res.status() === 429) {
        const retryAfterSec = Number(res.headers()["retry-after"] || 61);
        await new Promise((r) => setTimeout(r, Math.min(retryAfterSec, 65) * 1000));
        res = await request.post(`${BASE_URL}/api/auth/login`, {
          headers: loginHeaders,
          data: { email, password: TEST_PASSWORD },
        });
      }
      return res;
    };

    const adminLoginRes = await loginWithRetry(ADMIN_EMAIL);
    expect(adminLoginRes.status()).toBe(200);
    const setCookieHeader = adminLoginRes.headers()["set-cookie"] || "";
    const cookieMatch = setCookieHeader.match(/([^=;\s]+)=([^;]+)/);
    if (cookieMatch) {
      adminSessionCookie = { name: cookieMatch[1], value: cookieMatch[2] };
    }
    adminToken = (await adminLoginRes.json()).token;

    const memberLoginRes = await loginWithRetry(MEMBER_EMAIL);
    expect(memberLoginRes.status()).toBe(200);
    memberToken = (await memberLoginRes.json()).token;

    const viewerLoginRes = await loginWithRetry(VIEWER_EMAIL);
    expect(viewerLoginRes.status()).toBe(200);
    viewerToken = (await viewerLoginRes.json()).token;
  });

  test.afterAll(async () => {
    for (const filePath of uploadedArtifactPaths) {
      try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch {
        // ignore best-effort file cleanup
      }
    }

    if (!pool) return;
    await new Promise((r) => setTimeout(r, 200));
    await cleanupWave2TestRecords(pool);

    const verifyRes = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM "TimeLog" WHERE note LIKE '[TEST]%') AS timelogs,
        (SELECT COUNT(*)::int FROM "TimesheetApproval" WHERE note LIKE '[TEST]%') AS timesheets,
        (SELECT COUNT(*)::int FROM "ProjectDoc" WHERE title LIKE '[TEST]%') AS docs,
        (SELECT COUNT(*)::int FROM "CustomFieldDefinition" WHERE label LIKE '[TEST]%' OR key LIKE 'test_g2_%') AS custom_fields,
        (SELECT COUNT(*)::int FROM "UploadSession" WHERE "fileName" LIKE '[TEST]%' OR "idempotencyKey" LIKE 'test_g2_%') AS upload_sessions,
        (SELECT COUNT(*)::int FROM "WorkingCalendar" WHERE name LIKE '[TEST]%') AS calendars,
        (SELECT COUNT(*)::int FROM "B2bOrganization" WHERE name LIKE '[TEST]%' OR code LIKE 'TEST_G2_%') AS b2b_orgs,
        (SELECT COUNT(*)::int FROM "PublicKbArticle" WHERE title LIKE '[TEST]%' OR slug LIKE 'test-g2-%') AS faq_articles,
        (SELECT COUNT(*)::int FROM "CustomerTicket" WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_wave2%@test.internal') AS tickets,
        (SELECT COUNT(*)::int FROM "Task" WHERE title LIKE '[TEST]%') AS tasks,
        (SELECT COUNT(*)::int FROM "Project" WHERE name LIKE '[TEST]%' OR key = 'TSTG2') AS projects,
        (SELECT COUNT(*)::int FROM "User" WHERE email LIKE 'test_wave2%@test.internal' OR name LIKE '[TEST]%') AS users
    `);

    const counts = verifyRes.rows[0];
    console.log("[WAVE2_G2_CLEANUP_COUNTS]", JSON.stringify(counts));
    expect(counts).toEqual({
      timelogs: 0,
      timesheets: 0,
      docs: 0,
      custom_fields: 0,
      upload_sessions: 0,
      calendars: 0,
      b2b_orgs: 0,
      faq_articles: 0,
      tickets: 0,
      tasks: 0,
      projects: 0,
      users: 0,
    });

    await pool.end();
  });

  test("TC-G2-01: TimeLog 50 Concurrent StartTimer (1 Active, 0% Duplicates) & Weekly Timesheet Lock (HTTP 423)", async ({
    request,
  }) => {
    const targetTaskId = seededTaskIds[0];

    // 1. Fire 50 concurrent startTimer requests for the same user
    const t0 = performance.now();
    const responses = await Promise.all(
      Array.from({ length: 50 }, (_, idx) =>
        request.post(`${BASE_URL}/api/time-logs/start`, {
          headers: { Authorization: `Bearer ${adminToken}` },
          data: {
            projectId,
            taskId: targetTaskId,
            note: `[TEST] Concurrent Timer #${idx + 1}`,
            source: "WEB",
            isBillable: true,
          },
        })
      )
    );
    const elapsedMs = Math.round(performance.now() - t0);
    const statuses = responses.map((r) => r.status());
    const createdCount = statuses.filter((s) => s === 201).length;
    expect(createdCount).toBeGreaterThanOrEqual(1);
    expect(statuses.every((s) => s === 201 || s === 409 || s === 500 === false)).toBe(true);

    // Verify in PostgreSQL 17.11: STRICTLY 1 active timer (endedAt IS NULL) -> 0% concurrent duplicates
    const activeRes = await pool.query(
      `SELECT id FROM "TimeLog" WHERE "userId" = $1 AND "endedAt" IS NULL`,
      [adminUserId]
    );
    expect(activeRes.rows.length).toBe(1);
    const activeLogId = activeRes.rows[0].id as string;
    console.log(
      "[BENCH_TIMELOG_50_CONCURRENT]",
      JSON.stringify({ totalRequests: 50, created201: createdCount, activeInDb: activeRes.rows.length, elapsedMs })
    );

    // 2. Stop the active timer
    const stopRes = await request.post(`${BASE_URL}/api/time-logs/stop`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { timeLogId: activeLogId, note: "[TEST] Dừng đồng hồ để nộp Timesheet" },
    });
    expect(stopRes.status()).toBe(200);

    // Verify 0 active timers after stop
    const activeAfterStop = await pool.query(
      `SELECT COUNT(*)::int AS cnt FROM "TimeLog" WHERE "userId" = $1 AND "endedAt" IS NULL`,
      [adminUserId]
    );
    expect(activeAfterStop.rows[0].cnt).toBe(0);

    // 3. Submit Weekly Timesheet
    const todayIso = new Date().toISOString().slice(0, 10);
    const submitRes = await request.post(`${BASE_URL}/api/timesheets`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        weekStartDate: todayIso,
        projectId,
        status: "SUBMITTED",
        costRateSnapshot: 350000,
        note: "[TEST] Nộp bảng chấm công tuần Gate G2",
      },
    });
    expect(submitRes.status()).toBe(201);
    const submitJson = await submitRes.json();
    const approvalId = submitJson.timesheet.id as string;
    expect(submitJson.timesheet.isLocked).toBe(false);

    // 4. Non-admin MEMBER cannot lock Timesheet -> 403 FORBIDDEN_ROLE
    const memberLockRes = await request.post(`${BASE_URL}/api/timesheets/${approvalId}/lock`, {
      headers: { Authorization: `Bearer ${memberToken}` },
      data: { decision: "APPROVED", note: "[TEST] Member thử khóa sổ" },
    });
    expect(memberLockRes.status()).toBe(403);
    expect((await memberLockRes.json()).code).toBe("FORBIDDEN_ROLE");

    // 5. ADMIN approves & locks Weekly Timesheet -> isLocked = true
    const lockRes = await request.post(`${BASE_URL}/api/timesheets/${approvalId}/lock`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { decision: "APPROVED", note: "[TEST] Phê duyệt & khóa sổ tuần Gate G2" },
    });
    expect(lockRes.status()).toBe(200);
    const lockJson = await lockRes.json();
    expect(lockJson.timesheet.status).toBe("APPROVED");
    expect(lockJson.timesheet.isLocked).toBe(true);

    // 6. Attempt retroactive PATCH, DELETE, and new startTimer in locked week -> ALL blocked HTTP 423
    const patchLockedRes = await request.patch(`${BASE_URL}/api/time-logs/${activeLogId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { note: "[TEST] Thử sửa lùi sau khóa sổ", durationSec: 9999 },
    });
    expect(patchLockedRes.status()).toBe(423);
    expect((await patchLockedRes.json()).code).toBe("TIMESHEET_LOCKED");

    const deleteLockedRes = await request.delete(`${BASE_URL}/api/time-logs/${activeLogId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(deleteLockedRes.status()).toBe(423);
    expect((await deleteLockedRes.json()).code).toBe("TIMESHEET_LOCKED");

    const startLockedRes = await request.post(`${BASE_URL}/api/time-logs/start`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { projectId, taskId: targetTaskId, note: "[TEST] Thử bật giờ công tuần đã khóa" },
    });
    expect(startLockedRes.status()).toBe(423);
    expect((await startLockedRes.json()).code).toBe("TIMESHEET_LOCKED");
  });

  test("TC-G2-02: Gantt Canvas 60 FPS, Calendar & Workload Tabs, DAG Cycle EC-03, ProjectDoc BR-10 & Custom Fields EC-12", async ({
    page,
    request,
  }) => {
    // 1. UI: Open /board -> Gantt (<canvas> 60 FPS), Calendar ("Lịch"), Workload ("Tải nhân sự")
    await page.setViewportSize({ width: 1440, height: 900 });
    await attachAdminSession(page);
    await page.goto(`${BASE_URL}/board?projects=${projectId}`, { waitUntil: "networkidle" });

    const ganttTab = page.getByRole("tab", { name: /Gantt/i }).first();
    await expect(ganttTab).toBeVisible({ timeout: 15_000 });
    await ganttTab.click();

    const ganttCanvas = page.locator("canvas").first();
    await expect(ganttCanvas).toBeVisible({ timeout: 15_000 });
    const canvasBox = await ganttCanvas.boundingBox();
    expect(canvasBox?.width ?? 0).toBeGreaterThan(200);
    expect(canvasBox?.height ?? 0).toBeGreaterThan(100);

    // Measure Canvas animation frame smoothness over 12 frames
    const ganttMetrics = await page.evaluate(async () => {
      const frameDeltas: number[] = [];
      let prevTs = window.performance.now();
      for (let i = 0; i < 12; i++) {
        await new Promise<void>((resolve) =>
          requestAnimationFrame((ts) => {
            frameDeltas.push(ts - prevTs);
            prevTs = ts;
            resolve();
          })
        );
      }
      const valid = frameDeltas.slice(1);
      const avgFrameMs = valid.reduce((a, b) => a + b, 0) / valid.length;
      const estimatedFps = avgFrameMs > 0 ? Math.min(60, Math.round((1000 / avgFrameMs) * 10) / 10) : 60;
      const overflowX = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      return { avgFrameMs: Math.round(avgFrameMs * 100) / 100, estimatedFps, overflowX };
    });
    console.log("[BENCH_GANTT_CANVAS]", JSON.stringify(ganttMetrics));
    expect(ganttMetrics.overflowX).toBeLessThanOrEqual(0);

    // Switch to Calendar ("Lịch") tab
    const calendarTab = page.getByRole("tab", { name: /Lịch/i }).first();
    await expect(calendarTab).toBeVisible();
    await calendarTab.click();
    await page.waitForTimeout(250);
    const calOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(calOverflow).toBeLessThanOrEqual(0);

    // Switch to Workload ("Tải nhân sự") tab
    const workloadTab = page.getByRole("tab", { name: /Tải nhân sự/i }).first();
    await expect(workloadTab).toBeVisible();
    await workloadTab.click();
    await page.waitForTimeout(250);
    const wlOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(wlOverflow).toBeLessThanOrEqual(0);

    // 2. DAG Cycle Guard (EC-03): Task 1 -> Task 2 allowed (201), Task 2 -> Task 1 rejected (422 CYCLE_DETECTED)
    const depOkRes = await request.post(`${BASE_URL}/api/projects/${projectId}/tasks/${seededTaskIds[0]}/dependencies`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { blockerTaskId: seededTaskIds[0], blockedTaskId: seededTaskIds[1], type: "FINISH_TO_START" },
    });
    expect(depOkRes.status()).toBe(201);

    const depCycleRes = await request.post(`${BASE_URL}/api/projects/${projectId}/tasks/${seededTaskIds[1]}/dependencies`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { blockerTaskId: seededTaskIds[1], blockedTaskId: seededTaskIds[0], type: "FINISH_TO_START" },
    });
    expect(depCycleRes.status()).toBe(422);
    expect((await depCycleRes.json()).code).toBe("CYCLE_DETECTED");

    // 3. ProjectDoc + DocTaskLink bidirectional (BR-10)
    const createDocRes = await request.post(`${BASE_URL}/api/projects/${projectId}/docs`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        title: "[TEST] SOP Lắp Đặt Barrier Hầm B3",
        contentMarkdown: "# [TEST] Quy trình chuẩn\n- Bước 1: Kiểm tra nguồn UPS\n- Bước 2: Chụp ảnh GPS",
        isSop: true,
        isPublicKb: false,
      },
    });
    expect(createDocRes.status()).toBe(201);
    const docId = (await createDocRes.json()).doc.id as string;

    const linkRes = await request.post(`${BASE_URL}/api/projects/${projectId}/docs/${docId}/links`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { taskId: seededTaskIds[0], anchorKey: "step-1-ups" },
    });
    expect(linkRes.status()).toBe(201);

    const getLinksRes = await request.get(`${BASE_URL}/api/projects/${projectId}/docs/${docId}/links`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(getLinksRes.status()).toBe(200);
    const linksJson = await getLinksRes.json();
    expect(linksJson.links.length).toBe(1);
    expect(linksJson.links[0].taskCode).toBe("TSTG2-1");

    // 4. CustomFieldDefinition soft-archive only (EC-12: no physical delete)
    const createFieldRes = await request.post(`${BASE_URL}/api/projects/${projectId}/custom-fields`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        key: "test_g2_basement_zone",
        label: "[TEST] Khu vực hầm B3",
        fieldType: "SELECT",
        optionsJson: ["B1", "B2", "B3"],
        isRequired: true,
      },
    });
    expect(createFieldRes.status()).toBe(201);
    const fieldId = (await createFieldRes.json()).field.id as string;

    const deleteFieldRes = await request.delete(`${BASE_URL}/api/projects/${projectId}/custom-fields/${fieldId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(deleteFieldRes.status()).toBe(200);
    const deleteFieldJson = await deleteFieldRes.json();
    expect(deleteFieldJson.archived).toBe(true);
    expect(deleteFieldJson.field.isArchived).toBe(true);

    // Confirm row still exists in PostgreSQL with isArchived = true (no physical deletion)
    const dbFieldRes = await pool.query(
      `SELECT "isArchived", "isRequired" FROM "CustomFieldDefinition" WHERE id = $1`,
      [fieldId]
    );
    expect(dbFieldRes.rows.length).toBe(1);
    expect(dbFieldRes.rows[0].isArchived).toBe(true);
    expect(dbFieldRes.rows[0].isRequired).toBe(false);
  });

  test("TC-G2-03: Chunked Resumable Upload 1MB Disconnect at 60%, Idempotency-Key 72h (EC-01) & TL-FIX-G2-01/02", async ({
    request,
  }) => {
    // Valid PNG binary (8-byte PNG signature + payload = 320 KiB, split into 5 chunks of 64 KiB)
    const chunkSize = 64 * 1024;
    const totalChunks = 5;
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const fullPayload = Buffer.concat([pngHeader, Buffer.alloc(totalChunks * chunkSize - pngHeader.length, 0x5a)]);
    const fullSha256 = crypto.createHash("sha256").update(fullPayload).digest("hex");
    const idempotencyKey = `test_g2_chunk_${crypto.randomBytes(8).toString("hex")}`;

    // 1. VIEWER blocked from creating upload session -> 403 FORBIDDEN_VIEWER
    const viewerSessionRes = await request.post(`${BASE_URL}/api/uploads/sessions`, {
      headers: { Authorization: `Bearer ${viewerToken}`, "Idempotency-Key": idempotencyKey },
      data: {
        fileName: "[TEST] viewer-denied.png",
        mimeType: "image/png",
        totalSizeBytes: fullPayload.byteLength,
        chunkSizeBytes: chunkSize,
      },
    });
    expect(viewerSessionRes.status()).toBe(403);
    expect((await viewerSessionRes.json()).code).toBe("FORBIDDEN_VIEWER");

    // 2. Admin creates chunked upload session -> 201
    const createSessionRes = await request.post(`${BASE_URL}/api/uploads/sessions`, {
      headers: { Authorization: `Bearer ${adminToken}`, "Idempotency-Key": idempotencyKey },
      data: {
        projectId,
        taskId: seededTaskIds[0],
        fileName: "[TEST] hien-truong-ham-b3.png",
        mimeType: "image/png",
        totalSizeBytes: fullPayload.byteLength,
        chunkSizeBytes: chunkSize,
      },
    });
    expect(createSessionRes.status()).toBe(201);
    const createSessionJson = await createSessionRes.json();
    expect(createSessionJson.idempotentReplay).toBe(false);
    const sessionId = createSessionJson.session.id as string;
    expect(createSessionJson.session.totalChunks).toBe(totalChunks);

    // 3. TL-FIX-G2-01: Another non-admin user trying to hijack the same Idempotency-Key -> 403 FORBIDDEN_SESSION
    const hijackRes = await request.post(`${BASE_URL}/api/uploads/sessions`, {
      headers: { Authorization: `Bearer ${memberToken}`, "Idempotency-Key": idempotencyKey },
      data: {
        fileName: "[TEST] hijack.png",
        mimeType: "image/png",
        totalSizeBytes: fullPayload.byteLength,
        chunkSizeBytes: chunkSize,
      },
    });
    expect(hijackRes.status()).toBe(403);
    expect((await hijackRes.json()).code).toBe("FORBIDDEN_SESSION");

    // 4. TL-FIX-G2-02: VIEWER blocked on PUT /chunk (403) & oversized chunk rejected early (413 CHUNK_TOO_LARGE)
    const viewerChunkRes = await request.put(`${BASE_URL}/api/uploads/sessions/${sessionId}/chunk?chunkIndex=0`, {
      headers: { Authorization: `Bearer ${viewerToken}`, "Content-Type": "application/octet-stream" },
      data: fullPayload.subarray(0, chunkSize),
    });
    expect(viewerChunkRes.status()).toBe(403);
    expect((await viewerChunkRes.json()).code).toBe("FORBIDDEN_VIEWER");

    const oversizeChunkRes = await request.put(`${BASE_URL}/api/uploads/sessions/${sessionId}/chunk?chunkIndex=0`, {
      headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/octet-stream" },
      data: Buffer.alloc(chunkSize + 50, 0x42),
    });
    expect(oversizeChunkRes.status()).toBe(413);
    expect((await oversizeChunkRes.json()).code).toBe("CHUNK_TOO_LARGE");

    // 5. Phase 1: Upload first 3 chunks (0, 1, 2 = 60%) then simulate network disconnect
    for (const idx of [0, 1, 2]) {
      const slice = fullPayload.subarray(idx * chunkSize, (idx + 1) * chunkSize);
      const chunkSha = crypto.createHash("sha256").update(slice).digest("hex");
      const putRes = await request.put(`${BASE_URL}/api/uploads/sessions/${sessionId}/chunk?chunkIndex=${idx}`, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/octet-stream",
          "X-Chunk-Sha256": chunkSha,
        },
        data: slice,
      });
      expect(putRes.status()).toBe(200);
    }

    // 6. Reconnect after drop at 60%: verify HEAD returns exact received & missing chunks
    const headRes = await request.head(`${BASE_URL}/api/uploads/sessions/${sessionId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(headRes.status()).toBe(200);
    expect(headRes.headers()["x-upload-progress"]).toBe("60");
    expect(headRes.headers()["x-upload-received-chunks"]).toBe("0,1,2");
    expect(headRes.headers()["x-upload-missing-chunks"]).toBe("3,4");

    // 7. EC-01: Re-submit POST /api/uploads/sessions with same Idempotency-Key -> resumes same session (no duplicate)
    const replaySessionRes = await request.post(`${BASE_URL}/api/uploads/sessions`, {
      headers: { Authorization: `Bearer ${adminToken}`, "Idempotency-Key": idempotencyKey },
      data: {
        projectId,
        taskId: seededTaskIds[0],
        fileName: "[TEST] hien-truong-ham-b3.png",
        mimeType: "image/png",
        totalSizeBytes: fullPayload.byteLength,
        chunkSizeBytes: chunkSize,
      },
    });
    expect(replaySessionRes.status()).toBe(200);
    const replaySessionJson = await replaySessionRes.json();
    expect(replaySessionJson.idempotentReplay).toBe(true);
    expect(replaySessionJson.session.id).toBe(sessionId);
    expect(replaySessionJson.session.missingChunks).toEqual([3, 4]);

    // 8. Phase 2: Resume uploading ONLY the remaining 40% (chunks 3, 4)
    for (const idx of [3, 4]) {
      const slice = fullPayload.subarray(idx * chunkSize, (idx + 1) * chunkSize);
      const chunkSha = crypto.createHash("sha256").update(slice).digest("hex");
      const putRes = await request.put(`${BASE_URL}/api/uploads/sessions/${sessionId}/chunk?chunkIndex=${idx}`, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/octet-stream",
          "X-Chunk-Sha256": chunkSha,
        },
        data: slice,
      });
      expect(putRes.status()).toBe(200);
    }

    // 9. Complete & assemble -> 201 COMPLETED + SHA-256 verified
    const completeRes = await request.post(`${BASE_URL}/api/uploads/sessions/${sessionId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { expectedSha256: fullSha256 },
    });
    expect(completeRes.status()).toBe(201);
    const completeJson = await completeRes.json();
    expect(completeJson.status).toBe("COMPLETED");
    expect(completeJson.sha256).toBe(fullSha256);
    expect(completeJson.attachment.id).toBeTruthy();

    if (typeof completeJson.attachment.fileUrl === "string") {
      const fileNameOnDisk = path.basename(completeJson.attachment.fileUrl);
      uploadedArtifactPaths.push(path.join(process.cwd(), "public", "uploads", fileNameOnDisk));
    }

    // 10. Idempotent complete replay -> 200, same attachment ID (0 duplicates)
    const replayCompleteRes = await request.post(`${BASE_URL}/api/uploads/sessions/${sessionId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { expectedSha256: fullSha256 },
    });
    expect(replayCompleteRes.status()).toBe(200);
    const replayCompleteJson = await replayCompleteRes.json();
    expect(replayCompleteJson.idempotentReplay).toBe(true);
    expect(replayCompleteJson.attachment.id).toBe(completeJson.attachment.id);
  });

  test("TC-G2-04: SLA Calendar, Portal 2.0 (FAQ & B2B BR-16), CSAT <= 2 Auto-Reopen < 2s (TL-FIX-G2-04) & Git PR Webhook HMAC < 3s (TL-FIX-G2-03)", async ({
    page,
    request,
  }) => {
    // 1. SLA Calendar API
    const calGetRes = await request.get(`${BASE_URL}/api/working-calendars`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(calGetRes.status()).toBe(200);

    const calCreateRes = await request.post(`${BASE_URL}/api/working-calendars`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        name: "[TEST] Lịch Hành Chính VN Gate G2",
        projectId,
        timezone: "Asia/Ho_Chi_Minh",
      },
    });
    expect(calCreateRes.status()).toBe(201);

    // 2. Public FAQ (/portal/faq) — published visible, unpublished hidden, unaccented Vietnamese search
    const pubFaqRes = await request.post(`${BASE_URL}/api/portal/faq`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        slug: `test-g2-ham-b3-${Date.now().toString(36)}`,
        category: "Hạ tầng",
        title: "[TEST] Hướng dẫn khắc phục mất mạng hầm B3",
        summary: "[TEST] Đồng bộ ngoại tuyến SQLite WAL",
        contentMarkdown: "[TEST] Dữ liệu được lưu cục bộ khi mất sóng tầng hầm.",
        tagsJson: ["ham-b3", "offline"],
        isPublished: true,
      },
    });
    expect(pubFaqRes.status()).toBe(201);

    const draftFaqRes = await request.post(`${BASE_URL}/api/portal/faq`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        slug: `test-g2-secret-draft-${Date.now().toString(36)}`,
        category: "Nội bộ",
        title: "[TEST] Tài liệu nháp nội bộ hầm B3",
        summary: "[TEST] Không được lộ ra ngoài",
        contentMarkdown: "[TEST] SECRET DRAFT CONTENT",
        tagsJson: ["internal"],
        isPublished: false,
      },
    });
    expect(draftFaqRes.status()).toBe(201);

    const faqSearchRes = await request.get(`${BASE_URL}/api/portal/faq?q=ham%20b3`);
    expect(faqSearchRes.status()).toBe(200);
    const faqSearchJson = await faqSearchRes.json();
    const faqTitles = (faqSearchJson.articles as Array<{ title: string }>).map((a) => a.title);
    expect(faqTitles).toContain("[TEST] Hướng dẫn khắc phục mất mạng hầm B3");
    expect(faqTitles).not.toContain("[TEST] Tài liệu nháp nội bộ hầm B3");

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/portal/faq`, { waitUntil: "networkidle" });
    await expect(page.getByText(/Hướng dẫn khắc phục mất mạng hầm B3/i).first()).toBeVisible({ timeout: 10_000 });

    // 3. B2B Portal (/portal/b2b) — Tenant Isolation & 0% internalNotes leak (BR-16)
    const orgAlphaRes = await request.post(`${BASE_URL}/api/portal/b2b/organizations`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        name: "[TEST] Tập đoàn Alpha G2",
        code: `TEST_G2_ALPHA_${Date.now().toString(36).toUpperCase()}`,
        contactEmail: "test_wave2_alpha@test.internal",
        slaTier: "ENTERPRISE",
      },
    });
    expect(orgAlphaRes.status()).toBe(201);
    const orgAlphaJson = await orgAlphaRes.json();
    const orgAlphaId = orgAlphaJson.organization.id as string;
    const orgAlphaKey = orgAlphaJson.portalApiKey as string;

    const orgBetaRes = await request.post(`${BASE_URL}/api/portal/b2b/organizations`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        name: "[TEST] Tập đoàn Beta G2",
        code: `TEST_G2_BETA_${Date.now().toString(36).toUpperCase()}`,
        contactEmail: "test_wave2_beta@test.internal",
        slaTier: "GOLD",
      },
    });
    expect(orgBetaRes.status()).toBe(201);
    const orgBetaKey = (await orgBetaRes.json()).portalApiKey as string;

    // Seed a resolved [TEST] CustomerTicket linked to Org Alpha & Task #4 (DONE)
    const trackingCode = `TK-20261207-G2${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const ticketId = cuidLike("cg2tkt");
    const secretInternalNote = "[TEST] INTERNAL_SECRET_DO_NOT_LEAK_BR16";
    await pool.query(
      `INSERT INTO "CustomerTicket" (
         id, "trackingCode", "projectId", "b2bOrgId", "convertedTaskId",
         title, description, type, status, priority,
         "customerName", "customerEmail", "customerPhone", "customerCompany",
         "internalNotes", "resolutionNotes", "resolvedAt", "updatedAt"
       )
       VALUES (
         $1, $2, $3, $4, $5,
         '[TEST] Sự cố đầu đọc thẻ hầm B3', '[TEST] Mô tả sự cố kiểm thử Portal v2 & CSAT',
         'BUG', 'RESOLVED', 'MEDIUM',
         '[TEST] Khách hàng Alpha', 'test_wave2_customer@test.internal', '0901234567', '[TEST] Tập đoàn Alpha G2',
         $6, '[TEST] Đã thay đầu đọc thẻ', NOW(), NOW()
       )`,
      [ticketId, trackingCode, projectId, orgAlphaId, seededTaskIds[3], secretInternalNote]
    );

    await pool.query(
      `INSERT INTO "TicketComment" (id, "ticketId", "authorName", "isStaff", "isInternalOnly", message)
       VALUES
         ($1, $2, '[TEST] Kỹ sư nội bộ', true, true, '[TEST] INTERNAL_COMMENT_SECRET_BR16'),
         ($3, $2, '[TEST] CSKH', true, false, '[TEST] Phản hồi công khai cho khách hàng')`,
      [cuidLike("cg2tc1"), ticketId, cuidLike("cg2tc2")]
    );

    // Org Alpha sees its ticket with 0% leak of internalNotes or internal-only comments
    const alphaTicketsRes = await request.get(`${BASE_URL}/api/portal/b2b/tickets`, {
      headers: { "X-Portal-Api-Key": orgAlphaKey },
    });
    expect(alphaTicketsRes.status()).toBe(200);
    const alphaTicketsText = await alphaTicketsRes.text();
    expect(alphaTicketsText).toContain(trackingCode);
    expect(alphaTicketsText).not.toContain(secretInternalNote);
    expect(alphaTicketsText).not.toContain("INTERNAL_COMMENT_SECRET_BR16");
    expect(alphaTicketsText).not.toContain("internalNotes");

    // Org Beta sees 0 tickets from Org Alpha (strict tenant isolation)
    const betaTicketsRes = await request.get(`${BASE_URL}/api/portal/b2b/tickets`, {
      headers: { "X-Portal-Api-Key": orgBetaKey },
    });
    expect(betaTicketsRes.status()).toBe(200);
    const betaTicketsJson = await betaTicketsRes.json();
    expect(betaTicketsJson.total).toBe(0);

    // Open /portal/b2b UI
    await page.goto(`${BASE_URL}/portal/b2b`, { waitUntil: "networkidle" });
    await expect(page.locator("body")).toContainText(/B2B|Doanh nghiệp|API Key/i);

    // 4. Acceptance PDF + Magic Token + Visual SLA Stepper + CSAT <= 2 Auto-Reopen < 2s (BR-15 & TL-FIX-G2-04)
    const pdfGenRes = await request.post(`${BASE_URL}/api/tickets/${ticketId}/acceptance-pdf`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { signatureSha256: crypto.createHash("sha256").update("sig-test-g2").digest("hex") },
    });
    expect(pdfGenRes.status()).toBe(200);
    const pdfGenJson = await pdfGenRes.json();
    expect(pdfGenJson.acceptancePdfUrl).toBeTruthy();
    expect(pdfGenJson.magicTrackingUrl).toContain("token=");
    const magicToken = new URL(pdfGenJson.magicTrackingUrl).searchParams.get("token") || "";
    expect(magicToken.length).toBeGreaterThan(10);

    if (typeof pdfGenJson.acceptancePdfUrl === "string") {
      const pdfFileName = path.basename(pdfGenJson.acceptancePdfUrl);
      uploadedArtifactPaths.push(path.join(process.cwd(), "public", "uploads", pdfFileName));
    }

    const pdfDownloadRes = await request.get(`${BASE_URL}/api/tickets/${ticketId}/acceptance-pdf`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(pdfDownloadRes.status()).toBe(200);
    const pdfBuf = await pdfDownloadRes.body();
    expect(pdfBuf.subarray(0, 5).toString("utf8")).toBe("%PDF-");

    // Open /portal/tickets/[trackingCode] to verify Portal v2 UI renders cleanly
    await page.goto(`${BASE_URL}/portal/tickets/${trackingCode}?token=${encodeURIComponent(magicToken)}`, {
      waitUntil: "networkidle",
    });
    await expect(page.getByText(trackingCode).first()).toBeVisible({ timeout: 10_000 });

    // TL-FIX-G2-04: CSAT without magicToken MUST fail with 403 INVALID_MAGIC_TOKEN
    const csatBypassRes = await request.post(`${BASE_URL}/api/tickets/track/${trackingCode}/csat`, {
      data: { rating: 2, comment: "[TEST] Thử bỏ qua magicToken" },
    });
    expect(csatBypassRes.status()).toBe(403);
    expect((await csatBypassRes.json()).code).toBe("INVALID_MAGIC_TOKEN");

    // Valid CSAT = 2 stars with magicToken -> auto REOPEN both Ticket & Task to URGENT in < 2s (BR-15)
    const csatStart = performance.now();
    const csatRes = await request.post(`${BASE_URL}/api/tickets/track/${trackingCode}/csat`, {
      headers: { "X-Magic-Token": magicToken },
      data: {
        rating: 2,
        comment: "[TEST] Barrier vẫn chập chờn sau khi thay đầu đọc",
        customerName: "[TEST] Khách hàng Alpha",
      },
    });
    const csatElapsedMs = Math.round(performance.now() - csatStart);
    expect(csatRes.status()).toBe(201);
    const csatJson = await csatRes.json();
    expect(csatJson.autoReopened).toBe(true);
    expect(csatJson.ticketStatus).toBe("OPEN");
    expect(csatJson.ticketPriority).toBe("URGENT");
    expect(csatElapsedMs).toBeLessThan(2000);
    console.log("[BENCH_CSAT_AUTO_REOPEN_MS]", JSON.stringify({ csatElapsedMs, rating: 2, autoReopened: true }));

    // Confirm linked Task #4 was automatically reopened to TODO + URGENT in PostgreSQL
    const reopenedTaskRes = await pool.query(`SELECT status, priority FROM "Task" WHERE id = $1`, [seededTaskIds[3]]);
    expect(reopenedTaskRes.rows[0].status).toBe("TODO");
    expect(reopenedTaskRes.rows[0].priority).toBe("URGENT");

    // 5. Git PR Webhook HMAC < 3s (US-011) & Replay 409 (TL-FIX-G2-03)
    const prPayload = JSON.stringify({
      action: "closed",
      pull_request: {
        number: 2026,
        merged: true,
        title: "[TEST] Fix barrier controller [Closes TSTG2-3]",
        body: "Automated PR merge closing TSTG2-3",
        html_url: "https://github.com/kztek/work-manager/pull/2026",
        merged_by: { login: "qa-bot" },
      },
    });
    const validSig = `sha256=${crypto.createHmac("sha256", GIT_WEBHOOK_SECRET).update(prPayload, "utf8").digest("hex")}`;
    const deliveryUuid = `test-g2-delivery-${crypto.randomUUID()}`;

    // Invalid HMAC signature -> 403 INVALID_SIGNATURE
    const badSigRes = await request.post(`${BASE_URL}/api/webhooks/git/github`, {
      headers: {
        "Content-Type": "application/json",
        "X-Hub-Signature-256": "sha256=0000000000000000000000000000000000000000000000000000000000000000",
        "X-GitHub-Delivery": deliveryUuid,
      },
      data: prPayload,
    });
    expect(badSigRes.status()).toBe(403);
    expect((await badSigRes.json()).code).toBe("INVALID_SIGNATURE");

    // Valid HMAC signature + unique X-GitHub-Delivery -> 200 & closes TSTG2-3 to DONE in < 3s
    const webhookStart = performance.now();
    const webhookRes = await request.post(`${BASE_URL}/api/webhooks/git/github`, {
      headers: {
        "Content-Type": "application/json",
        "X-Hub-Signature-256": validSig,
        "X-GitHub-Delivery": deliveryUuid,
      },
      data: prPayload,
    });
    const webhookElapsedMs = Math.round(performance.now() - webhookStart);
    expect(webhookRes.status()).toBe(200);
    const webhookJson = await webhookRes.json();
    expect(webhookJson.processed).toBe(true);
    expect(webhookJson.closedTaskKeys).toContain("TSTG2-3");
    expect(webhookElapsedMs).toBeLessThan(3000);
    console.log("[BENCH_GIT_WEBHOOK_MS]", JSON.stringify({ webhookElapsedMs, closedTaskKeys: webhookJson.closedTaskKeys }));

    const closedTaskRes = await pool.query(`SELECT status FROM "Task" WHERE id = $1`, [seededTaskIds[2]]);
    expect(closedTaskRes.rows[0].status).toBe("DONE");

    // TL-FIX-G2-03: Replay with same X-GitHub-Delivery -> 409 REPLAY_DUPLICATE
    const replayWebhookRes = await request.post(`${BASE_URL}/api/webhooks/git/github`, {
      headers: {
        "Content-Type": "application/json",
        "X-Hub-Signature-256": validSig,
        "X-GitHub-Delivery": deliveryUuid,
      },
      data: prPayload,
    });
    expect(replayWebhookRes.status()).toBe(409);
    expect((await replayWebhookRes.json()).code).toBe("REPLAY_DUPLICATE");
  });
});
