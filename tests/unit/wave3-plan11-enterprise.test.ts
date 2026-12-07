import { describe, expect, it, vi } from "vitest";

// Nạp .env trước khi src/lib/prisma.ts khởi tạo để kiểm chứng trực tiếp PG17 Trigger bất biến
vi.hoisted(() => {
  if (!process.env.DATABASE_URL) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require("node:fs") as typeof import("node:fs");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require("node:path") as typeof import("node:path");
    const envPath = path.resolve(process.cwd(), ".env");
    if (fs.existsSync(envPath)) {
      const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
      for (const raw of lines) {
        const line = raw.trim();
        if (!line || line.startsWith("#")) continue;
        const eqIdx = line.indexOf("=");
        if (eqIdx === -1) continue;
        const key = line.slice(0, eqIdx).trim();
        let val = line.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (!(key in process.env)) {
          process.env[key] = val;
        }
      }
    }
  }
});

import { NextRequest, NextResponse } from "next/server";
import {
  computeProjectHealthScore,
  evaluatePortfolioBatch,
  exportPortfolioReport,
  type RawPortfolioProjectInput,
} from "@/lib/portfolio-engine";
import {
  calculateKeyResultProgress,
  calculateOkrRollup,
} from "@/lib/okr-service";
import { FieldPolicyGuard } from "@/lib/security/field-policy-guard";
import {
  buildOtpAuthUri,
  generateBackupCodes,
  generateTotpCode,
  generateTotpSecret,
  hashBackupCode,
  verifyTotpCode,
} from "@/lib/security/totp-service";
import { encryptSecret, decryptSecret } from "@/lib/crypto-secrets";
import {
  buildOidcAuthorizationUrl,
  createSsoStateNonce,
  validateSsoCallbackPayload,
  validateSsoProviderConfig,
  verifySsoStateNonce,
} from "@/lib/security/sso-service";
import {
  computeAuditEntryHash,
  GENESIS_AUDIT_HASH,
  verifyAuditHashChainEntries,
} from "@/lib/security/audit-log";
import {
  ACCOUNT_DEACTIVATED_CODE,
  buildAccountDeactivatedResponse,
} from "@/lib/security/remote-wipe";
import {
  generateIcalFeed,
  hashIcalFeedToken,
  parseIcalEvents,
} from "@/lib/calendar-sync";
import { createJwtToken } from "@/lib/auth";
import { withApiAuth } from "@/lib/api-guard";
import { prisma } from "@/lib/prisma";

