import { test, expect } from "@playwright/test";
import crypto from "node:crypto";
import fs from "node:fs";
import { performance } from "node:perf_hooks";
import { Pool } from "pg";
import { detectDependencyCycle, type DagEdge, type DagTaskNode } from "../../src/lib/dag-cycle-checker";

if (fs.existsSync(".env")) {
  process.loadEnvFile(".env");
}

const PORT = Number(process.env.PLAYWRIGHT_PORT || 3011);
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || `http://127.0.0.1:${PORT}`;
const TEST_PASSWORD = "KzTestPlan02@2026";

const ADMIN_EMAIL = "test_plan02_admin@test.internal";
const MEMBER_EMAIL = "test_plan02_member@test.internal";
const VIEWER_EMAIL = "test_plan02_viewer@test.internal";
const CUSTOMER_EMAIL = "test_plan02_customer@test.internal";

function hashScryptPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function cuidLike(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

interface LatencySummary {
  samples: number;
  minMs: number;
  p50Ms: number;
  p95Ms: number;
  maxMs: number;
  avgMs: number;
}

function summarizeLatencies(values: number[]): LatencySummary {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const pickPercentile = (p: number) => {
    if (n === 0) return 0;
    const idx = Math.min(n - 1, Math.max(0, Math.ceil((p / 100) * n) - 1));
    return Math.round(sorted[idx] * 100) / 100;
  };
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    samples: n,
    minMs: n ? Math.round(sorted[0] * 100) / 100 : 0,
    p50Ms: pickPercentile(50),
    p95Ms: pickPercentile(95),
    maxMs: n ? Math.round(sorted[n - 1] * 100) / 100 : 0,
    avgMs: n ? Math.round((sum / n) * 100) / 100 : 0,
  };
}

let pool: Pool;
let adminUserId = "";
let memberUserId = "";
let viewerUserId = "";

let projectAId = "";
let projectBId = "";
let sprintAId = "";
let sprintBId = "";
let labelAId = "";
let labelBId = "";
let foreignTaskBId = "";

let adminToken = "";
let memberToken = "";
let viewerToken = "";

async function cleanupPlan02TestRecords(db: Pool) {
  // 1. Outbox records linked to [TEST] aggregates, projects or test users
  await db.query(
    `DELETE FROM "TransactionalOutbox"
     WHERE "aggregateId" IN (
       SELECT id FROM "Task"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))
     )
        OR "aggregateId" IN (
          SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B')
        )
        OR "aggregateId" IN (
          SELECT id FROM "CustomerTicket"
          WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_plan02_%@test.internal'
        )
        OR "coalesceKey" LIKE '%cp2prj%'
        OR "coalesceKey" LIKE '%cp2adm%'
        OR "coalesceKey" LIKE '%cp2mem%'
        OR payload::text LIKE '%[TEST]%'
        OR payload::text LIKE '%cp2adm_%'
        OR payload::text LIKE '%cp2mem_%'
        OR payload::text LIKE '%cp2prj%'`
  );

  // 2. Tombstones linked to [TEST] projects or [TEST] actors
  await db.query(
    `DELETE FROM "SyncTombstone"
     WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))
        OR "deletedById" IN (SELECT id FROM "User" WHERE email LIKE 'test_plan02_%@test.internal' OR name LIKE '[TEST]%')`
  );

  // 3. Attachments & TicketComments & CustomerTickets
  await db.query(
    `DELETE FROM "Attachment"
     WHERE "fileName" LIKE '[TEST]%'
        OR "ticketId" IN (
          SELECT id FROM "CustomerTicket"
          WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_plan02_%@test.internal'
        )
        OR "taskId" IN (
          SELECT id FROM "Task"
          WHERE title LIKE '[TEST]%'
             OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))
        )
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))
        OR "uploaderId" IN (SELECT id FROM "User" WHERE email LIKE 'test_plan02_%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "TicketComment"
     WHERE "ticketId" IN (
       SELECT id FROM "CustomerTicket"
       WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_plan02_%@test.internal'
     ) OR message LIKE '[TEST%'`
  );

  await db.query(
    `DELETE FROM "CustomerTicket"
     WHERE title LIKE '[TEST]%'
        OR "customerEmail" LIKE 'test_plan02_%@test.internal'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))`
  );

  // 4. Task child tables: TaskDependency, TaskLabel, Subtask, Activity, Comment
  await db.query(
    `DELETE FROM "TaskDependency"
     WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))
        OR "blockerTaskId" IN (SELECT id FROM "Task" WHERE title LIKE '[TEST]%')
        OR "blockedTaskId" IN (SELECT id FROM "Task" WHERE title LIKE '[TEST]%')
        OR "createdById" IN (SELECT id FROM "User" WHERE email LIKE 'test_plan02_%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "TaskLabel"
     WHERE "taskId" IN (
       SELECT id FROM "Task"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))
     )
        OR "labelId" IN (
          SELECT id FROM "Label"
          WHERE name LIKE '[TEST]%'
             OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))
        )`
  );

  await db.query(
    `DELETE FROM "Subtask"
     WHERE title LIKE '[TEST]%'
        OR "taskId" IN (
          SELECT id FROM "Task"
          WHERE title LIKE '[TEST]%'
             OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))
        )`
  );

  await db.query(
    `DELETE FROM "Activity"
     WHERE "taskId" IN (
       SELECT id FROM "Task"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))
     )
        OR "actorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_plan02_%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "Comment"
     WHERE "taskId" IN (
       SELECT id FROM "Task"
       WHERE title LIKE '[TEST]%'
          OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))
     )
        OR "authorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_plan02_%@test.internal' OR name LIKE '[TEST]%')`
  );

  // Clear parentId self-references first before deleting Tasks
  await db.query(
    `UPDATE "Task"
     SET "parentId" = NULL
     WHERE title LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))`
  );

  await db.query(
    `DELETE FROM "Task"
     WHERE title LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))`
  );

  await db.query(
    `DELETE FROM "Sprint"
     WHERE name LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))`
  );

  await db.query(
    `DELETE FROM "Label"
     WHERE name LIKE '[TEST]%'
        OR "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))`
  );

  await db.query(
    `DELETE FROM "ProjectMember"
     WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_plan02_%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B')`
  );

  await db.query(
    `DELETE FROM "Notification"
     WHERE title LIKE '%[TEST]%'
        OR message LIKE '%[TEST]%'
        OR "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_plan02_%@test.internal' OR name LIKE '[TEST]%')
        OR "actorId" IN (SELECT id FROM "User" WHERE email LIKE 'test_plan02_%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "UserNotificationPreference"
     WHERE "userId" IN (SELECT id FROM "User" WHERE email LIKE 'test_plan02_%@test.internal' OR name LIKE '[TEST]%')`
  );

  await db.query(
    `DELETE FROM "User"
     WHERE email LIKE 'test_plan02_%@test.internal' OR name LIKE '[TEST]%'`
  );
}

