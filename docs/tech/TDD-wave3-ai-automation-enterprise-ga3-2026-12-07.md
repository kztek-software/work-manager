# THIẾT KẾ KỸ THUẬT CHI TIẾT (`TDD`) — LÀN SÓNG 3 (`WAVE 3`): SOVEREIGN AI COPILOT, VISUAL AUTOMATION, EXECUTIVE PORTFOLIO/OKRs & ENTERPRISE ZERO-TRUST ASVS L2 (`PLAN-09` + `PLAN-10` + `PLAN-11` = `310 MD` → `GATE G3 — WORK OS 3.0 GA`)

- **Mã tài liệu:** `TDD-wave3-ai-automation-enterprise-ga3-2026-12-07`
- **Phiên bản:** `1.0` — Thiết kế Kỹ thuật Hợp nhất Wave 3 (`Bước 1.1/12` — Workflow `WF-FEATURE`)
- **Tác giả:** **Tech Lead (L3 — Lead)** — Báo cáo trực tiếp: **Engineering Manager (L2)**
- **Ngày ban hành:** `2026-12-07`
- **Kế hoạch điều phối:** `docs/plans/PLAN-wave3-ai-automation-enterprise-ga3-2026-12-07/PLAN-MASTER.md` (`PLAN-09: 124 MD` + `PLAN-10: 68 MD` + `PLAN-11: 118 MD` = **`310 Man-Days`**, ưu tiên `P1`)
- **Hồ sơ tiền đề đã khóa cứng từ `GATE G2`:**
  - `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.md` (`0.4.0-wave2-gate-g2`, `167/167` tests PASS, `83/83` files `< 300` dòng, `OpenAPI 3.1.0` `45` schemas / `26` paths `0-drift`, `111/111` routes Zero-Trust, đối xứng Migration/Rollback PG17 `1:1`)
  - `code-graph/CODE-GRAPH.md` v3.1 • `prisma/schema.prisma` (`37` bảng PG17) • `src/contracts/openapi-generator.ts` • `src/lib/ai.ts` • `desktop/main.js` • `desktop/package.json` • `windows-tools/KztekWorkApp.cs` • `mobile/KztekWorkManagement.sln` • `src/app/mobile/page.tsx` • `src/app/globals.css`

---

## 0. Kết Quả Khảo Sát Thực Địa (`Reverse Code-to-Doc`) & Ràng Buộc Bất Biến Wave 3

Trước khi chốt lược đồ và hợp đồng kiến trúc, **Tech Lead** đã kiểm chứng trực tiếp kho mã nguồn và CSDL `PostgreSQL 17.11 (WorkingManager)` trên máy thực địa, xác lập **6 phát hiện và quyết định kỹ thuật bắt buộc**:

| Hạng Mục Khảo Sát Thực Tế | Hiện Trạng Đo Đạc Tại Kho Mã Nguồn & PG17 | Quyết Định Kiến Trúc Bắt Buộc Cho Wave 3 |
|---|---|---|
| **1. Kiểm chứng `pgvector` trên PG 17.11 (`WorkingManager`)** | `PostgreSQL 17.11 (x86_64-windows)` đang cài sẵn `3` extensions: `ltree 1.3`, `pg_trgm 1.6`, `unaccent 1.1` và có đúng **`37` bảng** trong `public`. Truy vấn `pg_available_extensions WHERE name = 'vector'` trả về **`0` dòng** (máy Windows PG17 chưa cài binary `pgvector`). | Bảng `AiDocumentChunk` sử dụng **`embeddingJson JSONB`** (lưu vector chuẩn hóa `number[]`) kết hợp **`searchVector TSVECTOR` (`GIN` + `kz_immutable_unaccent`)** để chạy Hybrid RAG ổn định `Exit 0` trên Windows PG17 hiện tại; đồng thời đính kèm khối `DO $$` tự phát hiện `vector` để tự động bổ sung cột `embeddingVec vector(1024)` + chỉ mục `HNSW` trên Linux/Docker Production có `pgvector/pgvector:pg17` mà không đổi Prisma model. |
| **2. Tổng số bảng Migration Wave 3 & khóa `prisma generate`** | `prisma/schema.prisma` có `37` bảng. Wave 3 cần bổ sung **`11` bảng mới** + `5` cột nullable/default mở rộng trên `Project` và `User` → tổng **`48` bảng**. | Đóng gói trọn bộ **`11` bảng mới + `5` cột mở rộng + Trigger cấm sửa/xóa `SecurityAuditLog`** vào **01 Migration duy nhất** `20261207_wave3_ai_automation_enterprise_ga3` kèm `down.sql` đối xứng `1:1`. **CHỈ chạy `npx prisma generate` duy nhất 1 lần ở Bước `2.1`** — cặp song song `2.2 ∥ 2.3` tuyệt đối không sửa `schema.prisma` và không chạy `prisma generate`. |
| **3. Hiện trạng `src/lib/ai.ts` (`158` dòng)** | Đang gọi thẳng `fetch("https://api.openai.com/v1/chat/completions")` nếu có `OPENAI_API_KEY`, chưa có lớp chặn `Sovereign Egress Guard`, chưa có `CircuitBreaker 8s` hay `Zod Output Validator`. | Giữ tương thích ngược hàm `suggestTask()` nhưng định tuyến `100%` qua kiến trúc mới **`IAIProviderAdapter`** + **`Sovereign Egress Guard`** + **`CircuitBreaker 8s`** + **`Zod Output Validator`**, bảo đảm ở chế độ `LOCAL_ONLY` có **`0-byte` egress ra Internet (`BR-11`)**. |
| **4. Hiện trạng `windows-tools/KztekWorkApp.cs` (`117` dòng) & `desktop/package.json` (`11` dòng)** | `KztekWorkApp.cs` dòng `81–82` gọi `cmd.exe /c node ./node_modules/next/dist/bin/next start -p 3000` và dòng `97` gọi `node_modules\electron\dist\electron.exe`. `desktop/package.json` chưa có khối `build` cho `electron-builder` (`NSIS`/`MSI`). | Bước `2.3` gỡ bỏ **`100%`** mọi tham chiếu `node_modules`/`cmd.exe` trong `KztekWorkApp.cs`, nâng cấp hộp thoại cấu hình `ServerUrl` WinForms chuẩn **`KztekComponent` (Rule R9)** lưu `%APPDATA%\KZTEK\WorkManagement\config.json` + kiểm tra `/api/health`; đồng thời bổ sung cấu hình `electron-builder` mục tiêu `NSIS` & `MSI` có biến môi trường ký số vào `desktop/package.json`. |
| **5. Tồn đọng `QAL-NOTE-G2-01` (`globals.css:734`) & `src/app/mobile/page.tsx`** | `src/app/globals.css` dòng `734` còn đúng `1` dòng `max-height: 280px !important;` kế thừa `origin/main`. `src/app/mobile/page.tsx` đang là trang simulator `1.107` dòng. | Bước `2.1` xóa `!important` tại `globals.css:734` (đưa bộ đếm `!important` về **`0` tuyệt đối**). Bước `3.2` bổ sung trang/thành phần **QR Hub tải `.apk` & cấu hình nhanh LAN** dạng module `< 280` dòng/file tại `src/components/mobile/qr-hub-panel.tsx` tích hợp sạch vào `/mobile`. |
| **6. Khóa Zero-Trust `KS-02` & `OpenAPI 3.1.0` cho 3 cặp song song** | Hiện có **`111/111` API routes** (`94` `withApiAuth` + `17` public allowlist) và `OpenAPI 3.1.0` (`45` schemas / `26` paths). | Để cặp **`2.2 ∥ 2.3`** không đụng chung file, mỗi bước `2.1`, `2.2`, `2.3` chỉ tạo tệp contract riêng (`src/contracts/wave3-plan09-ai.ts`, `wave3-plan11-enterprise.ts`, `wave3-plan10-automation.ts`) và bộ unit test riêng; **Bước `4.1` (Tech Lead)** chịu trách nhiệm hợp nhất `src/contracts/openapi-generator.ts`, `public/openapi.json`, `src/middleware.ts` và `tests/unit/api-auth-coverage.test.ts` về trạng thái `0-drift`. |

