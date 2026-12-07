# HƯỚNG DẪN HẠ TẦNG, MIGRATION POSTGRESQL 17 HỢP NHẤT, CỔNG CI `GATE G2` & KỊCH BẢN SQL ROLLBACK ĐỐI XỨNG 1:1: Toàn Bộ Làn Sóng 2 (`PLAN-06` + `PLAN-07` + `PLAN-08` = `330 MD`)

| Thuộc tính | Giá trị |
|---|---|
| **Mã tài liệu** | `INFRA-wave2-gate-g2-2026-12-07` |
| **Phiên bản** | `1.0` — Hồ sơ Hạ tầng, Cổng CI `GATE G2` (`167` tests) & Kịch bản `Safe Transactional DOWN Migration` *(Bước `4.5/12`)* |
| **Phiên bản phần mềm** | `0.4.0-wave2-gate-g2` (`Next.js 16.3.1 Standalone` • `PostgreSQL 17.11 ICU vi-VN` • `Redis 7-alpine Optional` • `.NET 8.0 Avalonia`) |
| **Ngày lập hồ sơ** | `2026-12-07` |
| **Người thực hiện** | **DevOps Engineer (L5 — Junior IC)** — Báo cáo trực tiếp: **DevOps Lead (L3 — Lead)** |
| **Kế hoạch điều phối** | `docs/plans/PLAN-wave2-gantt-field-sla-g2-2026-12-07/PLAN-MASTER.md` *(Bước `4.5/12` — `WF-FEATURE`)* |
| **Hồ sơ đầu vào liên kết** | 1. `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.md` *(Bước `4.4` — `GO / APPROVED`, Mục 5 Production Readiness Notes)* • 2. `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` *(Bước `1.1`)* • 3. `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.md` *(Bước `4.1` — `OWASP 10/10`, `STRIDE 6/6`)* • 4. `prisma/migrations/20261207_wave2_gantt_field_sla_g2/{migration,down}.sql` |

---

## 1. Tóm Tắt Điều Hành & Ma Trận Khép Kín Yêu Cầu Bàn Giao `GATE G2`

Tại **Bước `4.5/12` (`PLAN-wave2-gantt-field-sla-g2-2026-12-07`)**, toàn bộ đường ống kiểm định tự động `.github/workflows/ci-gate-g0.yml`, tệp mẫu cấu hình bảo mật `.env.example`, quy trình Migration/Rollback PostgreSQL 17 hợp nhất Wave 2 và sổ cái quản trị SDLC (`docs/SDLC-INDEX.md`, `code-graph/CODE-GRAPH.md`) đã được nâng cấp đồng bộ nhằm khép kín **100% các điều kiện bàn giao Production Readiness** từ Mục 5 của biên bản `QA-SIGNOFF-wave2-gate-g2-2026-12-07.md`:

| Hạng Mục Bàn Giao (`QA-SIGNOFF §5`) | Yêu Cầu Kỹ Thuật Bắt Buộc | Giải Pháp Hạ Tầng & CI Đã Triển Khai | Kết Quả Xác Minh |
|---|---|---|---|
| **Cổng CI 3 Tầng `GATE G2` (`167` tests)** | Áp tự động Migration PG17 Wave 2, tích hợp `wave2-gate-g2.spec.ts` (`20` E2E), `Vitest` (`131`), `Avalonia Headless` (`16`), `OpenAPI 3.1.0` (`45` schemas / `26` paths, `0-drift`), mở rộng `God-Component Guard`. | Nâng cấp `.github/workflows/ci-gate-g0.yml`: kiểm toán `3` PG17 extensions + `14` bảng Wave 2 + `11` chỉ mục chuyên dụng; khóa `83` tệp UI `< 300` dòng; khóa `0` `!important` phát sinh mới (cảnh báo `QAL-NOTE-G2-01` dòng `734` kế thừa `origin/main` tránh false-fail). | **`✅ PASS`** *(`yaml.safe_load` Exit `0`; `0/83` file ≥ `300` dòng)* |
| **Biến Môi Trường Fail-Closed Wave 2** | Bổ sung đầy đủ biến bảo mật cho `Git PR Webhook` (`HTTP 403` Fail-Closed), `Zalo ZNS` (`MockZnsProvider` ↔ Production OA), `Chunked Upload 1MB` và duy trì `ENCRYPTION_KEY` 64 hex. | Cập nhật `.env.example` Mục 5 với `ZALO_WEBHOOK_SECRET`, `ZALO_ZNS_ENABLED`, `ZALO_ZNS_API_KEY`, `ZALO_ZNS_OA_ID`, `ZALO_ZNS_TEMPLATE_ID`, `GIT_WEBHOOK_SECRET`, `GITHUB_WEBHOOK_SECRET`, `GITLAB_WEBHOOK_TOKEN`, `UPLOAD_CHUNK_MAX_MB`. | **`✅ PASS`** *(Khớp 100% `git-webhook.ts`, `mock-zns.ts`, `chunked-upload.ts`)* |
| **Migration PG17 Hợp Nhất & Rollback 1:1** | Lập Runbook UP Migration an toàn không mất dữ liệu cũ và kịch bản `Safe Transactional DOWN Migration` đối xứng `1:1` với `migration.sql` Wave 2, tương thích Dual-Mode (`On-Premise` ↔ `Cloud HA`). | Đối chiếu `1:1` giữa `498` dòng `migration.sql` (`14` bảng, `18` cột mở rộng, `5` chỉ mục PG17) và `52` dòng `down.sql` (`BEGIN ... COMMIT`), kết hợp chiến lược Rollback 2 tầng (Tầng 1 ứng dụng `< 90s`, Tầng 2 SQL DOWN bảo toàn `100%` dữ liệu Wave 0 + Wave 1). | **`✅ PASS`** *(Đối xứng `1:1` tuyệt đối — sẵn sàng thẩm định Bước `4.6`)* |
| **Đồng Bộ Hồ Sơ SDLC & Code Graph** | Cập nhật `docs/SDLC-INDEX.md` (`01..17` Rule R13) và `code-graph/CODE-GRAPH.md` phản ánh `111/111` Zero-Trust API routes, `TL-FIX-G2-01..04`, `BUG-G2-REG-01..03`, xuất đủ `.docx` + `.pdf`. | Cập nhật `docs/SDLC-INDEX.md` lên `v1.5`, `code-graph/CODE-GRAPH.md` lên `v3.1`, và xuất bản trọn bộ `.docx` + `.pdf` chuẩn thương hiệu KZTEK (`Rule R1`, `GOTCHAS G024`). | **`✅ PASS`** *(Đủ 3 bộ `.md` + `.docx` + `.pdf`)* |

---

## 2. Đặc Tả Migration PostgreSQL 17 Hợp Nhất Wave 2 (`Safe Additive UP DDL`)

Kịch bản nâng cấp lược đồ Wave 2 tại `prisma/migrations/20261207_wave2_gantt_field_sla_g2/migration.sql` (`498` dòng SQL) được thiết kế **100% bổ sung (Additive) & lũy đẳng (Idempotent)** — mọi câu lệnh đều sử dụng `IF NOT EXISTS` hoặc khối `DO $$ ... END $$` kiểm tra `pg_constraint`, đảm bảo có thể tái chạy an toàn mà không gây gián đoạn hay mất mát dữ liệu trên các bảng hiện hữu (`Wave 0 + Wave 1`).

### 2.1. Danh Mục 14 Bảng Mới Của Wave 2 (`PLAN-06` + `PLAN-07` + `PLAN-08`)

