# THIẾT KẾ KỸ THUẬT CHI TIẾT (`TDD`) — LÀN SÓNG 2 (`WAVE 2`): INTERACTIVE GANTT 60 FPS, AVALONIA OFFLINE-FIRST HẦM B3, DESKTOP TIMER & CUSTOMER PORTAL 2.0 SLA/CSAT (`PLAN-06` + `PLAN-07` + `PLAN-08` = `330 MD` → `GATE G2`)

- **Mã tài liệu:** `TDD-wave2-gantt-field-sla-g2-2026-12-07`
- **Phiên bản:** `1.0` — Thiết kế Kỹ thuật Hợp nhất Wave 2 (`Bước 1.1/12` — Workflow `WF-FEATURE`)
- **Tác giả:** **Tech Lead (L3 — Lead)** — Báo cáo trực tiếp: **Engineering Manager (L2)**
- **Ngày ban hành:** `2026-12-07`
- **Kế hoạch điều phối:** `docs/plans/PLAN-wave2-gantt-field-sla-g2-2026-12-07/PLAN-MASTER.md` (`PLAN-06: 168 MD` + `PLAN-07: 104 MD` + `PLAN-08: 58 MD` = **`330 Man-Days`**, ưu tiên `P1`)
- **Hồ sơ tiền đề đã khóa cứng từ `GATE G1`:**
  - `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.md` (`0.3.0-wave1-gate-g1`, `125/125` tests PASS, `49/49` files `< 300` dòng, `0` `!important`, `OpenAPI 3.1.0` `29` schemas / `12` paths `0-drift`, `75/75` routes Zero-Trust)
  - `code-graph/CODE-GRAPH.md` v2.9 • `prisma/schema.prisma` (`20` models PG17) • `src/contracts/openapi-generator.ts` • `mobile/KztekWorkManagement.sln` (`.NET 8` Avalonia `11.0.10` chuẩn `Rule R9`) • `desktop/main.js`

---

## 0. Kết Quả Khảo Sát Thực Địa (`Reverse Code-to-Doc`) & Quyết Định Kiến Trúc Cốt Lõi

Trước khi chốt thiết kế chi tiết, **Tech Lead** đã khảo sát trực tiếp hiện trạng mã nguồn và môi trường build thực tế sau `GATE G1`, xác lập 5 ràng buộc kỹ thuật bất biến cho toàn bộ Wave 2:

| Hạng Mục Khảo Sát Thực Tế | Hiện Trạng Đo Đạc Tại Kho Mã Nguồn | Quyết Định Kiến Trúc Bắt Buộc Cho Wave 2 |
|---|---|---|
| **1. `prisma/schema.prisma` (PG 17.11)** | Đang có `20` models (`Task` đã có `hierarchyPath`, `version`, `fieldUpdatedMap`, `estimatedHours`, `progressPercent`, `startedAt`, `dueDate`, `cancelledAt`; `CustomerTicket` đã có `trackingCode`, `convertedTaskId`, `internalNotes`, `resolvedAt`). | Gộp toàn bộ **`11` bảng mới** + mở rộng cột **100% nullable/default** trên `Task` và `CustomerTicket` vào **01 Migration PostgreSQL 17 hợp nhất duy nhất** tại Bước `2.1` (`20261207_wave2_gantt_field_sla_g2`), chạy `npx prisma generate` đúng **1 lần duy nhất** tránh khóa tệp `query_engine-windows.dll.node` trên Windows. |
| **2. `.NET 8` NuGet Cache (`mobile/`)** | `Mobile.Core.csproj` hiện chỉ có `Avalonia 11.0.10` và `System.Text.Json 8.0.5`. NuGet cache máy Windows hiện có sẵn **`Microsoft.Data.Sqlite 8.0.10`** và **`SkiaSharp 2.88.9`**. | **KHÓA CỨNG phiên bản** `Microsoft.Data.Sqlite` = `8.0.10` và `SkiaSharp` = `2.88.9` (khớp nhị phân `Avalonia.Skia 11.0.10`). **CẤM nâng lên `SkiaSharp 3.x`** để tránh xung đột `libSkiaSharp` lúc runtime/headless test. |
| **3. Sinh PDF & DOCX Trên Container Non-Root** | `package.json` chưa cài `puppeteer`/`pdfkit`/`docx`; container Production chạy `node:20-bookworm-slim` non-root nhẹ, không có Chromium. | Xây dựng bộ sinh **PDF 1.4 thuần TypeScript** (`src/lib/pdf-generator.ts`) và **OOXML DOCX thuần `node:zlib`** (`src/lib/docx-generator.ts`), `0` phụ thuộc nhị phân ngoài, chạy tức thì `< 50ms` trên cả Windows lẫn Docker non-root. |
| **4. Hiện Trạng `portal/tickets/[trackingCode]/page.tsx`** | Tệp đang dài **`536` dòng** (trước đây chưa tách ở Wave 1). | Bước `3.3` **BẮT BUỘC giải phẫu** tệp này xuống **`< 250` dòng**, tách riêng `SlaStepperHeader`, `SlaDualTimerCard`, `AcceptancePdfCard`, `CsatRatingWidget`, `TicketConversationPanel` để đạt chuẩn God-Component Guard (`< 300` dòng/file). |
| **5. Cổng Zero-Trust `KS-02` (`api-auth-coverage`)** | Hiện khóa cứng **`75` routes** (`9` public allowlist + `66` `withApiAuth`). `src/middleware.ts` đồng bộ allowlist `PUBLIC_API_EXACT_PATHS` và prefix `/api/tickets/track/`. | Wave 2 bổ sung **`28` API routes mới** → tổng **`103` routes** (`14` public/webhook có xác thực riêng HMAC/MagicToken/B2B-Key + `89` `withApiAuth`), cập nhật đồng bộ `src/middleware.ts` và `tests/unit/api-auth-coverage.test.ts` ở Bước `2.1` và `2.2`. |

![Kiến trúc Wave 2: PostgreSQL 17 Hợp nhất, Gantt 60 FPS và Động cơ SLA/CSAT](images/tdd-wave2-pg17-gantt-sla-architecture.png)

---

## 1. DDL Migration PostgreSQL 17 Hợp Nhất Wave 2 & Kịch Bản `Safe Transactional DOWN Migration`

### 1.1. Danh Mục 11 Bảng Mới & Các Cột Mở Rộng Tương Thích Ngược 100%