![Kiến trúc Wave 3 (1/2): Sovereign AI Copilot, Hybrid RAG RBAC và Bảo mật Doanh nghiệp Zero-Trust ASVS L2](images/tdd-wave3-sovereign-ai-and-zero-trust.png)

---

## 1. DDL Migration PostgreSQL 17 Hợp Nhất Wave 3 & Kịch Bản `Safe Transactional DOWN Migration` (`1:1`)

### 1.1. Danh Mục 11 Bảng Mới & 5 Cột Mở Rộng Tương Thích Ngược 100%

Toàn bộ lược đồ Wave 3 được đóng gói trong `prisma/migrations/20261207_wave3_ai_automation_enterprise_ga3/migration.sql` (chạy hoàn toàn idempotent) và đồng bộ 1:1 với `prisma/schema.prisma`:

1. **Mở rộng 5 cột nullable trên bảng hiện hữu (`0` downtime, tương thích ngược `0.4.0-wave2-gate-g2`):**
   - `Project`: `budgetHours DOUBLE PRECISION NULL`, `costRate DOUBLE PRECISION NULL`, `targetEndDate TIMESTAMPTZ NULL`, `healthOverride VARCHAR(16) NULL` (`GREEN | AMBER | RED` — dùng cho `BR-17` & `FieldPolicyGuard` `US-012`).
   - `User`: `hourlyCostRate DOUBLE PRECISION NULL` (bị cắt bỏ bởi `FieldPolicyGuard` ngoài vai trò `ADMIN`/`OWNER`).
