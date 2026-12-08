import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import { describe, expect, it, beforeEach, vi } from "vitest";
import { z } from "zod";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $executeRawUnsafe: vi.fn(),
    $queryRawUnsafe: vi.fn().mockResolvedValue([]),
  },
}));
import {
  assertSovereignEndpointAllowed,
  getEgressTelemetryStats,
  isLocalOrPrivateHost,
  resetEgressTelemetryStats,
  setRuntimeSovereignMode,
  SovereignEgressError,
} from "@/lib/ai/egress-guard";
import { AiCircuitBreaker } from "@/lib/ai/circuit-breaker";
import {
  computeDeterministicEmbedding,
  SovereignAiService,
  type IAIProviderAdapter,
} from "@/lib/ai/providers";
import { rankChunksWithRbacGuard, type RagChunkRecord } from "@/lib/ai/hybrid-rag";
import {
  calculateSprintRiskMetrics,
  compileNlFilter,
  decomposeWbs,
  detectDuplicateTicketsAndTriage,
  scorePublicDeflectionArticles,
  summarizeComments,
  voiceToTask,
} from "@/lib/ai/skills";
import { FieldPolicyGuard } from "@/lib/security/field-policy-guard";
import { suggestTask } from "@/lib/ai";

describe("Wave 3 PLAN-09: Sovereign AI Copilot, FieldPolicyGuard & PG17 Migration", () => {
  beforeEach(() => {
    setRuntimeSovereignMode("LOCAL_ONLY");
    resetEgressTelemetryStats();
  });

  describe("1. Sovereign Egress Guard (BR-11 — 0-byte Internet Egress)", () => {
    it("allows loopback, RFC1918 LAN and internal Docker hostnames in LOCAL_ONLY", () => {
      const allowed = [
        "http://127.0.0.1:11434/api/chat",
        "http://localhost:8000/v1/chat/completions",
        "http://192.168.1.55:11434/api/embeddings",
        "http://10.0.4.12:8080/v1/audio/transcriptions",
        "http://172.16.10.5:11434/api/chat",
        "http://ollama:11434/api/chat",
        "http://whisper.lan:9000/v1/audio/transcriptions",
      ];
      for (const url of allowed) {
        const res = assertSovereignEndpointAllowed(url, "LOCAL_ONLY", 512);
        expect(res.isLocal).toBe(true);
      }
      const stats = getEgressTelemetryStats();
      expect(stats.allowedLocalCalls).toBe(allowed.length);
      expect(stats.externalBytesSent).toBe(0);
      expect(stats.blockedEgressAttempts).toBe(0);
    });

    it("blocks Cloud Metadata SSRF targets (TL-FIX-G3-01 / OWASP ASVS V12.6)", () => {
      const metadataTargets = [
        "http://169.254.169.254/latest/meta-data/",
        "http://169.254.170.2/v2/credentials",
        "http://metadata.google.internal/computeMetadata/v1/",
        "http://[fd00:ec2::254]/latest/meta-data/",
      ];
      for (const url of metadataTargets) {
        expect(() => assertSovereignEndpointAllowed(url, "LOCAL_ONLY", 128)).toThrow(
          SovereignEgressError
        );
      }
      expect(isLocalOrPrivateHost("169.254.169.254")).toBe(false);
      expect(isLocalOrPrivateHost("metadata.google.internal")).toBe(false);
    });

    it("blocks 100% of public Internet AI endpoints in LOCAL_ONLY with 0-byte egress", () => {
      const blocked = [
        "https://api.openai.com/v1/chat/completions",
        "https://generativelanguage.googleapis.com/v1beta/models",
        "https://api.anthropic.com/v1/messages",
        "https://8.8.8.8/v1/chat",
      ];
      for (const url of blocked) {
        expect(() => assertSovereignEndpointAllowed(url, "LOCAL_ONLY", 1024)).toThrow(
          SovereignEgressError
        );
      }
      const stats = getEgressTelemetryStats();
      expect(stats.blockedEgressAttempts).toBe(blocked.length);
      expect(stats.externalBytesSent).toBe(0);
      expect(isLocalOrPrivateHost("api.openai.com")).toBe(false);
    });

    it("blocks all network calls in HEURISTIC_ONLY mode", () => {
      expect(() =>
        assertSovereignEndpointAllowed("http://127.0.0.1:11434/api/chat", "HEURISTIC_ONLY")
      ).toThrow(SovereignEgressError);
    });
  });

  describe("2. FieldPolicyGuard (US-012 & EC-05)", () => {
    it("strips financial keys completely and masks phone 0904***889 for MEMBER/VIEWER", () => {
      const member = { id: "u1", role: "MEMBER", allowedProjectIds: ["p1"] };
      const admin = { id: "u0", role: "ADMIN" };
      const rawTask = {
        id: "t1",
        title: "Lắp đặt barie hầm B1",
        contactPhone: "0904123889",
        budgetHours: 120,
        costRate: 500000,
        hourlyCostRate: 350000,
        estimatedCost: 60000000,
      };

      const maskedForMember = FieldPolicyGuard.maskTaskForRole(rawTask, member, "MEMBER");
      expect(maskedForMember.contactPhone).toBe("0904***889");
      expect("budgetHours" in maskedForMember).toBe(false);
      expect("costRate" in maskedForMember).toBe(false);
      expect("hourlyCostRate" in maskedForMember).toBe(false);
      expect("estimatedCost" in maskedForMember).toBe(false);

      const visibleForAdmin = FieldPolicyGuard.maskTaskForRole(rawTask, admin);
      expect(visibleForAdmin.contactPhone).toBe("0904123889");
      expect(visibleForAdmin.budgetHours).toBe(120);
      expect(visibleForAdmin.costRate).toBe(500000);
    });

    it("builds strict SQL RBAC pre-filter clauses for portal and unauthorized projectId", () => {
      const portalClause = FieldPolicyGuard.buildAiWhereClause(null, { portalPublicOnly: true });
      expect(portalClause.sql).toContain("PUBLIC_KB");
      expect(portalClause.sql).toContain('"isInternalOnly" = false');

      const member = { id: "u1", role: "MEMBER", allowedProjectIds: ["proj-A"] };
      const unauthorizedClause = FieldPolicyGuard.buildAiWhereClause(member, {
        projectId: "proj-SECRET",
      });
      expect(unauthorizedClause.sql).toBe("1 = 0");
    });
  });

  describe("3. Hybrid RAG RBAC Pre-Filter (EC-05 — 0% Cross-Project Leak)", () => {
    const sampleChunks: RagChunkRecord[] = [
      {
        id: "c1",
        projectId: "proj-A",
        sourceType: "PROJECT_DOC",
        sourceId: "d1",
        title: "Quy trình cài đặt Camera AI cổng chính",
        content: "Hướng dẫn đấu nối camera nhận diện biển số cổng A và cấu hình LAN.",
        visibilityScope: "PROJECT",
        isInternalOnly: false,
        embeddingJson: null,
      },
      {
        id: "c2",
        projectId: "proj-B",
        sourceType: "PROJECT_DOC",
        sourceId: "d2",
        title: "Mật khẩu mật dự án B và cấu hình camera nội bộ",
        content: "Tài liệu bí mật của dự án B về camera nhận diện biển số.",
        visibilityScope: "PROJECT",
        isInternalOnly: false,
        embeddingJson: null,
      },
      {
        id: "c3",
        projectId: "proj-A",
        sourceType: "TICKET",
        sourceId: "tk1",
        title: "Ghi chú nội bộ xử lý lỗi camera",
        content: "Ghi chú nội bộ kỹ thuật về lỗi phần cứng camera cổng A.",
        visibilityScope: "PROJECT",
        isInternalOnly: true,
        embeddingJson: null,
      },
      {
        id: "c4",
        projectId: null,
        sourceType: "PUBLIC_KB",
        sourceId: "kb1",
        title: "FAQ Hướng dẫn khởi động lại camera bãi xe",
        content: "Các bước kiểm tra nguồn điện và khởi động lại camera nhận diện biển số.",
        visibilityScope: "PUBLIC_KB",
        isInternalOnly: false,
        embeddingJson: null,
      },
    ];

    it("prevents MEMBER of proj-A from ever seeing proj-B or internal-only ticket notes", () => {
      const userA = { id: "uA", role: "MEMBER", allowedProjectIds: ["proj-A"] };
      const query = "camera nhận diện biển số";
      const queryVec = computeDeterministicEmbedding(query);

      const hits = rankChunksWithRbacGuard(sampleChunks, query, queryVec, userA, { topK: 10 });
      const hitIds = hits.map((h) => h.chunkId);
      expect(hitIds).toContain("c1");
      expect(hitIds).toContain("c4");
      expect(hitIds).not.toContain("c2"); // 0% cross-project leak
      expect(hitIds).not.toContain("c3"); // 0% internal-only ticket leak
    });

    it("restricts portalPublicOnly queries strictly to PUBLIC_KB & isInternalOnly = false", () => {
      const query = "camera nhận diện biển số";
      const queryVec = computeDeterministicEmbedding(query);
      const hits = rankChunksWithRbacGuard(sampleChunks, query, queryVec, null, {
        portalPublicOnly: true,
        topK: 10,
      });
      expect(hits.length).toBe(1);
      expect(hits[0].chunkId).toBe("c4");
      expect(hits[0].visibilityScope).toBe("PUBLIC_KB");
    });
  });

  describe("4. CircuitBreaker 8s (EC-08) & Zod Output Validator Fallback", () => {
    it("falls back smoothly on timeout and opens circuit after 3 consecutive failures", async () => {
      const cb = new AiCircuitBreaker({ timeoutMs: 40, failureThreshold: 3, resetTimeoutMs: 5000 });
      const service = new SovereignAiService(cb);

      let primaryInvocations = 0;
      const hangingAdapter: IAIProviderAdapter = {
        providerName: "ollama-local",
        isLocalSovereign: true,
        async completeJson() {
          primaryInvocations += 1;
          await new Promise((r) => setTimeout(r, 150));
          throw new Error("SHOULD_HAVE_TIMED_OUT");
        },
        async embedText() {
          return [];
        },
      };

      const schema = z.object({ ok: z.boolean() });
      for (let i = 0; i < 3; i++) {
        const res = await service.completeJson(
          {
            systemPrompt: "test",
            userPrompt: "test",
            schema,
            fallbackData: () => ({ ok: true }),
          },
          hangingAdapter
        );
        expect(res.data.ok).toBe(true);
        expect(res.fallbackUsed).toBe(true);
        expect(res.provider).toBe("local-heuristic");
      }

      expect(cb.getSnapshot().state).toBe("OPEN");
      expect(primaryInvocations).toBe(3);

      // Call #4 short-circuits immediately without calling primary
      const fourth = await service.completeJson(
        {
          systemPrompt: "test",
          userPrompt: "test",
          schema,
          fallbackData: () => ({ ok: true }),
        },
        hangingAdapter
      );
      expect(fourth.fallbackUsed).toBe(true);
      expect(primaryInvocations).toBe(3);
    });

    it("keeps legacy suggestTask() backward-compatible via SovereignAiService", async () => {
      const suggestion = await suggestTask("Sửa lỗi gấp API đăng nhập bị timeout", [
        "backend",
        "bug",
      ]);
      expect(suggestion.priority).toBe("URGENT");
      expect(suggestion.labels).toContain("backend");
      expect(suggestion.subtasks.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe("5. AI Skills (WBS BR-12, NL Filter Ctrl+K, Deflection BR-16, Auto-Triage >= 85%)", () => {
    it("decomposes WBS with Human-in-the-Loop previewOnly = true", async () => {
      const wbs = await decomposeWbs({
        prompt: "Triển khai hệ thống bãi xe thông minh nhận diện biển số cho tòa nhà A",
        maxStories: 3,
      });
      expect(wbs.previewOnly).toBe(true);
      expect(wbs.stories.length).toBe(3);
      expect(wbs.totalEstimatedHours).toBeGreaterThan(0);
    });

    it("compiles Vietnamese natural-language Ctrl+K queries with >= 85% accuracy", () => {
      const res = compileNlFilter("việc gấp của Nam quá hạn tuần này");
      const fields = Object.fromEntries(res.chips.map((c) => [c.field, c.value]));
      expect(fields.priority).toBe("URGENT");
      expect(fields.assignee).toBe("Nam");
      expect(fields.overdue).toBe("true");
      expect(fields.dueRange).toBe("THIS_WEEK");
      expect(res.confidence).toBeGreaterThanOrEqual(0.85);
    });

    it("blocks 100% of isInternalOnly or unpublished articles in AI Smart Deflection (BR-16)", () => {
      const result = scorePublicDeflectionArticles(
        [
          {
            id: "pub-1",
            slug: "khoi-dong-camera",
            title: "Hướng dẫn khắc phục camera không nhận diện biển số",
            summary: "Kiểm tra nguồn PoE và khởi động lại camera làn vào",
            contentMarkdown: "Bước 1 kiểm tra switch PoE, bước 2 khởi động lại camera.",
            category: "CAMERA",
            isPublished: true,
            isInternalOnly: false,
          },
          {
            id: "int-1",
            slug: "noi-bo-camera",
            title: "Ghi chú nội bộ mật khẩu root camera không nhận diện biển số",
            summary: "Tài liệu nội bộ chỉ dành cho kỹ sư KZTEK",
            contentMarkdown: "Root password nội bộ.",
            category: "INTERNAL",
            isPublished: true,
            isInternalOnly: true,
          },
          {
            id: "draft-1",
            slug: "nhap-camera",
            title: "Bản nháp camera không nhận diện biển số",
            summary: "Chưa phát hành",
            contentMarkdown: "Draft",
            category: "CAMERA",
            isPublished: false,
            isInternalOnly: false,
          },
        ],
        "Camera không nhận diện biển số làn vào"
      );

      expect(result.deflected).toBe(true);
      expect(result.suggestions.map((s) => s.id)).toEqual(["pub-1"]);
    });

    it("detects duplicate tickets at >= 85% similarity and suggests least-loaded engineer", () => {
      const triage = detectDuplicateTicketsAndTriage({
        title: "Barie cổng vào hầm B1 không mở sau khi quẹt thẻ",
        description: "Khách quẹt thẻ nhưng cần barie không nâng lên",
        existingTickets: [
          {
            id: "tk-old-1",
            trackingCode: "TK-20261207-0001",
            title: "Barie cổng vào hầm B1 không mở sau khi quẹt thẻ",
            description: "Khách quẹt thẻ nhưng cần barie không nâng lên",
            status: "IN_PROGRESS",
          },
          {
            id: "tk-old-2",
            trackingCode: "TK-20261207-0002",
            title: "Yêu cầu xuất hóa đơn VAT tháng 12",
            description: "Kế toán cần hóa đơn",
            status: "OPEN",
          },
        ],
        candidates: [
          { id: "eng-1", name: "Kỹ sư A", activeTaskCount: 9 },
          { id: "eng-2", name: "Kỹ sư B", activeTaskCount: 2 },
        ],
      });

      expect(triage.duplicateDetected).toBe(true);
      expect(triage.duplicates[0].ticketId).toBe("tk-old-1");
      expect(triage.duplicates[0].similarity).toBeGreaterThanOrEqual(0.85);
      expect(triage.suggestedAssignee?.id).toBe("eng-2");
    });

    it("extracts voice-to-task draft, summarizes comments, and computes sprint risk", async () => {
      const voice = await voiceToTask({
        transcript: "Báo lỗi gấp barie cổng 2 hỏng, liên hệ anh Hùng 0904123889 hôm nay",
      });
      expect(voice.previewOnly).toBe(true);
      expect(voice.taskDraft.priority).toBe("URGENT");
      expect(voice.taskDraft.contactPhone).toBe("0904123889");

      const sum = await summarizeComments([
        { author: "Nam", body: "Chốt phương án dùng PostgreSQL 17 cho RAG." },
        { author: "Minh", body: "@Linh cần làm thêm test cho CircuitBreaker 8s." },
      ]);
      expect(sum.commentCount).toBe(2);
      expect(sum.decisions.length).toBeGreaterThanOrEqual(1);

      const risk = calculateSprintRiskMetrics({
        totalTasks: 10,
        doneTasks: 2,
        overdueTasks: 5,
        blockedTasks: 3,
        daysRemaining: 1,
      });
      expect(risk.riskLevel === "HIGH" || risk.riskLevel === "CRITICAL").toBe(true);
    });
  });

  describe("6. Hygiene (QAL-NOTE-G2-01) & PG17 SecurityAuditLog Immutability Trigger", () => {
    it("ensures src/app/globals.css has 0 !important declarations", () => {
      const css = fs.readFileSync(path.resolve(process.cwd(), "src/app/globals.css"), "utf8");
      const matches = css.match(/!important/g) ?? [];
      expect(matches.length).toBe(0);
    });

    it("verifies Wave 3 migration.sql & down.sql exist and are 1:1 symmetric", () => {
      const migDir = path.resolve(
        process.cwd(),
        "prisma/migrations/20261207_wave3_ai_automation_enterprise_ga3"
      );
      const upSql = fs.readFileSync(path.join(migDir, "migration.sql"), "utf8");
      const downSql = fs.readFileSync(path.join(migDir, "down.sql"), "utf8");

      const tables = [
        "AiDocumentChunk",
        "AutomationRule",
        "AutomationExecutionLog",
        "CompanyOkr",
        "OkrKeyResult",
        "OkrProjectLink",
        "UserTwoFactor",
        "SsoProviderConfig",
        "SecurityAuditLog",
        "CalendarSyncConnection",
        "DeviceRemoteWipeToken",
      ];
      for (const table of tables) {
        expect(upSql).toContain(`CREATE TABLE IF NOT EXISTS "${table}"`);
        expect(downSql).toContain(`DROP TABLE IF EXISTS "${table}"`);
      }
      expect(upSql).toContain("kz_prevent_audit_log_mutation()");
      expect(downSql).toContain("DROP FUNCTION IF EXISTS kz_prevent_audit_log_mutation()");
    });

    it("enforces PG17 kz_prevent_audit_log_mutation trigger blocking DELETE and UPDATE", async () => {
      const envPath = path.resolve(process.cwd(), ".env");
      const dbUrl =
        process.env.DATABASE_URL ||
        (fs.existsSync(envPath)
          ? fs
              .readFileSync(envPath, "utf8")
              .match(/^DATABASE_URL\s*=\s*"?([^"\r\n]+)"?/m)?.[1]
          : undefined);
      if (!dbUrl) return;

      const client = new pg.Client({ connectionString: dbUrl, connectionTimeoutMillis: 5000 });
      await client.connect();
      try {
        await client.query("BEGIN");
        const id = `vitest_audit_${Date.now()}`;
        await client.query(
          `INSERT INTO "SecurityAuditLog" ("id","action","resourceType","prevHash","entryHash")
           VALUES ($1,'UNIT_TEST','AUDIT','GENESIS_00000000000000000000000000000000000000000000000000000000',$2)`,
          [id, `h_${id}`]
        );

        let deleteCode = "";
        try {
          await client.query("SAVEPOINT sp_del");
          await client.query('DELETE FROM "SecurityAuditLog" WHERE "id" = $1', [id]);
        } catch (err: unknown) {
          deleteCode = String((err as { code?: string }).code ?? "");
          await client.query("ROLLBACK TO SAVEPOINT sp_del");
        }

        let updateCode = "";
        try {
          await client.query("SAVEPOINT sp_upd");
          await client.query(
            'UPDATE "SecurityAuditLog" SET "action" = \'TAMPER\' WHERE "id" = $1',
            [id]
          );
        } catch (err: unknown) {
          updateCode = String((err as { code?: string }).code ?? "");
          await client.query("ROLLBACK TO SAVEPOINT sp_upd");
        }

        await client.query("ROLLBACK");
        expect(deleteCode).toBe("42501");
        expect(updateCode).toBe("42501");
      } finally {
        await client.end();
      }
    });
  });
});