Toàn bộ lược đồ Wave 2 được đóng gói trong thư mục `prisma/migrations/20261207_wave2_gantt_field_sla_g2/migration.sql` (kèm hàm idempotent bổ trợ trong `src/lib/pg17-bootstrap.ts` cho các chỉ mục biểu thức/từng phần đặc thù PG17):

1. **Mở rộng `Task` (100% nullable/default):**
   - `baselineStartAt TIMESTAMPTZ NULL`, `baselineDueAt TIMESTAMPTZ NULL` (mốc Baseline trên Gantt Canvas).
   - `customFields JSONB NOT NULL DEFAULT '{}'::jsonb` + chỉ mục **`GIN ("customFields" jsonb_path_ops)`** (`EC-12`).
   - `workflowStatusId TEXT NULL` (FK tùy chọn tới `WorkflowStatus.id` `ON DELETE SET NULL`, ánh xạ về `status` chuẩn 5 giá trị `BR-18`).
2. **Mở rộng `CustomerTicket` (100% nullable/default):**
   - `slaFirstResponseDueAt TIMESTAMPTZ NULL`, `slaResolutionDueAt TIMESTAMPTZ NULL`, `slaFirstRespondedAt TIMESTAMPTZ NULL`.
   - `slaPausedAt TIMESTAMPTZ NULL`, `slaAccumulatedPauseSec INTEGER NOT NULL DEFAULT 0` (`BR-09`).
   - `slaWarningSentAt TIMESTAMPTZ NULL`, `slaBreachSentAt TIMESTAMPTZ NULL` (cờ chống gửi trùng cảnh báo `75%/100%`).
   - `acceptancePdfUrl TEXT NULL`, `acceptanceSignedAt TIMESTAMPTZ NULL`, `csatRating INTEGER NULL`, `csatComment TEXT NULL`.
   - `b2bOrgId TEXT NULL` (FK tới `B2bOrganization.id` `ON DELETE SET NULL`), `magicTokenHash TEXT NULL` (SHA-256 cho `Zero-Login Magic Tracking`).
3. **11 Bảng mới chuẩn hóa:**
   - **`TimeLog`**: `id`, `projectId`, `taskId`, `userId`, `startedAt`, `endedAt NULL`, `durationSec INTEGER DEFAULT 0`, `note TEXT`, `source VARCHAR(32) DEFAULT 'WEB'` (`WEB | DESKTOP_PILL | MOBILE_OFFLINE | MANUAL`), `isBillable BOOLEAN DEFAULT true`, `timesheetApprovalId TEXT NULL`. Ràng buộc cứng **`BR-06`**: `CREATE UNIQUE INDEX uq_timelog_single_active_per_user ON "TimeLog"("userId") WHERE "endedAt" IS NULL;`.
   - **`TimesheetApproval`**: `id`, `userId`, `projectId NULL`, `weekStartDate DATE`, `totalMinutes INTEGER DEFAULT 0`, `status VARCHAR(24) DEFAULT 'SUBMITTED'` (`DRAFT | SUBMITTED | APPROVED | REJECTED`), `isLocked BOOLEAN NOT NULL DEFAULT false` (`BR-07`), `approvedById TEXT NULL`, `approvedAt TIMESTAMPTZ NULL`, `note TEXT NULL`, `UNIQUE("userId", "weekStartDate")`.
   - **`ProjectDoc`**: `id`, `projectId`, `parentDocId NULL`, `title`, `slug`, `contentMarkdown TEXT`, `isSop BOOLEAN DEFAULT false` (cờ đồng bộ xuống `Offline SOP Cache` trên Desktop & Mobile SQLite), `version INTEGER DEFAULT 1`, `createdById`, `updatedById`, `createdAt`, `updatedAt`, `UNIQUE("projectId", "slug")`.
   - **`ProjectDocRevision`**: `id`, `docId`, `version INTEGER`, `contentMarkdown TEXT`, `changeSummary TEXT NULL`, `editedById`, `createdAt`.
   - **`DocTaskLink`**: `id`, `docId`, `taskId`, `projectId`, `anchorKey TEXT NULL`, `createdAt`, `UNIQUE("docId", "taskId")` — duy trì liên kết 2 chiều `ProjectDoc ↔ Task` chống gãy `404` (`BR-10`).
   - **`RecurringRule`**: `id`, `projectId`, `title`, `description TEXT NULL`, `type DEFAULT 'TASK'`, `priority DEFAULT 'MEDIUM'`, `assigneeId NULL`, `cronExpr VARCHAR(64)` (hỗ trợ `DAILY | WEEKLY | MONTHLY | CRON`), `timezone VARCHAR(40) DEFAULT 'Asia/Ho_Chi_Minh'`, `skipVnHolidays BOOLEAN DEFAULT true`, `isActive BOOLEAN DEFAULT true`, `lastRunAt TIMESTAMPTZ NULL`, `nextRunAt TIMESTAMPTZ NOT NULL`, `createdById`.
   - **`CustomFieldDefinition`**: `id`, `projectId`, `key VARCHAR(64)`, `label VARCHAR(120)`, `fieldType VARCHAR(24)` (`TEXT | NUMBER | DATE | SELECT | MULTI_SELECT | BOOLEAN | USER`), `optionsJson JSONB NULL`, `isRequired BOOLEAN DEFAULT false`, `isArchived BOOLEAN NOT NULL DEFAULT false` (`EC-12` cấm xóa vật lý), `position FLOAT DEFAULT 0`, `UNIQUE("projectId", "key")`.
   - **`WorkflowTemplate`** & **`WorkflowStatus`**: 4 mẫu ngành mặc định (`SOFTWARE_AGILE`, `FIELD_DEPLOYMENT`, `SECURITY_SYSTEM`, `CUSTOMER_SUPPORT` — `BR-18`); mỗi `WorkflowStatus` có `templateId`, `key`, `name`, `color`, `statusCategory` (`BACKLOG | TODO | IN_PROGRESS | IN_REVIEW | DONE` — bất biến), `position`, `isDefault`, `isArchived`.
   - **`WorkingCalendar`**: `id`, `name`, `projectId NULL` (`null` = lịch chuẩn toàn công ty), `timezone VARCHAR(40) DEFAULT 'Asia/Ho_Chi_Minh'`, `workDaysJson JSONB` (mặc định `[1,2,3,4,5]` T2–T6), `shiftsJson JSONB` (`[{"start":"08:00","end":"12:00"},{"start":"13:30","end":"17:30"}]`), `holidaysJson JSONB` (danh sách ngày lễ VN `EC-04`: `01-01`, Tết Âm lịch, Giỗ Tổ Hùng Vương, `30-04`, `01-05`, `02-09`...), `slaTargetsJson JSONB` (`URGENT: 2h/8h`, `HIGH: 4h/24h`, `MEDIUM: 8h/48h`, `LOW: 24h/72h`).
   - **`UploadSession`**: `id`, `idempotencyKey VARCHAR(128) UNIQUE` (`EC-01` bảo lưu `72h`), `userId NULL`, `projectId NULL`, `taskId NULL`, `ticketId NULL`, `fileName`, `mimeType`, `totalSizeBytes INTEGER`, `chunkSizeBytes INTEGER DEFAULT 1048576`, `totalChunks INTEGER`, `receivedChunksJson JSONB DEFAULT '[]'`, `status VARCHAR(24) DEFAULT 'UPLOADING'` (`UPLOADING | COMPLETED | EXPIRED | FAILED`), `finalAttachmentId TEXT NULL`, `metadataJson JSONB NULL` (lưu GPS `lat/lon`, `deviceTickMs`, `clockTampered`), `expiresAt TIMESTAMPTZ NOT NULL`.
   - **`TicketCsatReview`**: `id`, `ticketId UNIQUE`, `rating INTEGER` (`CHECK (rating >= 1 AND rating <= 5)`), `comment TEXT NULL`, `customerName TEXT NULL`, `autoReopened BOOLEAN NOT NULL DEFAULT false` (`BR-15`), `createdAt`.
   - **`B2bOrganization`**: `id`, `name`, `code UNIQUE`, `domain NULL`, `contactEmail`, `contactPhone NULL`, `portalApiKeyHash VARCHAR(64) UNIQUE`, `slaTier VARCHAR(24) DEFAULT 'STANDARD'` (`STANDARD | GOLD | ENTERPRISE`), `isActive BOOLEAN DEFAULT true`.
   - **`PublicKbArticle`**: `id`, `slug UNIQUE`, `category VARCHAR(64)`, `title`, `summary TEXT NULL`, `contentMarkdown TEXT`, `tagsJson JSONB DEFAULT '[]'`, `viewCount INTEGER DEFAULT 0`, `helpfulCount INTEGER DEFAULT 0`, `isPublished BOOLEAN DEFAULT true`, `authorId NULL`, `updatedAt`.