2. **11 Bảng mới chuẩn hóa PostgreSQL 17 (`37 + 11 = 48` bảng):**
   - **`AiDocumentChunk`**: Kho tri thức `Hybrid RAG` lưu đoạn trích từ `Task`, `ProjectDoc`, `PublicKbArticle`, `CustomerTicket`, kèm bắt buộc các cột tiền lọc RBAC (`projectId`, `visibilityScope` `PROJECT | PUBLIC_KB | ORG`, `isInternalOnly BOOLEAN DEFAULT false`), `embeddingJson JSONB`, `embeddingModel`, `searchVector TSVECTOR`, `chunkHash`.
   - **`AutomationRule`**: Luật `No-Code Automation` (`projectId NULL` hỗ trợ cấp dự án & hệ thống, `name`, `triggerType`, `triggerConfigJson`, `conditionsJson`, `actionsJson`, `isActive`, `maxHops INT DEFAULT 3`, `createdById`).
   - **`AutomationExecutionLog`**: Nhật ký thực thi luật tự động hóa (`ruleId`, `triggerEvent`, `entityType`, `entityId`, `hopCount`, `status` `SUCCESS | SKIPPED | LOOP_ABORTED | FAILED`, `errorMessage`, `durationMs`, `executedAt`).
   - **`CompanyOkr`**: Mục tiêu chiến lược công ty theo quý/năm (`title`, `description`, `quarter` `Q1..Q4`, `year`, `ownerId`, `progressPercent`, `status` `ON_TRACK | AT_RISK | BEHIND | COMPLETED`).
   - **`OkrKeyResult`**: Kết quả then chốt (`okrId`, `title`, `metricType` `PERCENT | NUMBER | CURRENCY | PROJECT_ROLLUP`, `startValue`, `targetValue`, `currentValue`, `unit`, `weight`).
   - **`OkrProjectLink`**: Liên kết có trọng số giữa `OkrKeyResult` và `Project` (`keyResultId`, `projectId`, `weight`, `UNIQUE(keyResultId, projectId)`).
   - **`UserTwoFactor`**: Cấu hình `TOTP 2FA` RFC 6238 (`userId UNIQUE`, `secretEncrypted` AES-256-GCM, `backupCodesHashJson` mảng SHA-256, `isEnabled`, `verifiedAt`).
   - **`SsoProviderConfig`**: Cấu hình đăng nhập một lần (`providerType` `OIDC | SAML | LDAP`, `name`, `slug UNIQUE`, `issuerUrl`, `clientId`, `clientSecretEncrypted`, `metadataJson`, `defaultRole`, `isEnabled`).
   - **`SecurityAuditLog`**: Nhật ký kiểm toán bất biến dùng chuỗi băm **`SHA-256 Hash Chain`** (`sequenceNo BIGSERIAL UNIQUE`, `actorId`, `actorEmail`, `actorRole`, `action`, `resourceType`, `resourceId`, `ipAddress`, `userAgent`, `payloadJson`, `prevHash VARCHAR(64)`, `entryHash VARCHAR(64)`, `createdAt`), khóa cứng bởi PostgreSQL Trigger **`kz_prevent_audit_log_mutation()`** chặn mọi `UPDATE`, `DELETE`, `TRUNCATE`.
   - **`CalendarSyncConnection`**: Kết nối đồng bộ lịch 2 chiều (`userId`, `provider` `GOOGLE | OUTLOOK | ICAL`, `accountEmail`, `accessTokenEncrypted`, `refreshTokenEncrypted`, `icalFeedTokenHash UNIQUE`, `syncDirection` `ONE_WAY | TWO_WAY`, `isEnabled`, `lastSyncedAt`).
   - **`DeviceRemoteWipeToken`**: Lệnh xóa dữ liệu cục bộ từ xa cho thiết bị `A4` (`userId`, `deviceId`, `platform` `ANDROID | IOS | WINDOWS`, `reason`, `status` `PENDING | EXECUTED | EXPIRED`, `issuedById`, `issuedAt`, `executedAt`).

### 1.2. Mã SQL Migration Chuẩn PG17 (`migration.sql`)

```sql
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
```

### 1.3. Kịch Bản `Safe Transactional DOWN Migration` Đối Xứng `1:1` (`down.sql`)

```sql
-- ============================================================================
-- DOWN Migration: 20261207_wave3_ai_automation_enterprise_ga3
-- Cam ket: 1:1 doi xung, bao toan 100% 37 bang & du lieu Wave 0-2
-- ============================================================================
BEGIN;

-- 1. Go Trigger & Function bat bien truoc khi xoa bang SecurityAuditLog
DROP TRIGGER IF EXISTS "trg_security_audit_no_truncate" ON "SecurityAuditLog";
DROP TRIGGER IF EXISTS "trg_security_audit_no_update_delete" ON "SecurityAuditLog";
DROP FUNCTION IF EXISTS kz_prevent_audit_log_mutation();

-- 2. Xoa 11 bang Wave 3 theo thu tu nguoc phu thuoc FK
DROP TABLE IF EXISTS "DeviceRemoteWipeToken" CASCADE;
DROP TABLE IF EXISTS "CalendarSyncConnection" CASCADE;
DROP TABLE IF EXISTS "SecurityAuditLog" CASCADE;
DROP TABLE IF EXISTS "SsoProviderConfig" CASCADE;
DROP TABLE IF EXISTS "UserTwoFactor" CASCADE;
DROP TABLE IF EXISTS "OkrProjectLink" CASCADE;
DROP TABLE IF EXISTS "OkrKeyResult" CASCADE;
DROP TABLE IF EXISTS "CompanyOkr" CASCADE;
DROP TABLE IF EXISTS "AutomationExecutionLog" CASCADE;
DROP TABLE IF EXISTS "AutomationRule" CASCADE;
DROP TABLE IF EXISTS "AiDocumentChunk" CASCADE;

-- 3. Go 5 cot mo rong nullable tren Project & User
ALTER TABLE "User"
  DROP COLUMN IF EXISTS "hourlyCostRate";

ALTER TABLE "Project"
  DROP COLUMN IF EXISTS "healthOverride",
  DROP COLUMN IF EXISTS "targetEndDate",
  DROP COLUMN IF EXISTS "costRate",
  DROP COLUMN IF EXISTS "budgetHours";

COMMIT;
```

---

## 2. Kiến Trúc `PLAN-09` — `Sovereign AI Copilot`, `Hybrid RAG RBAC` & `Voice/Portal AI`

### 2.1. Hợp Đồng `IAIProviderAdapter` & `Sovereign Egress Guard` (`BR-11`)

Tất cả lời gọi AI trong hệ thống (bao gồm cả `suggestTask()` kế thừa tại `src/lib/ai.ts`) bắt buộc đi qua tầng điều phối `src/lib/ai/sovereign-ai-service.ts` với hợp đồng:

```ts
export type AiSovereignMode = "LOCAL_ONLY" | "HYBRID_CLOUD" | "HEURISTIC_ONLY";

export interface IAIProviderAdapter {
  readonly providerName: "ollama-local" | "cloud-llm" | "local-heuristic";
  readonly isLocalSovereign: boolean;
  completeJson<T>(input: {
    systemPrompt: string;
    userPrompt: string;
    schema: z.ZodType<T>;
    timeoutMs?: number;
  }): Promise<{ data: T; provider: string; latencyMs: number; fallbackUsed: boolean }>;
  embedText(text: string): Promise<number[]>;
}
```

