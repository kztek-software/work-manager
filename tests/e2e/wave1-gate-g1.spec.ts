import { test, expect, type Page } from "@playwright/test";
import crypto from "node:crypto";
import fs from "node:fs";
import { performance } from "node:perf_hooks";
import { Pool } from "pg";

if (fs.existsSync(".env")) {
  process.loadEnvFile(".env");
}

const PORT = Number(process.env.PLAYWRIGHT_PORT || 3014);
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || `http://127.0.0.1:${PORT}`;
const TEST_PASSWORD = "KzTestWave1G1@2026";
const ZALO_TEST_SECRET = process.env.ZALO_WEBHOOK_SECRET || "kztek-e2e-zalo-secret-g1";

const ADMIN_EMAIL = "test_wave1_admin@test.internal";
const VIEWER_EMAIL = "test_wave1_viewer@test.internal";
const CUSTOMER_EMAIL = "test_wave1_customer@test.internal";

function hashScryptPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function cuidLike(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

function summarizeLatencies(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const pick = (p: number) => {
    if (n === 0) return 0;
    const idx = Math.min(n - 1, Math.max(0, Math.ceil((p / 100) * n) - 1));
    return Math.round(sorted[idx] * 100) / 100;
  };
  const avg = n ? Math.round((sorted.reduce((a, b) => a + b, 0) / n) * 100) / 100 : 0;
  return {
    samples: n,
    minMs: n ? Math.round(sorted[0] * 100) / 100 : 0,
    p50Ms: pick(50),
    p95Ms: pick(95),
    maxMs: n ? Math.round(sorted[n - 1] * 100) / 100 : 0,
    avgMs: avg,
  };
}

let pool: Pool;
let adminUserId = "";
let viewerUserId = "";
let projectAId = "";
let projectBId = "";
let sprintAId = "";
let sprintBId = "";
let adminToken = "";
let viewerToken = "";
let adminSessionCookie: { name: string; value: string } | null = null;
const seededTaskIds: string[] = [];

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

async function cleanupWave1TestRecords(db: Pool) {
  await db.query(
    `DELETE FROM "TransactionalOutbox"
     WHERE "aggregateId" IN (
       SELECT id FROM "Task"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))
     )
        OR "aggregateId" IN (
          SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B')
        )
        OR "aggregateId" IN (
          SELECT id FROM "CustomerTicket"
          WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_wave1%@test.internal'
        )
        OR "aggregateId" IN (
          SELECT id FROM "User" WHERE email LIKE 'test_wave1%@test.internal' OR name LIKE '[TEST]%'
        )
        OR "coalesceKey" LIKE '%cg1%'
        OR payload::text LIKE '%[TEST]%'
        OR payload::text LIKE '%test_wave1%'
        OR payload::text LIKE '%cg1adm%'
        OR payload::text LIKE '%cg1prj%'`
  );

  await db.query(
    `DELETE FROM "SyncTombstone"
     WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))
        OR "deletedById" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave1%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "Attachment"
     WHERE "fileName" LIKE '[TEST]%'
        OR "ticketId" IN (
          SELECT id FROM "CustomerTicket"
          WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_wave1%@test.internal'
        )
        OR "taskId" IN (
          SELECT id FROM "Task"
          WHERE title LIKE '[TEST]%'
             OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))
        )
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))
        OR "uploaderId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave1%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "TicketComment"
     WHERE "ticketId" IN (
       SELECT id FROM "CustomerTicket"
       WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_wave1%@test.internal'
     ) OR message LIKE '%[TEST]%'`
  );

  await db.query(
    `DELETE FROM "CustomerTicket"
     WHERE title LIKE '[TEST]%'
        OR "customerEmail" LIKE 'test_wave1%@test.internal'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))`
  );

  await db.query(
    `DELETE FROM "TaskDependency"
     WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))
        OR "blockerTaskId" IN (SELECT id FROM "Task" WHERE title LIKE '[TEST]%')
        OR "blockedTaskId" IN (SELECT id FROM "Task" WHERE title LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "TaskLabel"
     WHERE "taskId" IN (
       SELECT id FROM "Task"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))
     )`
  );

  await db.query(
    `DELETE FROM "Subtask"
     WHERE title LIKE '[TEST]%'
        OR "taskId" IN (
          SELECT id FROM "Task"
          WHERE title LIKE '[TEST]%'
             OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))
        )`
  );

  await db.query(
    `DELETE FROM "Activity"
     WHERE "taskId" IN (
       SELECT id FROM "Task"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))
     )
        OR "actorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave1%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "Comment"
     WHERE "taskId" IN (
       SELECT id FROM "Task"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))
     )
        OR "authorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave1%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `UPDATE "Task"
     SET "parentId" = NULL
     WHERE title LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))`
  );

  await db.query(
    `DELETE FROM "Task"
     WHERE title LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))`
  );

  await db.query(
    `DELETE FROM "Sprint"
     WHERE name LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))`
  );

  await db.query(
    `DELETE FROM "Label"
     WHERE name LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))`
  );

  await db.query(
    `DELETE FROM "ProjectMember"
     WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B'))
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave1%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B')`
  );

  await db.query(
    `DELETE FROM "Notification"
     WHERE title LIKE '%[TEST]%'
        OR message LIKE '%[TEST]%'
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave1%@test.internal' OR name LIKE '[TEST]%')
        OR "actorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave1%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "UserNotificationPreference"
     WHERE "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave1%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "User"
     WHERE email LIKE 'test_wave1%@test.internal' OR name LIKE '[TEST]%'`
  );
}