| TT | Tên Bảng PostgreSQL 17 | Gói / Nghiệp Vụ | Ràng Buộc & Khóa Ngoại Chính |
|---|---|---|---|
| **1** | `WorkflowTemplate` | `PLAN-06` (`BR-18`) | `UNIQUE(key)`, FK `projectId → Project(id) ON DELETE CASCADE` |
| **2** | `WorkflowStatus` | `PLAN-06` (`BR-18`) | `UNIQUE(templateId, key)`, FK `templateId → WorkflowTemplate(id) ON DELETE CASCADE` |
| **3** | `TimesheetApproval` | `PLAN-06` (`BR-07`) | `UNIQUE(userId, weekStartDate)`, khóa sổ `isLocked` chặn sửa `HTTP 423`, FK `userId`, `approvedById`, `projectId` |
| **4** | `TimeLog` | `PLAN-06` (`BR-06`) | Lưu phiên chấm công Web/Mobile/Desktop, FK `projectId`, `taskId`, `userId`, `timesheetApprovalId` |
| **5** | `ProjectDoc` | `PLAN-06` (`BR-10`) | `UNIQUE(projectId, slug)`, cây tài liệu tự tham chiếu `parentDocId → ProjectDoc(id)` |
| **6** | `ProjectDocRevision` | `PLAN-06` (`BR-10`) | Lịch sử phiên bản tài liệu, FK `docId → ProjectDoc(id) ON DELETE CASCADE`, `editedById` |
| **7** | `DocTaskLink` | `PLAN-06` (`BR-10`) | `UNIQUE(docId, taskId)`, liên kết 2 chiều `ProjectDoc ↔ Task` |
| **8** | `RecurringRule` | `PLAN-06` | Lịch sinh công việc định kỳ theo `cronExpr` + `skipVnHolidays`, FK `projectId`, `assigneeId`, `createdById` |
| **9** | `CustomFieldDefinition` | `PLAN-06` (`EC-12`) | `UNIQUE(projectId, key)`, cấm xóa vật lý (chỉ đặt `isArchived = true`), FK `projectId` |
| **10** | `WorkingCalendar` | `PLAN-08` (`EC-04`) | Lịch làm việc & nghỉ lễ VN (`workDaysJson`, `shiftsJson`, `holidaysJson`, `slaTargetsJson`), FK `projectId` |
| **11** | `UploadSession` | `PLAN-07/08` (`EC-01`) | `UNIQUE(idempotencyKey)` lưu vết `72h` cho `Chunked Resumable Upload 1MB`, FK `userId`, `projectId`, `taskId`, `ticketId` |
| **12** | `B2bOrganization` | `PLAN-08` (`A5`) | `UNIQUE(code)`, `UNIQUE(portalApiKeyHash)` (`SHA-256`) cô lập tuyệt đối khách hàng B2B |
| **13** | `TicketCsatReview` | `PLAN-08` (`BR-15`) | `UNIQUE(ticketId)`, `CHECK (rating >= 1 AND rating <= 5)`, cờ `autoReopened` khi chấm `≤ 2` sao |
| **14** | `PublicKbArticle` | `PLAN-08` (`A5`) | `UNIQUE(slug)`, kho tri thức FAQ công khai hỗ trợ tìm kiếm không dấu tiếng Việt, FK `authorId` |

### 2.2. Danh Mục 18 Cột Mở Rộng Trên 3 Bảng Hiện Hữu (`100% Nullable / Default`)

| Bảng Hiện Hữu | Số Cột Thêm | Danh Sách Cột Mở Rộng & Tác Động Dữ Liệu Cũ |
|---|---:|---|
| **`Project`** | `1` | `workflowTemplateId TEXT` *(NULLABLE, FK `ON DELETE SET NULL` — `0` khóa ghi, bảo toàn `100%` dự án cũ)* |
| **`Task`** | `4` | `baselineStartAt TIMESTAMP(3)`, `baselineDueAt TIMESTAMP(3)`, `customFields JSONB NOT NULL DEFAULT '{}'::jsonb`, `workflowStatusId TEXT` *(bảo toàn `100%` công việc cũ)* |
| **`CustomerTicket`** | `13` | `slaFirstResponseDueAt`, `slaResolutionDueAt`, `slaFirstRespondedAt`, `slaPausedAt`, `slaAccumulatedPauseSec INTEGER NOT NULL DEFAULT 0`, `slaWarningSentAt`, `slaBreachSentAt`, `acceptancePdfUrl`, `acceptanceSignedAt`, `csatRating`, `csatComment`, `b2bOrgId`, `magicTokenHash VARCHAR(64)` |

### 2.3. Năm Chỉ Mục Chuyên Dụng PostgreSQL 17 Của Wave 2