1. **`Sovereign Egress Guard` (`src/lib/ai/egress-guard.ts`):**
   - Trước mọi lời gọi `fetch()` từ adapter, hàm `assertSovereignEndpointAllowed(url, mode)` phân tích URL và kiểm tra hostname/IP.
   - Ở chế độ mặc định **`LOCAL_ONLY`** (`AI_SOVEREIGN_MODE="LOCAL_ONLY"`): CHỈ cho phép loopback (`127.0.0.1`, `::1`, `localhost`), dải Private RFC 1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), Link-Local nội bộ hoặc tên máy chủ nội bộ không có dấu chấm công cộng (`ollama`, `vllm`, `whisper`, `*.local`, `*.lan`).
   - Mọi URL ra Internet công cộng (`api.openai.com`, `generativelanguage.googleapis.com`, IP công cộng) bị chặn cứng với lỗi `SOVEREIGN_EGRESS_BLOCKED` **trước khi mở socket**, đảm bảo **`0-byte` egress ngoài LAN (`BR-11`)**.
   - **`CloudLlmAdapter`** chỉ được kích hoạt khi quản trị viên bật đồng thời `AI_SOVEREIGN_MODE="HYBRID_CLOUD"` và `AI_ALLOW_CLOUD_EGRESS="true"` cùng khóa API hợp lệ.
2. **`CircuitBreaker 8s` (`src/lib/ai/circuit-breaker.ts` — `EC-08`):**
   - Mỗi yêu cầu tới `OllamaVllmLocalAdapter` hoặc `CloudLlmAdapter` gắn `AbortSignal.timeout(8_000)` (`8 giây`).
   - Sau `3` lỗi liên tiếp (`timeout` hoặc `HTTP 5xx`), mạch chuyển sang **`OPEN`** trong `30 giây`, chuyển thẳng sang **`LocalHeuristicAdapter`** (`< 15 ms`, không cần GPU) để **không bao giờ làm treo hay sập API nghiệp vụ cốt lõi**.
   - Sau `30 giây` mạch thử **`HALF_OPEN`** với `1` request thăm dò.
3. **`Zod Output Validator`:**
   - Mọi JSON sinh ra từ LLM phải vượt qua `schema.safeParse()`. Nếu LLM sinh thiếu trường hoặc hallucinate enum ngoài danh sách hợp lệ → tự động fallback sang `LocalHeuristicAdapter` và ghi nhận cảnh báo `schemaFallback: true`.

### 2.2. `Hybrid RAG` Tiền Lọc SQL RBAC (`EC-05`) & Các Kỹ Năng AI `Human-in-the-Loop` (`BR-12`)

1. **Tiền lọc SQL RBAC bắt buộc (`src/lib/ai/hybrid-rag.ts`):**
   - Mọi truy vấn RAG **BẮT BUỘC** gọi `FieldPolicyGuard.buildAiWhereClause(user, { portalPublicOnly })` trước khi chấm điểm từ khóa hay vector:
     - Với người dùng nội bộ: `WHERE "projectId" IN (<allowedProjectIds>) OR "visibilityScope" = 'PUBLIC_KB'`. Nếu vai trò không thuộc `ADMIN`/`OWNER` của dự án đó → thêm `AND "isInternalOnly" = false` khi nguồn là `TICKET`.
     - Với khách hàng Portal (`portalPublicOnly: true`): **khóa cứng** `WHERE "visibilityScope" = 'PUBLIC_KB' AND "isInternalOnly" = false` — **`0%` rò rỉ dữ liệu nội bộ (`BR-16`, `EC-05`)**.
   - Điểm xếp hạng hợp nhất **Reciprocal Rank Fusion (`RRF`)**: kết hợp `ts_rank_cd("searchVector", plainto_tsquery(...))` (PG17 tiếng Việt không dấu) + `cosineSimilarity(queryVec, embeddingJson)` (hoặc `<=>` khi có `pgvector HNSW`).
2. **Danh mục API `PLAN-09` (`src/app/api/ai/**`):**
   - `GET /api/ai/status`: Trả chế độ chủ quyền (`LOCAL_ONLY | HYBRID_CLOUD | HEURISTIC_ONLY`), trạng thái Circuit Breaker, mô hình đang dùng (phục vụ `Sovereign Shield Badge` trên UI).
   - `POST /api/ai/wbs-decompose`: Bóc tách yêu cầu thành cây `EPIC → STORY → TASK → Subtask` kèm `estimatedHours`, trả về dạng **Bản nháp xem trước (`previewOnly: true`)** để người dùng duyệt trên `AiPreviewDiffCard` (`Enter` xác nhận / `Esc` hủy — `BR-12`).
   - `POST /api/ai/summarize-comments`: Tóm tắt chuỗi bình luận dài thành quyết định, đầu việc tồn đọng và người phụ trách.
   - `POST /api/ai/sprint-risk`: Dự báo rủi ro trễ hạn Sprint dựa trên tỷ lệ việc quá hạn, việc bị chặn `DAG` và vận tốc hoàn thành.
   - `POST /api/ai/nl-filter`: Chuyển truy vấn tự nhiên trên `Ctrl+K` (VD: *"việc gấp của Nam quá hạn tuần này"*) thành mảng cấu trúc **`Filter Chips`** (`priority`, `assignee`, `overdue`, `status`).
   - `POST /api/ai/voice-to-task`: Tiếp nhận đoạn âm thanh (`≤ 10s`) hoặc transcript chuyển qua **`Faster-Whisper`** LAN (`WHISPER_LOCAL_URL` qua `Sovereign Egress Guard`, fallback nhận transcript trực tiếp khi không có GPU) để bóc tách tiêu đề, độ ưu tiên, người liên hệ và mô tả công việc.
   - `POST /api/ai/rag/query` & `POST /api/ai/rag/reindex`: Truy vấn tri thức Hybrid RAG tiền lọc RBAC và lập chỉ mục tài liệu.
   - `POST /api/portal/ai-deflect` *(Public Portal allowlist, rate-limit `15/phút/IP`, khóa cứng `PUBLIC_KB` & `isInternalOnly = false`)*: Gợi ý bài hướng dẫn FAQ tức thì khi khách gõ tiêu đề lỗi (`CLS = 0.00`).
   - `POST /api/ai/triage-ticket`: Phát hiện vé trùng lặp đạt ngưỡng **`≥ 85%`** tương đồng (kết hợp `pg_trgm` + cosine) và gợi ý dự án/người xử lý.