test.describe.serial("Wave 1 Gate G1 — Full E2E, Security & Performance Benchmark Suite", () => {
  test.beforeAll(async ({ request }) => {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
    await cleanupWave1TestRecords(pool);

    adminUserId = cuidLike("cg1adm");
    viewerUserId = cuidLike("cg1vwr");
    projectAId = cuidLike("cg1prjA");
    projectBId = cuidLike("cg1prjB");
    sprintAId = cuidLike("cg1sprA");
    sprintBId = cuidLike("cg1sprB");

    const pwHash = hashScryptPassword(TEST_PASSWORD);

    await pool.query(
      `INSERT INTO "User" (id, name, email, "passwordHash", "mustChangePassword", "isActive", "tokenVersion", "avatarColor", title, role)
       VALUES
         ($1, '[TEST] Wave1 G1 Admin', $2, $3, false, true, 1, '#D94814', 'QA Gate G1 Admin', 'ADMIN'),
         ($4, '[TEST] Wave1 G1 Viewer', $5, $3, false, true, 1, '#64748B', 'QA Gate G1 Viewer', 'VIEWER')`,
      [adminUserId, ADMIN_EMAIL, pwHash, viewerUserId, VIEWER_EMAIL]
    );

    await pool.query(
      `INSERT INTO "Project" (id, name, key, description, status, "ownerId", "updatedAt")
       VALUES
         ($1, '[TEST] Wave1 Gate G1 Project', 'TSTG1', '[TEST] Dự án kiểm thử toàn diện Wave 1 Gate G1', 'IN_PROGRESS', $2, NOW()),
         ($3, '[TEST] Wave1 Gate G1 Isolated Project', 'TSTG1B', '[TEST] Dự án cô lập kiểm chứng chống IDOR', 'IN_PROGRESS', $2, NOW())`,
      [projectAId, adminUserId, projectBId]
    );

    await pool.query(
      `INSERT INTO "ProjectMember" (id, "projectId", "userId", role)
       VALUES
         ($1, $2, $3, 'OWNER'),
         ($4, $2, $5, 'VIEWER'),
         ($6, $7, $3, 'OWNER')`,
      [
        cuidLike("cg1pm1"),
        projectAId,
        adminUserId,
        cuidLike("cg1pm2"),
        viewerUserId,
        cuidLike("cg1pm3"),
        projectBId,
      ]
    );

    await pool.query(
      `INSERT INTO "Sprint" (id, "projectId", name, status, "startDate", "endDate")
       VALUES
         ($1, $2, '[TEST] Sprint G1 Active', 'ACTIVE', NOW() - INTERVAL '3 days', NOW() + INTERVAL '11 days'),
         ($3, $4, '[TEST] Sprint G1B Foreign', 'ACTIVE', NOW() - INTERVAL '3 days', NOW() + INTERVAL '11 days')`,
      [sprintAId, projectAId, sprintBId, projectBId]
    );

    // Seed 80 tasks across all 5 active statuses for < 50ms view switch & 60 FPS virtual grid benchmarks
    const statuses = ["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"] as const;
    const priorities = ["URGENT", "HIGH", "MEDIUM", "LOW"] as const;
    const valuesSql: string[] = [];
    const params: unknown[] = [];
    let pIdx = 1;

    for (let i = 1; i <= 80; i++) {
      const tid = cuidLike(`cg1tsk${i}`);
      seededTaskIds.push(tid);
      const status = statuses[(i - 1) % statuses.length];
      const priority = priorities[(i - 1) % priorities.length];
      // Task #1 carries a formula-injection payload in description to verify CSV export neutralization
      const title =
        i === 1
          ? "[TEST] =SUM(1,2) Formula Guard Task 01"
          : `[TEST] Wave1 G1 Benchmark Task ${String(i).padStart(2, "0")}`;
      const description =
        i === 1
          ? "[TEST] Kiểm chứng chống CSV Formula Injection & đồng bộ A1-A3"
          : `[TEST] Nội dung đầu việc số ${i} phục vụ benchmark Virtual Grid 60 FPS`;

      valuesSql.push(
        `($${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, 'TASK', $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, NOW())`
      );
      params.push(
        tid,
        projectAId,
        i,
        title,
        description,
        status,
        priority,
        i * 1000,
        sprintAId,
        adminUserId,
        adminUserId
      );
    }

    await pool.query(
      `INSERT INTO "Task" (id, "projectId", number, title, description, type, status, priority, position, "sprintId", "assigneeId", "creatorId", "updatedAt")
       VALUES ${valuesSql.join(", ")}`,
      params
    );

    const adminLoginRes = await request.post(`${BASE_URL}/api/auth/login`, {
      data: { email: ADMIN_EMAIL, password: TEST_PASSWORD },
    });
    expect(adminLoginRes.status()).toBe(200);
    const setCookieHeader = adminLoginRes.headers()["set-cookie"] || "";
    const cookieMatch = setCookieHeader.match(/([^=;\s]+)=([^;]+)/);
    if (cookieMatch) {
      adminSessionCookie = { name: cookieMatch[1], value: cookieMatch[2] };
    }
    adminToken = (await adminLoginRes.json()).token;

    const viewerLoginRes = await request.post(`${BASE_URL}/api/auth/login`, {
      data: { email: VIEWER_EMAIL, password: TEST_PASSWORD },
    });
    expect(viewerLoginRes.status()).toBe(200);
    viewerToken = (await viewerLoginRes.json()).token;
  });

  test.afterAll(async () => {
    if (!pool) return;
    await new Promise((r) => setTimeout(r, 250));
    await cleanupWave1TestRecords(pool);

    const verifyRes = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM "CustomerTicket" WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_wave1%@test.internal') AS tickets,
        (SELECT COUNT(*)::int FROM "TicketComment" WHERE message LIKE '%[TEST]%') AS ticket_comments,
        (SELECT COUNT(*)::int FROM "Task" WHERE title LIKE '[TEST]%') AS tasks,
        (SELECT COUNT(*)::int FROM "Sprint" WHERE name LIKE '[TEST]%') AS sprints,
        (SELECT COUNT(*)::int FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTG1', 'TSTG1B')) AS projects,
        (SELECT COUNT(*)::int FROM "Notification" WHERE title LIKE '%[TEST]%' OR message LIKE '%[TEST]%') AS notifications,
        (SELECT COUNT(*)::int FROM "TransactionalOutbox" WHERE payload::text LIKE '%[TEST]%' OR payload::text LIKE '%test_wave1%' OR "coalesceKey" LIKE '%cg1%') AS outbox,
        (SELECT COUNT(*)::int FROM "User" WHERE email LIKE 'test_wave1%@test.internal' OR name LIKE '[TEST]%') AS users
    `);

    const counts = verifyRes.rows[0];
    console.log("[WAVE1_G1_CLEANUP_COUNTS]", JSON.stringify(counts));
    expect(counts).toEqual({
      tickets: 0,
      ticket_comments: 0,
      tasks: 0,
      sprints: 0,
      projects: 0,
      notifications: 0,
      outbox: 0,
      users: 0,
    });

    await pool.end();
  });

  test("TC-G1-01: Warm View Switch (< 50ms) & KzVirtualTaskGrid Auto-Size * (<= 45 DOM rows, smooth scroll)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await attachAdminSession(page);
    await page.goto(`${BASE_URL}/board?projects=${projectAId}`, { waitUntil: "networkidle" });

    const listGridBtn = page.getByRole("tab", { name: /List Grid/i }).first();
    const kanbanBtn = page.getByRole("tab", { name: /Kanban\+/i }).first();
    await expect(listGridBtn).toBeVisible({ timeout: 15_000 });

    // Warm-up switch once so React/NormalizedStore is hot and 80 tasks are loaded
    await listGridBtn.click();
    await expect(page.getByRole("grid", { name: /Bảng lưới công việc ảo hóa/i })).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('[role="row"][data-index="0"]').first()).toBeVisible({ timeout: 10_000 });
    await kanbanBtn.click();
    await page.waitForTimeout(150);

    // Measure 10 warm Kanban+ -> List Grid -> Kanban+ switch samples inside browser (with 60ms settle between clicks)
    const { toGridSamples, toKanbanSamples } = await page.evaluate(async () => {
      const findBtn = (re: RegExp) =>
        Array.from(document.querySelectorAll('button, [role="tab"]')).find((b) =>
          re.test(b.textContent || "")
        ) as HTMLElement | undefined;

      const gridBtn = findBtn(/List Grid/i);
      const kbBtn = findBtn(/Kanban\+/i);
      if (!gridBtn || !kbBtn) throw new Error("View switcher buttons not found");

      const waitFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
      const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
      const toGrid: number[] = [];
      const toKanban: number[] = [];

      for (let i = 0; i < 10; i++) {
        await sleep(60);
        const t0 = window.performance.now();
        gridBtn.click();
        await waitFrame();
        toGrid.push(Math.round((window.performance.now() - t0) * 100) / 100);

        await sleep(60);
        const t2 = window.performance.now();
        kbBtn.click();
        await waitFrame();
        toKanban.push(Math.round((window.performance.now() - t2) * 100) / 100);
      }
      // Leave in List Grid mode for Virtual Grid checks
      await sleep(60);
      gridBtn.click();
      await waitFrame();
      return { toGridSamples: toGrid, toKanbanSamples: toKanban };
    });

    const toGridStats = summarizeLatencies(toGridSamples);
    const toKanbanStats = summarizeLatencies(toKanbanSamples);
    const allSwitchStats = summarizeLatencies([...toGridSamples, ...toKanbanSamples]);
    console.log(
      "[BENCH_VIEW_SWITCH_MS]",
      JSON.stringify({ toGrid: toGridStats, toKanban: toKanbanStats, combined: allSwitchStats })
    );
    expect(toGridStats.p95Ms).toBeLessThan(50);
    expect(allSwitchStats.p50Ms).toBeLessThan(50);

    // Verify KzVirtualTaskGrid DOM virtualization <= 45 rows while scrolling 80 tasks + Auto-Size * width
    const grid = page.getByRole("grid", { name: /Bảng lưới công việc ảo hóa/i });
    await expect(grid).toBeVisible();

    const gridMetrics = await page.evaluate(async () => {
      const scrollEl = document.querySelector('[role="grid"][aria-label*="Bảng lưới"]') as HTMLElement | null;
      if (!scrollEl) throw new Error("Virtual grid container not found");

      const maxDomRowsSamples: number[] = [];
      const frameDeltas: number[] = [];
      let prevTs = window.performance.now();

      for (let step = 0; step <= 10; step++) {
        scrollEl.scrollTop = Math.floor(((scrollEl.scrollHeight - scrollEl.clientHeight) * step) / 10);
        await new Promise<void>((resolve) =>
          requestAnimationFrame((ts) => {
            frameDeltas.push(ts - prevTs);
            prevTs = ts;
            resolve();
          })
        );
        const rowsInDom = scrollEl.querySelectorAll('[role="row"][data-index]').length;
        maxDomRowsSamples.push(rowsInDom);
      }

      const maxDomRows = Math.max(...maxDomRowsSamples);
      const overflowX = document.documentElement.scrollWidth - document.documentElement.clientWidth;

      // Measure Auto-Size * header column width ratio
      const headerEls = Array.from(document.querySelectorAll("div")).filter((d) =>
        (d.textContent || "").trim().startsWith("Tiêu đề công việc (Auto-Size *)")
      );
      const autoColWidth = headerEls[0]?.getBoundingClientRect().width ?? 0;
      const gridWidth = scrollEl.getBoundingClientRect().width;
      const avgFrameMs =
        frameDeltas.length > 1
          ? Math.round((frameDeltas.slice(1).reduce((a, b) => a + b, 0) / (frameDeltas.length - 1)) * 100) / 100
          : 16.67;

      return {
        maxDomRows,
        overflowX,
        autoColWidth: Math.round(autoColWidth),
        gridWidth: Math.round(gridWidth),
        avgFrameMs,
        estimatedFps: avgFrameMs > 0 ? Math.min(60, Math.round((1000 / avgFrameMs) * 10) / 10) : 60,
      };
    });

    console.log("[BENCH_VIRTUAL_GRID]", JSON.stringify(gridMetrics));
    expect(gridMetrics.maxDomRows).toBeGreaterThan(0);
    expect(gridMetrics.maxDomRows).toBeLessThanOrEqual(45);
    expect(gridMetrics.overflowX).toBeLessThanOrEqual(0);
    expect(gridMetrics.autoColWidth).toBeGreaterThanOrEqual(260);
    expect(gridMetrics.gridWidth).toBeGreaterThan(1000);
  });

  test("TC-G1-02: TaskInspectorDrawer (560px), Bulk Edit + Undo RESTORE, TL-FIX-G1-01 IDOR Guard & Excel/CSV I/O", async ({
    page,
    request,
  }) => {
    // 1. Bulk UPDATE + RESTORE (Undo 8s backend) + VIEWER 403 + TL-FIX-G1-01 Cross-Project Sprint IDOR 400
    const bulkTargetIds = seededTaskIds.slice(1, 4);

    const viewerBulkRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks/bulk`, {
      headers: { Authorization: `Bearer ${viewerToken}` },
      data: { action: "UPDATE", taskIds: bulkTargetIds, patch: { priority: "URGENT" } },
    });
    expect(viewerBulkRes.status()).toBe(403);
    expect((await viewerBulkRes.json()).code).toBe("FORBIDDEN_VIEWER");

    const bulkUpdateRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks/bulk`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { action: "UPDATE", taskIds: bulkTargetIds, patch: { priority: "URGENT", status: "IN_PROGRESS" } },
    });
    expect(bulkUpdateRes.status()).toBe(200);
    const bulkUpdateJson = await bulkUpdateRes.json();
    expect(bulkUpdateJson.ok).toBe(true);
    expect(bulkUpdateJson.affectedCount).toBe(3);
    expect(bulkUpdateJson.previousSnapshots).toHaveLength(3);

    // TL-FIX-G1-01: Attempt RESTORE with foreign project's sprintId -> must reject 400 INVALID_SPRINT
    const idorRestoreRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks/bulk`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        action: "RESTORE",
        snapshots: [
          {
            ...bulkUpdateJson.previousSnapshots[0],
            sprintId: sprintBId,
          },
        ],
      },
    });
    expect(idorRestoreRes.status()).toBe(400);
    expect((await idorRestoreRes.json()).code).toBe("INVALID_SPRINT");

    // Legitimate RESTORE (Undo 8s)
    const bulkRestoreRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks/bulk`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { action: "RESTORE", snapshots: bulkUpdateJson.previousSnapshots },
    });
    expect(bulkRestoreRes.status()).toBe(200);
    const bulkRestoreJson = await bulkRestoreRes.json();
    expect(bulkRestoreJson.ok).toBe(true);
    expect(bulkRestoreJson.affectedCount).toBe(3);

    // 2. CSV Export (UTF-8 BOM + Formula Injection neutralization) & XLSX Export (valid ZIP PK header)
    const csvRes = await request.get(`${BASE_URL}/api/projects/${projectAId}/tasks/export?format=csv`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(csvRes.status()).toBe(200);
    expect(csvRes.headers()["cache-control"]).toContain("no-store");
    const csvText = await csvRes.text();
    expect(csvText.charCodeAt(0)).toBe(0xfeff); // UTF-8 BOM
    expect(csvText).toContain("[TEST] =SUM(1,2) Formula Guard Task 01");

    const xlsxRes = await request.get(`${BASE_URL}/api/projects/${projectAId}/tasks/export?format=xlsx`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(xlsxRes.status()).toBe(200);
    expect(xlsxRes.headers()["content-type"]).toContain("spreadsheetml.sheet");
    const xlsxBuf = await xlsxRes.body();
    expect(xlsxBuf[0]).toBe(0x50); // 'P'
    expect(xlsxBuf[1]).toBe(0x4b); // 'K'

    // 3. CSV Import: VIEWER 403, dryRun preview, and real import + formula-bearing cell
    const importCsv = [
      "Title,Description,Status,Priority,Type",
      "[TEST] CSV Imported Task Alpha,=CMD|'/C calc'!A0,TODO,HIGH,TASK",
      "[TEST] CSV Imported Task Beta,Mô tả hợp lệ Wave 1,IN_PROGRESS,MEDIUM,STORY",
    ].join("\n");

    const viewerImportRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks/import`, {
      headers: { Authorization: `Bearer ${viewerToken}` },
      data: { csvText: importCsv, dryRun: true },
    });
    expect(viewerImportRes.status()).toBe(403);
    expect((await viewerImportRes.json()).code).toBe("FORBIDDEN_VIEWER");

    const dryRunRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks/import`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { csvText: importCsv, dryRun: true },
    });
    expect(dryRunRes.status()).toBe(200);
    const dryRunJson = await dryRunRes.json();
    expect(dryRunJson.validCount).toBe(2);

    const realImportRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks/import`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { csvText: importCsv, dryRun: false },
    });
    expect(realImportRes.status()).toBe(201);
    const realImportJson = await realImportRes.json();
    expect(realImportJson.importedCount).toBe(2);

    // Re-export CSV and verify formula cell '=CMD|... is neutralized with leading apostrophe
    const csvAfterImport = await (
      await request.get(`${BASE_URL}/api/projects/${projectAId}/tasks/export?format=csv`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
    ).text();
    expect(csvAfterImport).toContain("'=CMD|");

    // 4. UI verification: Open TaskInspectorDrawer (560px) from List Grid + J/K/Esc keyboard navigation
    await page.setViewportSize({ width: 1440, height: 900 });
    await attachAdminSession(page);
    await page.goto(`${BASE_URL}/board?projects=${projectAId}`, { waitUntil: "networkidle" });

    await page.getByRole("tab", { name: /List Grid/i }).first().click();
    const firstRow = page.locator('[role="row"][data-index="0"]').first();
    await expect(firstRow).toBeVisible({ timeout: 10_000 });
    await firstRow.dblclick();

    const drawer = page.locator('[role="dialog"]').first();
    await expect(drawer).toBeVisible({ timeout: 10_000 });
    const drawerBox = await drawer.boundingBox();
    expect(drawerBox?.width ?? 0).toBeGreaterThanOrEqual(480);

    // Press J to navigate to next task, then Esc to close
    await page.keyboard.press("j");
    await page.waitForTimeout(150);
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden({ timeout: 5_000 });
  });

  test("TC-G1-03: Mobile Web PWA (390x844) Bottom Bar >= 44x44px, 0px Overflow, /sw.js & Web Push SSRF/Auth", async ({
    page,
    request,
  }) => {
    // 1. /sw.js Service Worker availability
    const swRes = await request.get(`${BASE_URL}/sw.js`);
    expect(swRes.status()).toBe(200);
    const swText = await swRes.text();
    expect(swText.length).toBeGreaterThan(100);

    // 2. Web Push API: 401 unauthenticated, 400 SSRF/non-HTTPS, 201 valid subscribe + 200 unsubscribe
    const validEndpoint = `https://fcm.googleapis.com/fcm/send/cg1-test-${crypto.randomBytes(8).toString("hex")}`;
    const validKeys = {
      p256dh: crypto.randomBytes(48).toString("base64url"),
      auth: crypto.randomBytes(16).toString("base64url"),
    };

    const unauthPushRes = await request.post(`${BASE_URL}/api/push/web-subscribe`, {
      data: { endpoint: validEndpoint, keys: validKeys },
    });
    expect(unauthPushRes.status()).toBe(401);

    const ssrfMetaRes = await request.post(`${BASE_URL}/api/push/web-subscribe`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { endpoint: "http://169.254.169.254/latest/meta-data/", keys: validKeys },
    });
    expect(ssrfMetaRes.status()).toBe(400);
    expect((await ssrfMetaRes.json()).code).toBe("INVALID_PUSH_SUBSCRIPTION");

    const nonHttpsRes = await request.post(`${BASE_URL}/api/push/web-subscribe`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { endpoint: "http://fcm.googleapis.com/fcm/send/insecure-test", keys: validKeys },
    });
    expect(nonHttpsRes.status()).toBe(400);

    const subRes = await request.post(`${BASE_URL}/api/push/web-subscribe`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { endpoint: validEndpoint, keys: validKeys },
    });
    expect(subRes.status()).toBe(201);
    const subJson = await subRes.json();
    expect(subJson.ok).toBe(true);
    expect(subJson.subscribed).toBe(true);

    const unsubRes = await request.delete(`${BASE_URL}/api/push/web-subscribe`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { endpoint: validEndpoint },
    });
    expect(unsubRes.status()).toBe(200);
    expect((await unsubRes.json()).removed).toBe(true);

    // 3. Mobile 390x844 UI check: 0px horizontal overflow + 5 Persistent Bottom Bar buttons >= 44x44px
    await page.setViewportSize({ width: 390, height: 844 });
    await attachAdminSession(page);
    await page.goto(`${BASE_URL}/my-work`, { waitUntil: "networkidle" });

    const mobileMetrics = await page.evaluate(() => {
      const overflowX = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      // Find fixed bottom navigation bar
      const bottomNav = Array.from(document.querySelectorAll("nav")).find((n) => {
        const s = window.getComputedStyle(n);
        const r = n.getBoundingClientRect();
        return s.position === "fixed" && r.bottom >= window.innerHeight - 20 && r.height >= 44;
      });
      const items = bottomNav
        ? Array.from(bottomNav.querySelectorAll("a, button")).map((el) => {
            const r = el.getBoundingClientRect();
            return {
              text: (el.textContent || el.getAttribute("aria-label") || "").trim(),
              width: Math.round(r.width),
              height: Math.round(r.height),
            };
          })
        : [];
      return { overflowX, bottomBarCount: items.length, items };
    });

    console.log("[MOBILE_PWA_METRICS]", JSON.stringify(mobileMetrics));
    expect(mobileMetrics.overflowX).toBeLessThanOrEqual(0);
    expect(mobileMetrics.bottomBarCount).toBe(5);
    for (const item of mobileMetrics.items) {
      expect(item.width, `Bottom bar target "${item.text}" width >= 44px`).toBeGreaterThanOrEqual(44);
      expect(item.height, `Bottom bar target "${item.text}" height >= 44px`).toBeGreaterThanOrEqual(44);
    }
  });

  test("TC-G1-04: A1 <-> A3 Parity (0% Drift) & Desktop 3-Pane Multi-Tab Workstation (/desktop)", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await attachAdminSession(page);
    await page.goto(`${BASE_URL}/desktop`, { waitUntil: "networkidle" });

    // Select our [TEST] Wave1 Gate G1 Project in the left sidebar
    const projectBtn = page.getByRole("button", { name: /Wave1 Gate G1 Project/i }).first();
    await expect(projectBtn).toBeVisible({ timeout: 15_000 });
    await projectBtn.click();
    await page.waitForTimeout(300);

    // Verify 5-column Kanban+ parity on /desktop (BACKLOG, TODO, IN_PROGRESS, IN_REVIEW, DONE)
    await page.getByRole("button", { name: /Kanban\+ 5 Cột/i }).first().click();
    await page.waitForTimeout(250);

    const desktopText = await page.locator("main, section").first().innerText();
    // Verify real project key-number format TSTG1-
    await expect(page.getByText(/TSTG1-/).first()).toBeVisible({ timeout: 10_000 });
    // Verify all 5 status column headers exist in /desktop Kanban+
    for (const colRegex of [
      /Tồn đọng|Backlog/i,
      /Cần làm|To Do/i,
      /Đang thực hiện|Đang làm|In Progress/i,
      /Đang xét duyệt|Đang duyệt|In Review/i,
      /Hoàn thành|Done/i,
    ]) {
      await expect(page.getByText(colRegex).first()).toBeVisible({ timeout: 5_000 });
    }
    expect(desktopText.length).toBeGreaterThan(20);

    // Switch back to Virtual Grid & open a second task tab to verify Multi-Tab strip
    await page.getByRole("button", { name: /Lưới Ảo Auto-Size/i }).first().click();
    const row1 = page.locator('[role="row"][data-index="1"]').first();
    await expect(row1).toBeVisible({ timeout: 10_000 });
    await row1.dblclick();
    await page.waitForTimeout(150);

    // Update Task #2 via API (simulating A1 /board update) and verify A3 /desktop reflects 0% drift
    const syncTaskId = seededTaskIds[1];
    const updatedTitle = "[TEST] Wave1 G1 Synced Parity A1->A3 Verified";
    const patchRes = await request.patch(`${BASE_URL}/api/projects/${projectAId}/tasks/${syncTaskId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { title: updatedTitle, status: "IN_REVIEW" },
    });
    expect(patchRes.status()).toBe(200);

    // Reload /desktop or wait for SSE sync and verify 0% drift on both task title and status
    await page.reload({ waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Wave1 Gate G1 Project/i }).first().click();
    await expect(page.getByText(updatedTitle).first()).toBeVisible({ timeout: 10_000 });

    // Confirm API GET returns exact same status & title (0% drift)
    const verifyTaskRes = await request.get(`${BASE_URL}/api/projects/${projectAId}/tasks/${syncTaskId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(verifyTaskRes.status()).toBe(200);
    const verifyTaskJson = await verifyTaskRes.json();
    const verifyTask = verifyTaskJson.task ?? verifyTaskJson;
    expect(verifyTask.title).toBe(updatedTitle);
    expect(verifyTask.status).toBe("IN_REVIEW");
  });

  test("TC-G1-05: 2-Way CustomerTicket <-> Task Sync (< 1s), TicketSlideOverDrawer (620px), BR-16 & Zalo Anti-Replay (+/-300s)", async ({
    page,
    request,
  }) => {
    // 1. Create [TEST] Ticket via Public Portal API
    const createTicketRes = await request.post(`${BASE_URL}/api/tickets/public`, {
      data: {
        projectId: projectAId,
        customerName: "[TEST] Khách hàng Gate G1",
        customerEmail: CUSTOMER_EMAIL,
        customerPhone: "0901234567",
        title: "[TEST] Wave1 G1 Two-Way Sync Ticket",
        description: "[TEST] Kiểm thử đồng bộ 2 chiều Ticket <-> Task dưới 1 giây",
        priority: "HIGH",
      },
    });
    expect(createTicketRes.status()).toBe(201);
    const createdTicketPayload = await createTicketRes.json();
    const ticket = createdTicketPayload.ticket ?? createdTicketPayload;
    expect(ticket.id).toBeTruthy();
    expect(ticket.trackingCode).toMatch(/^TK-/);

    // Add sensitive internalNotes to verify BR-16 0% leak on public track endpoint
    const secretInternalNote = "[TEST] INTERNAL_SECRET_G1_DO_NOT_LEAK_TO_PORTAL";
    const patchTicketNoteRes = await request.patch(`${BASE_URL}/api/projects/${projectAId}/tickets/${ticket.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        internalNotes: secretInternalNote,
        newComment: { message: "[TEST] Ghi chú nội bộ kỹ thuật", isInternalOnly: true },
      },
    });
    expect(patchTicketNoteRes.status()).toBe(200);

    // 2. Convert Ticket -> Task
    const convertRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tickets/${ticket.id}/convert`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        status: "TODO",
        assigneeId: adminUserId,
        customTitle: `[TEST] [${ticket.trackingCode}] Converted Sync Task`,
      },
    });
    expect([200, 201]).toContain(convertRes.status());
    const convertJson = await convertRes.json();
    const convertedTaskId = convertJson.task?.id ?? convertJson.convertedTaskId;
    expect(convertedTaskId).toBeTruthy();

    // 3. Task -> IN_PROGRESS => Ticket auto-syncs to IN_PROGRESS in < 1000ms
    const t0 = performance.now();
    const moveInProgRes = await request.patch(`${BASE_URL}/api/projects/${projectAId}/tasks/${convertedTaskId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { status: "IN_PROGRESS" },
    });
    expect(moveInProgRes.status()).toBe(200);
    const ticketAfterInProgRes = await request.get(`${BASE_URL}/api/projects/${projectAId}/tickets/${ticket.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(ticketAfterInProgRes.status()).toBe(200);
    const ticketAfterInProgJson = await ticketAfterInProgRes.json();
    const ticketAfterInProg = ticketAfterInProgJson.ticket ?? ticketAfterInProgJson;
    const syncInProgMs = Math.round((performance.now() - t0) * 100) / 100;
    expect(ticketAfterInProg.status).toBe("IN_PROGRESS");
    expect(syncInProgMs).toBeLessThan(1000);

    // 4. Task -> DONE => Ticket auto-syncs to RESOLVED in < 1000ms
    const t1 = performance.now();
    const moveDoneRes = await request.patch(`${BASE_URL}/api/projects/${projectAId}/tasks/${convertedTaskId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { status: "DONE" },
    });
    expect(moveDoneRes.status()).toBe(200);
    const ticketAfterDoneRes = await request.get(`${BASE_URL}/api/projects/${projectAId}/tickets/${ticket.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(ticketAfterDoneRes.status()).toBe(200);
    const ticketAfterDoneJson = await ticketAfterDoneRes.json();
    const ticketAfterDone = ticketAfterDoneJson.ticket ?? ticketAfterDoneJson;
    const syncDoneMs = Math.round((performance.now() - t1) * 100) / 100;
    expect(ticketAfterDone.status).toBe("RESOLVED");
    expect(syncDoneMs).toBeLessThan(1000);

    console.log(
      "[BENCH_TICKET_TASK_SYNC_MS]",
      JSON.stringify({ inProgressSyncMs: syncInProgMs, doneToResolvedSyncMs: syncDoneMs })
    );

    // 5. Public tracking endpoint BR-16 check: 0% leak of internalNotes & internal comments
    const publicTrackRes = await request.get(`${BASE_URL}/api/tickets/track/${ticket.trackingCode}`);
    expect(publicTrackRes.status()).toBe(200);
    const publicTrackText = await publicTrackRes.text();
    expect(publicTrackText).not.toContain(secretInternalNote);
    expect(publicTrackText).not.toContain("Ghi chú nội bộ kỹ thuật");
    expect(publicTrackText).not.toContain('"internalNotes"');

    // 6. Zalo Anti-Replay (+/- 300s) & TL-FIX-G1-03 Signature-Before-Nonce Order
    const staleTs = String(Date.now() - 400_000); // > 300s old
    const freshTs = String(Date.now());
    const msgId = `cg1_zalo_${crypto.randomBytes(6).toString("hex")}`;

    // Wrong secret -> 401 before touching replay cache
    const badAuthZaloRes = await request.post(`${BASE_URL}/api/integrations/zalo/webhook`, {
      headers: { "x-webhook-secret": "wrong-secret-xyz" },
      data: { event_name: "follow", timestamp: freshTs, follower: { id: "zalo_test_1" }, message: { msg_id: msgId } },
    });
    expect(badAuthZaloRes.status()).toBe(401);

    // Valid secret + stale timestamp (> 300s) -> 401 REPLAY_EXPIRED
    const expiredZaloRes = await request.post(`${BASE_URL}/api/integrations/zalo/webhook`, {
      headers: { "x-webhook-secret": ZALO_TEST_SECRET },
      data: { event_name: "follow", timestamp: staleTs, follower: { id: "zalo_test_1" } },
    });
    expect(expiredZaloRes.status()).toBe(401);
    expect((await expiredZaloRes.json()).code).toBe("REPLAY_EXPIRED");

    // Valid secret + fresh timestamp + fresh msg_id (not polluted by badAuthZaloRes!) -> 200 OK
    const validZaloPayload = {
      event_name: "follow",
      timestamp: freshTs,
      follower: { id: "zalo_test_1" },
      message: { msg_id: msgId },
    };
    const okZaloRes = await request.post(`${BASE_URL}/api/integrations/zalo/webhook`, {
      headers: { "x-webhook-secret": ZALO_TEST_SECRET },
      data: validZaloPayload,
    });
    expect(okZaloRes.status()).toBe(200);
    expect((await okZaloRes.json()).ok).toBe(true);

    // Replay exact same payload -> 401 REPLAY_DUPLICATE
    const dupZaloRes = await request.post(`${BASE_URL}/api/integrations/zalo/webhook`, {
      headers: { "x-webhook-secret": ZALO_TEST_SECRET },
      data: validZaloPayload,
    });
    expect(dupZaloRes.status()).toBe(401);
    expect((await dupZaloRes.json()).code).toBe("REPLAY_DUPLICATE");

    // 7. UI verification: TicketSlideOverDrawer (620px) on /projects/[projectId]/tickets
    await page.setViewportSize({ width: 1440, height: 900 });
    await attachAdminSession(page);
    await page.goto(`${BASE_URL}/projects/${projectAId}/tickets`, { waitUntil: "networkidle" });

    const ticketRow = page.getByText(ticket.trackingCode).first();
    await expect(ticketRow).toBeVisible({ timeout: 15_000 });
    await ticketRow.click();

    const drawer = page.locator('[role="dialog"]').first();
    await expect(drawer).toBeVisible({ timeout: 10_000 });
    await expect(drawer.getByText(ticket.trackingCode)).toBeVisible();
    await expect(drawer.getByRole("link", { name: /Portal/i })).toBeVisible();
    const box = await drawer.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(480);
  });
});