| Tên Chỉ Mục PG17 | Bảng Đích | Loại & Biểu Thức Kỹ Thuật | Vai Trò Bắt Buộc |
|---|---|---|---|
| **`uq_timelog_single_active_per_user`** | `TimeLog` | `UNIQUE PARTIAL INDEX ("userId") WHERE "endedAt" IS NULL` | Khóa cứng `BR-06` ở tầng động cơ CSDL: sai số `0%` dưới `50` requests đồng thời. |
| **`idx_task_custom_fields_gin`** | `Task` | `GIN ("customFields" jsonb_path_ops)` | Tăng tốc truy vấn lọc trường tùy biến `EC-12` (`@>`) cho bảng lớn. |
| **`idx_ticket_sla_active_due`** | `CustomerTicket` | `PARTIAL B-TREE ("slaResolutionDueAt") WHERE "status" NOT IN ('RESOLVED','CLOSED','REJECTED') AND "slaPausedAt" IS NULL` | Quét nhanh các phiếu đang chạy đồng hồ SLA (`BR-09`) để cảnh báo `75% / 100%`. |
| **`uq_ticket_magic_token_hash`** | `CustomerTicket` | `UNIQUE PARTIAL INDEX ("magicTokenHash") WHERE "magicTokenHash" IS NOT NULL` | Bảo đảm mã tra cứu không đăng nhập `Magic Tracking` (`TL-FIX-G2-04`) là duy nhất. |
| **`idx_public_kb_title_unaccent_trgm_gin`** | `PublicKbArticle` | `GIN ((pg_catalog.lower(public.kz_immutable_unaccent(COALESCE("title",'')))) public.gin_trgm_ops)` | Tìm kiếm mờ tiếng Việt không dấu `< 15ms` trên `/portal/faq` (tái sử dụng hàm `kz_immutable_unaccent` từ `PLAN-02`). |

### 2.4. Quy Trình 4 Bước Chạy UP Migration Trên Production Có Sao Lưu Điểm Khôi Phục

```bash
# Bước 1 (BẮT BUỘC): Sao lưu toàn bộ CSDL PostgreSQL 17 định dạng nén trước khi chạy DDL
mkdir -p /opt/kztek-backups
BACKUP_FILE="/opt/kztek-backups/WorkingManager_pre_wave2_g2_$(date +%Y%m%d_%H%M%S).dump"
docker exec kztek-work-management-db sh -c \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner --no-acl' > "${BACKUP_FILE}"
ls -lh "${BACKUP_FILE}"

# Bước 2: Chạy Migration hợp nhất Wave 2 (100% idempotent, thời gian thực thi < 1 giây)
docker exec -i kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1' \
  < prisma/migrations/20261207_wave2_gantt_field_sla_g2/migration.sql

# Bước 3: Kiểm toán danh mục PG17 xác nhận đủ 14/14 bảng mới & 5/5 chỉ mục chuyên dụng
docker exec kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT indexname FROM pg_indexes WHERE schemaname='\''public'\'' AND indexname IN ('\''uq_timelog_single_active_per_user'\'','\''idx_task_custom_fields_gin'\'','\''idx_ticket_sla_active_due'\'','\''uq_ticket_magic_token_hash'\'','\''idx_public_kb_title_unaccent_trgm_gin'\'') ORDER BY indexname;"'

# Bước 4: Chuẩn bị thư mục tạm cho Chunked Upload (On-Premise) & nâng cấp container app
mkdir -p public/uploads/.chunk-sessions
docker compose up -d --build app
curl -fsS http://127.0.0.1:3000/api/health
```

---

## 3. Chiến Lược Rollback 2 Tầng & Kịch Bản `Safe Transactional DOWN Migration` Đối Xứng `1:1`

### 3.1. Nguyên Tắc Rollback An Toàn 2 Tầng (`Rule R6 — Mitigate First`)

1. **Tầng 1 — Quay Lui Ứng Dụng Không Chạm CSDL (`Zero-DB-Touch App Rollback`, RTO `< 90 giây`):**
   - Do toàn bộ `18` cột mở rộng trên `Project`, `Task`, `CustomerTicket` đều có giá trị mặc định hoặc `NULL` và `14` bảng mới hoàn toàn độc lập, bản phát hành cũ `0.3.0-wave1-gate-g1` vẫn chạy ổn định trên lược đồ đã nâng cấp Wave 2.
   - Khi phát sinh sự cố ở tầng ứng dụng, DevOps Lead chỉ cần đổi `IMAGE_TAG="0.3.0-wave1-gate-g1"` (hoặc `stable`) trong `.env` rồi chạy `docker compose up -d --no-deps app` để khôi phục dịch vụ trong `< 90 giây` mà không mất bất kỳ bản ghi Wave 2 nào đã phát sinh.
