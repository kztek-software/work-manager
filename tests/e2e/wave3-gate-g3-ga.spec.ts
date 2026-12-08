import { test, expect, type Page } from "@playwright/test";
import crypto from "node:crypto";
import fs from "node:fs";
import { performance } from "node:perf_hooks";
import { Pool } from "pg";
import {
  assertSovereignEndpointAllowed,
  SovereignEgressError,
} from "../../src/lib/ai/egress-guard";

if (fs.existsSync(".env")) {
  process.loadEnvFile(".env");
}

const PORT = Number(process.env.PLAYWRIGHT_PORT || 3018);
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || `http://127.0.0.1:${PORT}`;
const TEST_PASSWORD = "KzTestWave3G3@2026";

const ADMIN_EMAIL = "test_wave3_admin@test.internal";
const MEMBER_EMAIL = "test_wave3_member@test.internal";
const VIEWER_EMAIL = "test_wave3_viewer@test.internal";
const WIPE_EMAIL = "test_wave3_wipe@test.internal";
const SSO_USER_EMAIL = "test_wave3_sso_user@test.internal";

function hashScryptPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function cuidLike(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return Math.round(sorted[idx] * 100) / 100;
}

let pool: Pool;
let adminUserId = "";
let memberUserId = "";
let viewerUserId = "";
let wipeUserId = "";
let primaryProjectId = "";
let secretProjectId = "";
let primaryTaskId = "";
let adminToken = "";
let memberToken = "";
let viewerToken = "";
let wipeToken = "";
let adminSessionCookie: { name: string; value: string } | null = null;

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

async function cleanupWave3TestRecords(db: Pool) {
  // 1. Delete Wave 3 & dependent test records in FK-safe order
  await db.query(
    `DELETE FROM "DeviceRemoteWipeToken"
     WHERE reason LIKE '[TEST]%'
        OR "deviceId" LIKE 'test_g3_%'
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%')
        OR "issuedById" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "UserTwoFactor"
     WHERE "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "SsoProviderConfig"
     WHERE name LIKE '[TEST]%' OR slug LIKE 'test-g3-%'`
  );

  await db.query(
    `DELETE FROM "CalendarSyncConnection"
     WHERE "accountEmail" LIKE 'test_wave3%@test.internal'
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "OkrProjectLink"
     WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key LIKE 'TG3%' OR key IN ('TSTG3A', 'TSTG3B'))
        OR "keyResultId" IN (
          SELECT kr.id FROM "OkrKeyResult" kr
          JOIN "CompanyOkr" o ON o.id = kr."okrId"
          WHERE o.title LIKE '[TEST]%'
        )`
  );

  await db.query(
    `DELETE FROM "OkrKeyResult"
     WHERE "okrId" IN (SELECT id FROM "CompanyOkr" WHERE title LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "CompanyOkr"
     WHERE title LIKE '[TEST]%'
        OR "ownerId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "AutomationExecutionLog"
     WHERE "ruleId" IN (SELECT id FROM "AutomationRule" WHERE name LIKE '[TEST]%')
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key LIKE 'TG3%' OR key IN ('TSTG3A', 'TSTG3B'))`
  );

  await db.query(
    `DELETE FROM "AutomationRule"
     WHERE name LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key LIKE 'TG3%' OR key IN ('TSTG3A', 'TSTG3B'))
        OR "createdById" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "AiDocumentChunk"
     WHERE title LIKE '[TEST]%'
        OR content LIKE '%[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key LIKE 'TG3%' OR key IN ('TSTG3A', 'TSTG3B'))`
  );

  await db.query(
    `DELETE FROM "PublicKbArticle"
     WHERE title LIKE '[TEST]%' OR slug LIKE 'test-g3-%'`
  );

  await db.query(
    `DELETE FROM "TransactionalOutbox"
     WHERE payload::text LIKE '%[TEST]%'
        OR payload::text LIKE '%test_wave3%'
        OR payload::text LIKE '%cg3%'`
  );

  await db.query(
    `DELETE FROM "Activity"
     WHERE "taskId" IN (
       SELECT id FROM "Task"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key LIKE 'TG3%' OR key IN ('TSTG3A', 'TSTG3B'))
     )
        OR "actorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "Comment"
     WHERE "taskId" IN (
       SELECT id FROM "Task"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key LIKE 'TG3%' OR key IN ('TSTG3A', 'TSTG3B'))
     )
        OR "authorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "Subtask"
     WHERE title LIKE '[TEST]%'
        OR "taskId" IN (
          SELECT id FROM "Task"
          WHERE title LIKE '[TEST]%'
             OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key LIKE 'TG3%' OR key IN ('TSTG3A', 'TSTG3B'))
        )`
  );

  await db.query(
    `UPDATE "Task" SET "parentId" = NULL
     WHERE title LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key LIKE 'TG3%' OR key IN ('TSTG3A', 'TSTG3B'))`
  );

  await db.query(
    `DELETE FROM "Task"
     WHERE title LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key LIKE 'TG3%' OR key IN ('TSTG3A', 'TSTG3B'))`
  );

  await db.query(
    `DELETE FROM "ProjectMember"
     WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key LIKE 'TG3%' OR key IN ('TSTG3A', 'TSTG3B'))
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "Project"
     WHERE name LIKE '[TEST]%' OR key LIKE 'TG3%' OR key IN ('TSTG3A', 'TSTG3B')`
  );

  await db.query(
    `DELETE FROM "Notification"
     WHERE title LIKE '%[TEST]%'
        OR message LIKE '%[TEST]%'
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%')
        OR "actorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "UserNotificationPreference"
     WHERE "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%')`
  );

  // Clean up test-only SecurityAuditLog entries safely inside a dedicated transaction,
  // re-enabling the immutability trigger immediately in finally.
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `ALTER TABLE "SecurityAuditLog" DISABLE TRIGGER trg_security_audit_no_update_delete`
    );
    await client.query(
      `DELETE FROM "SecurityAuditLog"
       WHERE "actorEmail" LIKE 'test_wave3%@test.internal'
          OR "payloadJson"::text LIKE '%[TEST]%'
          OR "payloadJson"::text LIKE '%test-g3-%'
          OR "payloadJson"::text LIKE '%test_wave3%'
          OR "actorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%')`
    );
    await client.query(
      `ALTER TABLE "SecurityAuditLog" ENABLE TRIGGER trg_security_audit_no_update_delete`
    );
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    await client
      .query(`ALTER TABLE "SecurityAuditLog" ENABLE TRIGGER trg_security_audit_no_update_delete`)
      .catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }

  await db.query(
    `DELETE FROM "User"
     WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%'`
  );
}