---

## 3. Kiến Trúc `PLAN-11` — `Executive Portfolio 100+`, `Company OKRs`, `FieldPolicyGuard`, `2FA/SSO`, `SecurityAuditLog` & `Remote Wipe`

### 3.1. Động Cơ Sức Khỏe `100+` Dự Án (`BR-17`, `P95 < 120ms`) & `Company OKRs`

1. **Truy vấn gộp không N+1 (`src/lib/portfolio-engine.ts`):**
   - Thực thi tối đa **2 câu lệnh SQL gộp song song** (`Promise.all`): (1) lấy danh sách `Project` được phép truy cập + tổng hợp `Task` theo `GROUP BY "projectId"` (`totalTasks`, `doneTasks`, `overdueTasks`, `blockedTasks`, `avgProgress`), và (2) tổng hợp `TimeLog` (`SUM("durationSec")`) + `CustomerTicket` vi phạm SLA theo `GROUP BY "projectId"`.
   - Công thức điểm sức khỏe **`BR-17`** (`0–100`):
     - `progressScore = avgProgress × 0.40` (trọng số `40%`, loại trừ `CANCELLED`).
     - `scheduleScore = max(0, 100 - (overdueRatio × 150)) × 0.30` (trọng số `30%`).
     - `slaBudgetScore = max(0, 100 - slaBreachPenalty - budgetOverrunPenalty) × 0.30` (trọng số `30%`).
     - Ngưỡng phân loại: **`GREEN`** (`≥ 80`), **`AMBER`** (`50–79`), **`RED`** (`< 50`).
   - Toàn bộ phản hồi đi qua `FieldPolicyGuard.sanitizePortfolioItem(item, user)` đảm bảo tốc độ **`P95 < 120 ms`** với `100+` dự án.
2. **Cây `Company OKRs` & Xuất Báo Cáo Giao Ban 1 Chạm (`DOCX/PDF/XLSX`):**
   - `OkrKeyResult` loại `PROJECT_ROLLUP` tự động cuộn tiến độ trung bình có trọng số từ các `Project` trong `OkrProjectLink` → cuộn lên `CompanyOkr.progressPercent`.
   - Xuất báo cáo giao ban 1 chạm (`GET /api/portfolio/export?format=docx|pdf|xlsx`) tái sử dụng bộ sinh **DOCX/PDF/XLSX thuần TypeScript `0` phụ thuộc ngoài** (`src/lib/pdf-generator.ts`, `src/lib/docx-generator.ts`, `src/lib/excel-io.ts`).

### 3.2. `FieldPolicyGuard` (`US-012`), `TOTP 2FA`, `SSO`, `SecurityAuditLog` Bất Biến & `Remote Wipe` (`EC-11`)

1. **`FieldPolicyGuard` (`src/lib/security/field-policy-guard.ts`):**
   - **`canViewFinancialFields(user, projectRole?)`**: chỉ trả `true` cho `user.role === "ADMIN"` hoặc `projectRole === "OWNER"`. Với mọi vai trò khác (`MEMBER`, `VIEWER`), **xóa hoàn toàn** các khóa `costRate`, `budgetHours`, `hourlyCostRate`, `estimatedCost` khỏi JSON response (không trả `null` hay `0` gây hiểu nhầm).
   - **`maskPhoneNumber(phone, user)`**: giữ nguyên cho `ADMIN`/`OWNER`; với vai trò hạn chế hoặc bối cảnh hiển thị danh sách công khai che chuẩn **`0904***889`** (giữ 4 số đầu và 3 số cuối).
   - **`buildAiWhereClause(user, opts)`**: hàm dùng chung duy nhất giữa `PLAN-09` và `PLAN-11` cho tiền lọc SQL RAG (`EC-05`).
2. **`TOTP 2FA` chuẩn RFC 6238 (`src/lib/security/totp-service.ts`):**
   - Cài đặt thuần **`node:crypto`** (`HMAC-SHA1`, mã `6` chữ số, chu kỳ `30s`, dung sai trượt `± 1` bước = `± 30s`, mã hóa Base32 RFC 4648).
   - Bí mật TOTP mã hóa **AES-256-GCM** qua `src/lib/crypto-secrets.ts` trước khi lưu `UserTwoFactor.secretEncrypted`; sinh `8` mã dự phòng dùng 1 lần lưu dạng băm `SHA-256`.
   - Sinh URL `otpauth://totp/KZTEK%20Work:<email>?secret=...&issuer=KZTEK%20Work` để người dùng quét bằng Google Authenticator / Microsoft Authenticator.
3. **`OIDC / SAML / LDAP SSO` (`src/lib/security/sso-service.ts`):**
   - Lưu cấu hình vào `SsoProviderConfig` (mã hóa `clientSecretEncrypted` bằng AES-256-GCM), hỗ trợ kiểm tra kết nối, sinh URL ủy quyền OIDC kèm `state` & `nonce` chống CSRF (`OWASP ASVS V2`), xử lý callback ánh xạ email/role (JIT provisioning) và ghi `SecurityAuditLog`.