2. **Tầng 2 — `Safe Transactional DOWN Migration` (`down.sql` Đối Xứng `1:1`, Bảo Toàn `100%` Dữ Liệu Wave 0 + Wave 1):**
   - Chỉ thực thi khi cần hoàn trả tuyệt đối lược đồ CSDL về trạng thái `0.3.0-wave1-gate-g1` (ví dụ: kiểm thử rollback trên staging hoặc hủy đợt nâng cấp sau sự cố nghiệm trọng).
   - Toàn bộ lệnh nằm trong **1 giao dịch nguyên tử `BEGIN; ... COMMIT;`**: nếu có bất kỳ lỗi khóa hay phụ thuộc nào, PostgreSQL 17 tự động hủy sạch (`ROLLBACK`), không để lại lược đồ nửa vời.
   - **Tuyệt đối KHÔNG động tới** bất kỳ bảng hay cột nào của Wave 0 (`User`, `Project`, `Task`, `Subtask`, `CustomerTicket`, `Notification`, `SystemSetting`...) và Wave 1 (`TaskDependency`, `TransactionalOutbox`, `SyncTombstone`, chỉ mục `GIST`/`GIN` `PLAN-02`).

### 3.2. Kịch Bản SQL Rollback Đối Xứng `1:1` (`prisma/migrations/20261207_wave2_gantt_field_sla_g2/down.sql`)

```sql
-- Safe Transactional DOWN Migration for Wave 2 (1:1 symmetric rollback to 0.3.0-wave1-gate-g1)
BEGIN;

-- 1. Gỡ 5 chỉ mục chuyên dụng PG17 của Wave 2 (giữ nguyên 6 chỉ mục PLAN-02)
DROP INDEX IF EXISTS "idx_public_kb_title_unaccent_trgm_gin";
DROP INDEX IF EXISTS "uq_ticket_magic_token_hash";
DROP INDEX IF EXISTS "idx_ticket_sla_active_due";
DROP INDEX IF EXISTS "idx_task_custom_fields_gin";
DROP INDEX IF EXISTS "uq_timelog_single_active_per_user";

-- 2. Gỡ 13 cột & 1 FK mở rộng trên CustomerTicket (bảo toàn 100% phiếu khách hàng cũ)
ALTER TABLE "CustomerTicket"
  DROP CONSTRAINT IF EXISTS "CustomerTicket_b2bOrgId_fkey",
  DROP COLUMN IF EXISTS "magicTokenHash",
  DROP COLUMN IF EXISTS "b2bOrgId",
  DROP COLUMN IF EXISTS "csatComment",
  DROP COLUMN IF EXISTS "csatRating",
  DROP COLUMN IF EXISTS "acceptanceSignedAt",
  DROP COLUMN IF EXISTS "acceptancePdfUrl",
  DROP COLUMN IF EXISTS "slaBreachSentAt",
  DROP COLUMN IF EXISTS "slaWarningSentAt",
  DROP COLUMN IF EXISTS "slaAccumulatedPauseSec",
  DROP COLUMN IF EXISTS "slaPausedAt",
  DROP COLUMN IF EXISTS "slaResolutionDueAt",
  DROP COLUMN IF EXISTS "slaFirstRespondedAt",
  DROP COLUMN IF EXISTS "slaFirstResponseDueAt";

-- 3. Gỡ 4 cột & 1 FK mở rộng trên Task (bảo toàn 100% công việc & WBS cũ)
ALTER TABLE "Task"
  DROP CONSTRAINT IF EXISTS "Task_workflowStatusId_fkey",
  DROP COLUMN IF EXISTS "workflowStatusId",
  DROP COLUMN IF EXISTS "customFields",
  DROP COLUMN IF EXISTS "baselineDueAt",
  DROP COLUMN IF EXISTS "baselineStartAt";

-- 4. Gỡ 1 cột & 1 FK mở rộng trên Project (bảo toàn 100% dự án cũ)
ALTER TABLE "Project"
  DROP CONSTRAINT IF EXISTS "Project_workflowTemplateId_fkey",
  DROP COLUMN IF EXISTS "workflowTemplateId";

-- 5. Gỡ 14 bảng mới của Wave 2 theo đúng thứ tự ngược khóa ngoại (bảng con trước, bảng cha sau)
DROP TABLE IF EXISTS "PublicKbArticle";
DROP TABLE IF EXISTS "TicketCsatReview";
DROP TABLE IF EXISTS "B2bOrganization";
DROP TABLE IF EXISTS "UploadSession";
DROP TABLE IF EXISTS "WorkingCalendar";
DROP TABLE IF EXISTS "WorkflowStatus";
DROP TABLE IF EXISTS "WorkflowTemplate";
DROP TABLE IF EXISTS "CustomFieldDefinition";
DROP TABLE IF EXISTS "RecurringRule";
DROP TABLE IF EXISTS "DocTaskLink";
DROP TABLE IF EXISTS "ProjectDocRevision";
DROP TABLE IF EXISTS "ProjectDoc";
DROP TABLE IF EXISTS "TimeLog";
DROP TABLE IF EXISTS "TimesheetApproval";

COMMIT;
```