### 1.2. Các Chỉ Mục Hiệu Năng & Ràng Buộc PG17 Bắt Buộc

```sql
-- 1. BR-06: Khóa cứng đơn phiên TimeLog ở tầng Engine PG17 (0 trùng dưới 50 concurrent requests)
CREATE UNIQUE INDEX IF NOT EXISTS uq_timelog_single_active_per_user
  ON "TimeLog" ("userId")
  WHERE "endedAt" IS NULL;

-- 2. EC-12: Truy vấn JSONB Custom Fields không Seq Scan
CREATE INDEX IF NOT EXISTS idx_task_custom_fields_gin
  ON "Task" USING GIN ("customFields" jsonb_path_ops);

-- 3. Tra cứu nhanh SLA quá hạn / gần chạm mốc 75% và Magic Tracking Token
CREATE INDEX IF NOT EXISTS idx_ticket_sla_active_due
  ON "CustomerTicket" ("slaResolutionDueAt")
  WHERE "status" NOT IN ('RESOLVED', 'CLOSED', 'REJECTED') AND "slaPausedAt" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_ticket_magic_token_hash
  ON "CustomerTicket" ("magicTokenHash")
  WHERE "magicTokenHash" IS NOT NULL;

-- 4. Tìm kiếm nhanh Public FAQ tiếng Việt không dấu (tái dùng hàm kz_immutable_unaccent từ PLAN-02)
CREATE INDEX IF NOT EXISTS idx_public_kb_title_unaccent_trgm_gin
  ON "PublicKbArticle" USING GIN (public.kz_immutable_unaccent(lower("title")) gin_trgm_ops);
```

### 1.3. Kịch Bản `Safe Transactional DOWN Migration` Đối Xứng 1-1 (`Zero Data Loss`)

Mọi thay đổi ở trên đều cộng thêm (additive), không xóa hay đổi kiểu dữ liệu cũ của Wave 1. Kịch bản Rollback đối xứng 1-1 (chạy trong 1 giao dịch `BEGIN ... COMMIT` duy nhất) cho phép hạ cấp an toàn về `0.3.0-wave1-gate-g1`:

```sql
BEGIN;

-- 1. Gỡ các chỉ mục PG17 Wave 2
DROP INDEX IF EXISTS idx_public_kb_title_unaccent_trgm_gin;
DROP INDEX IF EXISTS uq_ticket_magic_token_hash;
DROP INDEX IF EXISTS idx_ticket_sla_active_due;
DROP INDEX IF EXISTS idx_task_custom_fields_gin;
DROP INDEX IF EXISTS uq_timelog_single_active_per_user;

-- 2. Gỡ các cột mở rộng trên bảng cũ (không đụng bất kỳ cột Wave 1 nào)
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

ALTER TABLE "Task"
  DROP CONSTRAINT IF EXISTS "Task_workflowStatusId_fkey",
  DROP COLUMN IF EXISTS "workflowStatusId",
  DROP COLUMN IF EXISTS "customFields",
  DROP COLUMN IF EXISTS "baselineDueAt",
  DROP COLUMN IF EXISTS "baselineStartAt";

-- 3. Xóa 11 bảng mới theo đúng thứ tự ngược khóa ngoại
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

---

## 2. Kiến Trúc `PLAN-06` (`A1` Web App & `A2` Mobile Web — `168 MD`)

### 2.1. `Interactive Gantt Canvas 60 FPS` (WBS 4 Tầng + HiDPI `<canvas>` DAG)

- **Kiến trúc 2 ngăn đồng bộ cuộn (`Dual-Pane Synchronized Virtual Scroll`):**
  - Ngăn trái (`WbsTreePane`, rộng `320px`, kéo co giãn `240px–480px`): sử dụng `@tanstack/react-virtual` hiển thị cây WBS 4 tầng (`EPIC → STORY → TASK → Subtask`) theo `hierarchyPath`, hỗ trợ đóng/mở nhánh (`collapse/expand`), giữ tối đa `≤ 45` nút DOM.
  - Ngăn phải (`GanttCanvasPane`): dùng 1 lớp `<canvas>` HiDPI (`window.devicePixelRatio`) phủ trên container cuộn ảo, chỉ vẽ các thanh công việc (`bars`) và đường cong Bezier `DAG` trong vùng nhìn thấy (`viewport clipping`) để giữ khung hình **`60 FPS` (`≤ 16.67 ms/frame`)** ngay cả với `1.000+` tasks.
  - **Các chế độ trực quan:** Zoom (`Day / Week / Month / Quarter`), bật/tắt **Critical Path** (tô đỏ `#DC2626` các cạnh/thanh có `totalFloat === 0` lấy từ `GET /api/projects/[id]/critical-path`), bật/tắt **Baseline** (thanh mờ bên dưới dựa trên `baselineStartAt → baselineDueAt`), kéo thả đổi ngày (`startedAt`/`dueDate`) và kéo đầu nối tạo cạnh `DAG` gọi `POST /api/projects/[id]/tasks/[tid]/dependencies`:
    - Nếu phát hiện chu trình (`HTTP 422 CYCLE_DETECTED` — `EC-03`): vẽ nét đứt đỏ cảnh báo kèm `KzToast` nêu rõ chuỗi vòng lặp.
    - Nếu đầu việc chặn ở trạng thái `CANCELLED` (`EC-06`): tự động bỏ qua chặn và hiển thị nhãn cầu nối đứt đoạn.