describe("WAVE 3 — PLAN-11 Enterprise Backend", () => {
  describe("1. Executive Portfolio 100+ (BR-17) & 1-Click Export", () => {
    it("scores 120 projects under 120ms with accurate GREEN/AMBER/RED classification", () => {
      const greenSample = computeProjectHealthScore({
        avgProgress: 90,
        totalTasks: 20,
        overdueTasks: 0,
        slaBreachedTickets: 0,
        loggedHours: 80,
        budgetHours: 100,
      });
      expect(greenSample.healthStatus).toBe("GREEN");
      expect(greenSample.healthScore).toBe(96);

      const amberSample = computeProjectHealthScore({
        avgProgress: 60,
        totalTasks: 10,
        overdueTasks: 3,
        slaBreachedTickets: 1,
        loggedHours: 110,
        budgetHours: 100,
      });
      expect(amberSample.healthStatus).toBe("AMBER");
      expect(amberSample.healthScore).toBeGreaterThanOrEqual(50);
      expect(amberSample.healthScore).toBeLessThan(80);

      const redSample = computeProjectHealthScore({
        avgProgress: 15,
        totalTasks: 10,
        overdueTasks: 8,
        slaBreachedTickets: 5,
        loggedHours: 200,
        budgetHours: 100,
      });
      expect(redSample.healthStatus).toBe("RED");
      expect(redSample.healthScore).toBeLessThan(50);

      // Batch benchmark: 120 projects must complete well under 120ms
      const batch: RawPortfolioProjectInput[] = Array.from({ length: 120 }, (_, i) => ({
        id: `proj-${i + 1}`,
        key: `KZ${i + 1}`,
        name: `Dự án KZTEK #${i + 1}`,
        status: "ACTIVE",
        color: "#D94814",
        budgetHours: 200,
        costRate: 500_000,
        totalTasks: 25,
        doneTasks: i % 3 === 0 ? 22 : i % 3 === 1 ? 14 : 4,
        overdueTasks: i % 3 === 0 ? 0 : i % 3 === 1 ? 5 : 15,
        blockedTasks: i % 3 === 2 ? 4 : 0,
        avgProgress: i % 3 === 0 ? 92 : i % 3 === 1 ? 58 : 18,
        loggedHours: i % 3 === 2 ? 280 : 120,
        slaBreachedTickets: i % 3 === 2 ? 4 : 0,
      }));

      const t0 = performance.now();
      const summary = evaluatePortfolioBatch(batch, { id: "u-admin", role: "ADMIN" });
      const elapsed = performance.now() - t0;

      expect(summary.totals.totalProjects).toBe(120);
      expect(summary.totals.greenCount).toBe(40);
      expect(summary.totals.amberCount).toBe(40);
      expect(summary.totals.redCount).toBe(40);
      expect(elapsed).toBeLessThan(120);
      expect(summary.durationMs).toBeLessThan(120);
    });

    it("exports Executive Portfolio briefing to DOCX, PDF, and XLSX without external binaries", () => {
      const summary = evaluatePortfolioBatch(
        [
          {
            id: "p1",
            key: "SMART",
            name: "Smart Parking Ha Noi",
            status: "ACTIVE",
            color: "#D94814",
            budgetHours: 100,
            costRate: 400_000,
            totalTasks: 10,
            doneTasks: 9,
            overdueTasks: 0,
            blockedTasks: 0,
            avgProgress: 90,
            loggedHours: 80,
            slaBreachedTickets: 0,
          },
        ],
        { id: "u-admin", role: "ADMIN" }
      );

      const docx = exportPortfolioReport(summary, "docx", "Giám đốc Dự án");
      expect(docx.buffer.subarray(0, 2).toString("utf8")).toBe("PK");

      const pdf = exportPortfolioReport(summary, "pdf", "Giám đốc Dự án");
      expect(pdf.buffer.subarray(0, 5).toString("utf8")).toBe("%PDF-");

      const xlsx = exportPortfolioReport(summary, "xlsx", "Giám đốc Dự án");
      expect(xlsx.buffer.subarray(0, 2).toString("utf8")).toBe("PK");
    });
  });

  describe("2. Company OKRs & Weighted Project Rollup", () => {
    it("rolls up PROJECT_ROLLUP key results and computes CompanyOkr status", () => {
      const krProgress = calculateKeyResultProgress({
        metricType: "PROJECT_ROLLUP",
        startValue: 0,
        targetValue: 100,
        currentValue: 0,
        weight: 2,
        linkedProjects: [
          { progressPercent: 80, weight: 2 },
          { progressPercent: 50, weight: 1 },
        ],
      });
      expect(krProgress).toBe(70);

      const okrRollup = calculateOkrRollup([
        {
          metricType: "PROJECT_ROLLUP",
          startValue: 0,
          targetValue: 100,
          currentValue: 0,
          weight: 2,
          linkedProjects: [
            { progressPercent: 80, weight: 2 },
            { progressPercent: 50, weight: 1 },
          ],
        },
        {
          metricType: "PERCENT",
          startValue: 0,
          targetValue: 100,
          currentValue: 100,
          weight: 1,
        },
      ]);
      expect(okrRollup.progressPercent).toBe(80);
      expect(okrRollup.status).toBe("ON_TRACK");
    });
  });

  describe("3. FieldPolicyGuard (US-012) — Zero Financial Leak & Phone Masking", () => {
    it("strips costRate & budgetHours completely for VIEWER/MEMBER and masks phone 0904***889", () => {
      const viewer = { id: "u-ctv", role: "VIEWER" };
      const admin = { id: "u-admin", role: "ADMIN" };

      const summaryViewer = evaluatePortfolioBatch(
        [
          {
            id: "p-fin",
            key: "FIN",
            name: "Dự án Tài chính",
            status: "ACTIVE",
            color: "#D94814",
            budgetHours: 500,
            costRate: 850_000,
            totalTasks: 10,
            doneTasks: 5,
            overdueTasks: 0,
            blockedTasks: 0,
            avgProgress: 50,
            loggedHours: 100,
            slaBreachedTickets: 0,
          },
        ],
        viewer
      );

      const item = summaryViewer.projects[0] as Record<string, unknown>;
      expect(item.costRate).toBeUndefined();
      expect(item.budgetHours).toBeUndefined();
      expect(item.estimatedCost).toBeUndefined();
      expect("costRate" in item).toBe(false);
      expect("budgetHours" in item).toBe(false);

      expect(FieldPolicyGuard.maskPhone("0904123889", viewer)).toBe("0904***889");
      expect(FieldPolicyGuard.maskPhone("0904123889", admin)).toBe("0904123889");

      const maskedTask = FieldPolicyGuard.maskTaskForRole(
        {
          id: "t-1",
          title: "Kiểm tra camera",
          costRate: 300_000,
          budgetHours: 12,
          contactPhone: "0904123889",
        },
        viewer
      ) as Record<string, unknown>;
      expect(maskedTask.costRate).toBeUndefined();
      expect(maskedTask.budgetHours).toBeUndefined();
      expect(maskedTask.contactPhone).toBe("0904***889");
    });
  });

  describe("4. TOTP 2FA (RFC 6238) & AES-256-GCM Secret Encryption", () => {
    it("generates secret, otpauth URI, validates ±1 step window, rejects expired step, and encrypts secret", () => {
      const secret = generateTotpSecret();
      expect(secret.length).toBeGreaterThanOrEqual(32);

      const uri = buildOtpAuthUri("director@kztek.net", secret);
      expect(uri).toContain("otpauth://totp/");
      expect(uri).toContain(`secret=${secret}`);

      const now = 1_765_000_000_000;
      const codeCurrent = generateTotpCode(secret, now, 0);
      const codePrev = generateTotpCode(secret, now, -1);
      const codeNext = generateTotpCode(secret, now, 1);
      const codeExpired = generateTotpCode(secret, now, -3);

      expect(codeCurrent).toMatch(/^\d{6}$/);
      expect(verifyTotpCode(secret, codeCurrent, now, 1)).toBe(true);
      expect(verifyTotpCode(secret, codePrev, now, 1)).toBe(true);
      expect(verifyTotpCode(secret, codeNext, now, 1)).toBe(true);
      expect(verifyTotpCode(secret, codeExpired, now, 1)).toBe(false);
      expect(verifyTotpCode(secret, "000000", now, 0)).toBe(
        codeCurrent === "000000"
      );

      // AES-256-GCM roundtrip
      const encrypted = encryptSecret(secret);
      expect(encrypted.startsWith("enc:v1:")).toBe(true);
      expect(decryptSecret(encrypted)).toBe(secret);

      // 8 backup codes hashed with SHA-256
      const { plainCodes, hashedCodes } = generateBackupCodes(8);
      expect(plainCodes).toHaveLength(8);
      expect(hashedCodes).toHaveLength(8);
      expect(hashBackupCode(plainCodes[0])).toBe(hashedCodes[0]);
    });
  });

  describe("5. Enterprise SSO (OIDC / SAML / LDAP) Fail-Closed & Anti-CSRF", () => {
    it("validates SSO provider configs fail-closed and verifies signed state/nonce", () => {
      const badOidc = validateSsoProviderConfig({
        providerType: "OIDC",
        issuerUrl: "https://login.microsoftonline.com/tenant/v2.0",
        clientId: "",
      });
      expect(badOidc.valid).toBe(false);

      const badLdap = validateSsoProviderConfig({
        providerType: "LDAP",
        issuerUrl: "ldaps://ad.kztek.local:636",
        metadataJson: {},
      });
      expect(badLdap.valid).toBe(false);

      const goodLdap = validateSsoProviderConfig({
        providerType: "LDAP",
        issuerUrl: "ldaps://ad.kztek.local:636",
        metadataJson: { baseDn: "DC=kztek,DC=local" },
      });
      expect(goodLdap.valid).toBe(true);

      const auth = buildOidcAuthorizationUrl(
        {
          slug: "azure-ad",
          issuerUrl: "https://login.microsoftonline.com/kztek/oauth2/v2.0",
          clientId: "kztek-client-id",
        },
        "https://work.kztek.local/api/auth/sso/azure-ad"
      );
      expect(auth.authorizationUrl).toContain("state=");
      expect(auth.authorizationUrl).toContain("nonce=");
      expect(verifySsoStateNonce(auth.state, "azure-ad").valid).toBe(true);
      expect(verifySsoStateNonce(auth.state, "other-provider").valid).toBe(false);
      expect(verifySsoStateNonce(`${auth.state}tampered`, "azure-ad").valid).toBe(false);

      const { state } = createSsoStateNonce("azure-ad");
      const okOidc = validateSsoCallbackPayload(
        { providerType: "OIDC", slug: "azure-ad", defaultRole: "MEMBER" },
        { state, email: "nam@kztek.net", name: "Nguyễn Nam" }
      );
      expect(okOidc.valid).toBe(true);

      const failLdap = validateSsoCallbackPayload(
        { providerType: "LDAP", slug: "ad-corp", defaultRole: "MEMBER" },
        { email: "nam@kztek.net", ldapBindVerified: false }
      );
      expect(failLdap.valid).toBe(false);

      // TL-FIX-G3-02: SAML & LDAP MUST fail-closed without signed HMAC state (anti-CSRF/forged callback)
      const forgedSamlNoState = validateSsoCallbackPayload(
        { providerType: "SAML", slug: "corp-saml", defaultRole: "ADMIN" },
        { email: "admin@kztek.net", samlAssertion: "<saml:Assertion>signed-payload</saml:Assertion>" }
      );
      expect(forgedSamlNoState.valid).toBe(false);

      const forgedLdapNoState = validateSsoCallbackPayload(
        { providerType: "LDAP", slug: "ad-corp", defaultRole: "ADMIN" },
        { email: "admin@kztek.net", ldapBindVerified: true }
      );
      expect(forgedLdapNoState.valid).toBe(false);

      const { state: samlState } = createSsoStateNonce("corp-saml");
      const samlMissingAssertion = validateSsoCallbackPayload(
        { providerType: "SAML", slug: "corp-saml", defaultRole: "MEMBER" },
        { state: samlState, email: "nam@kztek.net" }
      );
      expect(samlMissingAssertion.valid).toBe(false);

      const okSaml = validateSsoCallbackPayload(
        { providerType: "SAML", slug: "corp-saml", defaultRole: "MEMBER" },
        {
          state: samlState,
          email: "nam@kztek.net",
          samlAssertion: "<saml:Assertion>valid-assertion-token</saml:Assertion>",
        }
      );
      expect(okSaml.valid).toBe(true);

      const { state: ldapState } = createSsoStateNonce("ad-corp");
      const okLdap = validateSsoCallbackPayload(
        { providerType: "LDAP", slug: "ad-corp", defaultRole: "MEMBER" },
        { state: ldapState, email: "nam@kztek.net", ldapBindVerified: true }
      );
      expect(okLdap.valid).toBe(true);
    });
  });

  describe("6. SecurityAuditLog SHA-256 Hash Chain & PG17 Immutable Trigger", () => {
    it("verifies intact SHA-256 hash chain and detects tampering at exact sequence", () => {
      const t1 = "2026-12-07T10:00:00.000Z";
      const h1 = computeAuditEntryHash({
        prevHash: GENESIS_AUDIT_HASH,
        actorId: "u-1",
        action: "SECURITY_2FA_ENABLED",
        resourceType: "UserTwoFactor",
        resourceId: "u-1",
        payloadJson: { method: "TOTP" },
        createdAtIso: t1,
      });

      const t2 = "2026-12-07T10:05:00.000Z";
      const h2 = computeAuditEntryHash({
        prevHash: h1,
        actorId: "u-1",
        action: "SECURITY_REMOTE_WIPE_ISSUED",
        resourceType: "DeviceRemoteWipeToken",
        resourceId: "wipe-1",
        payloadJson: { deviceId: "android-01" },
        createdAtIso: t2,
      });

      const validChain = [
        {
          sequenceNo: 1,
          actorId: "u-1",
          action: "SECURITY_2FA_ENABLED",
          resourceType: "UserTwoFactor",
          resourceId: "u-1",
          payloadJson: { method: "TOTP" },
          prevHash: GENESIS_AUDIT_HASH,
          entryHash: h1,
          createdAt: t1,
        },
        {
          sequenceNo: 2,
          actorId: "u-1",
          action: "SECURITY_REMOTE_WIPE_ISSUED",
          resourceType: "DeviceRemoteWipeToken",
          resourceId: "wipe-1",
          payloadJson: { deviceId: "android-01" },
          prevHash: h1,
          entryHash: h2,
          createdAt: t2,
        },
      ];

      expect(verifyAuditHashChainEntries(validChain)).toEqual({
        valid: true,
        checkedCount: 2,
        latestHash: h2,
      });

      // Tamper with payload of entry #2
      const tampered = [
        validChain[0],
        { ...validChain[1], payloadJson: { deviceId: "tampered-device" } },
      ];
      const check = verifyAuditHashChainEntries(tampered);
      expect(check.valid).toBe(false);
      expect(check.brokenAtSequence).toBe(2);
    });

    it("enforces PG17 immutable trigger blocking UPDATE/DELETE/TRUNCATE on SecurityAuditLog (SQLSTATE 42501)", async () => {
      // Kiểm tra 2 Trigger bất biến đang hoạt động trên PostgreSQL 17
      const triggers = await prisma.$queryRaw<Array<{ tgname: string }>>`
        SELECT tgname
        FROM pg_trigger
        WHERE tgrelid = '"SecurityAuditLog"'::regclass
          AND NOT tgisinternal
      `;
      const triggerNames = triggers.map((t) => t.tgname);
      expect(triggerNames).toContain("trg_security_audit_no_update_delete");
      expect(triggerNames).toContain("trg_security_audit_no_truncate");

      // Thử TRUNCATE (statement-level trigger) — bắt buộc bị chặn với mã lỗi 42501
      let caughtError = "";
      try {
        await prisma.$executeRawUnsafe(`TRUNCATE TABLE "SecurityAuditLog"`);
      } catch (err) {
        caughtError = err instanceof Error ? err.message : String(err);
      }
      expect(caughtError).toMatch(/42501|immutable|append-only/i);
    });
  });

  describe("7. Remote Wipe (EC-11) — HTTP 403 ACCOUNT_DEACTIVATED", () => {
    it("returns HTTP 403 ACCOUNT_DEACTIVATED with remoteWipe: true when user is deactivated", async () => {
      const directResp = buildAccountDeactivatedResponse();
      expect(directResp.status).toBe(403);
      const directJson = await directResp.json();
      expect(directJson.code).toBe(ACCOUNT_DEACTIVATED_CODE);
      expect(directJson.remoteWipe).toBe(true);

      // Giả lập user bị vô hiệu hóa (isActive: false) gọi route được bọc withApiAuth
      const spyUserFind = vi.spyOn(prisma.user, "findUnique").mockResolvedValue({
        id: "user-deactivated-ec11",
        name: "Nhân sự đã nghỉ",
        email: "former@kztek.net",
        avatarColor: "#64748B",
        title: null,
        role: "MEMBER",
        mustChangePassword: false,
        isActive: false,
        tokenVersion: 2,
      } as never);

      try {
        const jwt = await createJwtToken("user-deactivated-ec11", {
          role: "MEMBER",
          tokenVersion: 2,
        });
        const guardedRoute = withApiAuth(async () => NextResponse.json({ ok: true }));
        const req = new NextRequest("http://localhost:3000/api/portfolio/summary", {
          headers: { authorization: `Bearer ${jwt}` },
        });
        const res = await guardedRoute(req);
        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.code).toBe("ACCOUNT_DEACTIVATED");
        expect(body.remoteWipe).toBe(true);
      } finally {
        spyUserFind.mockRestore();
      }
    });
  });

  describe("8. Google / Outlook / iCal 2-Way Calendar Sync", () => {
    it("generates valid RFC 5545 .ics feed and round-trips events via parser", () => {
      const ics = generateIcalFeed(
        [
          {
            uid: "task-101",
            summary: "Nghiệm thu hệ thống bãi xe thông minh",
            description: "Bàn giao tài liệu vận hành & kiểm tra barrier",
            startDate: new Date("2026-12-10T02:00:00.000Z"),
            endDate: new Date("2026-12-10T04:00:00.000Z"),
            status: "IN_PROGRESS",
            projectKey: "SPK",
          },
        ],
        "KZTEK Work Calendar"
      );

      expect(ics).toContain("BEGIN:VCALENDAR");
      expect(ics).toContain("BEGIN:VEVENT");
      expect(ics).toContain("SUMMARY:[SPK] Nghiệm thu hệ thống bãi xe thông minh");
      expect(ics).toContain("END:VCALENDAR");

      const parsed = parseIcalEvents(ics);
      expect(parsed).toHaveLength(1);
      expect(parsed[0].uid).toBe("task-101@kztek.work");
      expect(parsed[0].summary).toContain("Nghiệm thu hệ thống bãi xe thông minh");

      expect(hashIcalFeedToken("my-secret-token")).toHaveLength(64);
    });
  });
});