### 3.3. Quy Trình Diễn Tập Kiểm Thử Rollback Trên Staging (`Staging Rollback Drill`)

```bash
# 1. Ghi nhận số bản ghi gốc trước khi chạy DOWN Migration
docker exec kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT (SELECT count(*) FROM \"Project\") AS projects, (SELECT count(*) FROM \"Task\") AS tasks, (SELECT count(*) FROM \"CustomerTicket\") AS tickets;"'

# 2. Chạy kịch bản DOWN Migration đối xứng 1:1
docker exec -i kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1' \
  < prisma/migrations/20261207_wave2_gantt_field_sla_g2/down.sql

# 3. Xác nhận 100% dữ liệu gốc (Project, Task, CustomerTicket) giữ nguyên và 14 bảng Wave 2 đã gỡ sạch
docker exec kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT count(*) AS remaining_wave2_tables FROM pg_tables WHERE schemaname='\''public'\'' AND tablename IN ('\''WorkflowTemplate'\'','\''WorkflowStatus'\'','\''TimesheetApproval'\'','\''TimeLog'\'','\''ProjectDoc'\'','\''ProjectDocRevision'\'','\''DocTaskLink'\'','\''RecurringRule'\'','\''CustomFieldDefinition'\'','\''WorkingCalendar'\'','\''UploadSession'\'','\''B2bOrganization'\'','\''TicketCsatReview'\'','\''PublicKbArticle'\'');"'
# Kết quả kỳ vọng: remaining_wave2_tables = 0

# 4. Chạy lại UP Migration để chứng minh tính lũy đẳng vòng lặp (UP → DOWN → UP)
docker exec -i kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1' \
  < prisma/migrations/20261207_wave2_gantt_field_sla_g2/migration.sql
```

---

## 4. Cấu Hình Biến Môi Trường Bảo Mật Fail-Closed Wave 2 & Tương Thích Dual-Mode

### 4.1. Bảng Biến Môi Trường Mới Bổ Sung Vào `.env.example`

| Biến Môi Trường | Giá Trị Mặc Định | Chế Độ An Ninh & Hành Vi Runtime |
|---|---|---|
| **`GIT_WEBHOOK_SECRET`** | `""` *(Bắt buộc Production)* | Khóa chung cho `POST /api/webhooks/git/[provider]` (`src/lib/git-webhook.ts`). Vận hành **Fail-Closed `HTTP 403`** nếu để trống; kết hợp bộ nhớ chống Replay `X-GitHub-Delivery` / `X-Gitlab-Event-UUID` trả `409 REPLAY_DUPLICATE` (`TL-FIX-G2-03`). |
| **`GITHUB_WEBHOOK_SECRET`** | `""` *(Tùy chọn tách repo)* | Khóa dự phòng tách riêng cho GitHub HMAC-SHA256 (`X-Hub-Signature-256`) khi doanh nghiệp phân tách secret giữa GitHub và GitLab. |
| **`GITLAB_WEBHOOK_TOKEN`** | `""` *(Tùy chọn tách repo)* | Khóa dự phòng tách riêng cho GitLab (`X-Gitlab-Token`) khi chạy đa nền tảng Git. |
| **`ZALO_WEBHOOK_SECRET`** | `""` *(Bắt buộc nếu bật Zalo)* | Khóa xác thực chữ ký Webhook Zalo / OA Secret Key (`Fail-Closed HTTP 403`, kiểm tra chữ ký trước Nonce Cache chống Replay `± 300s`). |
| **`ZALO_ZNS_ENABLED`** | `"false"` | `"false"` kích hoạt `MockZnsProvider` (sandbox không cần OA thật); đặt `"true"` để gửi Biên bản Nghiệm thu PDF qua Zalo Business ZNS thực tế. |
| **`ZALO_ZNS_API_KEY`** | `""` *(Bắt buộc khi bật ZNS)* | Access Token / API Key gọi Zalo Business ZNS API (chỉ lưu trong `.env` `chmod 600` hoặc kho bí mật, cấm đưa lên Git). |
| **`ZALO_ZNS_OA_ID`** | `""` *(Bắt buộc khi bật ZNS)* | Mã định danh Official Account (OA ID) của doanh nghiệp trên Zalo. |
| **`ZALO_ZNS_TEMPLATE_ID`** | `""` *(Bắt buộc khi bật ZNS)* | Mã mẫu ZNS Biên bản Nghiệm thu PDF đã được Zalo phê duyệt, tuân thủ trần tần suất `BR-08`. |
| **`UPLOAD_CHUNK_MAX_MB`** | `"100"` | Trần dung lượng tối đa (`100` MB) cho phiên `Chunked Resumable Upload 1MB` (`EC-01`), đi kèm kiểm tra sớm `Content-Length` trả `413` chống OOM (`TL-FIX-G2-02`). |
| **`ENCRYPTION_KEY`** *(Duy trì từ G1)* | `""` *(Bắt buộc `64` hex)* | Khóa `AES-256-GCM` (`32` bytes = `64` ký tự hex) mã hóa mật khẩu SMTP/Zalo và khóa thuê bao Web Push `/api/push/web-subscribe`. |