4. **`SecurityAuditLog` Bất Biến (`src/lib/security/audit-log.ts`):**
   - Mỗi bản ghi mới lấy `prevHash` của bản ghi có `sequenceNo` lớn nhất trước đó (bản ghi đầu tiên dùng `"GENESIS_00000000000000000000000000000000000000000000000000000000"`), tính `entryHash = SHA256(sequenceNo | prevHash | actorId | action | resourceType | resourceId | canonicalPayloadJson | createdAtIso)` trong transaction tuần tự.
   - Tầng CSDL bảo vệ tuyệt đối bằng Trigger **`kz_prevent_audit_log_mutation()`** chặn cứng mọi `UPDATE`, `DELETE`, `TRUNCATE`.
   - Endpoint `GET /api/security/audit-logs/verify` tái tính toàn chuỗi và trả `{ valid: boolean, checkedCount: number, brokenAtSequence?: number }`.
5. **`Remote Wipe` (`EC-11` — `src/lib/security/remote-wipe.ts`):**
   - Khi quản trị viên thu hồi thiết bị (`POST /api/security/remote-wipe`) hoặc vô hiệu hóa tài khoản (`User.isActive = false`): tăng `User.tokenVersion` và tạo bản ghi `DeviceRemoteWipeToken(status = 'PENDING')`.
   - `withApiAuth` (`src/lib/api-guard.ts`) và endpoint kiểm tra phiên trả mã **`HTTP 403`** kèm `{ error: "Tài khoản đã bị vô hiệu hóa hoặc thu hồi thiết bị", code: "ACCOUNT_DEACTIVATED", remoteWipe: true }`.
   - Ứng dụng `A4` Avalonia (`RemoteWipeService`) bắt mã `403 ACCOUNT_DEACTIVATED` sẽ lập tức xóa sạch `SQLite WAL`, xóa thư mục ảnh đệm GPS, xóa `ISecureTokenStore` và chuyển về `LoginView`.
6. **Đồng bộ Lịch `Google/Outlook` & `AI Weekly SLA Briefing`:**
   - `src/lib/calendar-sync.ts`: Sinh nguồn cấp **iCalendar RFC 5545 (`.ics`)** được ký bằng `icalFeedTokenHash` (tương thích 1 chạm với Google Calendar / Outlook), kèm lưu cấu hình OAuth2 2 chiều vào `CalendarSyncConnection`.
   - `src/lib/weekly-sla-briefing.ts`: Tổng hợp chỉ số SLA, CSAT, danh sách dự án `AMBER`/`RED` và sinh bản tin tóm tắt tuần qua `Sovereign AI Copilot`.

---

## 4. Kiến Trúc `PLAN-10` — `No-Code Visual Automation Engine` & Công Cụ Hệ Điều Hành `A3` (`Electron` + `WinForms R9`)

![Kiến trúc Wave 3 (2/2): No-Code Visual Automation, Executive Portfolio/OKRs và Công cụ Hệ điều hành A3/A4](images/tdd-wave3-automation-portfolio-and-os-tools.png)

### 4.1. Động Cơ `No-Code Automation` (`When – If – Then`, `hopCount ≤ 3`)

- **Kiến trúc `src/lib/automation/engine.ts`:**
  - **Triggers (`WHEN`):** `TASK_CREATED`, `TASK_STATUS_CHANGED`, `TASK_ASSIGNED`, `TASK_PRIORITY_CHANGED`, `TICKET_CREATED`, `SLA_WARNING`, `COMMENT_ADDED`, `MANUAL_TRIGGER`.
  - **Conditions (`IF`):** Mảng điều kiện `AND` hỗ trợ toán tử `EQUALS`, `NOT_EQUALS`, `IN`, `CONTAINS`, `GT`, `LT` trên các trường tiêu chuẩn & `customFields`.
  - **Actions (`THEN`):** `UPDATE_STATUS`, `UPDATE_PRIORITY`, `ASSIGN_USER`, `ADD_COMMENT`, `SEND_NOTIFICATION`, `CREATE_SUBTASK`, `EMIT_WEBHOOK`.
  - **Chốt chặn chống vòng lặp vô hạn (`Loop Guard`):** Mọi sự kiện truyền vào mang theo `context.hopCount` (mặc định `0`). Nếu `context.hopCount >= rule.maxHops` (mặc định `3`) hoặc `context.hopCount >= 3`: động cơ **dừng ngay**, ghi `AutomationExecutionLog(status = 'LOOP_ABORTED')` và không phát sinh hành động kế tiếp.
  - **12 Mẫu tự động hóa 1 chạm (`src/lib/automation/templates.ts`):** Đóng gói sẵn 12 kịch bản phổ biến (tự gán QA khi chuyển `IN_REVIEW`, báo động việc `URGENT`, mở lại việc khi khách chấm `CSAT ≤ 2`, tạo checklist nghiệm thu khi tạo Task triển khai, nhắc việc quá hạn, tự phân công theo từ khóa...).

### 4.2. Công Cụ Hệ Điều Hành `A3` (`desktop/` Electron) & Nâng Cấp `windows-tools/KztekWorkApp.cs` (`Rule R9`)

1. **`desktop/` Electron OS Tools (`sandbox: true`, `contextIsolation: true`):**
   - **`Ctrl+Alt+Space` (`Global Quick-Capture < 100ms`):** Đăng ký `globalShortcut` trong `desktop/main.js`, khởi tạo sẵn cửa sổ nền `quickCaptureWindow` (`show: false`, tái sử dụng nên thời gian hiện **`< 100 ms`**), giao diện `desktop/quick-capture.html` + bộ phân tích **`Smart Tokens`** (`desktop/smart-tokens.js`: `#MA_DU_AN`, `@nguoi_phu_trach`, `!urgent|!high|!medium|!low`, `^today|^tomorrow|^YYYY-MM-DD`).
   - **`Ctrl+Alt+B` (`Screen-Clipping Annotator` + `Blur` tạo Bug `≤ 3s` — `US-007`):** Gọi `desktopCapturer.getSources({ types: ['screen'] })`, mở cửa sổ `desktop/screen-clipper.html` với công cụ cắt vùng, vẽ khung đỏ, mũi tên, **công cụ `Blur` (pixelate/box-blur trên Canvas)** che mật khẩu/API key trước khi gửi tạo Bug ngay qua `POST /api/projects/:id/tasks` kèm ảnh đính kèm.
   - **Đóng gói Doanh nghiệp (`desktop/package.json`):** Bổ sung khối `build` của `electron-builder` với `appId: "net.kztek.workmanagement"`, mục tiêu Windows **`nsis`** (trình cài `.exe` có tùy chọn đường dẫn, shortcut Desktop/Start Menu) và **`msi`** (triển khai hàng loạt qua Group Policy AD), tích hợp biến môi trường ký số `CSC_LINK` / `CSC_KEY_PASSWORD` (`SignTool` chuẩn doanh nghiệp).