test.describe.serial("Wave 1 PLAN-02 Backbone — Real PostgreSQL 17 E2E & Benchmark Suite", () => {
  test.beforeAll(async ({ request }) => {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
    await cleanupPlan02TestRecords(pool);

    adminUserId = cuidLike("cp2adm");
    memberUserId = cuidLike("cp2mem");
    viewerUserId = cuidLike("cp2vwr");

    projectAId = cuidLike("cp2prjA");
    projectBId = cuidLike("cp2prjB");
    sprintAId = cuidLike("cp2sprA");
    sprintBId = cuidLike("cp2sprB");
    labelAId = cuidLike("cp2lblA");
    labelBId = cuidLike("cp2lblB");
    foreignTaskBId = cuidLike("cp2tskB");

    const pwHash = hashScryptPassword(TEST_PASSWORD);

    await pool.query(
      `INSERT INTO "User" (id, name, email, "passwordHash", "mustChangePassword", "isActive", "tokenVersion", "avatarColor", title, role)
       VALUES
         ($1, '[TEST] Plan02 Admin', $2, $3, false, true, 1, '#D94814', 'QA Admin', 'ADMIN'),
         ($4, '[TEST] Plan02 Member', $5, $3, false, true, 1, '#2563EB', 'QA Engineer Member', 'MEMBER'),
         ($6, '[TEST] Plan02 Viewer', $7, $3, false, true, 1, '#64748B', 'QA Observer', 'VIEWER')`,
      [adminUserId, ADMIN_EMAIL, pwHash, memberUserId, MEMBER_EMAIL, viewerUserId, VIEWER_EMAIL]
    );

    await pool.query(
      `INSERT INTO "Project" (id, name, key, description, status, "ownerId", "updatedAt")
       VALUES
         ($1, '[TEST] PLAN-02 Backbone Project Alpha', 'TSTP2A', '[TEST] Dự án kiểm thử lõi WBS, DAG, Merge & FTS', 'IN_PROGRESS', $2, NOW()),
         ($3, '[TEST] PLAN-02 Isolated Project Beta', 'TSTP2B', '[TEST] Dự án cô lập kiểm chứng chống Cross-Project IDOR', 'IN_PROGRESS', $2, NOW())`,
      [projectAId, adminUserId, projectBId]
    );

    await pool.query(
      `INSERT INTO "ProjectMember" (id, "projectId", "userId", role)
       VALUES
         ($1, $2, $3, 'OWNER'),
         ($4, $2, $5, 'MEMBER'),
         ($6, $2, $7, 'VIEWER'),
         ($8, $9, $3, 'OWNER')`,
      [
        cuidLike("cp2pm1"),
        projectAId,
        adminUserId,
        cuidLike("cp2pm2"),
        memberUserId,
        cuidLike("cp2pm3"),
        viewerUserId,
        cuidLike("cp2pm4"),
        projectBId,
      ]
    );

    await pool.query(
      `INSERT INTO "Sprint" (id, "projectId", name, goal, status)
       VALUES
         ($1, $2, '[TEST] Sprint Alpha P02', '[TEST] Goal Alpha', 'ACTIVE'),
         ($3, $4, '[TEST] Sprint Beta P02', '[TEST] Goal Beta', 'ACTIVE')`,
      [sprintAId, projectAId, sprintBId, projectBId]
    );

    await pool.query(
      `INSERT INTO "Label" (id, "projectId", name, color)
       VALUES
         ($1, $2, '[TEST] Label Alpha', '#16A34A'),
         ($3, $4, '[TEST] Label Beta', '#DC2626')`,
      [labelAId, projectAId, labelBId, projectBId]
    );

    await pool.query(
      `INSERT INTO "Task" (id, "projectId", number, title, description, type, status, priority, "hierarchyLevel", "hierarchyPath", version, position, "creatorId", "updatedAt")
       VALUES ($1, $2, 1, '[TEST] Cấu hình mật khóa trạm thu phí Beta', '[TEST] Dữ liệu nội bộ chỉ thuộc Project Beta', 'TASK', 'TODO', 'HIGH', 3, $1, 1, 1000, $3, NOW())`,
      [foreignTaskBId, projectBId, adminUserId]
    );

    const loginUser = async (email: string) => {
      const res = await request.post(`${BASE_URL}/api/auth/login`, {
        data: { email, password: TEST_PASSWORD },
      });
      expect(res.status(), `Login for ${email}`).toBe(200);
      const json = await res.json();
      expect(typeof json.token).toBe("string");
      return json.token as string;
    };

    adminToken = await loginUser(ADMIN_EMAIL);
    memberToken = await loginUser(MEMBER_EMAIL);
    viewerToken = await loginUser(VIEWER_EMAIL);
  });

  test.afterAll(async () => {
    if (!pool) return;
    // Allow fire-and-forget async Outbox enqueue microtasks to settle before cleanup
    await new Promise((r) => setTimeout(r, 350));
    await cleanupPlan02TestRecords(pool);

    const verifyRes = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B')) AS projects,
        (SELECT COUNT(*)::int FROM "Task" WHERE title LIKE '[TEST]%') AS tasks,
        (SELECT COUNT(*)::int FROM "Subtask" WHERE title LIKE '[TEST]%') AS subtasks,
        (SELECT COUNT(*)::int FROM "TaskDependency" WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))) AS dependencies,
        (SELECT COUNT(*)::int FROM "CustomerTicket" WHERE title LIKE '[TEST]%' OR "customerEmail" LIKE 'test_plan02_%@test.internal') AS tickets,
        (SELECT COUNT(*)::int FROM "TransactionalOutbox" WHERE payload::text LIKE '%[TEST]%' OR "coalesceKey" LIKE '%cp2prj%') AS outbox,
        (SELECT COUNT(*)::int FROM "SyncTombstone" WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '[TEST]%' OR key IN ('TSTP2A', 'TSTP2B'))) AS tombstones,
        (SELECT COUNT(*)::int FROM "User" WHERE email LIKE 'test_plan02_%@test.internal' OR name LIKE '[TEST]%') AS users
    `);

    const counts = verifyRes.rows[0];
    console.log("[PLAN02_CLEANUP_VERIFY_COUNTS]", JSON.stringify(counts));
    expect(counts).toEqual({
      projects: 0,
      tasks: 0,
      subtasks: 0,
      dependencies: 0,
      tickets: 0,
      outbox: 0,
      tombstones: 0,
      users: 0,
    });

    await pool.end();
  });

  test("TC-P02-01: WBS 4-Tier Hierarchy (ltree), Ancestor Rollup Excluding CANCELLED (BR-01..02) & Cross-Project IDOR Guards", async ({
    request,
  }) => {
    const authAdmin = { Authorization: `Bearer ${adminToken}` };
    const authViewer = { Authorization: `Bearer ${viewerToken}` };

    // 1. Create L1 EPIC
    const epicRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authAdmin,
      data: {
        title: "[TEST] EPIC L1 Hệ thống Kiểm soát Vào Ra Cổng Chính",
        type: "EPIC",
        priority: "URGENT",
      },
    });
    expect(epicRes.status()).toBe(201);
    const epic = (await epicRes.json()).task;
    expect(epic.hierarchyLevel).toBe(1);
    expect(epic.hierarchyPath).toBe(epic.id);
    expect(epic.version).toBe(1);

    // 2. Create L2 STORY under EPIC
    const storyRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authAdmin,
      data: {
        title: "[TEST] STORY L2 Cụm Làn Xe Tự Động",
        type: "STORY",
        parentId: epic.id,
        sprintId: sprintAId,
        labelIds: [labelAId],
      },
    });
    expect(storyRes.status()).toBe(201);
    const story = (await storyRes.json()).task;
    expect(story.hierarchyLevel).toBe(2);
    expect(story.hierarchyPath).toBe(`${epic.id}.${story.id}`);

    // 3. Create three L3 TASKs under STORY
    const t3ARes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authAdmin,
      data: {
        title: "[TEST] TASK L3-A Đấu nối tủ điều khiển trung tâm",
        type: "TASK",
        parentId: story.id,
        storyPoints: 5,
        estimatedHours: 8,
      },
    });
    expect(t3ARes.status()).toBe(201);
    const taskL3A = (await t3ARes.json()).task;
    expect(taskL3A.hierarchyLevel).toBe(3);
    expect(taskL3A.hierarchyPath).toBe(`${epic.id}.${story.id}.${taskL3A.id}`);

    const t3BRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authAdmin,
      data: {
        title: "[TEST] TASK L3-B Cấu hình vòng từ phát hiện xe",
        type: "TASK",
        parentId: story.id,
        storyPoints: 5,
        estimatedHours: 12,
      },
    });
    expect(t3BRes.status()).toBe(201);
    const taskL3B = (await t3BRes.json()).task;

    const t3CancelRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authAdmin,
      data: {
        title: "[TEST] TASK L3-C Hạng mục phụ dời sang giai đoạn 2",
        type: "TASK",
        parentId: story.id,
        storyPoints: 10,
        estimatedHours: 20,
      },
    });
    expect(t3CancelRes.status()).toBe(201);
    const taskL3Cancel = (await t3CancelRes.json()).task;

    // 4. Create L4 Subtasks under taskL3A and verify 4-tier bottom-up rollup
    const sub1Res = await request.post(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${taskL3A.id}/subtasks`,
      {
        headers: authAdmin,
        data: { title: "[TEST] Subtask L4-1 Đấu nguồn 24VDC", estimatedHours: 4, done: false },
      }
    );
    expect(sub1Res.status()).toBe(201);
    const sub1 = (await sub1Res.json()).subtask;

    const sub2Res = await request.post(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${taskL3A.id}/subtasks`,
      {
        headers: authAdmin,
        data: { title: "[TEST] Subtask L4-2 Kiểm tra relay mở cổng", estimatedHours: 4, done: false },
      }
    );
    expect(sub2Res.status()).toBe(201);

    // Complete Subtask 1 (4h / 8h = 50% on taskL3A -> 5 * 50% / 20 total pts = 12.5% on Story & Epic)
    const patchSub1 = await request.patch(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${taskL3A.id}/subtasks/${sub1.id}`,
      {
        headers: authAdmin,
        data: { done: true },
      }
    );
    expect(patchSub1.status()).toBe(200);

    const checkTaskA1 = await (
      await request.get(`${BASE_URL}/api/projects/${projectAId}/tasks/${taskL3A.id}`, {
        headers: authAdmin,
      })
    ).json();
    expect(checkTaskA1.task.progressPercent).toBe(50);

    const checkEpicBeforeCancel = await (
      await request.get(`${BASE_URL}/api/projects/${projectAId}/tasks/${epic.id}`, {
        headers: authAdmin,
      })
    ).json();
    expect(checkEpicBeforeCancel.task.storyPoints).toBe(20);
    expect(checkEpicBeforeCancel.task.estimatedHours).toBe(40);
    expect(checkEpicBeforeCancel.task.progressPercent).toBe(12.5);

    // 5. Verify PostgreSQL 17 ltree subtree query (<@) and GiST index
    const ltreeSubtree = await pool.query<{ id: string; hierarchyLevel: number }>(
      `SELECT id, "hierarchyLevel"
       FROM "Task"
       WHERE "projectId" = $1
         AND ("hierarchyPath"::public.ltree) <@ ($2::public.ltree)
       ORDER BY "hierarchyLevel" ASC`,
      [projectAId, epic.id]
    );
    expect(ltreeSubtree.rows.length).toBe(5);
    expect(ltreeSubtree.rows[0].id).toBe(epic.id);

    // 6. Mark taskL3A = DONE and taskL3Cancel = CANCELLED -> verify CANCELLED is 100% excluded (BR-01..02)
    const doneARes = await request.patch(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${taskL3A.id}`,
      {
        headers: authAdmin,
        data: { status: "DONE" },
      }
    );
    expect(doneARes.status()).toBe(200);

    const cancelCRes = await request.patch(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${taskL3Cancel.id}`,
      {
        headers: authAdmin,
        data: {
          status: "CANCELLED",
          cancelReason: "[TEST] Khách hàng thống nhất dời hạng mục sang giai đoạn 2",
        },
      }
    );
    expect(cancelCRes.status()).toBe(200);

    // Active children of Story are now ONLY taskL3A (5 pts, 8h, DONE=100%) and taskL3B (5 pts, 12h, TODO=0%)
    // Expected rollup on BOTH Story (L2) and Epic (L1): storyPoints=10, estimatedHours=20, progressPercent=50
    const storyAfter = (
      await (
        await request.get(`${BASE_URL}/api/projects/${projectAId}/tasks/${story.id}`, {
          headers: authAdmin,
        })
      ).json()
    ).task;
    expect(storyAfter.storyPoints).toBe(10);
    expect(storyAfter.estimatedHours).toBe(20);
    expect(storyAfter.progressPercent).toBe(50);

    const epicAfter = (
      await (
        await request.get(`${BASE_URL}/api/projects/${projectAId}/tasks/${epic.id}`, {
          headers: authAdmin,
        })
      ).json()
    ).task;
    expect(epicAfter.storyPoints).toBe(10);
    expect(epicAfter.estimatedHours).toBe(20);
    expect(epicAfter.progressPercent).toBe(50);

    // 7. Depth limit (422) & Cross-Project IDOR guards (400) & VIEWER RBAC (403)
    const exceedDepthRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authAdmin,
      data: {
        title: "[TEST] Invalid L4 Task On Task Table",
        type: "TASK",
        parentId: taskL3B.id,
      },
    });
    expect(exceedDepthRes.status()).toBe(422);
    expect((await exceedDepthRes.json()).code).toBe("MAX_HIERARCHY_DEPTH_EXCEEDED");

    const crossParentRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authAdmin,
      data: {
        title: "[TEST] Cross-Project Parent Attempt",
        parentId: foreignTaskBId,
      },
    });
    expect(crossParentRes.status()).toBe(400);
    expect((await crossParentRes.json()).code).toBe("INVALID_PARENT_TASK");

    const crossSprintRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authAdmin,
      data: {
        title: "[TEST] Cross-Project Sprint Attempt",
        sprintId: sprintBId,
      },
    });
    expect(crossSprintRes.status()).toBe(400);
    expect((await crossSprintRes.json()).code).toBe("INVALID_SPRINT");

    const crossLabelRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authAdmin,
      data: {
        title: "[TEST] Cross-Project Label Attempt",
        labelIds: [labelBId],
      },
    });
    expect(crossLabelRes.status()).toBe(400);
    expect((await crossLabelRes.json()).code).toBe("INVALID_LABELS");

    const viewerCreateRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authViewer,
      data: { title: "[TEST] Viewer Forbidden Task" },
    });
    expect(viewerCreateRes.status()).toBe(403);
    expect((await viewerCreateRes.json()).code).toBe("FORBIDDEN_VIEWER");
  });

  test("TC-P02-02: Directed DAG Dependencies (EC-03), Critical Path, BR-03 Blocked Gate & < 15ms Cycle Benchmark", async ({
    request,
  }) => {
    const authAdmin = { Authorization: `Bearer ${adminToken}` };
    const authMember = { Authorization: `Bearer ${memberToken}` };

    const createDagNode = async (title: string, estimatedHours: number) => {
      const res = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
        headers: authAdmin,
        data: { title, type: "TASK", status: "TODO", estimatedHours },
      });
      expect(res.status()).toBe(201);
      return (await res.json()).task as { id: string; number: number };
    };

    const dagA = await createDagNode("[TEST] DAG Node A Khảo sát hạ tầng cáp", 16);
    const dagB = await createDagNode("[TEST] DAG Node B Lắp đặt trụ Barrier", 24);
    const dagC = await createDagNode("[TEST] DAG Node C Kiểm định nghiệm thu làn", 8);

    const codeA = `TSTP2A-${dagA.number}`;
    const codeB = `TSTP2A-${dagB.number}`;
    const codeC = `TSTP2A-${dagC.number}`;

    // Edge A -> B
    const depABRes = await request.post(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${dagA.id}/dependencies`,
      {
        headers: authAdmin,
        data: { blockerTaskId: dagA.id, blockedTaskId: dagB.id, type: "FINISH_TO_START", lagDays: 1 },
      }
    );
    expect(depABRes.status()).toBe(201);

    // Duplicate A -> B => 409 DUPLICATE_DEPENDENCY
    const dupABRes = await request.post(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${dagA.id}/dependencies`,
      {
        headers: authAdmin,
        data: { blockerTaskId: dagA.id, blockedTaskId: dagB.id, type: "FINISH_TO_START" },
      }
    );
    expect(dupABRes.status()).toBe(409);
    expect((await dupABRes.json()).code).toBe("DUPLICATE_DEPENDENCY");

    // Cross-project edge => 404 CROSS_PROJECT_OR_MISSING_TASK
    const crossDepRes = await request.post(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${dagA.id}/dependencies`,
      {
        headers: authAdmin,
        data: { blockerTaskId: dagA.id, blockedTaskId: foreignTaskBId, type: "FINISH_TO_START" },
      }
    );
    expect(crossDepRes.status()).toBe(404);
    expect((await crossDepRes.json()).code).toBe("CROSS_PROJECT_OR_MISSING_TASK");

    // Edge B -> C
    const depBCRes = await request.post(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${dagB.id}/dependencies`,
      {
        headers: authAdmin,
        data: { blockerTaskId: dagB.id, blockedTaskId: dagC.id, type: "FINISH_TO_START", lagDays: 0 },
      }
    );
    expect(depBCRes.status()).toBe(201);

    // Verify GET dependencies on B shows isBlocked = true by A
    const getDepsB = await (
      await request.get(`${BASE_URL}/api/projects/${projectAId}/tasks/${dagB.id}/dependencies`, {
        headers: authAdmin,
      })
    ).json();
    expect(getDepsB.isBlocked).toBe(true);
    expect(getDepsB.activeBlockerCodes).toContain(codeA);

    // Verify Critical Path API
    const cpRes = await request.get(`${BASE_URL}/api/projects/${projectAId}/critical-path`, {
      headers: authAdmin,
    });
    expect(cpRes.status()).toBe(200);
    const cpJson = await cpRes.json();
    expect(cpJson.projectDurationDays).toBeGreaterThanOrEqual(7); // 2d + 1d lag + 3d + 1d = 7d
    expect(cpJson.criticalCodes).toEqual(expect.arrayContaining([codeA, codeB, codeC]));
    expect(cpJson.blockedTaskIds).toEqual(expect.arrayContaining([dagB.id, dagC.id]));

    // Benchmark Cycle Detection on C -> A (closing cycle A -> B -> C -> A)
    // Layer A: Real PostgreSQL 17 Graph Fetch + Directed DFS Cycle Engine (20 warm samples)
    // Layer B: Full HTTP Loopback (fetch keep-alive -> Edge JWT + withApiAuth + Prisma $transaction -> 422 CYCLE_DETECTED)
    const cycleUrl = `${BASE_URL}/api/projects/${projectAId}/tasks/${dagC.id}/dependencies`;
    const cycleBody = JSON.stringify({
      blockerTaskId: dagC.id,
      blockedTaskId: dagA.id,
      type: "FINISH_TO_START",
    });

    for (let w = 0; w < 5; w++) {
      await Promise.all([
        pool.query(`SELECT id, number, status FROM "Task" WHERE "projectId" = $1`, [projectAId]),
        pool.query(`SELECT "blockerTaskId", "blockedTaskId", type, "lagDays" FROM "TaskDependency" WHERE "projectId" = $1`, [projectAId]),
      ]);
      const warmRes = await fetch(cycleUrl, {
        method: "POST",
        headers: { ...authAdmin, "Content-Type": "application/json" },
        body: cycleBody,
      });
      expect(warmRes.status).toBe(422);
      await warmRes.json();
    }

    const dagPg17DfsLatenciesMs: number[] = [];
    for (let i = 0; i < 20; i++) {
      const t0 = performance.now();
      const [tasksRows, depsRows] = await Promise.all([
        pool.query<{ id: string; number: number; status: string }>(
          `SELECT id, number, status FROM "Task" WHERE "projectId" = $1`,
          [projectAId]
        ),
        pool.query<{ blockerTaskId: string; blockedTaskId: string; type: string; lagDays: number }>(
          `SELECT "blockerTaskId", "blockedTaskId", type, "lagDays" FROM "TaskDependency" WHERE "projectId" = $1`,
          [projectAId]
        ),
      ]);
      const nodes: DagTaskNode[] = tasksRows.rows.map((t) => ({
        id: t.id,
        code: `TSTP2A-${t.number}`,
        status: t.status,
      }));
      const edges: DagEdge[] = depsRows.rows.map((e) => ({
        blockerTaskId: e.blockerTaskId,
        blockedTaskId: e.blockedTaskId,
        type: e.type as DagEdge["type"],
        lagDays: e.lagDays,
      }));
      const res = detectDependencyCycle(nodes, edges, {
        blockerTaskId: dagC.id,
        blockedTaskId: dagA.id,
        type: "FINISH_TO_START",
        lagDays: 0,
      });
      dagPg17DfsLatenciesMs.push(performance.now() - t0);
      expect(res.hasCycle).toBe(true);
      if (res.hasCycle) {
        expect(res.cycleCodes).toEqual([codeA, codeB, codeC, codeA]);
      }
    }

    const cycleHttpLatenciesMs: number[] = [];
    let lastCyclePayload: any = null;
    for (let i = 0; i < 20; i++) {
      const t0 = performance.now();
      const cycleRes = await fetch(cycleUrl, {
        method: "POST",
        headers: { ...authAdmin, "Content-Type": "application/json" },
        body: cycleBody,
      });
      lastCyclePayload = await cycleRes.json();
      const elapsed = performance.now() - t0;
      cycleHttpLatenciesMs.push(elapsed);
      expect(cycleRes.status).toBe(422);
    }

    expect(lastCyclePayload.code).toBe("CYCLE_DETECTED");
    expect(lastCyclePayload.cycleCodes).toEqual([codeA, codeB, codeC, codeA]);

    const dagPg17DfsSummary = summarizeLatencies(dagPg17DfsLatenciesMs);
    const dagHttpSummary = summarizeLatencies(cycleHttpLatenciesMs);
    console.log("[BENCHMARK_DAG_PG17_DFS]", JSON.stringify(dagPg17DfsSummary));
    console.log("[BENCHMARK_DAG_HTTP_LOOPBACK]", JSON.stringify(dagHttpSummary));
    expect(dagPg17DfsSummary.p95Ms).toBeLessThan(15);
    expect(dagHttpSummary.p95Ms).toBeLessThan(30);

    // BR-03: MEMBER cannot mark blocked task B as DONE even if spoofing overrideBlocked: true
    const memberCloseBlocked = await request.patch(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${dagB.id}`,
      {
        headers: authMember,
        data: { status: "DONE", overrideBlocked: true },
      }
    );
    expect(memberCloseBlocked.status()).toBe(422);
    expect((await memberCloseBlocked.json()).code).toBe("TASK_BLOCKED");

    // ADMIN without overrideBlocked -> 422 TASK_BLOCKED; ADMIN with overrideBlocked: true -> 200 OK + Activity audit
    const adminNoOverride = await request.patch(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${dagB.id}`,
      {
        headers: authAdmin,
        data: { status: "DONE" },
      }
    );
    expect(adminNoOverride.status()).toBe(422);

    const adminWithOverride = await request.patch(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${dagB.id}`,
      {
        headers: authAdmin,
        data: { status: "DONE", overrideBlocked: true },
      }
    );
    expect(adminWithOverride.status()).toBe(200);
  });

  test("TC-P02-03: Field-Level Optimistic Merge (EC-02) — Disjoint Auto-Merge (200) vs Same-Field Conflict (409)", async ({
    request,
  }) => {
    const authAdmin = { Authorization: `Bearer ${adminToken}` };
    const authMember = { Authorization: `Bearer ${memberToken}` };

    const createRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authAdmin,
      data: {
        title: "[TEST] Công việc kiểm thử hòa giải đồng thời Field-Level Merge",
        priority: "LOW",
        storyPoints: 2,
      },
    });
    expect(createRes.status()).toBe(201);
    const created = (await createRes.json()).task;
    expect(created.version).toBe(1);

    // 1. Two sessions both holding baseVersion = 1 edit DIFFERENT fields (priority vs dueDate) concurrently
    const [session1Res, session2Res] = await Promise.all([
      request.patch(`${BASE_URL}/api/projects/${projectAId}/tasks/${created.id}`, {
        headers: authAdmin,
        data: { priority: "URGENT", baseVersion: 1 },
      }),
      request.patch(`${BASE_URL}/api/projects/${projectAId}/tasks/${created.id}`, {
        headers: authMember,
        data: { dueDate: "2026-12-25", baseVersion: 1 },
      }),
    ]);

    expect(session1Res.status()).toBe(200);
    expect(session2Res.status()).toBe(200);
    const s1Body = await session1Res.json();
    const s2Body = await session2Res.json();
    expect(s1Body.autoMerged || s2Body.autoMerged).toBe(true);

    const afterDisjoint = (
      await (
        await request.get(`${BASE_URL}/api/projects/${projectAId}/tasks/${created.id}`, {
          headers: authAdmin,
        })
      ).json()
    ).task;
    expect(afterDisjoint.version).toBe(3);
    expect(afterDisjoint.priority).toBe("URGENT");
    expect(String(afterDisjoint.dueDate)).toContain("2026-12-25");

    // 2. Two sessions both holding baseVersion = 3 edit the SAME field ('title') -> second must get 409 FIELD_CONFLICT
    const vBase = afterDisjoint.version;
    const winPatchRes = await request.patch(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${created.id}`,
      {
        headers: authAdmin,
        data: { title: "[TEST] Tiêu đề cập nhật bởi Phiên 1 thành công", baseVersion: vBase },
      }
    );
    expect(winPatchRes.status()).toBe(200);
    expect((await winPatchRes.json()).task.version).toBe(vBase + 1);

    const conflictPatchRes = await request.patch(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${created.id}`,
      {
        headers: authMember,
        data: { title: "[TEST] Tiêu đề xung đột từ Phiên 2 cũ", baseVersion: vBase },
      }
    );
    expect(conflictPatchRes.status()).toBe(409);
    const conflictJson = await conflictPatchRes.json();
    expect(conflictJson.code).toBe("FIELD_CONFLICT");
    expect(conflictJson.conflictingFields).toContain("title");
    expect(conflictJson.serverVersion).toBe(vBase + 1);
    expect(conflictJson.clientBaseVersion).toBe(vBase);
    expect(conflictJson.serverState.title).toBe("[TEST] Tiêu đề cập nhật bởi Phiên 1 thành công");
  });

  test("TC-P02-04: Vietnamese Unaccented FTS (GET /api/search), P95 <= 15ms Warm Benchmark & RBAC/Secret Isolation", async ({
    request,
  }) => {
    const authAdmin = { Authorization: `Bearer ${adminToken}` };
    const authMember = { Authorization: `Bearer ${memberToken}` };

    // 1. Seed Vietnamese diacritic-rich [TEST] Tasks & CustomerTicket
    const barrierTaskRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authAdmin,
      data: {
        title: "[TEST] Lắp đặt Barrier tự động cổng số 2 Đống Đa",
        description: "[TEST] Thi công bệ móng, đấu nối cảm biến an toàn quang học và vòng từ",
        contactName: "Nguyễn Đức Đạt",
        priority: "URGENT",
      },
    });
    expect(barrierTaskRes.status()).toBe(201);
    const barrierTask = (await barrierTaskRes.json()).task;

    const uhfTaskRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authAdmin,
      data: {
        title: "[TEST] Đầu đọc thẻ tầm xa UHF làn xe tải",
        description: "[TEST] Hiệu chỉnh góc phân cực ăng-ten đọc khoảng cách 8 mét",
        priority: "HIGH",
      },
    });
    expect(uhfTaskRes.status()).toBe(201);
    const uhfTask = (await uhfTaskRes.json()).task;

    const testTicketId = cuidLike("cp2tkt");
    const testTrackingCode = `TK-20261204-P02${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    await pool.query(
      `INSERT INTO "CustomerTicket" (
         id, "trackingCode", "projectId", title, description, type, status, priority,
         "customerName", "customerEmail", "internalNotes", "updatedAt"
       ) VALUES (
         $1, $2, $3,
         '[TEST] Sự cố nhận diện biển số đêm mưa',
         '[TEST] Camera ANPR cổng phụ bị lóa đèn pha xe tải',
         'BUG', 'OPEN', 'HIGH',
         '[TEST] Khách hàng Đống Đa', $4,
         '[TEST_SECRET_INTERNAL_NOTES_P02_NEVER_EXPOSE]',
         NOW()
       )`,
      [testTicketId, testTrackingCode, projectAId, CUSTOMER_EMAIL]
    );

    // 2. Unauthenticated search -> 401 UNAUTHENTICATED
    const anonSearch = await request.get(`${BASE_URL}/api/search?q=barrier`);
    expect(anonSearch.status()).toBe(401);

    // 3. Member searching Project B (not a member) -> 403 FORBIDDEN_PROJECT
    const forbiddenProjectSearch = await request.get(
      `${BASE_URL}/api/search?q=beta&projectId=${projectBId}`,
      { headers: authMember }
    );
    expect(forbiddenProjectSearch.status()).toBe(403);
    expect((await forbiddenProjectSearch.json()).code).toBe("FORBIDDEN_PROJECT");

    // Global search by Member must return 0 hits from Project B
    const globalMemberSearch = await (
      await request.get(`${BASE_URL}/api/search?q=mat+khoa+tram+thu+phi+beta`, {
        headers: authMember,
      })
    ).json();
    expect(globalMemberSearch.hits.some((h: any) => h.projectId === projectBId)).toBe(false);

    // 4. Unaccented Vietnamese & đ/Đ matching + 0% internalNotes exposure
    const searchBarrierRes = await request.get(
      `${BASE_URL}/api/search?q=${encodeURIComponent("lap dat barrier dong da")}&projectId=${projectAId}`,
      { headers: authMember }
    );
    expect(searchBarrierRes.status()).toBe(200);
    const searchBarrierJson = await searchBarrierRes.json();
    expect(searchBarrierJson.taskHits.length).toBeGreaterThanOrEqual(1);
    expect(searchBarrierJson.taskHits[0].id).toBe(barrierTask.id);

    const searchUhfRes = await request.get(
      `${BASE_URL}/api/search?q=${encodeURIComponent("dau doc the uhf")}&projectId=${projectAId}`,
      { headers: authMember }
    );
    expect(searchUhfRes.status()).toBe(200);
    const searchUhfJson = await searchUhfRes.json();
    expect(searchUhfJson.taskHits.length).toBeGreaterThanOrEqual(1);
    expect(searchUhfJson.taskHits[0].id).toBe(uhfTask.id);

    const searchTicketRes = await request.get(
      `${BASE_URL}/api/search?q=${encodeURIComponent("nhan dien bien so dem mua")}&projectId=${projectAId}`,
      { headers: authMember }
    );
    expect(searchTicketRes.status()).toBe(200);
    const rawSearchTicketText = await searchTicketRes.text();
    expect(rawSearchTicketText).not.toContain("internalNotes");
    expect(rawSearchTicketText).not.toContain("[TEST_SECRET_INTERNAL_NOTES_P02_NEVER_EXPOSE]");
    expect(rawSearchTicketText).not.toContain(CUSTOMER_EMAIL);
    const searchTicketJson = JSON.parse(rawSearchTicketText);
    expect(searchTicketJson.ticketHits.some((h: any) => h.id === testTicketId)).toBe(true);

    // 5. Verify PostgreSQL 17 GIN BitmapOr plan (0% Seq Scan when index scan evaluated)
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SET LOCAL enable_seqscan = off");
      const explainRes = await client.query<{ "QUERY PLAN": string }>(`
        EXPLAIN (COSTS OFF)
        SELECT t."id"
        FROM "Task" t
        WHERE
          (
            pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."title", ''))), 'A') ||
            pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."contactName", ''))), 'A') ||
            pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."description", ''))), 'B')
          ) @@ pg_catalog.to_tsquery('simple', 'lap:* & dat:* & barrier:*')
          OR pg_catalog.lower(public.kz_immutable_unaccent(COALESCE(t."title", ''))) % 'lap dat barrier'
      `);
      const planText = explainRes.rows.map((r) => r["QUERY PLAN"]).join("\n");
      expect(planText).toContain("idx_task_fts_vi_gin");
      expect(planText).toContain("idx_task_title_unaccent_trgm_gin");
      await client.query("ROLLBACK");
    } finally {
      client.release();
    }

    // 6. Warm Benchmark (>= 25 warm iterations): Direct SQL PG17 + HTTP Loopback GET /api/search
    const benchmarkPhrases = [
      { raw: "lap dat barrier dong da", ts: "lap:* & dat:* & barrier:* & dong:* & da:*" },
      { raw: "dau doc the tam xa uhf", ts: "dau:* & doc:* & the:* & tam:* & xa:* & uhf:*" },
      { raw: "tu dieu khien trung tam", ts: "tu:* & dieu:* & khien:* & trung:* & tam:*" },
      { raw: "vong tu phat hien xe", ts: "vong:* & tu:* & phat:* & hien:* & xe:*" },
      { raw: "nhan dien bien so dem mua", ts: "nhan:* & dien:* & bien:* & so:* & dem:* & mua:*" },
    ];

    const sqlQueryText = `
      WITH norm AS (
        SELECT
          pg_catalog.lower(public.kz_immutable_unaccent($1::text)) AS q_clean,
          pg_catalog.to_tsquery('simple', $2::text) AS q_prefix
      )
      SELECT t."id", t."title"
      FROM "Task" t
      CROSS JOIN norm
      WHERE t."projectId" = ANY($3::text[])
        AND t."status" <> 'CANCELLED'
        AND (
          (
            pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."title", ''))), 'A') ||
            pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."contactName", ''))), 'A') ||
            pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."description", ''))), 'B')
          ) @@ norm.q_prefix
          OR pg_catalog.lower(public.kz_immutable_unaccent(COALESCE(t."title", ''))) % norm.q_clean
        )
      LIMIT 20;
    `;

    // Warm up SQL + HTTP keep-alive caches (5 rounds)
    for (let w = 0; w < 5; w++) {
      const p = benchmarkPhrases[w % benchmarkPhrases.length];
      await pool.query(sqlQueryText, [p.raw, p.ts, [projectAId]]);
      const r = await fetch(
        `${BASE_URL}/api/search?q=${encodeURIComponent(p.raw)}&projectId=${projectAId}`,
        { headers: authMember }
      );
      expect(r.status).toBe(200);
      await r.json();
    }

    const sqlLatenciesMs: number[] = [];
    for (let i = 0; i < 25; i++) {
      const p = benchmarkPhrases[i % benchmarkPhrases.length];
      const t0 = performance.now();
      await pool.query(sqlQueryText, [p.raw, p.ts, [projectAId]]);
      sqlLatenciesMs.push(performance.now() - t0);
    }

    const httpLatenciesMs: number[] = [];
    const serverTookMs: number[] = [];
    for (let i = 0; i < 25; i++) {
      const p = benchmarkPhrases[i % benchmarkPhrases.length];
      const t0 = performance.now();
      const res = await fetch(
        `${BASE_URL}/api/search?q=${encodeURIComponent(p.raw)}&projectId=${projectAId}`,
        { headers: authMember }
      );
      const body = await res.json();
      const elapsed = performance.now() - t0;
      expect(res.status).toBe(200);
      httpLatenciesMs.push(elapsed);
      serverTookMs.push(Number(body.tookMs ?? elapsed));
    }

    const ftsSqlSummary = summarizeLatencies(sqlLatenciesMs);
    const ftsHttpSummary = summarizeLatencies(httpLatenciesMs);
    const ftsServerSummary = summarizeLatencies(serverTookMs);

    console.log("[BENCHMARK_FTS_SQL]", JSON.stringify(ftsSqlSummary));
    console.log("[BENCHMARK_FTS_SERVER_TOOK]", JSON.stringify(ftsServerSummary));
    console.log("[BENCHMARK_FTS_HTTP]", JSON.stringify(ftsHttpSummary));

    expect(ftsSqlSummary.p95Ms).toBeLessThanOrEqual(15);
    expect(ftsServerSummary.p95Ms).toBeLessThanOrEqual(15);
    expect(ftsHttpSummary.p95Ms).toBeLessThanOrEqual(15);
  });

  test("TC-P02-05: TransactionalOutbox (SKIP LOCKED + DigestCoalescer 180s), Delta Sync (/api/sync/delta) & OpenAPI 3.1.0", async ({
    request,
  }) => {
    const authAdmin = { Authorization: `Bearer ${adminToken}` };
    const authMember = { Authorization: `Bearer ${memberToken}` };

    const deltaSinceIso = new Date(Date.now() - 1000).toISOString();

    // 1. Trigger TransactionalOutbox via task assignment (Admin assigns Member)
    const outboxTaskRes = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authAdmin,
      data: {
        title: "[TEST] Outbox & Delta Sync Verification Task",
        assigneeId: memberUserId,
        priority: "HIGH",
      },
    });
    expect(outboxTaskRes.status()).toBe(201);
    const outboxTask = (await outboxTaskRes.json()).task;

    // Poll TransactionalOutbox until worker processes TASK_ASSIGNED -> COMPLETED
    let completedAssignRow: any = null;
    for (let attempt = 0; attempt < 25; attempt++) {
      const q = await pool.query(
        `SELECT id, status, attempts, "processedAt", "coalesceKey"
         FROM "TransactionalOutbox"
         WHERE "aggregateId" = $1 AND "coalesceKey" LIKE '%TASK_ASSIGNED%'
         ORDER BY "createdAt" ASC`,
        [outboxTask.id]
      );
      if (q.rows[0]?.status === "COMPLETED") {
        completedAssignRow = q.rows[0];
        break;
      }
      await new Promise((r) => setTimeout(r, 120));
    }
    expect(completedAssignRow).toBeTruthy();
    expect(completedAssignRow.status).toBe("COMPLETED");
    expect(Number(completedAssignRow.attempts)).toBeGreaterThanOrEqual(1);
    expect(completedAssignRow.processedAt).toBeTruthy();

    // Verify In-App Notification created in PostgreSQL 17 by Outbox worker
    const notifCheck = await pool.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count
       FROM "Notification"
       WHERE "userId" = $1 AND type = 'ASSIGNED' AND link LIKE $2`,
      [memberUserId, `%taskId=${outboxTask.id}%`]
    );
    expect(notifCheck.rows[0].count).toBeGreaterThanOrEqual(1);

    // 2. Burst 3 rapid status changes (< 2s) -> verify DigestCoalescer 180s (EC-09)
    for (const nextStatus of ["IN_PROGRESS", "IN_REVIEW", "DONE"] as const) {
      const r = await request.patch(
        `${BASE_URL}/api/projects/${projectAId}/tasks/${outboxTask.id}`,
        {
          headers: authAdmin,
          data: { status: nextStatus },
        }
      );
      expect(r.status()).toBe(200);
      await new Promise((res) => setTimeout(res, 150));
    }

    await new Promise((res) => setTimeout(res, 350));
    const burstRows = await pool.query<{
      id: string;
      status: string;
      nextRunAt: Date;
      createdAt: Date;
      payload: any;
    }>(
      `SELECT id, status, "nextRunAt", "createdAt", payload
       FROM "TransactionalOutbox"
       WHERE "aggregateId" = $1 AND "coalesceKey" LIKE '%TASK_STATUS_CHANGED%'
       ORDER BY "createdAt" ASC`,
      [outboxTask.id]
    );

    // Expect exactly 2 rows instead of 3: row #1 COMPLETED immediately, row #2 PENDING coalesced (coalescedCount >= 2, delayed ~180s)
    expect(burstRows.rows.length).toBe(2);
    expect(burstRows.rows[0].status).toBe("COMPLETED");
    expect(burstRows.rows[1].status).toBe("PENDING");
    expect(Number(burstRows.rows[1].payload?.coalescedCount ?? 0)).toBeGreaterThanOrEqual(2);
    const delaySec =
      (new Date(burstRows.rows[1].nextRunAt).getTime() -
        new Date(burstRows.rows[1].createdAt).getTime()) /
      1000;
    expect(delaySec).toBeGreaterThanOrEqual(170);

    console.log(
      "[OUTBOX_VERIFICATION]",
      JSON.stringify({
        assignedStatus: completedAssignRow.status,
        burstRowCount: burstRows.rows.length,
        coalescedCount: burstRows.rows[1].payload?.coalescedCount,
        coalesceDelaySec: Math.round(delaySec),
      })
    );

    // 3. Create & Delete temporary Task + Dependency -> verify SyncTombstone in GET /api/sync/delta + Cursor Pagination
    const tempTask1Res = await request.post(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: authAdmin,
      data: { title: "[TEST] Ephemeral Delta Task To Delete" },
    });
    const tempTask1 = (await tempTask1Res.json()).task;

    const tempDepRes = await request.post(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${outboxTask.id}/dependencies`,
      {
        headers: authAdmin,
        data: { blockerTaskId: outboxTask.id, blockedTaskId: tempTask1.id, type: "RELATES_TO" },
      }
    );
    expect(tempDepRes.status()).toBe(201);
    const tempDep = (await tempDepRes.json()).dependency;

    const delDepRes = await request.delete(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${outboxTask.id}/dependencies/${tempDep.id}`,
      { headers: authAdmin }
    );
    expect(delDepRes.status()).toBe(200);

    const delTaskRes = await request.delete(
      `${BASE_URL}/api/projects/${projectAId}/tasks/${tempTask1.id}`,
      { headers: authAdmin }
    );
    expect(delTaskRes.status()).toBe(200);

    // Validation & RBAC on /api/sync/delta
    const missingSinceRes = await request.get(`${BASE_URL}/api/sync/delta?projectId=${projectAId}`, {
      headers: authMember,
    });
    expect(missingSinceRes.status()).toBe(400);

    const forbiddenDeltaRes = await request.get(
      `${BASE_URL}/api/sync/delta?projectId=${projectBId}&since=${encodeURIComponent(deltaSinceIso)}`,
      { headers: authMember }
    );
    expect(forbiddenDeltaRes.status()).toBe(403);

    // Paginate /api/sync/delta with limit=1 using cursor
    const seenUpsertedIds = new Set<string>();
    let deletedTaskIds: string[] = [];
    let deletedDepIds: string[] = [];
    let cursor: string | null = null;
    let pages = 0;

    do {
      const url: string =
        `${BASE_URL}/api/sync/delta?projectId=${projectAId}&since=${encodeURIComponent(deltaSinceIso)}&limit=1` +
        (cursor ? `&cursor=${encodeURIComponent(cursor)}` : "");
      const pageRes = await request.get(url, { headers: authMember });
      expect(pageRes.status()).toBe(200);
      const pageJson: {
        upsertedTasks: Array<{ id: string }>;
        deletedTaskIds: string[];
        deletedDependencyIds: string[];
        hasMore: boolean;
        nextCursor: string | null;
      } = await pageRes.json();
      for (const t of pageJson.upsertedTasks) {
        expect(seenUpsertedIds.has(t.id)).toBe(false);
        seenUpsertedIds.add(t.id);
      }
      deletedTaskIds = pageJson.deletedTaskIds;
      deletedDepIds = pageJson.deletedDependencyIds;
      cursor = pageJson.hasMore ? pageJson.nextCursor : null;
      pages++;
    } while (cursor && pages < 20);

    expect(seenUpsertedIds.has(outboxTask.id)).toBe(true);
    expect(deletedTaskIds).toContain(tempTask1.id);
    expect(deletedDepIds).toContain(tempDep.id);

    // 4. OpenAPI 3.1.0 Contract Endpoint (401 unauth, 200 auth)
    const anonOpenApi = await request.get(`${BASE_URL}/api/openapi`);
    expect(anonOpenApi.status()).toBe(401);

    const authOpenApi = await request.get(`${BASE_URL}/api/openapi`, {
      headers: authMember,
    });
    expect(authOpenApi.status()).toBe(200);
    expect(authOpenApi.headers()["cache-control"]).toContain("private");
    const openApiDoc = await authOpenApi.json();
    expect(openApiDoc.openapi).toBe("3.1.0");
    expect(String(openApiDoc.jsonSchemaDialect)).toContain("2020-12");
    expect(openApiDoc.paths["/api/search"]).toBeTruthy();
    expect(openApiDoc.paths["/api/sync/delta"]).toBeTruthy();
    expect(openApiDoc.paths["/api/projects/{projectId}/critical-path"]).toBeTruthy();
    expect(openApiDoc.paths["/api/projects/{projectId}/tasks/{taskId}/dependencies"]).toBeTruthy();
  });

  test("TC-P02-06: Backward Compatibility & 0% UI Regression Across Web (/), Board (/board), Portal (/portal) & Desktop (/desktop)", async ({
    page,
    context,
    request,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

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
        value: projectAId,
        domain: "127.0.0.1",
        path: "/",
      },
    ]);

    // 1. Verify legacy unpaginated JSON contract on /api/projects/[projectId]/tasks & /api/board
    const legacyTasksRes = await request.get(`${BASE_URL}/api/projects/${projectAId}/tasks`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(legacyTasksRes.status()).toBe(200);
    const legacyTasksJson = await legacyTasksRes.json();
    expect(legacyTasksJson.project.id).toBe(projectAId);
    expect(Array.isArray(legacyTasksJson.tasks)).toBe(true);
    expect(legacyTasksJson.pageInfo).toBeUndefined();

    // Paginated mode on /api/projects/[projectId]/tasks?limit=2
    const pagedTasksRes = await request.get(
      `${BASE_URL}/api/projects/${projectAId}/tasks?limit=2`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    expect(pagedTasksRes.status()).toBe(200);
    const pagedTasksJson = await pagedTasksRes.json();
    expect(pagedTasksJson.tasks.length).toBeLessThanOrEqual(2);
    expect(pagedTasksJson.pageInfo.limit).toBe(2);

    // 2. Navigate real browser across /, /board, /desktop, /portal -> 200 OK & 0 runtime errors
    const homeRes = await page.goto("/", { waitUntil: "networkidle" });
    expect(homeRes?.status()).toBe(200);

    const boardRes = await page.goto(`/board?projects=${projectAId}`, {
      waitUntil: "networkidle",
    });
    expect(boardRes?.status()).toBe(200);
    await expect(
      page.getByText("[TEST] EPIC L1 Hệ thống Kiểm soát Vào Ra Cổng Chính").first()
    ).toBeVisible();

    const desktopRes = await page.goto("/desktop", { waitUntil: "networkidle" });
    expect(desktopRes?.status()).toBe(200);
    await expect(page.locator('aside[aria-label="Điều hướng dự án Desktop"]')).toBeVisible();

    const portalRes = await page.goto("/portal", { waitUntil: "domcontentloaded" });
    expect(portalRes?.status()).toBe(200);
    await expect(page.getByRole("button", { name: /Gửi Báo Lỗi Ngay/i })).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
