# HƯỚNG DẪN HẠ TẦNG, MIGRATION POSTGRESQL 17 WAVE 3, CỔNG CI `GATE G3 — WORK OS 3.0 GA`, KỊCH BẢN `DOWN.SQL 1:1` & BIÊN BẢN DIỄN TẬP `RESTORE DRILL`

| Thuộc tính | Giá trị |
|---|---|
| **Mã tài liệu** | `INFRA-wave3-gate-g3-ga-2026-12-07` |
| **Phiên bản** | `1.0` — Hồ sơ Hạ tầng Thương mại **`KZTEK Work OS 3.0 GA`**, Cổng CI `GATE G3` (`229` tests), `down.sql 1:1` & Biên bản `Restore Drill` *(Bước `4.5/12`)* |
| **Phiên bản phần mềm** | `3.0.0-ga` (`Next.js 16.3.1 Standalone` • `PostgreSQL 17.11 ICU vi-VN` • `Ollama LAN 0-Egress` • `Redis 7-alpine Optional` • `.NET 8.0 Avalonia` • `Electron NSIS/MSI`) |
| **Ngày lập hồ sơ** | `2026-12-08` |
| **Người thực hiện** | **DevOps Engineer (L5 — Junior IC)** — Báo cáo trực tiếp: **DevOps Lead (L3 — Lead)** |
| **Kế hoạch điều phối** | `docs/plans/PLAN-wave3-ai-automation-enterprise-ga3-2026-12-07/PLAN-MASTER.md` *(Bước `4.5/12` — `WF-FEATURE`)* |
| **Hồ sơ đầu vào liên kết** | 1. `docs/qa/QA-SIGNOFF-wave3-gate-g3-ga-2026-12-07.md` *(Bước `4.4` — `GO / APPROVED`, `229/229` PASS, Mục 5 `QA-OBS-G3-01`)* • 2. `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` *(Bước `1.1`)* • 3. `docs/tech/REVIEW-wave3-g3-asvs-l2-stride-2026-12-07.md` *(Bước `4.1` — `OWASP ASVS L2`, `STRIDE 7/7`, `144/144` Zero-Trust routes)* • 4. `prisma/migrations/20261207_wave3_ai_automation_enterprise_ga3/{migration,down}.sql` |

---

## 1. Tóm Tắt Điều Hành & Ma Trận Khép Kín Yêu Cầu Bàn Giao `GATE G3 — Work OS 3.0 GA`

Tại **Bước `4.5/12` (`PLAN-wave3-ai-automation-enterprise-ga3-2026-12-07`)**, toàn bộ cổng kiểm định tự động `.github/workflows/ci-gate-g0.yml`, cấu hình bảo mật Fail-Closed `.env.example`, quy trình Migration/Rollback PostgreSQL 17 Wave 3 (`48` bảng + Trigger bất biến `SecurityAuditLog`), diễn tập sao lưu và kiểm chứng mục lục khôi phục thảm họa **`Restore Drill`**, cùng sổ cái **`17/17` tài liệu SDLC (`docs/SDLC-INDEX.md` v2.0)** và **`code-graph/CODE-GRAPH.md` (`v3.3`)** đã được hoàn thiện đồng bộ để bàn giao phát hành thương mại **`KZTEK Work OS 3.0 GA`**:

| Hạng Mục Bàn Giao (`QA-SIGNOFF §5`) | Yêu Cầu Kỹ Thuật Bắt Buộc | Giải Pháp Hạ Tầng & CI Đã Triển Khai | Kết Quả Xác Minh |
|---|---|---|---|
| **Cổng CI 3 Tầng `GATE G3 GA` (`229` tests)** | Chạy đủ `183` Vitest + `25` Playwright E2E (`G0..G3`) + `21` Avalonia Headless; áp đủ 3 migration PG17 (`48` bảng + 2 Trigger `SecurityAuditLog`); khóa `OpenAPI 3.1.0` (`88` schemas / `45` paths `0-drift`), `God-Component Guard < 300` dòng và `0` `!important`. | Nâng cấp `.github/workflows/ci-gate-g0.yml`: kiểm toán `3` PG17 extensions + `48` bảng + `21` chỉ mục chuyên dụng + `2` Trigger `tgenabled = 'O'`; khóa `101` tệp UI Wave 1–3 `< 300` dòng (`max 297`); khóa tuyệt đối `0` `!important` trên `globals.css`. | **`✅ PASS`** *(`yaml.safe_load` Exit `0`; `0/101` file ≥ `300` dòng; `0` `!important`)* |
| **Biến Môi Trường Fail-Closed Wave 3 (`QA-OBS-G3-01`)** | Khai báo đủ biến bảo mật Production cho `Sovereign AI Local Only` (`BR-11`), `OIDC/SAML/LDAP SSO` (`TL-FIX-G3-02`), `TOTP 2FA` (`AES-256-GCM`), `Calendar Sync` và `Git Webhook`. | Cập nhật `.env.example` với `AI_PROVIDER_MODE="LOCAL_ONLY"`, `AI_SOVEREIGN_MODE="LOCAL_ONLY"`, `AI_ALLOW_CLOUD_EGRESS="false"`, `AI_CIRCUIT_BREAKER_MS="8000"`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_EMBED_MODEL`, `WHISPER_LOCAL_URL`, `SSO_STATE_SECRET`, `SSO_DEFAULT_PROVIDER`, `TOTP_ISSUER`, `CALENDAR_SYNC_ENABLED`, củng cố `ENCRYPTION_KEY 64 hex` & `GIT_WEBHOOK_SECRET`. | **`✅ PASS`** *(Khớp 100% mã nguồn Wave 3 & `QA-OBS-G3-01`)* |
| **Migration PG17 Wave 3, `down.sql 1:1` & `Restore Drill`** | Đối xứng `1:1` giữa `migration.sql` và `down.sql` bảo toàn `37` bảng Wave 0–2; thực thi `pg_dump -Fc` & `pg_restore --list` thực tế trên `WorkingManager` không gián đoạn dữ liệu. | Đối chiếu `1:1` `228` dòng `migration.sql` (`11` bảng, `5` cột, `10` chỉ mục, `2` Trigger `42501`) với `35` dòng `down.sql`; diễn tập `pg_dump -Fc` (`497.4 ms`, `158.389 bytes`) + `pg_restore --list` (`71.1 ms`, `357` TOC entries, đủ `48/48` bảng & `2/2` Trigger `SecurityAuditLog`). | **`✅ PASS`** *(RPO/RTO xác minh thực tế — sẵn sàng Bước `4.6`)* |
| **Đồng Bộ `17/17` Tài Liệu SDLC (`v2.0`) & `CODE-GRAPH` (`v3.3`)** | Phủ trọn `17/17` đầu mục `01_VS → 17_Admin_Guide` (`Rule R13 & R15`) và cập nhật `CODE-GRAPH.md` (`144/144` Zero-Trust routes, `48` bảng PG17, `A1..A5` GA 3.0), xuất đủ `.docx` + `.pdf`. | Nâng cấp `docs/SDLC-INDEX.md` lên **`v2.0`** (đủ `17/17` đầu mục `Wave 0..3`), `code-graph/CODE-GRAPH.md` lên **`v3.3`**, xuất đủ bộ `.md` + `.docx` + `.pdf` (`Rule R1`, `Rule R3`, `GOTCHAS G024`). | **`✅ PASS`** *(Đủ 3 bộ `.md` + `.docx` + `.pdf`)* |

---

## 2. Đặc Tả Migration PostgreSQL 17 Hợp Nhất Wave 3 (`Safe Additive UP DDL`)

Kịch bản nâng cấp lược đồ Wave 3 tại `prisma/migrations/20261207_wave3_ai_automation_enterprise_ga3/migration.sql` (`228` dòng SQL) tuân thủ nguyên tắc **100% bổ sung (Additive) & lũy đẳng (Idempotent)**, nâng tổng số bảng trên CSDL `WorkingManager` từ `37` bảng (`Wave 0–2`) lên **`48` bảng** mà không gây khóa bảng hay ảnh hưởng dữ liệu lịch sử.

### 2.1. Danh Mục 11 Bảng Mới Của Wave 3 (`PLAN-09` + `PLAN-10` + `PLAN-11`)

| TT | Tên Bảng PostgreSQL 17 | Gói / Nghiệp Vụ | Ràng Buộc, Chỉ Mục & Cơ Chế Bảo Mật Chính |
|---|---|---|---|
| **1** | `AiDocumentChunk` | `PLAN-09` (`EC-05`, `BR-16`) | `UNIQUE(sourceType, sourceId, chunkIndex)`; chỉ mục `idx_ai_chunk_rbac_scope` (`visibilityScope, projectId, isInternalOnly`) + `idx_ai_chunk_search_gin` (`TSVECTOR GIN`) + tự bật `vector(1024)` `HNSW` khi máy chủ có `pgvector`. |
| **2** | `AutomationRule` | `PLAN-10` (`When-If-Then`) | Lưu luật tự động hóa No-Code (`triggerType`, `conditionsJson`, `actionsJson`, `maxHops = 3`); chỉ mục `idx_automation_rule_active`. |
| **3** | `AutomationExecutionLog` | `PLAN-10` (`hopCount ≤ 3`) | Ghi vết từng lượt thực thi (`SUCCESS`, `SKIPPED`, `LOOP_ABORTED`, `FAILED`); chỉ mục `idx_automation_exec_rule_time`. |
| **4** | `CompanyOkr` | `PLAN-11` (`OKRs`) | Mục tiêu cấp công ty theo `year`/`quarter` (`Q1..Q4`), tiến độ tự cuộn từ Key Results; chỉ mục `idx_company_okr_period`. |
| **5** | `OkrKeyResult` | `PLAN-11` (`OKRs`) | Kết quả then chốt gắn `CompanyOkr` (`ON DELETE CASCADE`); chỉ mục `idx_okr_kr_okr`. |
| **6** | `OkrProjectLink` | `PLAN-11` (`OKRs`) | `UNIQUE(keyResultId, projectId)` liên kết đa dự án vào mục tiêu chiến lược; chỉ mục `idx_okr_link_project`. |
| **7** | `UserTwoFactor` | `PLAN-11` (`ASVS L2`) | `UNIQUE(userId)`, lưu khóa TOTP mã hóa `AES-256-GCM` (`secretEncrypted`) và mã dự phòng đã băm (`backupCodesHashJson`). |
| **8** | `SsoProviderConfig` | `PLAN-11` (`ASVS L2`) | `UNIQUE(slug)`, cấu hình `OIDC`, `SAML`, `LDAP` với `clientSecretEncrypted` (`AES-256-GCM`). |
| **9** | `SecurityAuditLog` | `PLAN-11` (`Immutable`) | `BIGSERIAL sequenceNo`, `SHA-256 Hash Chain` (`prevHash`, `entryHash UNIQUE`), khóa cứng bằng **2 Trigger PG17** chặn `UPDATE/DELETE/TRUNCATE` trả mã `42501`; 2 chỉ mục `idx_security_audit_action_time` & `idx_security_audit_actor_time`. |
| **10** | `CalendarSyncConnection` | `PLAN-11` (`2-Way Sync`) | `UNIQUE(userId, provider)` (`GOOGLE`, `OUTLOOK`, `ICAL`), lưu OAuth token mã hóa và `icalFeedTokenHash UNIQUE`. |
| **11** | `DeviceRemoteWipeToken` | `PLAN-11` (`EC-11`) | Lệnh xóa trắng từ xa thiết bị `ANDROID`/`IOS`/`WINDOWS` (`PENDING`, `EXECUTED`, `EXPIRED`); chỉ mục `idx_remote_wipe_user_status`. |

### 2.2. Năm Cột Mở Rộng Nullable & Hai Trigger Bất Biến `SecurityAuditLog`

- **5 cột mở rộng 100% tương thích ngược:** `Project.budgetHours`, `Project.costRate`, `Project.targetEndDate`, `Project.healthOverride` (`4` cột `NULLABLE` trên `Project`) và `User.hourlyCostRate` (`1` cột `NULLABLE` trên `User`), được bảo vệ che giấu mặc định qua `FieldPolicyGuard` (`US-012`).
- **Hàm & 2 Trigger bất biến tầng CSDL (`SecurityAuditLog`):**
  - Hàm `kz_prevent_audit_log_mutation()` ném ngoại lệ `ERRCODE = '42501'` (`insufficient_privilege`) cho mọi thao tác sửa/xóa.
  - Trigger `trg_security_audit_no_update_delete` (`BEFORE UPDATE OR DELETE ON "SecurityAuditLog" FOR EACH ROW`, trạng thái `tgenabled = 'O'`).
  - Trigger `trg_security_audit_no_truncate` (`BEFORE TRUNCATE ON "SecurityAuditLog" FOR EACH STATEMENT`, trạng thái `tgenabled = 'O'`).

---

## 3. Chiến Lược Rollback 2 Tầng & Kịch Bản `Safe Transactional DOWN Migration` Đối Xứng `1:1`

### 3.1. Quy Trình Rollback 2 Tầng (`Rule R6 — Mitigate First`)

1. **Tầng 1 — Quay Lui Ứng Dụng Không Chạm CSDL (`Zero-DB-Touch App Rollback`, RTO `< 90 giây`):**
   - Toàn bộ `5` cột mở rộng trên `Project` và `User` đều `NULLABLE` và `11` bảng Wave 3 độc lập hoàn toàn. Bản phát hành `0.4.0-wave2-gate-g2` chạy bình thường trên lược đồ `48` bảng.
   - Khi cần hạ phiên bản khẩn cấp, chỉ cần đổi `IMAGE_TAG="0.4.0-wave2-gate-g2"` (hoặc `stable`) trong `.env` và chạy `docker compose up -d --no-deps app` (không mất dữ liệu Wave 3 đã phát sinh).
2. **Tầng 2 — `Safe Transactional DOWN Migration` (`down.sql` Đối Xứng `1:1`):**
   - Thực thi nguyên tử trong `BEGIN; ... COMMIT;`, gỡ đúng thứ tự ngược phụ thuộc (Trigger → Function → `11` bảng Wave 3 → `5` cột mở rộng), bảo toàn **100% `37` bảng và dữ liệu Wave 0–2**.

### 3.2. Kịch Bản SQL Rollback Đối Xứng `1:1` (`prisma/migrations/20261207_wave3_ai_automation_enterprise_ga3/down.sql`)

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

## 4. Biên Bản Diễn Tập Sao Lưu & Khôi Phục Thảm Họa (`Disaster Recovery Restore Drill`)

### 4.1. Kết Quả Thực Đo Trực Tiếp Trên `PostgreSQL 17.11 (WorkingManager)`

Vào lúc **`2026-12-08 01:01 (GMT+7)`**, DevOps Engineer đã thực thi diễn tập sao lưu nén chuẩn công nghiệp (`pg_dump -Fc --no-owner --no-acl`) và kiểm chứng toàn vẹn mục lục khôi phục (`pg_restore --list`) trực tiếp trên CSDL thật `WorkingManager` (chế độ chỉ đọc, `0` gián đoạn dữ liệu, tệp dump tạm được xóa sạch ngay sau khi xác minh):

| Chỉ Số Diễn Tập (`Restore Drill`) | Lệnh Thực Thi & Tham Số | Kết Quả Thực Đo | Ngưỡng Đạt Chuẩn |
|---|---|---:|---|
| **1. Sao lưu nén toàn bộ CSDL** | `pg_dump <DATABASE_URL> -Fc --no-owner --no-acl -f <dump>` | **Exit `0` • `497.4 ms` • `158.389 bytes`** (`154.7 KB`) | Exit `0`, `< 5.000 ms` |
| **2. Kiểm chứng mục lục khôi phục** | `pg_restore --list <dump>` | **Exit `0` • `71.1 ms` • `357` TOC entries** | Exit `0`, không hỏng CRC |
| **3. Đối soát tổng số bảng trong bản sao lưu** | Lọc mục `TABLE public` từ TOC `pg_restore --list` | **`48 / 48` bảng** (đủ **`11 / 11` bảng Wave 3**) | Đủ `48` bảng |
| **4. Đối soát chỉ mục & hàm PG17** | Lọc mục `INDEX public` & `FUNCTION public` từ TOC | **`107` chỉ mục • `2` hàm** (`kz_immutable_unaccent`, `kz_prevent_audit_log_mutation`) | Đủ `≥ 2` hàm & toàn bộ chỉ mục |
| **5. Đối soát Trigger bất biến `SecurityAuditLog`** | Lọc mục `TRIGGER public SecurityAuditLog` từ TOC | **`2 / 2` Trigger** (`trg_security_audit_no_truncate`, `trg_security_audit_no_update_delete`) | Đủ `2/2` Trigger |

### 4.2. Kịch Bản Vận Hành Sao Lưu Định Kỳ & Khôi Phục Production (`Backup & Restore Runbook`)

```bash
# 1. Sao lưu định kỳ hằng ngày (khuyến nghị cron 02:00 hàng ngày, lưu tối thiểu 30 bản + đồng bộ ngoài máy chủ)
BACKUP_DIR="/opt/kztek-backups"
mkdir -p "${BACKUP_DIR}"
BACKUP_FILE="${BACKUP_DIR}/WorkingManager_ga3_$(date +%Y%m%d_%H%M%S).dump"
docker exec kztek-work-management-db sh -c \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner --no-acl' > "${BACKUP_FILE}"
pg_restore --list "${BACKUP_FILE}" | grep -c ' TABLE public '  # Kỳ vọng: 48