2. **Gỡ sạch `node_modules` & chuẩn hóa WinForms `KztekComponent` (`Rule R9`) trong `windows-tools/KztekWorkApp.cs`:**
   - Xóa hoàn toàn khối `cmd.exe /c node ./node_modules/...` và đường dẫn cứng `node_modules\electron\dist\electron.exe`.
   - Cung cấp lớp cấu hình `ServerConfigStore` lưu/đọc `%APPDATA%\KZTEK\WorkManagement\config.json` (chứa `ServerUrl`, `AutoLaunchDesktop`, `LastCheckedAt`).
   - Dựng hộp thoại cấu hình **`ServerConfigForm`** kế thừa chuẩn WinForms sử dụng hệ điều khiển **`KztekComponent`** (`KztekComponent.Controls`: `KzTextBox`, `KzButton`, `KzLabel`, `KzPanel`, `KzBadge` với phím tắt `Enter` Lưu & Kết nối, `F5` Kiểm tra `/api/health`, `Esc` Đóng — tuân thủ Rule R9 & R14), khởi chạy bản cài đặt độc lập `KZTEK Work.exe` hoặc trình duyệt ứng dụng ở chế độ `--app=<ServerUrl>` mà **không phụ thuộc `node_modules`**.

---

## 5. Ma Trận Phân Công Tệp (`File Ownership Matrix`) Không Chồng Chéo Cho 3 Cặp Chạy Song Song

Để đảm bảo 3 cặp chạy song song (**`2.2 ∥ 2.3`**, **`3.1 ∥ 3.2`**, **`4.2 ∥ 4.3`**) vận hành mượt mà với **`0` xung đột git/file**, bảng dưới đây chốt ranh giới sở hữu tệp độc quyền cho từng bước:

| Bước | Agent | Tệp / Thư Mục Sở Hữu Độc Quyền (Chỉ Bước Này Được Tạo / Sửa) | Quy Tắc Cách Ly Bắt Buộc |
|---|---|---|---|
| **2.1** | `senior-developer` | `prisma/schema.prisma`, `prisma/migrations/20261207_wave3_ai_automation_enterprise_ga3/{migration,down}.sql`, `src/lib/pg17-bootstrap.ts`, `src/app/globals.css` (xóa dòng `734` `!important`), `src/lib/ai.ts`, `src/lib/ai/**`, `src/lib/security/field-policy-guard.ts` *(khung dùng chung)*, `src/app/api/ai/**`, `src/app/api/portal/ai-deflect/route.ts`, `src/contracts/wave3-plan09-ai.ts`, `tests/unit/wave3-plan09-sovereign-ai.test.ts` | Chạy `npx prisma generate` **1 lần duy nhất** và áp Migration lên PG17 `WorkingManager`. |
| **2.2** *(∥ 2.3)* | `senior-developer` | `src/lib/portfolio-engine.ts`, `src/lib/okr-service.ts`, `src/lib/calendar-sync.ts`, `src/lib/weekly-sla-briefing.ts`, `src/lib/security/{totp-service,sso-service,audit-log,remote-wipe}.ts`, `src/lib/api-guard.ts` *(bổ sung kiểm tra `Remote Wipe` `403 ACCOUNT_DEACTIVATED`)*, `src/app/api/portfolio/**`, `src/app/api/okrs/**`, `src/app/api/security/**`, `src/app/api/auth/2fa/**`, `src/app/api/auth/sso/**`, `src/app/api/calendar/**`, `src/contracts/wave3-plan11-enterprise.ts`, `tests/unit/wave3-plan11-enterprise.test.ts` | **KHÔNG** chạm `prisma/schema.prisma`, `desktop/`, `windows-tools/`, `src/lib/automation/`, `src/contracts/openapi-generator.ts`, `tests/unit/api-auth-coverage.test.ts`. |
| **2.3** *(∥ 2.2)* | `senior-developer` | `src/lib/automation/**`, `src/app/api/automations/**`, `src/contracts/wave3-plan10-automation.ts`, `desktop/{main,preload,smart-tokens,quick-capture,screen-clipper}.*`, `desktop/package.json`, `windows-tools/KztekWorkApp.cs`, `windows-tools/KztekWorkApp.csproj`, `tests/unit/wave3-plan10-automation-and-desktop.test.ts` | **KHÔNG** chạm `prisma/schema.prisma`, `src/lib/security/`, `src/lib/portfolio*`, `src/contracts/openapi-generator.ts`, `tests/unit/api-auth-coverage.test.ts`. |
| **3.1** *(∥ 3.2)* | `junior-developer` | `src/components/ai/**`, `src/components/automation/**`, `src/components/portfolio/**`, `src/components/security/**`, `src/components/portal/ai-smart-deflection-bar.tsx`, `src/components/mobile/mobile-executive-digest.tsx`, `src/app/(system)/portfolio/page.tsx`, `src/app/(system)/automations/page.tsx`, `src/app/(system)/security/page.tsx`, `src/components/desktop/command-palette.tsx` *(tích hợp NLP Chips)*, `src/components/desktop/shortcuts-modal.tsx` *(bảng `?`)*, `src/app/portal/page.tsx` *(gắn Deflection Bar `CLS=0`)*, `tests/unit/wave3-ui-logic.test.ts` | **100%** file mới `< 280` dòng/file, `0` `!important`, `0` native `confirm/alert`; **KHÔNG** chạm `mobile/` và `src/app/mobile/page.tsx`. |
| **3.2** *(∥ 3.1)* | `senior-developer` | `mobile/KztekWorkManagement.Mobile.Core/{Services/{VoiceToTaskService,RemoteWipeService}.cs,ViewModels/{AiVoiceViewModel,MobilePortfolioViewModel,QrOnboardingViewModel}.cs,Views/{AiVoiceSheetView,MobilePortfolioView,QrServerOnboardingView}.axaml*}`, `mobile/KztekWorkManagement.Mobile.HeadlessTests/MobileWave3HeadlessTests.cs`, `src/components/mobile/qr-hub-panel.tsx`, `src/app/mobile/qr-hub/page.tsx`, `src/app/api/mobile/qr-config/route.ts`, `tests/unit/wave3-mobile-qr-hub.test.ts` | Tuân thủ `100% KztekComponentAvalonia` (`Rule R9`), `ClipToBounds="True"` (`G008`), `HotKey` (`Rule R14`); **KHÔNG** chạm thư mục `src/components/{ai,automation,portfolio,security,portal}`. |
| **4.1** | `tech-lead-exec` | Hợp nhất `src/contracts/openapi-generator.ts`, `public/openapi.json`, `src/middleware.ts` *(allowlist `ai-deflect`, `auth/sso`, `calendar/ical`, `mobile/qr-config`)*, `tests/unit/api-auth-coverage.test.ts`, vá mọi phát hiện Review/ASVS L2, xuất `docs/tech/REVIEW-wave3-g3-asvs-l2-stride-audit-2026-12-07.{md,docx,pdf}` | Khóa cứng `OpenAPI 3.1.0` `0-drift`, `100%` Zero-Trust API coverage, `OWASP ASVS L2` + `STRIDE`. |
| **4.2** *(∥ 4.3)* | `ux-ui-reflection` | Cổng độc lập **`:3017`**, chụp ảnh Light/Dark/Solar tại `docs/qa/images/wave3-g3/**`, xuất `docs/qa/UX-REFLECTION-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}` | Chỉ đọc/chụp, **KHÔNG** ghi vào bảng nghiệp vụ đang test của `4.3`. |
| **4.3** *(∥ 4.2)* | `qa-engineer` | Cổng độc lập **`:3018`**, `tests/e2e/wave3-gate-g3-ga.spec.ts`, xuất `docs/qa/QA-REPORT-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}` | Gắn tiền tố `[TEST]` cho mọi dữ liệu thử nghiệm và dọn sạch `COUNT([TEST]) = 0` trước khi kết thúc. |

