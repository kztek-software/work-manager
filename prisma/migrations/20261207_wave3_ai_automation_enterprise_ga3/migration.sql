-- ============================================================================
-- Migration: 20261207_wave3_ai_automation_enterprise_ga3
-- Scope    : PLAN-09 (Sovereign AI), PLAN-10 (Automation), PLAN-11 (Enterprise)
-- Target   : PostgreSQL 17.11+ (Windows PG17 & Linux/Docker pgvector compatible)
-- ============================================================================

-- 1. Mo rong 5 cot nullable/default (100% tuong thich nguoc)
ALTER TABLE "Project"
  ADD COLUMN IF NOT EXISTS "budgetHours" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "costRate" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "targetEndDate" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "healthOverride" VARCHAR(16);

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "hourlyCostRate" DOUBLE PRECISION;

-- 2. Bang AiDocumentChunk (Hybrid RAG + tien loc SQL RBAC EC-05)
CREATE TABLE IF NOT EXISTS "AiDocumentChunk" (
  "id"              TEXT PRIMARY KEY,
  "projectId"       TEXT REFERENCES "Project"("id") ON DELETE CASCADE,
  "sourceType"      VARCHAR(32) NOT NULL, -- TASK | PROJECT_DOC | PUBLIC_KB | TICKET
  "sourceId"        TEXT NOT NULL,
  "chunkIndex"      INTEGER NOT NULL DEFAULT 0,
  "title"           TEXT NOT NULL,
  "content"         TEXT NOT NULL,
  "visibilityScope" VARCHAR(24) NOT NULL DEFAULT 'PROJECT', -- PROJECT | PUBLIC_KB | ORG
  "isInternalOnly"  BOOLEAN NOT NULL DEFAULT false,
  "embeddingJson"   JSONB,
  "embeddingModel"  VARCHAR(64) NOT NULL DEFAULT 'bge-m3-local',
  "chunkHash"       VARCHAR(64) NOT NULL,
  "searchVector"    TSVECTOR,
  "createdAt"       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "uq_ai_chunk_source_idx" UNIQUE ("sourceType", "sourceId", "chunkIndex")
);

CREATE INDEX IF NOT EXISTS "idx_ai_chunk_rbac_scope"
  ON "AiDocumentChunk" ("visibilityScope", "projectId", "isInternalOnly");
CREATE INDEX IF NOT EXISTS "idx_ai_chunk_search_gin"
  ON "AiDocumentChunk" USING GIN ("searchVector");

-- Tu dong kich hoat vector(1024) + HNSW neu moi truong co san pgvector (Linux/Docker Production)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'vector') THEN
    CREATE EXTENSION IF NOT EXISTS vector;
    ALTER TABLE "AiDocumentChunk" ADD COLUMN IF NOT EXISTS "embeddingVec" vector(1024);
    CREATE INDEX IF NOT EXISTS "idx_ai_chunk_embedding_hnsw"
      ON "AiDocumentChunk" USING hnsw ("embeddingVec" vector_cosine_ops);
  END IF;
END $$;