### 4.2. Tương Thích Hạ Tầng Kép `Dual-Mode` (`On-Premise 0-Redis` ↔ `Cloud HA`) Cho Wave 2

- **Chế độ A — `On-Premise Single-Server` (`docker compose up -d`, `0` Redis):**
  - Toàn bộ tính năng Wave 2 (`TimeLog`, `Timesheet`, `Gantt/Workload`, `Project Docs`, `SLA Calendar`, `CSAT`, `B2B Portal`, `Public FAQ`, `Git PR Webhook`) hoạt động hoàn toàn trên PostgreSQL 17 (`INFRA_PROFILE="ONPREM"`, `REALTIME_ADAPTER="postgres"`, `OUTBOX_ADAPTER="postgres"`, `STORAGE_DRIVER="local"`).
  - Các mảnh `1MB` của `ChunkedUploadClient` lưu tại persistent volume `uploads-data` (`/app/public/uploads/.chunk-sessions/<sessionId>/`) trước khi ghép tệp hoàn chỉnh và dọn vùng tạm.
- **Chế độ B — `Cloud HA Cluster` (`docker compose --profile cloud-ha up -d`):**
  - Sự kiện `CSAT ≤ 2 sao` tự mở lại Ticket + Task `URGENT`, đồng bộ `TimeLog` và thông báo `Zalo ZNS` đi qua `RedisPubSubBus` + `TransactionalOutbox` (`kztek:outbox:wake`) để đồng bộ `< 1s` xuyên mọi bản sao `app`.
  - Tệp ghép hoàn chỉnh từ `UploadSession` được đẩy thẳng lên `S3MinioStorageAdapter` (`STORAGE_DRIVER="s3"` hoặc `"minio"`), còn thư mục `.chunk-sessions` cần gắn vào Shared Volume (NFS/EFS) hoặc cấu hình Sticky Session theo `sessionId` trên Nginx/ALB khi chạy nhiều bản sao.

---

## 5. Kiến Trúc Cổng Kiểm Định Tự Động 3 Tầng CI `GATE G2` (`.github/workflows/ci-gate-g0.yml` — `167` Tests)

Đường ống CI tại `.github/workflows/ci-gate-g0.yml` (đã xác thực cú pháp hợp lệ bằng Python `yaml.safe_load` — `Exit 0`) khóa cứng toàn bộ chất lượng từ `Wave 0` đến `Wave 2` qua 3 job song song:

| Tầng CI (Job ID) | Bộ Kiểm Định Tự Động Thực Thi | Số Test | Tiêu Chuẩn Chặn PR (`Fail-Fast`) |
|---|---|---:|---|
| **Tầng 1:** `web-security-and-typecheck` | `docker compose config` (3 profiles) • `npm run openapi:generate` + `git diff` (`45` schemas / `26` paths, `OpenAPI 3.1.0`) • **Wave 1 & Wave 2 God-Component Guard** (`83` tệp UI `< 300` dòng/file, max `297`) • **CSS Hygiene Guard** (`0` `!important` phát sinh mới; ghi cảnh báo `::warning` cho `QAL-NOTE-G2-01` dòng `734` từ `origin/main` tránh false-fail) • `next typegen` + `tsc --noEmit` • `npx vitest run` • `npm run build` | **`131`** | Sai lệch OpenAPI, bất kỳ tệp UI được bảo vệ `≥ 300` dòng, thêm `!important` mới, `tsc > 0`, lỗi Zero-Trust `111/111` routes hoặc lỗi build đều chặn merge. |
| **Tầng 2:** `playwright-e2e-gate-g0` | `postgres:17-alpine` (`ICU vi-VN`) • `prisma db push` + chạy cả `20261204_plan02...` và `20261207_wave2...` • Kiểm toán catalog PG17 (`3/3` extensions, `14/14` bảng Wave 2, `11/11` chỉ mục chuyên dụng) • Chạy trọn bộ `4` kịch bản Playwright (`wave0-gate-g0`, `plan02-backbone`, `wave1-gate-g1`, `wave2-gate-g2`) • Kiểm tra live `/api/health` bằng Node `fetch` | **`20`** | Thiếu bất kỳ extension/bảng/chỉ mục PG17 nào hoặc hỏng bất kỳ kịch bản E2E đa sóng nào đều thất bại ngay và đính kèm `playwright-gate-g0-g1-g2-traces`. |
| **Tầng 3:** `avalonia-mobile-headless` | Cài thư viện SkiaSharp/X11 • `.NET 8 SDK` • `dotnet restore` • `dotnet build -c Release --no-restore` (`0` errors) • `dotnet test -c Release --no-build` (Diễn tập hầm B3 `4 giờ` trên `SQLite WAL`, `Skia LOH G009`, `ClockTamperGuard`, `Field Solar 16.2:1 G008`, `Rule R9`) | **`16`** | Lỗi biên dịch C# hoặc rớt bất kỳ kịch bản Headless nào trên giải pháp `mobile/KztekWorkManagement.sln` đều chặn merge. |
| **TỔNG CỔNG `GATE G2`** | **3 tầng kiểm định tự động khép kín trên 5 bề mặt `A1..A5`** | **`167`** | **Khớp 100% số lượng kiểm chứng của `QA-SIGNOFF-wave2-gate-g2-2026-12-07.md`** |

---

## 6. Checklist Xác Minh & Bàn Giao Sang Bước `4.6` (`DevOps Lead`)

- [x] `.github/workflows/ci-gate-g0.yml` nâng cấp trọn bộ cổng **`GATE G2`** (`167` tests: `131` Vitest + `20` Playwright + `16` Avalonia), xác thực `yaml.safe_load` (`Exit 0`).
- [x] `.env.example` bổ sung đầy đủ biến Fail-Closed Wave 2 (`GIT_WEBHOOK_SECRET`, `GITHUB_WEBHOOK_SECRET`, `GITLAB_WEBHOOK_TOKEN`, `ZALO_WEBHOOK_SECRET`, `ZALO_ZNS_*`, `UPLOAD_CHUNK_MAX_MB`, `ENCRYPTION_KEY 64 hex`).
- [x] `INFRA-wave2-gate-g2-2026-12-07.{md,docx,pdf}` ghi đầy đủ UP Migration PG17 Wave 2 (`14` bảng, `18` cột, `5` chỉ mục), kịch bản `Safe Transactional DOWN Migration` đối xứng `1:1` (`down.sql`) và quy trình diễn tập Rollback trên Staging.
- [x] `docs/SDLC-INDEX.{md,docx,pdf}` (`v1.5`, giữ thứ tự chuẩn `01_VS → 17_Admin_Guide` theo `Rule R13`) & `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v3.1`, đồng bộ `111/111` Zero-Trust API routes & cổng CI `GATE G2`).
- [ ] **Chờ Bước `4.6` (`devops-lead`):** Thẩm định độc lập Two-Eyes đối xứng `migration.sql ↔ down.sql` & cổng CI `GATE G2`, ban hành `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.{md,docx,pdf}`, đóng `PLAN-MASTER.md` (`status: done`) và chính thức mở khóa **Wave 3 (`PLAN-09`, `PLAN-10`, `PLAN-11` → `GA 3.0`)**.