---

## 6. Danh Mục Kiểm Tra Bảo Mật `OWASP ASVS Level 2` & `STRIDE` Cho Wave 3

| Nhóm Mối Đe Dọa (`STRIDE` / `ASVS L2`) | Biện Pháp Kiểm Soát Thiết Kế Cứng Trong Wave 3 | Tiêu Chí Xác Minh Ở Bước `4.1` & `4.3` |
|---|---|---|
| **Information Disclosure (`BR-11` Sovereign AI)** | `Sovereign Egress Guard` chặn cứng mọi URL ngoài Private CIDR/LAN khi `AI_SOVEREIGN_MODE="LOCAL_ONLY"`. | Unit test + E2E chứng minh **`0-byte`** kết nối ra Internet khi gọi AI ở `LOCAL_ONLY`. |
| **Elevation of Privilege (`EC-05` RAG & `US-012` FieldPolicy)** | `FieldPolicyGuard.buildAiWhereClause(user)` tiền lọc SQL trước khi xếp hạng RAG; `sanitizePortfolioItem` xóa `costRate`/`budgetHours` & che số `0904***889`. | Thử truy vấn RAG chéo dự án & kiểm tra JSON `MEMBER`/`VIEWER` → **`0%` rò rỉ**. |
| **Tampering & Repudiation (`ASVS V7` AuditLog)** | `SecurityAuditLog` chuỗi băm `SHA-256 Hash Chain` + Trigger PG17 `kz_prevent_audit_log_mutation()` chặn cứng `UPDATE`/`DELETE`/`TRUNCATE`. | Chạy trực tiếp `DELETE FROM "SecurityAuditLog"` trên PG17 → bắt lỗi **`SQLSTATE 42501`**. |
| **Spoofing (`ASVS V2` 2FA & SSO)** | `TOTP` RFC 6238 lưu secret mã hóa AES-256-GCM; backup codes băm SHA-256; SSO kiểm tra `state`/`nonce` chống CSRF. | Unit test xác thực mã TOTP đúng/sai/hết hạn + mã dự phòng dùng 1 lần. |
| **Denial of Service (`EC-08` AI & `PLAN-10` Loop)** | `CircuitBreaker 8s` fallback tức thì sang `LocalHeuristicAdapter`; `AutomationEngine` chặn cứng `hopCount > 3` (`LOOP_ABORTED`). | Test giả lập timeout `> 8s` & chuỗi luật `A → B → A` → hệ thống vẫn ổn định `HTTP 200`. |
| **Lost/Stolen Mobile Device (`EC-11` Remote Wipe)** | `User.isActive = false` hoặc `DeviceRemoteWipeToken` trả **`HTTP 403 ACCOUNT_DEACTIVATED`** kích hoạt `RemoteWipeService` xóa sạch SQLite & ảnh đệm. | Headless XUnit test trên `Mobile.HeadlessTests` xác nhận xóa `100%` dữ liệu cục bộ. |