### 2.2. `Calendar View`, `Workload Heatmap`, `Project Docs Slash Editor` & `Weekly Timesheet`

- **`CalendarView`**: Lưới lịch Tháng/Tuần hiển thị công việc theo `dueDate` / `startedAt`, hỗ trợ kéo thả đổi ngày và lọc theo `Assignee` / `Priority`.
- **`WorkloadHeatmapView`**: Ma trận `Thành viên × Tuần` tính tổng `estimatedHours` (hoặc `TimeLog`) so với năng lực chuẩn `40h/tuần` từ `WorkingCalendar`. Ô `≤ 75%` xanh lục, `76–100%` hổ phách, `> 100%` đỏ cảnh báo quá tải; hỗ trợ kéo thẻ Task từ nhân sự quá tải sang nhân sự còn trống giờ (`PATCH /api/projects/[id]/tasks/[tid]`).
- **`ProjectDocsSlashEditor` (`BR-10`)**:
  - Trình soạn thảo hỗ trợ lệnh gõ `/` (Heading, Checklist, Callout, Bảng, Code) và nhúng thẻ **`@Task`** (`@[KZ-101]`) hiển thị trạng thái sống (Status badge + Assignee) cập nhật tự động qua `Normalized Client Store` + `SSE (< 200ms)`.
  - **Bôi đen văn bản → "Tạo Task (2s)"**: hiện thanh nổi chọn tạo nhanh Task, tự động chèn bản ghi `DocTaskLink` 2 chiều; khi Task bị đổi tiêu đề/xóa mềm, thẻ nhúng hiển thị badge `[Đã lưu trữ/Đã đổi tên]` không bao giờ văng `404`.
  - Hỗ trợ xuất trực tiếp `ProjectDoc` ra **`.docx`** và **`.pdf`** qua `GET /api/projects/[id]/docs/[docId]/export?format=docx|pdf` dùng bộ sinh thuần TS (`src/lib/docx-generator.ts`, `src/lib/pdf-generator.ts`).
- **`TimeLog` Đơn Phiên (`BR-06`) & `Weekly Timesheet` (`BR-07`)**:
  - Hàm lõi `startTimerTransaction(prisma, userId, projectId, taskId, source)` chạy trong `prisma.$transaction`: (1) tự động đóng mọi phiên `TimeLog` đang mở của `userId` (`endedAt = now`, tính `durationSec`), (2) tạo phiên mới; nếu có `50` requests song song đánh vào cùng mili-giây, `Partial Unique Index` (`uq_timelog_single_active_per_user`) kết hợp retry/advisory lock `pg_advisory_xact_lock(hashtext(userId))` đảm bảo **sai số `0%`, tối đa đúng `1` phiên hoạt động**.
  - Khi Quản lý bấm "Chốt & Khóa sổ tuần" (`POST /api/timesheets/[approvalId]/lock`), đặt `isLocked = true`; mọi thao tác `POST/PATCH/DELETE` trên `TimeLog` thuộc tuần đó đều bị chặn `HTTP 423 LOCKED` (`BR-07`).
- **`Custom Fields` (`EC-12`), `Workflow Templates` (`BR-18`), `Status Migration Wizard` & `HTTP 409 Merge Dialog` (`EC-02`)**:
  - `CustomFieldDefinition` cấm xóa vật lý (`DELETE` chỉ đặt `isArchived = true`), bảo toàn dữ liệu lịch sử trong `Task.customFields JSONB`.
  - Khi đổi `WorkflowTemplate` cho dự án, **`StatusMigrationWizard`** bắt buộc ánh xạ từng trạng thái cũ sang trạng thái mới (giữ nguyên 5 `statusCategory` chuẩn) trong 1 transaction nguyên tử.
  - Khi `PATCH` Task trả về `HTTP 409 FIELD_CONFLICT`, **`FieldConflictMergeDialog`** hiện bảng so sánh 3 cột (`Giá trị của bạn` • `Giá trị trên máy chủ` • `Chọn giữ`) để người dùng hòa giải và gửi lại kèm `baseVersion` mới.
  - Trình di trú **`POST /api/projects/[id]/migrate-external`**: nhận JSON/CSV chuẩn xuất từ `Jira`, `Trello`, `Asana`, ánh xạ trường an toàn (lọc Formula Injection) và tạo hàng loạt Tasks trong transaction.
- **Mobile Web `A2` (`src/components/mobile/*`):**
  - `VerticalAgendaTimeline`: danh sách công việc gom nhóm theo ngày (`Hôm nay`, `Ngày mai`, `Tuần này`, `Quá hạn`) tối ưu cho màn hình `390×844`.
  - `QuickMobileWorklog`: nút bật/tắt đồng hồ `TimeLog` 1 chạm + nhập nhanh phút làm việc (vùng chạm `≥ 44×44px`).
  - `OneTapContactSheet`: bảng trượt dưới đáy cho phép gọi điện (`tel:`) hoặc mở nhắn tin **Zalo** (`https://zalo.me/{phone}`) 1 chạm từ `contactPhone` / `customerPhone`.

---

## 3. Kiến Trúc `PLAN-07` (`A4` Native Mobile Avalonia R9 & `A3` Desktop Electron — `104 MD`)