-- 3. Bang AutomationRule & AutomationExecutionLog (PLAN-10)
CREATE TABLE IF NOT EXISTS "AutomationRule" (
  "id"                TEXT PRIMARY KEY,
  "projectId"         TEXT REFERENCES "Project"("id") ON DELETE CASCADE,
  "name"              VARCHAR(160) NOT NULL,
  "description"       TEXT,
  "templateKey"       VARCHAR(64),
  "triggerType"       VARCHAR(48) NOT NULL,
  "triggerConfigJson" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "conditionsJson"    JSONB NOT NULL DEFAULT '[]'::jsonb,
  "actionsJson"       JSONB NOT NULL DEFAULT '[]'::jsonb,
  "isActive"          BOOLEAN NOT NULL DEFAULT true,
  "maxHops"           INTEGER NOT NULL DEFAULT 3,
  "executionCount"    INTEGER NOT NULL DEFAULT 0,
  "lastExecutedAt"    TIMESTAMPTZ,
  "createdById"       TEXT NOT NULL REFERENCES "User"("id") ON DELETE NO ACTION,
  "createdAt"         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "idx_automation_rule_active"
  ON "AutomationRule" ("projectId", "triggerType", "isActive");

CREATE TABLE IF NOT EXISTS "AutomationExecutionLog" (
  "id"           TEXT PRIMARY KEY,
  "ruleId"       TEXT NOT NULL REFERENCES "AutomationRule"("id") ON DELETE CASCADE,
  "projectId"    TEXT REFERENCES "Project"("id") ON DELETE SET NULL,
  "triggerEvent" VARCHAR(48) NOT NULL,
  "entityType"   VARCHAR(32) NOT NULL,
  "entityId"     TEXT NOT NULL,
  "hopCount"     INTEGER NOT NULL DEFAULT 0,
  "status"       VARCHAR(24) NOT NULL, -- SUCCESS | SKIPPED | LOOP_ABORTED | FAILED
  "actionsRun"   JSONB NOT NULL DEFAULT '[]'::jsonb,
  "errorMessage" TEXT,
  "durationMs"   INTEGER NOT NULL DEFAULT 0,
  "executedAt"   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "idx_automation_exec_rule_time"
  ON "AutomationExecutionLog" ("ruleId", "executedAt" DESC);

-- 4. Bang CompanyOkr, OkrKeyResult & OkrProjectLink (PLAN-11)
CREATE TABLE IF NOT EXISTS "CompanyOkr" (
  "id"              TEXT PRIMARY KEY,
  "title"           VARCHAR(200) NOT NULL,
  "description"     TEXT,
  "quarter"         VARCHAR(8) NOT NULL, -- Q1 | Q2 | Q3 | Q4
  "year"            INTEGER NOT NULL,
  "ownerId"         TEXT NOT NULL REFERENCES "User"("id") ON DELETE NO ACTION,
  "progressPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "status"          VARCHAR(24) NOT NULL DEFAULT 'ON_TRACK',
  "createdAt"       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "idx_company_okr_period" ON "CompanyOkr" ("year", "quarter");

CREATE TABLE IF NOT EXISTS "OkrKeyResult" (
  "id"           TEXT PRIMARY KEY,
  "okrId"        TEXT NOT NULL REFERENCES "CompanyOkr"("id") ON DELETE CASCADE,
  "title"        VARCHAR(200) NOT NULL,
  "metricType"   VARCHAR(24) NOT NULL DEFAULT 'PERCENT',
  "startValue"   DOUBLE PRECISION NOT NULL DEFAULT 0,
  "targetValue"  DOUBLE PRECISION NOT NULL DEFAULT 100,
  "currentValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "unit"         VARCHAR(24) NOT NULL DEFAULT '%',
  "weight"       DOUBLE PRECISION NOT NULL DEFAULT 1,
  "createdAt"    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "idx_okr_kr_okr" ON "OkrKeyResult" ("okrId");

CREATE TABLE IF NOT EXISTS "OkrProjectLink" (
  "id"          TEXT PRIMARY KEY,
  "keyResultId" TEXT NOT NULL REFERENCES "OkrKeyResult"("id") ON DELETE CASCADE,
  "projectId"   TEXT NOT NULL REFERENCES "Project"("id") ON DELETE CASCADE,
  "weight"      DOUBLE PRECISION NOT NULL DEFAULT 1,
  "createdAt"   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "uq_okr_project_link" UNIQUE ("keyResultId", "projectId")
);
CREATE INDEX IF NOT EXISTS "idx_okr_link_project" ON "OkrProjectLink" ("projectId");

-- 5. Bang UserTwoFactor & SsoProviderConfig (PLAN-11)
CREATE TABLE IF NOT EXISTS "UserTwoFactor" (
  "id"                  TEXT PRIMARY KEY,
  "userId"              TEXT NOT NULL UNIQUE REFERENCES "User"("id") ON DELETE CASCADE,
  "secretEncrypted"     TEXT NOT NULL,
  "backupCodesHashJson" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "isEnabled"           BOOLEAN NOT NULL DEFAULT false,
  "verifiedAt"          TIMESTAMPTZ,
  "createdAt"           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "SsoProviderConfig" (
  "id"                    TEXT PRIMARY KEY,
  "providerType"          VARCHAR(16) NOT NULL, -- OIDC | SAML | LDAP
  "name"                  VARCHAR(120) NOT NULL,
  "slug"                  VARCHAR(64) NOT NULL UNIQUE,
  "issuerUrl"             TEXT NOT NULL,
  "clientId"              TEXT,
  "clientSecretEncrypted" TEXT,
  "metadataJson"          JSONB NOT NULL DEFAULT '{}'::jsonb,
  "defaultRole"           VARCHAR(24) NOT NULL DEFAULT 'MEMBER',
  "isEnabled"             BOOLEAN NOT NULL DEFAULT false,
  "createdAt"             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Bang SecurityAuditLog (SHA-256 Hash Chain + Trigger bat bien)
CREATE TABLE IF NOT EXISTS "SecurityAuditLog" (
  "id"           TEXT PRIMARY KEY,
  "sequenceNo"   BIGSERIAL UNIQUE NOT NULL,
  "actorId"      TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  "actorEmail"   VARCHAR(200),
  "actorRole"    VARCHAR(32),
  "action"       VARCHAR(80) NOT NULL,
  "resourceType" VARCHAR(48) NOT NULL,
  "resourceId"   TEXT,
  "ipAddress"    VARCHAR(64),
  "userAgent"    VARCHAR(256),
  "payloadJson"  JSONB NOT NULL DEFAULT '{}'::jsonb,
  "prevHash"     VARCHAR(64) NOT NULL,
  "entryHash"    VARCHAR(64) NOT NULL UNIQUE,
  "createdAt"    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "idx_security_audit_action_time"
  ON "SecurityAuditLog" ("action", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "idx_security_audit_actor_time"
  ON "SecurityAuditLog" ("actorId", "createdAt" DESC);

CREATE OR REPLACE FUNCTION kz_prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'SecurityAuditLog is append-only and immutable (operation % blocked)', TG_OP
    USING ERRCODE = '42501';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_security_audit_no_update_delete" ON "SecurityAuditLog";
CREATE TRIGGER "trg_security_audit_no_update_delete"
  BEFORE UPDATE OR DELETE ON "SecurityAuditLog"
  FOR EACH ROW EXECUTE FUNCTION kz_prevent_audit_log_mutation();

DROP TRIGGER IF EXISTS "trg_security_audit_no_truncate" ON "SecurityAuditLog";
CREATE TRIGGER "trg_security_audit_no_truncate"
  BEFORE TRUNCATE ON "SecurityAuditLog"
  FOR EACH STATEMENT EXECUTE FUNCTION kz_prevent_audit_log_mutation();

-- 7. Bang CalendarSyncConnection & DeviceRemoteWipeToken (PLAN-11)
CREATE TABLE IF NOT EXISTS "CalendarSyncConnection" (
  "id"                    TEXT PRIMARY KEY,
  "userId"                TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "provider"              VARCHAR(24) NOT NULL, -- GOOGLE | OUTLOOK | ICAL
  "accountEmail"          VARCHAR(200),
  "accessTokenEncrypted"  TEXT,
  "refreshTokenEncrypted" TEXT,
  "icalFeedTokenHash"     VARCHAR(64) UNIQUE,
  "syncDirection"         VARCHAR(16) NOT NULL DEFAULT 'TWO_WAY',
  "isEnabled"             BOOLEAN NOT NULL DEFAULT true,
  "lastSyncedAt"          TIMESTAMPTZ,
  "createdAt"             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "uq_calendar_user_provider" UNIQUE ("userId", "provider")
);

CREATE TABLE IF NOT EXISTS "DeviceRemoteWipeToken" (
  "id"         TEXT PRIMARY KEY,
  "userId"     TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "deviceId"   VARCHAR(128) NOT NULL,
  "platform"   VARCHAR(24) NOT NULL, -- ANDROID | IOS | WINDOWS
  "reason"     TEXT NOT NULL,
  "status"     VARCHAR(24) NOT NULL DEFAULT 'PENDING', -- PENDING | EXECUTED | EXPIRED
  "issuedById" TEXT NOT NULL REFERENCES "User"("id") ON DELETE NO ACTION,
  "issuedAt"   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "executedAt" TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS "idx_remote_wipe_user_status"
  ON "DeviceRemoteWipeToken" ("userId", "status");