test.describe.serial("Wave 3 Gate G3 GA — Sovereign AI, Automation, Portfolio 100+, Security & Smoke Crawl", () => {
  test.beforeAll(async ({ request }) => {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
    await cleanupWave3TestRecords(pool);

    adminUserId = cuidLike("cg3adm");
    memberUserId = cuidLike("cg3mem");
    viewerUserId = cuidLike("cg3vwr");
    wipeUserId = cuidLike("cg3wip");
    primaryProjectId = cuidLike("cg3prja");
    secretProjectId = cuidLike("cg3prjb");
    primaryTaskId = cuidLike("cg3tsk1");

    const pwHash = hashScryptPassword(TEST_PASSWORD);

    await pool.query(
      `INSERT INTO "User" (id, name, email, "passwordHash", "mustChangePassword", "isActive", "tokenVersion", "avatarColor", title, role)
       VALUES
         ($1, '[TEST] Wave3 G3 Admin', $2, $3, false, true, 1, '#D94814', 'QA Gate G3 Admin', 'ADMIN'),
         ($4, '[TEST] Wave3 G3 Member', $5, $3, false, true, 1, '#0F766E', 'QA Gate G3 Member', 'MEMBER'),
         ($6, '[TEST] Wave3 G3 Viewer', $7, $3, false, true, 1, '#64748B', 'QA Gate G3 Viewer', 'VIEWER'),
         ($8, '[TEST] Wave3 G3 WipeTarget', $9, $3, false, true, 1, '#B91C1C', 'QA Remote Wipe Target', 'MEMBER')`,
      [
        adminUserId,
        ADMIN_EMAIL,
        pwHash,
        memberUserId,
        MEMBER_EMAIL,
        viewerUserId,
        VIEWER_EMAIL,
        wipeUserId,
        WIPE_EMAIL,
      ]
    );

    // Seed primary project (with budgetHours/costRate) + restricted secret project
    await pool.query(
      `INSERT INTO "Project" (id, name, key, description, status, "ownerId", "budgetHours", "costRate", "updatedAt")
       VALUES
         ($1, '[TEST] Wave3 Gate G3 Primary Project', 'TSTG3A', '[TEST] Dự án chính Gate G3 GA', 'IN_PROGRESS', $2, 500, 450000, NOW()),
         ($3, '[TEST] Wave3 Gate G3 Secret Project', 'TSTG3B', '[TEST] Dự án mật kiểm thử RBAC RAG', 'IN_PROGRESS', $2, 300, 600000, NOW())`,
      [primaryProjectId, adminUserId, secretProjectId]
    );

    await pool.query(
      `INSERT INTO "ProjectMember" (id, "projectId", "userId", role)
       VALUES
         ($1, $2, $3, 'OWNER'),
         ($4, $2, $5, 'MEMBER'),
         ($6, $2, $7, 'VIEWER'),
         ($8, $9, $3, 'OWNER')`,
      [
        cuidLike("cg3pm1"),
        primaryProjectId,
        adminUserId,
        cuidLike("cg3pm2"),
        memberUserId,
        cuidLike("cg3pm3"),
        viewerUserId,
        cuidLike("cg3pm4"),
        secretProjectId,
      ]
    );

    // Seed 1 task in primary project for Automation live execution
    await pool.query(
      `INSERT INTO "Task" (
         id, "projectId", number, title, description, type, status, priority, position,
         "assigneeId", "creatorId", "updatedAt"
       )
       VALUES ($1, $2, 1, '[TEST] Barrier B3 cần kiểm tra tự động hóa', '[TEST] Task kiểm thử Automation Engine', 'TASK', 'TODO', 'HIGH', 1000, $3, $3, NOW())`,
      [primaryTaskId, primaryProjectId, adminUserId]
    );

    // Seed 100 lightweight [TEST] projects for Portfolio 100+ P95 < 120ms benchmark (BR-17)
    const batchValues: string[] = [];
    const batchParams: unknown[] = [adminUserId];
    for (let i = 1; i <= 100; i++) {
      const pid = cuidLike(`cg3p${String(i).padStart(3, "0")}`);
      const key = `TG3${String(i).padStart(3, "0")}`;
      const name = `[TEST] Portfolio Load Project ${String(i).padStart(3, "0")}`;
      const base = batchParams.length;
      batchParams.push(pid, name, key, 120 + i, 300000 + i * 1000);
      batchValues.push(
        `($${base + 1}, $${base + 2}, $${base + 3}, '[TEST] Benchmark 100+ projects', 'IN_PROGRESS', $1, $${base + 4}, $${base + 5}, NOW())`
      );
    }
    await pool.query(
      `INSERT INTO "Project" (id, name, key, description, status, "ownerId", "budgetHours", "costRate", "updatedAt")
       VALUES ${batchValues.join(", ")}`,
      batchParams
    );

    // Seed Public KB articles (1 published, 1 unpublished internal) + RAG chunks (1 public, 1 secret project internal)
    await pool.query(
      `INSERT INTO "PublicKbArticle" (id, slug, category, title, summary, "contentMarkdown", "isPublished", "authorId", "updatedAt")
       VALUES
         ($1, 'test-g3-barrier-b3-public', 'HARDWARE', '[TEST] Hướng dẫn reset barrier hầm B3 khi kẹt cần', 'Khởi động lại tủ điều khiển barrier và kiểm tra cảm biến vòng từ.', '# [TEST] Reset Barrier B3\nKiểm tra nguồn 24V và nhấn nút Reset.', true, $3, NOW()),
         ($2, 'test-g3-secret-internal-kb', 'INTERNAL', '[TEST] Mật khẩu nội bộ tủ barrier hầm B3 KHÔNG CÔNG KHAI', 'Tài liệu nội bộ tuyệt mật chỉ dành cho Admin', '# [TEST] SECRET_INTERNAL_TOKEN_9981', false, $3, NOW())`,
      [cuidLike("cg3kb1"), cuidLike("cg3kb2"), adminUserId]
    );

    await pool.query(
      `INSERT INTO "AiDocumentChunk" (
         id, "projectId", "sourceType", "sourceId", "chunkIndex", title, content,
         "visibilityScope", "isInternalOnly", "chunkHash", "updatedAt"
       )
       VALUES
         ($1, $3, 'PROJECT_DOC', 'cg3src_pub', 0, '[TEST] SOP Barrier B3 Dự Án Chính', '[TEST] Quy trình chuẩn kiểm tra cảm biến vòng từ barrier hầm B3.', 'PROJECT', false, $5, NOW()),
         ($2, $4, 'TICKET', 'cg3src_sec', 0, '[TEST] Bí mật tài chính dự án TSTG3B', '[TEST] MÃ BÍ MẬT DỰ ÁN TSTG3B: KZ_SECRET_COST_ALPHA_7749 barrier hầm B3', 'PROJECT', true, $6, NOW())`,
      [
        cuidLike("cg3chk1"),
        cuidLike("cg3chk2"),
        primaryProjectId,
        secretProjectId,
        crypto.createHash("sha256").update("cg3src_pub").digest("hex"),
        crypto.createHash("sha256").update("cg3src_sec").digest("hex"),
      ]
    );

    const loginHeaders = { "x-forwarded-for": "10.255.0.88" };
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

    const wipeLoginRes = await loginWithRetry(WIPE_EMAIL);
    expect(wipeLoginRes.status()).toBe(200);
    wipeToken = (await wipeLoginRes.json()).token;
  });

  test.afterAll(async () => {
    if (!pool) return;
    await new Promise((r) => setTimeout(r, 200));
    await cleanupWave3TestRecords(pool);

    const verifyRes = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM "AiDocumentChunk" WHERE title LIKE '[TEST]%' OR content LIKE '%[TEST]%') AS ai_chunks,
        (SELECT COUNT(*)::int FROM "AutomationRule" WHERE name LIKE '[TEST]%') AS automation_rules,
        (SELECT COUNT(*)::int FROM "AutomationExecutionLog" WHERE "ruleId" IN (SELECT id FROM "AutomationRule" WHERE name LIKE '[TEST]%')) AS automation_logs,
        (SELECT COUNT(*)::int FROM "CompanyOkr" WHERE title LIKE '[TEST]%') AS company_okrs,
        (SELECT COUNT(*)::int FROM "UserTwoFactor" WHERE "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_wave3%@test.internal')) AS two_factor,
        (SELECT COUNT(*)::int FROM "SsoProviderConfig" WHERE name LIKE '[TEST]%' OR slug LIKE 'test-g3-%') AS sso_providers,
        (SELECT COUNT(*)::int FROM "DeviceRemoteWipeToken" WHERE reason LIKE '[TEST]%' OR "deviceId" LIKE 'test_g3_%') AS remote_wipes,
        (SELECT COUNT(*)::int FROM "SecurityAuditLog" WHERE "actorEmail" LIKE 'test_wave3%@test.internal' OR "payloadJson"::text LIKE '%[TEST]%') AS audit_logs,
        (SELECT COUNT(*)::int FROM "PublicKbArticle" WHERE title LIKE '[TEST]%' OR slug LIKE 'test-g3-%') AS kb_articles,
        (SELECT COUNT(*)::int FROM "Task" WHERE title LIKE '[TEST]%') AS tasks,
        (SELECT COUNT(*)::int FROM "Project" WHERE name LIKE '[TEST]%' OR key LIKE 'TG3%' OR key IN ('TSTG3A', 'TSTG3B')) AS projects,
        (SELECT COUNT(*)::int FROM "User" WHERE email LIKE 'test_wave3%@test.internal' OR name LIKE '[TEST]%') AS users
    `);

    const counts = verifyRes.rows[0];
    console.log("[WAVE3_G3_CLEANUP_COUNTS]", JSON.stringify(counts));
    expect(counts).toEqual({
      ai_chunks: 0,
      automation_rules: 0,
      automation_logs: 0,
      company_okrs: 0,
      two_factor: 0,
      sso_providers: 0,
      remote_wipes: 0,
      audit_logs: 0,
      kb_articles: 0,
      tasks: 0,
      projects: 0,
      users: 0,
    });

    // Confirm immutability trigger is active ('O' = origin enabled)
    const trgRes = await pool.query(
      `SELECT tgenabled FROM pg_trigger WHERE tgname = 'trg_security_audit_no_update_delete'`
    );
    expect(trgRes.rows[0]?.tgenabled).toBe("O");

    await pool.end();
  });

  test("TC-G3-01: Sovereign AI Copilot (NL-Filter, WBS Human-in-the-Loop, Portal AI Deflection BR-16, RAG RBAC EC-05 & 0-byte Egress BR-11)", async ({
    request,
  }) => {
    // 1. Verify AI Sovereign Status defaults to LOCAL_ONLY & 0 externalBytesSent
    const statusRes = await request.get(`${BASE_URL}/api/ai/status`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(statusRes.status()).toBe(200);
    const statusJson = await statusRes.json();
    expect(statusJson.mode).toBe("LOCAL_ONLY");
    expect(statusJson.isLocalSovereign).toBe(true);
    expect(statusJson.egressStats.externalBytesSent).toBe(0);

    // 2. Sovereign Egress Guard (BR-11 + TL-FIX-G3-01): blocks 100% external URLs & Cloud Metadata SSRF in LOCAL_ONLY
    const blockedUrls = [
      "https://api.openai.com/v1/chat/completions",
      "https://api.anthropic.com/v1/messages",
      "http://169.254.169.254/latest/meta-data/",
      "http://metadata.google.internal/computeMetadata/v1/",
    ];
    for (const url of blockedUrls) {
      expect(() => assertSovereignEndpointAllowed(url, "LOCAL_ONLY", 1024)).toThrow(
        SovereignEgressError
      );
    }
    // Local LAN/loopback endpoint is permitted
    expect(assertSovereignEndpointAllowed("http://127.0.0.1:11434/api/generate", "LOCAL_ONLY").isLocal).toBe(
      true
    );

    // 3. Vietnamese NL Filter compilation -> Filter Chips (/api/ai/nl-filter)
    const nlRes = await request.post(`${BASE_URL}/api/ai/nl-filter`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        query: "việc khẩn cấp quá hạn đang làm về barrier hầm B3",
        projectId: primaryProjectId,
      },
    });
    expect(nlRes.status()).toBe(200);
    const nlJson = await nlRes.json();
    expect(Array.isArray(nlJson.chips)).toBe(true);
    expect(nlJson.chips.length).toBeGreaterThanOrEqual(2);
    const chipFields = nlJson.chips.map((c: { field: string }) => c.field);
    expect(chipFields).toContain("priority");
    expect(chipFields).toContain("overdue");

    // 4. WBS Decomposition -> Human-in-the-Loop previewOnly: true (/api/ai/wbs-decompose)
    const wbsRes = await request.post(`${BASE_URL}/api/ai/wbs-decompose`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        projectId: primaryProjectId,
        prompt: "Triển khai hệ thống bãi xe thông minh 4 làn hầm B3 tích hợp camera LPR và barrier tự động",
        maxStories: 3,
      },
    });
    expect(wbsRes.status()).toBe(200);
    const wbsJson = await wbsRes.json();
    expect(wbsJson.previewOnly).toBe(true);
    expect(Array.isArray(wbsJson.stories)).toBe(true);
    expect(wbsJson.stories.length).toBeGreaterThanOrEqual(1);
    expect(wbsJson.totalEstimatedHours).toBeGreaterThan(0);

    // 5. Public Portal AI Smart Deflection (BR-16): returns ONLY published KB, 0% leak of unpublished/internal
    const deflectRes = await request.post(`${BASE_URL}/api/portal/ai-deflect`, {
      headers: { "x-forwarded-for": "10.255.0.89" },
      data: {
        title: "Barrier hầm B3 bị kẹt cần không mở được",
        description: "Cần hướng dẫn reset tủ điều khiển barrier hầm B3 và kiểm tra mật khẩu nội bộ",
        limit: 5,
      },
    });
    expect(deflectRes.status()).toBe(200);
    const deflectJson = await deflectRes.json();
    expect(Array.isArray(deflectJson.suggestions)).toBe(true);
    expect(deflectJson.suggestions.length).toBeGreaterThanOrEqual(1);
    const slugs = deflectJson.suggestions.map((s: { slug: string }) => s.slug);
    expect(slugs).toContain("test-g3-barrier-b3-public");
    expect(slugs).not.toContain("test-g3-secret-internal-kb");
    const serializedDeflect = JSON.stringify(deflectJson);
    expect(serializedDeflect).not.toContain("SECRET_INTERNAL_TOKEN_9981");
    expect(serializedDeflect).not.toContain("KZ_SECRET_COST_ALPHA_7749");

    // 6. Hybrid RAG RBAC Pre-Filter (EC-05): MEMBER (not in TSTG3B) gets 0% leakage from TSTG3B secret chunk
    const ragMemberRes = await request.post(`${BASE_URL}/api/ai/rag/query`, {
      headers: { Authorization: `Bearer ${memberToken}` },
      data: {
        query: "KZ_SECRET_COST_ALPHA_7749 bí mật tài chính barrier hầm B3",
        topK: 10,
      },
    });
    expect(ragMemberRes.status()).toBe(200);
    const ragMemberJson = await ragMemberRes.json();
    const ragOutputOnly = JSON.stringify({
      answer: ragMemberJson.answer,
      citations: ragMemberJson.citations,
    });
    expect(ragOutputOnly).not.toContain("KZ_SECRET_COST_ALPHA_7749");
    expect(ragOutputOnly).not.toContain(secretProjectId);
  });

  test("TC-G3-02: Visual Automation Engine (/automations UI, When-If-Then Rule Creation, Dry-Run & Loop Guard hopCount > 3)", async ({
    page,
    request,
  }) => {
    // 1. UI: Open /automations as ADMIN and verify zero horizontal overflow & clean render
    await page.setViewportSize({ width: 1440, height: 900 });
    await attachAdminSession(page);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto(`${BASE_URL}/automations`, { waitUntil: "networkidle" });
    await expect(page.locator("body")).toContainText(/Tự động hóa|Automation/i, { timeout: 15_000 });
    expect(pageErrors).toEqual([]);

    // 2. API: Create a When-If-Then [TEST] Automation Rule
    const createRuleRes = await request.post(`${BASE_URL}/api/automations`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        projectId: primaryProjectId,
        name: "[TEST] Auto Escalate Urgent Barrier Task",
        description: "[TEST] Kiểm thử When-If-Then và chốt chặn hopCount <= 3",
        triggerType: "TASK_STATUS_CHANGED",
        triggerConfig: {},
        conditions: [{ field: "priority", operator: "EQUALS", value: "URGENT" }],
        actions: [
          {
            type: "SEND_NOTIFICATION",
            config: {
              title: "[TEST] Cảnh báo tự động hóa",
              message: "[TEST] Task URGENT vừa chuyển trạng thái",
              userId: adminUserId,
            },
          },
        ],
        isActive: true,
        maxHops: 3,
      },
    });
    expect(createRuleRes.status()).toBe(201);
    const ruleId = (await createRuleRes.json()).rule.id as string;
    expect(ruleId).toBeTruthy();

    // 3. Dry-run at hopCount = 0 -> SUCCESS & nextHopCount = 1
    const runOkRes = await request.post(`${BASE_URL}/api/automations/${ruleId}/test`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        triggerEvent: "TASK_STATUS_CHANGED",
        entityType: "TASK",
        entityId: primaryTaskId,
        payload: { priority: "URGENT", status: "IN_PROGRESS" },
        hopCount: 0,
        dryRun: true,
      },
    });
    expect(runOkRes.status()).toBe(200);
    const runOkJson = await runOkRes.json();
    expect(runOkJson.results.length).toBe(1);
    expect(runOkJson.results[0].status).toBe("SUCCESS");
    expect(runOkJson.results[0].hopCount).toBe(0);
    expect(runOkJson.results[0].nextHopCount).toBe(1);

    // 4. Loop Guard at hopCount = 4 (> 3) -> LOOP_ABORTED
    const runLoopRes = await request.post(`${BASE_URL}/api/automations/${ruleId}/test`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        triggerEvent: "TASK_STATUS_CHANGED",
        entityType: "TASK",
        entityId: primaryTaskId,
        payload: { priority: "URGENT", status: "IN_PROGRESS" },
        hopCount: 4,
        dryRun: true,
      },
    });
    expect(runLoopRes.status()).toBe(200);
    const runLoopJson = await runLoopRes.json();
    expect(runLoopJson.results.length).toBe(1);
    expect(runLoopJson.results[0].status).toBe("LOOP_ABORTED");
    expect(runLoopJson.results[0].errorMessage).toMatch(/hopCount/i);

    // 5. Verify VIEWER cannot create automation rule -> 403
    const viewerCreateRes = await request.post(`${BASE_URL}/api/automations`, {
      headers: { Authorization: `Bearer ${viewerToken}` },
      data: {
        projectId: primaryProjectId,
        name: "[TEST] Viewer Forbidden Rule",
        triggerType: "TASK_CREATED",
        conditions: [],
        actions: [{ type: "EMIT_WEBHOOK", config: { channel: "internal" } }],
      },
    });
    expect(viewerCreateRes.status()).toBe(403);
  });

  test("TC-G3-03: Executive Portfolio 100+ (< 120ms P95 BR-17), Company OKRs, FieldPolicyGuard (US-012) & /mobile QR Hub", async ({
    page,
    request,
  }) => {
    // 1. Warmup + 10-sample P95 benchmark on GET /api/portfolio/summary with 100+ projects
    const warmup = await request.get(`${BASE_URL}/api/portfolio/summary`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(warmup.status()).toBe(200);
    const warmupJson = await warmup.json();
    expect(warmupJson.totals.totalProjects).toBeGreaterThanOrEqual(102);

    const latenciesMs: number[] = [];
    for (let i = 0; i < 10; i++) {
      const t0 = performance.now();
      const res = await request.get(`${BASE_URL}/api/portfolio/summary`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const elapsed = performance.now() - t0;
      expect(res.status()).toBe(200);
      latenciesMs.push(elapsed);
    }
    const p95Ms = percentile(latenciesMs, 95);
    const avgMs = Math.round((latenciesMs.reduce((a, b) => a + b, 0) / latenciesMs.length) * 100) / 100;
    console.log(
      "[BENCH_PORTFOLIO_100_PLUS]",
      JSON.stringify({ totalProjects: warmupJson.totals.totalProjects, samples: latenciesMs.length, avgMs, p95Ms })
    );
    expect(p95Ms).toBeLessThan(120);

    // 2. FieldPolicyGuard (US-012): ADMIN sees costRate/budgetHours; VIEWER has them strictly undefined
    const adminPrimary = warmupJson.projects.find((p: { id: string }) => p.id === primaryProjectId);
    expect(adminPrimary).toBeTruthy();
    expect(adminPrimary.budgetHours).toBe(500);
    expect(adminPrimary.costRate).toBe(450000);

    const viewerSummaryRes = await request.get(`${BASE_URL}/api/portfolio/summary`, {
      headers: { Authorization: `Bearer ${viewerToken}` },
    });
    expect(viewerSummaryRes.status()).toBe(200);
    const viewerSummaryJson = await viewerSummaryRes.json();
    const viewerPrimary = viewerSummaryJson.projects.find((p: { id: string }) => p.id === primaryProjectId);
    expect(viewerPrimary).toBeTruthy();
    expect(viewerPrimary.costRate).toBeUndefined();
    expect(viewerPrimary.budgetHours).toBeUndefined();
    expect(viewerPrimary.estimatedCost).toBeUndefined();

    // 3. Executive Portfolio 1-click Export (DOCX, PDF, XLSX)
    for (const fmt of ["docx", "pdf", "xlsx"] as const) {
      const expRes = await request.get(`${BASE_URL}/api/portfolio/export?format=${fmt}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(expRes.status()).toBe(200);
      const buf = await expRes.body();
      expect(buf.byteLength).toBeGreaterThan(200);
    }

    // 4. Company OKRs CRUD + Link to Project
    const okrCreateRes = await request.post(`${BASE_URL}/api/okrs`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        title: "[TEST] OKR Q4 2026 — Hoàn thành 100% Gate G3 GA",
        quarter: "Q4",
        year: 2026,
        keyResults: [
          {
            title: "[TEST] KR1: Đạt P95 Portfolio < 120ms",
            metricType: "PERCENT",
            startValue: 0,
            targetValue: 100,
            currentValue: 85,
            unit: "%",
            weight: 1,
          },
        ],
      },
    });
    expect(okrCreateRes.status()).toBe(201);
    const okrJson = await okrCreateRes.json();
    const okrId = okrJson.okr.id as string;
    const krId = okrJson.okr.keyResults[0].id as string;

    const linkOkrRes = await request.post(`${BASE_URL}/api/okrs/${okrId}/link-project`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { keyResultId: krId, projectId: primaryProjectId, weight: 1 },
    });
    expect([200, 201]).toContain(linkOkrRes.status());

    // 5. UI: Open /portfolio & /mobile QR Hub (verify kztek-work://onboard)
    await page.setViewportSize({ width: 1440, height: 900 });
    await attachAdminSession(page);
    await page.goto(`${BASE_URL}/portfolio`, { waitUntil: "networkidle" });
    await expect(page.locator("body")).toContainText(/Portfolio|Danh mục|OKR/i, { timeout: 15_000 });

    await page.goto(`${BASE_URL}/mobile`, { waitUntil: "networkidle" });
    await expect(page.locator("body")).toContainText("KZTEK WORK — MOBILE QR HUB", { timeout: 15_000 });
    await expect(page.locator("body")).toContainText("kztek-work://onboard", { timeout: 15_000 });
  });

  test("TC-G3-04: TOTP 2FA, SSO Anti-CSRF (TL-FIX-G3-02), SecurityAuditLog SHA-256 + PG17 Trigger (42501) & Remote Wipe (EC-11)", async ({
    page,
    request,
  }) => {
    // 1. UI: Open /security as ADMIN
    await page.setViewportSize({ width: 1440, height: 900 });
    await attachAdminSession(page);
    await page.goto(`${BASE_URL}/security`, { waitUntil: "networkidle" });
    await expect(page.locator("body")).toContainText(/Bảo mật|Security|2FA|SSO|Audit/i, {
      timeout: 15_000,
    });

    // 2. TOTP 2FA Setup (/api/auth/2fa/setup)
    const setup2faRes = await request.post(`${BASE_URL}/api/auth/2fa/setup`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(setup2faRes.status()).toBe(200);
    const setup2faJson = await setup2faRes.json();
    expect(setup2faJson.otpauthUrl).toMatch(/^otpauth:\/\/totp\//);
    expect(setup2faJson.backupCodes.length).toBe(8);

    // 3. Enterprise SSO Provider + Anti-CSRF HMAC State (TL-FIX-G3-02)
    const ssoSlug = "test-g3-oidc-sso";
    const upsertSsoRes = await request.post(`${BASE_URL}/api/security/sso/providers`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        providerType: "OIDC",
        name: "[TEST] KZTEK Keycloak OIDC Gate G3",
        slug: ssoSlug,
        issuerUrl: "https://sso.kztek.internal/realms/kztek",
        clientId: "kztek-work-g3",
        clientSecret: "test-g3-secret-value",
        defaultRole: "MEMBER",
        isEnabled: true,
      },
    });
    expect(upsertSsoRes.status()).toBe(201);

    // 3a. Forged callback without valid HMAC state -> 401 Fail-Closed
    const forgedSsoRes = await request.post(`${BASE_URL}/api/auth/sso/${ssoSlug}`, {
      headers: { "x-forwarded-for": "10.255.0.91" },
      data: {
        state: "forged_invalid_state_token_12345",
        email: SSO_USER_EMAIL,
        name: "[TEST] Forged User",
      },
    });
    expect(forgedSsoRes.status()).toBe(401);

    // 3b. Valid flow: GET /api/auth/sso/[slug] -> obtain signed HMAC state -> POST succeeds (200)
    const initSsoRes = await request.get(`${BASE_URL}/api/auth/sso/${ssoSlug}`);
    expect(initSsoRes.status()).toBe(200);
    const initSsoJson = await initSsoRes.json();
    expect(initSsoJson.state).toBeTruthy();

    const validSsoRes = await request.post(`${BASE_URL}/api/auth/sso/${ssoSlug}`, {
      headers: { "x-forwarded-for": "10.255.0.92" },
      data: {
        state: initSsoJson.state,
        nonce: initSsoJson.nonce,
        email: SSO_USER_EMAIL,
        name: "[TEST] Wave3 SSO Provisioned User",
      },
    });
    expect(validSsoRes.status()).toBe(200);
    const validSsoJson = await validSsoRes.json();
    expect(validSsoJson.authenticated).toBe(true);
    expect(validSsoJson.user.email).toBe(SSO_USER_EMAIL);

    // 4. SecurityAuditLog SHA-256 Hash Chain Verify & PG17 Immutability Trigger (42501)
    const verifyAuditRes = await request.get(`${BASE_URL}/api/security/audit-logs/verify`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(verifyAuditRes.status()).toBe(200);
    const verifyAuditJson = await verifyAuditRes.json();
    expect(verifyAuditJson.valid).toBe(true);
    expect(verifyAuditJson.checkedCount).toBeGreaterThanOrEqual(2);

    const latestAuditRow = await pool.query(
      `SELECT id FROM "SecurityAuditLog" ORDER BY "sequenceNo" DESC LIMIT 1`
    );
    const sampleAuditId = latestAuditRow.rows[0].id as string;

    // Attempt direct DELETE on PG17 -> MUST be blocked with SQLSTATE 42501
    let deleteErrCode = "";
    try {
      await pool.query(`DELETE FROM "SecurityAuditLog" WHERE id = $1`, [sampleAuditId]);
    } catch (err: unknown) {
      deleteErrCode = (err as { code?: string }).code ?? "";
    }
    expect(deleteErrCode).toBe("42501");

    // Attempt direct UPDATE on PG17 -> MUST be blocked with SQLSTATE 42501
    let updateErrCode = "";
    try {
      await pool.query(`UPDATE "SecurityAuditLog" SET action = 'TAMPERED' WHERE id = $1`, [
        sampleAuditId,
      ]);
    } catch (err: unknown) {
      updateErrCode = (err as { code?: string }).code ?? "";
    }
    expect(updateErrCode).toBe("42501");

    // 5. Remote Wipe (EC-11): Issue wipe for wipeUserId -> subsequent API call returns 403 ACCOUNT_DEACTIVATED
    const issueWipeRes = await request.post(`${BASE_URL}/api/security/remote-wipe`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: {
        userId: wipeUserId,
        deviceId: "test_g3_android_01",
        platform: "ANDROID",
        reason: "[TEST] Thu hồi thiết bị kiểm thử Remote Wipe EC-11",
        deactivateAccount: true,
      },
    });
    expect(issueWipeRes.status()).toBe(201);

    const wipedUserCall = await request.get(`${BASE_URL}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${wipeToken}`,
        "x-device-id": "test_g3_android_01",
      },
    });
    expect(wipedUserCall.status()).toBe(403);
    const wipedJson = await wipedUserCall.json();
    expect(wipedJson.code).toBe("ACCOUNT_DEACTIVATED");
    expect(wipedJson.remoteWipe).toBe(true);
  });

  test("TC-G3-05: Full-App Smoke Crawl (11 Core Routes — 0 HTTP 500 & 0 Uncaught PageErrors)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await attachAdminSession(page);

    const routes = [
      "/board",
      "/my-work",
      "/desktop",
      "/portfolio",
      "/automations",
      "/security",
      "/timesheet",
      "/mobile",
      "/portal",
      "/portal/b2b",
      "/portal/faq",
    ];

    const pageErrors: Array<{ route: string; message: string }> = [];
    const server500Responses: Array<{ route: string; url: string; status: number }> = [];
    let currentRoute = "";

    page.on("pageerror", (err) => {
      pageErrors.push({ route: currentRoute, message: err.message });
    });
    page.on("response", (res) => {
      if (res.status() >= 500) {
        server500Responses.push({
          route: currentRoute,
          url: res.url(),
          status: res.status(),
        });
      }
    });

    for (const route of routes) {
      currentRoute = route;
      const resp = await page.goto(`${BASE_URL}${route}`, {
        waitUntil: "domcontentloaded",
        timeout: 20_000,
      });
      expect(resp?.status() ?? 0, `Route ${route} returned >= 500`).toBeLessThan(500);
      await page.waitForTimeout(350);
    }

    console.log(
      "[WAVE3_G3_SMOKE_CRAWL]",
      JSON.stringify({
        routesCrawled: routes.length,
        pageErrorsCount: pageErrors.length,
        server500Count: server500Responses.length,
      })
    );

    expect(server500Responses).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