![Kiến trúc PLAN-07: Mobile Avalonia Offline-First Hầm B3 và Desktop Floating Timer](images/tdd-wave2-avalonia-offline-chunked-sync.png)

### 3.1. `A4` Native Mobile `.NET 8` Avalonia (`100% KztekComponentAvalonia` — Rule R9)

- **Phụ thuộc NuGet khóa cứng trong `KztekWorkManagement.Mobile.Core.csproj`:**
  - `Microsoft.Data.Sqlite` phiên bản **`8.0.10`**
  - `SkiaSharp` phiên bản **`2.88.9`** (tương thích nhị phân 100% với `Avalonia 11.0.10`)
- **Kho Cục Bộ `SQLite WAL` 5 Bảng (`LocalFieldDatabase.cs`):**
  - Khởi tạo chế độ `PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON;` cho phép đọc/ghi đồng thời không khóa UI trong 4 giờ mất sóng hầm B3.
  - 5 bảng cục bộ:
    1. `CachedProjects` (`Id PK`, `Key`, `Name`, `UpdatedAtUtc`, `PayloadJson`)
    2. `CachedTasks` (`Id PK`, `ProjectId`, `Code`, `Status`, `Version`, `UpdatedAtUtc`, `PayloadJson`)
    3. `CachedSopDocs` (`Id PK`, `ProjectId`, `Title`, `ContentMarkdown`, `Version`, `UpdatedAtUtc`)
    4. `OfflineMutationQueue` (`QueueId PK AUTOINCREMENT`, `IdempotencyKey UNIQUE`, `EntityType`, `EntityId`, `Method`, `Endpoint`, `PayloadJson`, `BaseVersion`, `CreatedAtUtc`, `RetryCount`, `Status` [`PENDING | SYNCING | CONFLICT | DONE`])
    5. `PendingChunkUploads` (`UploadId PK`, `IdempotencyKey UNIQUE`, `TaskId`, `LocalFilePath`, `FileName`, `MimeType`, `TotalBytes`, `ChunkSizeBytes`, `UploadedChunksJson`, `ServerSessionId`, `MetadataJson`, `Status`)
- **`ChunkedUploadClient.cs` (`1 MB/chunk` + `Idempotency-Key 72h` — `EC-01`):**
  - Đọc tệp theo từng mảnh `1.048.576 bytes` bằng `ArrayPool<byte>.Shared.Rent(1024 * 1024)` (không nạp toàn bộ ảnh/video vào RAM).
  - Nếu rớt mạng tại `60%`, khi có sóng trở lại client gọi `HEAD /api/uploads/sessions/{sessionId}` lấy danh sách mảnh đã nhận và chỉ `PUT` các mảnh còn thiếu, đính kèm `Idempotency-Key` bảo đảm **0 nhân bản tệp**.
- **`SkiaWatermarkProcessor.cs` (`GOTCHA G009` — Zero LOH Allocation & `BR-14` / `EC-10`):**
  - **Cấm `new SKBitmap(w, h)` lặp lại trong vòng lặp** (dễ vượt ngưỡng `85.000 bytes` rơi vào Large Object Heap gây GC Pause). Sử dụng 1 đối tượng `SKBitmap` tái sử dụng cố định (hoặc pool có giới hạn kích thước cố định `1280×960` / khóa đồng bộ `SemaphoreSlim(1,1)`) kèm `SKCanvas.Clear()` và `using` tường minh cho `SKImage`/`SKData` → đảm bảo **`0` rác LOH sinh thêm** khi đóng dấu liên tiếp `10` ảnh hiện trường.
  - **Chống chỉnh lùi giờ hệ thống (`BR-14` / `EC-10`):** Khi đăng nhập hoặc đồng bộ thành công, lưu cặp mốc `(ServerUtcMs, AnchorTickCount64 = Environment.TickCount64)`. Lúc chụp ảnh, tính `TrustedUtc = ServerUtcMs + (Environment.TickCount64 - AnchorTickCount64)`. Nếu `|DateTimeOffset.UtcNow - TrustedUtc| > 5 phút` (`300.000 ms`), gắn cờ `CLOCK_TAMPERED = true` vào metadata và in cảnh báo đỏ `[CẢNH BÁO LỆCH GIỜ]` trên watermark ảnh.
- **Giao Diện Hiện Trường Chuẩn `Rule R9` & `GOTCHA G008`:**
  - **`FieldSolarTokens.axaml` (Tương phản `16.2:1`):** Nền `#FFFFFF`, Chữ chính `#000000`, Viền cứng `2px #0F172A`, Nhấn hành động `#B83200` (chữ trắng `#FFFFFF` đạt `7.1:1`), hỗ trợ chuyển nhanh 3 chế độ `Light / Dark / FieldSolar`.
  - **`GOTCHA G008`:** Mọi `Border` / `KzCard` bo góc (`CornerRadius > 0`) chứa nội dung ảnh/chữ ký/nền màu bắt buộc khai báo **`ClipToBounds="True"`**.
  - 4 `UserControl` mới dùng `100% KztekComponentAvalonia.Controls`:
    1. `OfflineSyncBannerView.axaml` (hiển thị trạng thái `Offline Hầm B3` / `Đang đồng bộ N mục` + nút Đồng bộ ngay)
    2. `FieldContactCardView.axaml` (thông tin người liên hệ hiện trường + nút gọi 1 chạm Tel/Zalo)
    3. `DigitalSignaturePadView.axaml` (vùng vẽ chữ ký nghiệm thu bằng `PointerPressed/Moved/Released` trên `Canvas`, có nút Xóa & Xuất PNG nhị phân lưu vào `PendingChunkUploads`)
    4. `QrScannerService.cs` (giao diện `IQrScannerService` phân tích chuỗi QR `KZTEK:TASK:{id}` hoặc `KZTEK:ASSET:{code}` mở nhanh Task & SOP tương ứng, hỗ trợ mock test trên `Avalonia.Headless.XUnit`).

### 3.2. `A3` Desktop Workstation & Native Electron Shell (`desktop/`)