# 2. Quy trình khôi phục thảm họa (DR Restore — RTO mục tiêu < 15 phút)
docker compose stop app
docker exec -i kztek-work-management-db sh -c \
  'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner --no-acl' < "${BACKUP_FILE}"
docker compose start app
curl -fsS http://127.0.0.1:3000/api/health
```

---

## 5. Cấu Hình Bảo Mật Fail-Closed Wave 3 (`.env.example`) & Kiến Trúc `Dual-Mode + Ollama LAN`

### 5.1. Danh Mục Biến Môi Trường Bảo Mật Fail-Closed Wave 3 (`QA-OBS-G3-01`)

| Biến Môi Trường | Giá Trị Mặc Định | Vai Trò & Hành Vi Bảo Mật Runtime |
|---|---|---|
| **`AI_PROVIDER_MODE`** & **`AI_SOVEREIGN_MODE`** | `"LOCAL_ONLY"` | Neo cứng chế độ `Sovereign AI Local Only` (`BR-11`), đảm bảo **`0-byte`** dữ liệu gửi ra Internet công cộng. |
| **`AI_ALLOW_CLOUD_EGRESS`** | `"false"` | Chốt chặn cứng `Sovereign Egress Guard`; chỉ khi chủ động đặt `"true"` mới cho phép gọi `OPENAI_BASE_URL`. |
| **`OLLAMA_BASE_URL`** | `"http://127.0.0.1:11434"` | Địa chỉ máy chủ Ollama/vLLM nội bộ LAN; `assertSovereignEndpointAllowed` chặn tuyệt đối Cloud Metadata SSRF (`169.254.169.254`, `metadata.google.internal` — `TL-FIX-G3-01`). |
| **`OLLAMA_MODEL`** / **`OLLAMA_EMBED_MODEL`** | `"qwen2.5:7b-instruct"` / `"bge-m3"` | Mô hình suy luận LLM và nhúng vector Hybrid RAG tiếng Việt chạy cục bộ trên LAN. |
| **`AI_CIRCUIT_BREAKER_MS`** | `"8000"` | Ngưỡng ngắt mạch `8.000 ms` (`EC-08`), tự chuyển dự phòng `LocalHeuristicAdapter` khi máy chủ AI bận. |
| **`WHISPER_LOCAL_URL`** | `""` *(Tùy chọn LAN)* | Endpoint `Faster-Whisper` nội bộ phục vụ `Voice-to-Task` (`10s`) cho Web & Mobile `A4`. |
| **`SSO_STATE_SECRET`** | `""` *(Bắt buộc Production ≥ 32 ký tự)* | Khóa ký Anti-CSRF `state` cho `OIDC`, `SAML`, `LDAP` (`TL-FIX-G3-02`, kết hợp Rate Limit chống brute-force). |
| **`SSO_DEFAULT_PROVIDER`** | `""` | Slug nhà cung cấp SSO mặc định hiển thị tại `/login` (để trống nếu dùng đăng nhập nội bộ). |
| **`TOTP_ISSUER`** | `"KZTEK Work OS 3.0"` | Nhãn hiển thị trên Google Authenticator / Microsoft Authenticator khi kích hoạt 2FA. |
| **`CALENDAR_SYNC_ENABLED`** | `"true"` | Bật/tắt đồng bộ lịch 2 chiều `Google Calendar / Microsoft Outlook / iCal`. |
| **`ENCRYPTION_KEY`** & **`GIT_WEBHOOK_SECRET`** | `""` *(Bắt buộc Production)* | `ENCRYPTION_KEY` bắt buộc `64` ký tự hex (`AES-256-GCM` cho SMTP, Zalo, Web Push, 2FA TOTP, SSO); `GIT_WEBHOOK_SECRET` Fail-Closed `HTTP 403` + Replay `409`. |

### 5.2. Tương Thích Hạ Tầng Kép `Dual-Mode + Ollama LAN`

- **Chế độ A — `On-Premise Air-Gapped / LAN` (`docker compose up -d`, `0` Redis):** Máy chủ `app` + `db` (`PostgreSQL 17`) giao tiếp mạng nội bộ tới máy chủ GPU chạy `Ollama` (`OLLAMA_BASE_URL` dải RFC1918 `10.x`/`172.16.x`/`192.168.x` hoặc `127.0.0.1`), `AI_ALLOW_CLOUD_EGRESS="false"`, `0-byte` rò rỉ Internet; tệp lưu tại volume `uploads-data`.
- **Chế độ B — `Cloud HA Cluster` (`docker compose --profile cloud-ha up -d`):** Bật `redis:7-alpine` (`read_only`, `no-new-privileges`) cho `RedisPubSubBus` + `TransactionalOutbox`, kết hợp `S3/MinIO` (`STORAGE_DRIVER="s3"`) và bộ cài `Electron NSIS/MSI` hoặc `WinForms KztekWorkApp.exe` (`KztekComponent` R9) trỏ tới Reverse Proxy HTTPS.

---

## 6. Kiến Trúc Cổng Kiểm Định Tự Động 3 Tầng CI `GATE G3 — Work OS 3.0 GA` (`.github/workflows/ci-gate-g0.yml` — `229` Tests)

Đường ống CI tại `.github/workflows/ci-gate-g0.yml` (xác thực cú pháp bằng Python `yaml.safe_load` — **`Exit 0`**) khóa cứng chất lượng toàn hệ sinh thái `Wave 0..3` qua 3 tầng chạy song song:

| Tầng CI (Job ID) | Bộ Kiểm Định Tự Động Thực Thi | Số Test | Tiêu Chuẩn Chặn PR (`Fail-Fast`) |
|---|---|---:|---|
| **Tầng 1:** `web-security-and-typecheck` | `docker compose config` (`3` profiles) • `npm run openapi:generate` + `git diff` (`OpenAPI 3.1.0`, **`88` schemas / `45` paths `0-drift`**) • **Wave 1–3 God-Component Guard** (**`101` tệp UI `< 300` dòng/file**, `max 297`) • **Strict CSS Hygiene Guard** (**`0` `!important`** trên `globals.css`) • `next typegen` + `tsc --noEmit` • `npx vitest run` • `npm run build` | **`183`** | Lệch OpenAPI, bất kỳ tệp UI ≥ `300` dòng, bất kỳ `!important` nào, lỗi Zero-Trust `144/144` routes, `tsc > 0` hoặc lỗi build đều chặn merge. |
| **Tầng 2:** `playwright-e2e-gate-g0` | `postgres:17-alpine` (`ICU vi-VN`) • `prisma db push` + áp đủ 3 migration (`PLAN-02`, `Wave 2`, `Wave 3`) • Kiểm toán catalog PG17 (`3` extensions, **`48` bảng**, `11` bảng Wave 3, **`21` chỉ mục chuyên dụng**, **`2` Trigger bất biến `SecurityAuditLog` `tgenabled = 'O'`**) • Chạy đủ `5` kịch bản Playwright (`wave0-gate-g0`, `plan02-backbone`, `wave1-gate-g1`, `wave2-gate-g2`, `wave3-gate-g3-ga`) • Kiểm tra live `/api/health` | **`25`** | Thiếu bất kỳ bảng/chỉ mục/Trigger PG17 nào hoặc rớt bất kỳ kịch bản E2E `G0..G3` nào đều thất bại ngay và xuất `playwright-gate-g0-to-g3-ga-traces`. |
| **Tầng 3:** `avalonia-mobile-headless` | Thư viện SkiaSharp/X11 • `.NET 8 SDK` • `dotnet restore` • `dotnet build -c Release --no-restore` (`0` errors) • `dotnet test -c Release --no-build` (`B3 4h`, `Field Solar 16.2:1`, `AI Voice Sheet`, `Remote Wipe EC-11`, `MobilePortfolioView`, `QrServerOnboardingView`) | **`21`** | Lỗi biên dịch C# hoặc rớt bất kỳ kịch bản Headless nào trên `mobile/KztekWorkManagement.sln` đều chặn merge. |
| **TỔNG CỔNG `GATE G3 GA`** | **3 tầng kiểm định tự động khép kín trên 5 bề mặt `A1..A5`** | **`229`** | **Khớp 100% số lượng kiểm chứng của `QA-SIGNOFF-wave3-gate-g3-ga-2026-12-07.md`** |

---

## 7. Checklist Xác Minh & Bàn Giao Sang Bước `4.6` (`DevOps Lead`)

- [x] `.github/workflows/ci-gate-g0.yml` nâng cấp trọn bộ Cổng **`GATE G3 — Work OS 3.0 GA`** (`229` tests: `183` Vitest + `25` Playwright + `21` Avalonia; PG17 `48` bảng + `21` chỉ mục + `2` Trigger `SecurityAuditLog`; `OpenAPI 3.1.0` `88` schemas / `45` paths `0-drift`; `101` files `< 300` dòng; `0` `!important`), xác thực `yaml.safe_load` (`Exit 0`).
- [x] `.env.example` bổ sung đầy đủ biến Production Fail-Closed Wave 3 (`AI_PROVIDER_MODE=LOCAL_ONLY`, `AI_SOVEREIGN_MODE`, `AI_ALLOW_CLOUD_EGRESS=false`, `AI_CIRCUIT_BREAKER_MS=8000`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_EMBED_MODEL`, `WHISPER_LOCAL_URL`, `SSO_STATE_SECRET`, `SSO_DEFAULT_PROVIDER`, `TOTP_ISSUER`, `CALENDAR_SYNC_ENABLED`, `ENCRYPTION_KEY 64 hex`, `GIT_WEBHOOK_SECRET`).
- [x] Diễn tập **`Restore Drill`** thành công trực tiếp trên `PostgreSQL 17.11 (WorkingManager)` (`pg_dump -Fc` `497.4 ms` / `158.389 bytes`; `pg_restore --list` `71.1 ms` / `357` TOC entries / `48/48` bảng / `2/2` Trigger `SecurityAuditLog`) và xác minh đối xứng `1:1` `migration.sql ↔ down.sql` Wave 3.
- [x] Đồng bộ `docs/SDLC-INDEX.{md,docx,pdf}` lên **`v2.0`** (phủ đủ **`17/17`** đầu mục `01_VS → 17_Admin_Guide` chuẩn `Rule R13 & R15`) & `code-graph/CODE-GRAPH.{md,docx,pdf}` lên **`v3.3`** (`144/144` Zero-Trust routes, `48` bảng PG17, `A1..A5` GA 3.0).
- [ ] **Chờ Bước `4.6` (`devops-lead`):** Thẩm định độc lập Two-Eyes đối xứng `migration.sql ↔ down.sql` Wave 3, CI `GATE G3 GA`, `Restore Drill` & `17/17` tài liệu SDLC; ban hành `docs/deploy/DEPLOY-work-os-3.0-ga-2026-12-07.{md,docx,pdf}` và chính thức đóng **`PLAN-MASTER.md` (`status: done`) — Phát hành thương mại `KZTEK Work OS 3.0 GA`**.