- **`Offline SOP Cache` (`src/lib/sop-offline-cache.ts`):** Lưu toàn bộ `ProjectDoc` có cờ `isSop = true` vào `IndexedDB` (`kztek_sop_cache_v1`), đồng bộ delta mỗi khi mở `/desktop`, cho phép kỹ thuật viên tra cứu tài liệu SOP ngay khi mất mạng nội bộ.
- **`Floating Mini-Timer Pill` (`190×36 px`) trên Electron (`desktop/main.js` & `desktop/timer-pill.js`):**
  - Cửa sổ phụ không viền (`frame: false`, `transparent: true`, `width: 190`, `height: 36`, `resizable: false`, `alwaysOnTop: true`, `skipTaskbar: true`, **`focusable: false`** → **No Focus Steal**, không cướp tiêu điểm bàn phím khi kỹ sư đang gõ code/Word).
  - Cơ chế **`Snap-to-Edge`**: khi kéo thả cửa sổ gần mép màn hình (`≤ 24px`), tự động hút sát vào cạnh màn hình (`screen.getDisplayNearestPoint`) và nhớ tọa độ.
  - Bảo toàn tuyệt đối `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`.
- **`Windows Taskbar Overlay Badge`**: Kênh IPC `taskbar-overlay-badge` nhận số lượng thông báo chưa đọc (`0..99`), gọi `mainWindow.setOverlayIcon(nativeImage, description)` vẽ huy hiệu đỏ chấm số trực tiếp lên biểu tượng thanh tác vụ Windows (`win32`).

---

## 4. Kiến Trúc `PLAN-08` (`A5` Customer Portal 2.0, SLA Nghỉ Lễ VN, CSAT & Git PR Webhook — `58 MD`)

### 4.1. Động Cơ Tính `SLA` Theo Lịch Nghỉ Lễ VN (`src/lib/sla-calendar.ts`)

- Tính toán thời hạn `slaFirstResponseDueAt` và `slaResolutionDueAt` hoàn toàn bằng thuật toán duyệt từng khung giờ làm việc thực tế (tính theo `WorkingCalendar.timezone = 'Asia/Ho_Chi_Minh'`, `workDaysJson`, `shiftsJson` và loại trừ 100% ngày lễ VN trong `holidaysJson` — `EC-04`).
- **Tự động `PAUSE / RESUME` (`BR-09`):** Khi Ticket chuyển trạng thái chờ phản hồi khách (`WAITING_CUSTOMER` hoặc cờ `pauseSla = true`), ghi `slaPausedAt = now`; khi khách phản hồi hoặc Ticket tiếp tục xử lý, cộng dồn số giây làm việc đã tạm dừng vào `slaAccumulatedPauseSec` và đẩy lùi `slaResolutionDueAt` tương ứng.
- **Leo thang cảnh báo `75%` và `100%`:** Hàm `evaluateSlaStatus(ticket, calendar, now)` trả về `{ state: 'ON_TRACK' | 'WARNING_75' | 'BREACHED_100' | 'PAUSED' | 'MET', elapsedWorkingSec, remainingWorkingSec, percentUsed }`, đẩy sự kiện vào `TransactionalOutbox` (tuân thủ `DigestCoalescer 180s` và trần Zalo ZNS `≤ 1 tin / 15 phút` `BR-08`).

### 4.2. Biên Bản Nghiệm Thu PDF, `Zalo ZNS` & `CSAT ≤ 2 Sao` Tự `REOPEN` (`BR-15`)

- **Xuất Biên bản Nghiệm thu PDF (`POST /api/tickets/[ticketId]/acceptance-pdf`):**
  - Tổng hợp thông tin phiếu, dự án, ảnh hiện trường GPS (kèm tọa độ & trạng thái thời gian `Trusted`), chữ ký số khách hàng (nếu có) và nội dung xử lý thành tệp PDF chuẩn qua `src/lib/pdf-generator.ts`, lưu qua `IStorageAdapter` (`LocalFs` ↔ `S3/MinIO`), cập nhật `CustomerTicket.acceptancePdfUrl`, đồng thời đẩy tin nhắn qua `Zalo ZNS` / `MockZnsProvider` kèm **Zero-Login Magic Tracking Link** (`/portal/tickets/{trackingCode}?token={rawMagicToken}`).
- **Khảo sát `CSAT 1–5 sao` (`POST /api/tickets/track/[code]/csat`):**
  - Khách hàng chấm trực tiếp 1–5 sao không cần đăng nhập (xác thực qua `trackingCode` + `magicToken` hoặc mã phiếu hợp lệ, chống spam bằng Rate Limiter & `UNIQUE(ticketId)`).
  - **Quy tắc `BR-15` (bắt buộc `< 2s`):** Nếu `rating ≤ 2`, trong cùng `prisma.$transaction`:
    1. Lưu `TicketCsatReview` (`autoReopened = true`) và cập nhật `CustomerTicket.status = 'OPEN'`, `priority = 'URGENT'`, `resolvedAt = null`.
    2. Nếu phiếu đã gắn `convertedTaskId`, tự động mở lại `Task` (`status = 'TODO'`, `priority = 'URGENT'`, `completedAt = null`) kèm ghi chú `Activity` và phát sự kiện `SSE` `< 2s`.

### 4.3. `B2B Organization Portal`, `Public FAQ` & `Git PR Webhook` (`HMAC`)

- **`B2B Organization Portal` (`/portal/b2b` & `GET /api/portal/b2b/tickets`):** Xác thực bằng `X-Portal-Api-Key` (băm `SHA-256` khớp `B2bOrganization.portalApiKeyHash`), **cách ly chặt Tenant** chỉ trả về phiếu thuộc đúng `b2bOrgId`, cắt sạch `internalNotes` và bình luận `isInternalOnly = true` (`BR-16`).
- **`Public FAQ` (`/portal/faq` & `GET /api/portal/faq`):** Tra cứu bài viết hướng dẫn công khai (`isPublished = true`) hỗ trợ tìm kiếm tiếng Việt không dấu `kz_immutable_unaccent`.
- **`POST /api/webhooks/git/[provider]` (`github` | `gitlab`):**
  - **Fail-Closed:** Bắt buộc xác thực chữ ký `X-Hub-Signature-256` (`HMAC-SHA256` với `crypto.timingSafeEqual`) cho GitHub hoặc `X-Gitlab-Token` (`timingSafeEqual`) cho GitLab đối chiếu `GIT_WEBHOOK_SECRET`; thiếu secret trên Production trả **`HTTP 403 Forbidden`**.
  - Khi nhận sự kiện Pull Request / Merge Request đã `merged`, quét tiêu đề và mô tả bằng biểu thức `/(?:Closes|Fixes|Resolves)\s+([A-Z][A-Z0-9]+)-(\d+)/gi`, tự động chuyển trạng thái các Task khớp mã sang `DONE` (`completedAt = now`), ghi `Activity`, kích hoạt đồng bộ `Ticket ↔ Task` (`PLAN-05`) và phát `SSE` trong **`< 3s`**.

### 4.4. Giao Diện `Customer Portal 2.0` (`< 280` Dòng/File)

- Giải phẫu `src/app/portal/tickets/[trackingCode]/page.tsx` thành 5 component con chuẩn mực (`< 250` dòng/file):
  1. `SlaStepperHeader`: **Visual SLA Stepper 5 Bước** (`Tiếp nhận → Phân loại → Đang xử lý → Nghiệm thu → Hoàn tất`) hiển thị tức thì.
  2. `SlaDualTimerCard`: Đồng hồ đếm ngược `SLA` kép (`Phản hồi đầu tiên` & `Xử lý dứt điểm`) định dạng `font-variant-numeric: tabular-nums` 4 màu (`Xanh` / `Hổ phách ≥ 75%` / `Đỏ ≥ 100%` / `Xám Tạm dừng`).
  3. `AcceptancePdfCard`: Xem/tải **Biên bản Nghiệm thu PDF** + thư viện ảnh GPS đính kèm.
  4. `CsatRatingWidget`: Khung chấm **`5 Ngôi sao CSAT`** (chọn `≤ 2 sao` mở bắt buộc ô góp ý & hiện cảnh báo phiếu sẽ tự động mở lại mức Khẩn cấp — `Zero-Login < 15s`).
  5. `TicketConversationPanel`: Luồng trao đổi công khai (`BR-16`).

---

## 5. File Ownership Matrix & Danh Sách API Routes Wave 2 (`KS-02` Zero-Trust)

### 5.1. Danh Sách `28` API Routes Mới & Cập Nhật `api-auth-coverage.test.ts` (`75 → 103` Routes)

Tất cả routes nội bộ **BẮT BUỘC bọc `withApiAuth`**; chỉ `5` routes công khai/webhook mới được thêm vào `PUBLIC_API_ALLOWLIST` (đều có cơ chế xác thực riêng: HMAC-SHA256, Magic Token, B2B API Key hoặc Public Read-Only + Rate Limit):

| Bước | Đường Dẫn API Route Mới (`src/app/api/...`) | Phương Thức | Phân Loại Bảo Mật (`KS-02`) |
|---|---|---|---|
| **2.1** | `time-logs/route.ts` | `GET`, `POST` | `withApiAuth` (bắt buộc đăng nhập) |
| **2.1** | `time-logs/start/route.ts` | `POST` | `withApiAuth` (khóa đơn phiên `BR-06`) |
| **2.1** | `time-logs/stop/route.ts` | `POST` | `withApiAuth` |
| **2.1** | `time-logs/[logId]/route.ts` | `PATCH`, `DELETE` | `withApiAuth` (chặn `423` khi khóa sổ `BR-07`) |
| **2.1** | `timesheets/route.ts` | `GET`, `POST` | `withApiAuth` |
| **2.1** | `timesheets/[approvalId]/lock/route.ts` | `POST` | `withApiAuth` (chỉ `ADMIN` / `OWNER` dự án) |
| **2.1** | `projects/[projectId]/docs/route.ts` | `GET`, `POST` | `withApiAuth` + kiểm tra thành viên dự án |
| **2.1** | `projects/[projectId]/docs/[docId]/route.ts` | `GET`, `PATCH`, `DELETE` | `withApiAuth` + thành viên dự án |
| **2.1** | `projects/[projectId]/docs/[docId]/export/route.ts` | `GET` | `withApiAuth` (xuất `.docx` / `.pdf`) |
| **2.1** | `projects/[projectId]/docs/[docId]/links/route.ts` | `GET`, `POST`, `DELETE` | `withApiAuth` (liên kết 2 chiều `BR-10`) |
| **2.1** | `projects/[projectId]/custom-fields/route.ts` | `GET`, `POST` | `withApiAuth` |
| **2.1** | `projects/[projectId]/custom-fields/[fieldId]/route.ts` | `PATCH`, `DELETE` | `withApiAuth` (`DELETE` chỉ `isArchived = true` `EC-12`) |
| **2.1** | `projects/[projectId]/workflows/route.ts` | `GET`, `POST` | `withApiAuth` (4 mẫu ngành `BR-18`) |
| **2.1** | `projects/[projectId]/workflows/migrate/route.ts` | `POST` | `withApiAuth` (`Status Migration Wizard`) |
| **2.1** | `projects/[projectId]/recurring-rules/route.ts` | `GET`, `POST` | `withApiAuth` |
| **2.1** | `projects/[projectId]/recurring-rules/[ruleId]/route.ts` | `PATCH`, `DELETE` | `withApiAuth` |
| **2.1** | `projects/[projectId]/migrate-external/route.ts` | `POST` | `withApiAuth` (`Jira/Trello/Asana`) |
| **2.1** | `projects/[projectId]/workload/route.ts` | `GET` | `withApiAuth` (tổng hợp Workload Heatmap) |
| **2.2** | `working-calendars/route.ts` | `GET`, `POST`, `PATCH` | `withApiAuth` (`ADMIN` sửa lịch nghỉ lễ VN) |
| **2.2** | `uploads/sessions/route.ts` | `POST` | `withApiAuth` (`Idempotency-Key 72h` `EC-01`) |
| **2.2** | `uploads/sessions/[sessionId]/route.ts` | `HEAD`, `GET`, `DELETE` | `withApiAuth` (kiểm tra chủ sở hữu phiên) |
| **2.2** | `uploads/sessions/[sessionId]/chunk/route.ts` | `PUT` | `withApiAuth` (nhận mảnh `1MB` + Magic Bytes) |
| **2.2** | `tickets/[ticketId]/acceptance-pdf/route.ts` | `POST`, `GET` | `withApiAuth` (sinh PDF + đẩy `Zalo ZNS`) |
| **2.2** | `tickets/track/[code]/csat/route.ts` | `POST` | **Public Allowlist #10** (Rate Limit + Magic/Code + `UNIQUE`) |
| **2.2** | `portal/b2b/tickets/route.ts` | `GET` | **Public Allowlist #11** (Xác thực `X-Portal-Api-Key` SHA-256) |
| **2.2** | `portal/b2b/organizations/route.ts` | `GET`, `POST` | `withApiAuth` (chỉ `ADMIN` quản trị đối tác B2B) |
| **2.2** | `portal/faq/route.ts` | `GET`, `POST` | **Public Allowlist #12** (`GET` công khai; `POST` kiểm `withApiAuth` `ADMIN`) |
| **2.2** | `webhooks/git/[provider]/route.ts` | `POST` | **Public Allowlist #13** (Fail-Closed `HMAC-SHA256` / `GitLab Token`) |

> **Ghi chú tổng số `KS-02` sau Bước `2.2`:** Hiện hữu `75` routes (`9` public + `66` protected) + Bước `2.1` (`18` protected) + Bước `2.2` (`6` protected + `4` public mới: `tickets/track/[code]/csat`, `portal/b2b/tickets`, `portal/faq`, `webhooks/git/[provider]` — lưu ý `/api/portal/faq` chỉ mở `GET` công khai còn `POST` xác thực `ADMIN` nội bộ) = **`103` routes (`13` public allowlist + `90` protected `withApiAuth`)**. Cả `src/middleware.ts` và `tests/unit/api-auth-coverage.test.ts` phải được đồng bộ chính xác ở từng bước (`2.1`: `93` routes = `9 + 84`; `2.2`: `103` routes = `13 + 90`).

### 5.2. Ma Trận Phân Công Tệp (`File Ownership Matrix` — Không Chồng Chéo Khi Chạy Song Song)

| Bước | Agent | Phạm Vi Tệp Độc Quyền Sở Hữu (Cấm Bước Khác Sửa Chéo) |
|---|---|---|
| **2.1** | `senior-developer` | `prisma/schema.prisma`, `prisma/migrations/20261207_wave2_gantt_field_sla_g2/*`, `src/lib/pg17-bootstrap.ts`, `src/lib/{timelog-engine,doc-sync-engine,docx-generator,pdf-generator,custom-fields,workflow-templates,recurring-engine,external-migrator}.ts`, `src/contracts/wave2-plan06.ts`, `18` routes PLAN-06, `tests/unit/wave2-plan06-*.test.ts` |
| **2.2** | `senior-developer` | `src/lib/{sla-calendar,chunked-upload,acceptance-pdf,csat-engine,git-webhook}.ts`, `src/contracts/wave2-plan07-08.ts`, cập nhật `src/contracts/openapi-generator.ts` + `public/openapi.json`, `src/middleware.ts`, `10` routes PLAN-07/08, `tests/unit/wave2-plan07-08-*.test.ts`, `tests/unit/api-auth-coverage.test.ts` |
| **3.1** *(∥ 3.2, 3.3)* | `junior-developer` | `src/components/gantt/*`, `src/components/calendar/*`, `src/components/workload/*`, `src/components/docs/*`, `src/components/timesheet/*`, `src/components/board/{custom-fields-editor,status-migration-wizard,field-conflict-merge-dialog}.tsx`, `src/components/mobile/{vertical-agenda-timeline,quick-mobile-worklog,one-tap-contact-sheet}.tsx`, trang `/projects/[projectId]/{gantt,calendar,workload,docs,timesheet}/*` |
| **3.2** *(∥ 3.1, 3.3)* | `senior-developer` | Toàn bộ `mobile/**` (`Mobile.Core`, `Mobile`, `Mobile.HeadlessTests`), `desktop/{main,preload,timer-pill,security-policy}.js`, `src/lib/sop-offline-cache.ts`, `src/components/desktop/{offline-sop-drawer,floating-timer-bridge}.tsx`, `tests/unit/electron-timer-and-sop.test.ts` |
| **3.3** *(∥ 3.1, 3.2)* | `junior-developer` | `src/app/portal/tickets/[trackingCode]/page.tsx` (tách `< 250` dòng), `src/components/portal/*`, `src/app/portal/b2b/page.tsx`, `src/app/portal/faq/page.tsx`, `code-graph/CODE-GRAPH.md` v3.0 |

---

## 6. Danh Mục Kiểm Tra Nghiệm Thu Cổng `GATE G2` (`Traceability`)

Mọi hạng mục trong TDD này ánh xạ 1-1 tới tiêu chí nghiệm thu của `GATE G2`:
1. **`TimeLog` đơn phiên (`BR-06`):** `50` requests đồng thời → đúng `1` phiên hoạt động, `0%` sai số; khóa sổ `TimesheetApproval` trả `HTTP 423`.
2. **`Gantt Canvas 60 FPS`:** Cuộn ảo WBS 4 tầng + `<canvas>` HiDPI `DAG`/`Critical Path`/`Baseline`, chặn chu trình `EC-03` & cầu nối `EC-06`.
3. **`Project Docs @Task` (`BR-10`):** Cập nhật live `< 200ms`, bôi đen tạo Task `2s`, xuất `.docx/.pdf` sạch, `0` lỗi `404`.
4. **Diễn tập Hầm B3 `4 giờ` (`PLAN-07`):** `SQLite WAL` lưu `20` cập nhật + `10` ảnh GPS (`SkiaSharp 2.88.9`, `0` rác LOH `G009`, `TickCount64` bắt chỉnh giờ `> 5 phút`) + `2` chữ ký số; `ChunkedUploadClient 1MB` nối lại từ `60%` không nhân bản (`Idempotency-Key 72h`).
5. **`Field Solar 16.2:1` (`G008`):** `ClipToBounds="True"` trên mọi Card bo góc, `100% KztekComponentAvalonia` (`Rule R9`), `Avalonia.Headless.XUnit` PASS.
6. **`Desktop Floating Timer & SOP`:** Cửa sổ `190×36px` `focusable: false` (`No Focus Steal`), `Snap-to-Edge`, `setOverlayIcon`, `Offline SOP Cache` (`IndexedDB`).
7. **`Portal 2.0 SLA & CSAT & Git PR`:** `Visual SLA Stepper 5 Bước` `< 15s`, tính `SLA` trừ nghỉ lễ VN (`EC-04`) + `PAUSE` (`BR-09`), Biên bản PDF + `Zalo ZNS`, `CSAT ≤ 2 sao` tự `REOPEN` `< 2s` (`BR-15`), `Git PR Webhook` (`HMAC`) đóng Task `< 3s`.
8. **Chất lượng mã nguồn & An ninh:** `0` file UI ≥ 300 dòng, `0` `!important`, `OpenAPI 3.1.0` `0-drift`, `103/103` API routes Zero-Trust, `OWASP 10/10`, `STRIDE 6/6`, `COUNT([TEST]) = 0`.
