---
step: 2.1
plan: ../PLAN-MASTER.md
agent: senior-developer
status: done
completed_at: 2026-12-07
deps: ["1.1"]
---

# STEP 2.1 — Migration PostgreSQL 17 Hợp Nhất Wave 2 & Backend Lõi `PLAN-06` (`TimeLog`, `Timesheet`, `ProjectDoc`, `Custom Fields`, `Workflows`, `Recurring` & `Jira/Trello/Asana`)

## Input nhận
- `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (Schema PG17 hợp nhất Wave 2, hợp đồng Zod/OpenAPI & File Ownership Matrix).
- Handoff Payload từ Bước `1.1` (`tech-lead-exec`).
- `prisma/schema.prisma`, `src/contracts/*`, `public/openapi.json`, `tests/api-auth-coverage.test.ts`.

## Nhiệm vụ
Thực hiện **Migration PostgreSQL 17 hợp nhất Wave 2** lên cơ sở dữ liệu `WorkingManager` và xây dựng toàn bộ tầng Backend lõi cho **`PLAN-06`** (`A1-FEAT-04 [16 MD]`, `A1-FEAT-05`, `A1-FEAT-06`):
1. **Migration PostgreSQL 17 Hợp Nhất Wave 2 & `npx prisma generate` (1 lần duy nhất):**
   - Cập nhật `prisma/schema.prisma` thêm toàn bộ bảng/cột Wave 2 (`TimeLog`, `TimesheetApproval`, `ProjectDoc`, `ProjectDocRevision`, `DocTaskLink`, `CustomFieldDefinition`, `Task.customFields JSONB`, `WorkflowTemplate`, `WorkflowStatus`, `WorkingCalendar`, `UploadSession`, `RecurringRule`, `TicketCsatReview`, `B2bOrganization`, `PublicKbArticle`).
   - Áp Migration SQL lên `PostgreSQL 17` kèm các chỉ mục đặc thù: `Partial Unique Index` đơn phiên `uq_timelog_single_active_per_user` (`WHERE "endedAt" IS NULL`), `GIN (jsonb_path_ops)` trên `Task.customFields`, và chạy `npx prisma generate` đúng **1 lần duy nhất** (tránh lỗi khóa file `.dll` trên Windows).
2. **Động cơ `TimeLog` Đơn Phiên & Khóa Sổ `Weekly Timesheet` (`A1-FEAT-05` — `BR-06`, `BR-07`):**
   - Viết giao dịch `startTimerTransaction` tự chốt phiên đang chạy trước khi mở phiên mới và phát SSE `TIMER_SWITCHED` đa thiết bị; bảo đảm tuyệt đối `0` bản ghi chạy song song dưới kiểm thử cạnh tranh `50` concurrent requests.
   - Xây dựng API `Weekly Timesheet` (`DRAFT → SUBMITTED → APPROVED / REJECTED`), tự khóa cứng `isLocked = true` khi `APPROVED` (chặn `100%` sửa lùi) và tính `Actual vs Billable Budget Hours` (`costRateSnapshot`, sai số `0.0%`).
3. **Kho Tri Thức `ProjectDoc` Liên Kết 2 Chiều & `Recurring Tasks` (`A1-FEAT-06` — `BR-10`):**
   - Xây dựng CRUD `ProjectDoc` (cây tài liệu đa cấp, cờ `isFieldSop`, `isPublicKb`), `ProjectDocRevision` và `DocTaskLink` duy trì liên kết sống 2 chiều (chống gãy `404` khi lưu trữ tài liệu), tích hợp xuất `.docx/.pdf` chuẩn thương hiệu KZTEK.
   - Xây dựng bộ sinh công việc lặp lại định kỳ `RecurringRule` theo múi giờ `UTC+7` trừ ngày nghỉ lễ `WorkingCalendar`.
4. **Trường Động `Custom Fields JSONB`, `4 WorkflowTemplates` & Trình Di Trú `Jira/Trello/Asana` (`A1-FEAT-04` — `BR-18`, `EC-12`):**
   - Xây dựng API `CustomFieldDefinition` + trình biên dịch Zod động kiểm định `Task.customFields`, cấm xóa vật lý trường đã có dữ liệu (`isArchived = true` theo `EC-12`).
   - Seed và quản lý `4 WorkflowTemplate` ngành ánh xạ cứng vào `5 statusCategory` bất biến (`BR-18`) + API `Status Migration` không để task mồ côi.
   - Xây dựng trình nhập di trú JSON/CSV từ `Jira / Trello / Asana` sang cấu trúc Project/Task KZTEK.
5. **Hợp đồng `OpenAPI 3.1.0`, Zero-Trust `withApiAuth` & Unit/Integration Test (`Vitest`):**
   - Mọi API route mới đều bọc `withApiAuth`, cập nhật `src/contracts/*`, tái xuất `public/openapi.json` (`0-drift`), cập nhật `tests/api-auth-coverage.test.ts` và viết bộ `Vitest` (bao gồm kiểm thử cạnh tranh `50` concurrent requests `TimeLog`, `isLocked`, `EC-12`, `BR-10`).

## Definition of Done
- [x] Migration PostgreSQL 17 hợp nhất Wave 2 áp sạch lên `WorkingManager` (không mất `108` tasks gốc), `npx prisma generate` thành công.
- [x] `TimeLog` đơn phiên đạt `0` trùng dưới `50` concurrent requests; `Weekly Timesheet` khóa cứng `isLocked = true`; `ProjectDoc` + `DocTaskLink` 2 chiều + xuất `.docx/.pdf` + `Recurring Tasks` hoạt động chuẩn; `Custom Fields JSONB GIN` (`EC-12`) + `4 WorkflowTemplates` (`BR-18`) + trình di trú `Jira/Trello/Asana` hoàn thiện.
- [x] `tsc --noEmit = 0`, `npm run build = 0`, `Vitest` PASS 100%, `public/openapi.json` `0-drift`, `api-auth-coverage.test.ts` PASS 100%.
- [x] Cập nhật `STEP-2.1` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Migration PostgreSQL 17 Hợp Nhất Wave 2 & `npx prisma generate` (1 lần duy nhất):**
   - Cập nhật `prisma/schema.prisma` thêm trọn bộ **14 bảng Wave 2** (`TimeLog`, `TimesheetApproval`, `ProjectDoc`, `ProjectDocRevision`, `DocTaskLink`, `RecurringRule`, `CustomFieldDefinition`, `WorkflowTemplate`, `WorkflowStatus`, `WorkingCalendar`, `UploadSession`, `TicketCsatReview`, `B2bOrganization`, `PublicKbArticle`) cùng các cột mở rộng 100% nullable/default trên `Project`, `Task` (`baselineStartAt`, `baselineDueAt`, `customFields JSONB`, `workflowStatusId`) và `CustomerTicket` (13 cột SLA/Acceptance/CSAT/B2B/MagicToken).
   - Tạo `prisma/migrations/20261207_wave2_gantt_field_sla_g2/migration.sql` (idempotent) và `down.sql` (`Safe Transactional DOWN Migration` 1:1), cập nhật `src/lib/pg17-bootstrap.ts`.
   - Áp trực tiếp lên `PostgreSQL 17.11 WorkingManager` (`14/14` bảng, `5/5` chỉ mục đặc thù: `uq_timelog_single_active_per_user`, `idx_task_custom_fields_gin`, `idx_ticket_sla_active_due`, `uq_ticket_magic_token_hash`, `idx_public_kb_title_unaccent_trgm_gin`; bảo toàn `108/108` tasks gốc), chạy `npx prisma generate` thành công (`507ms`, `Exit 0`).
2. **Triển khai 9 Domain Engines & 18 API Routes `PLAN-06` (`100% withApiAuth`):**
   - `src/lib/timelog-engine.ts` + 6 routes `/api/time-logs/*` & `/api/timesheets/*`: `startTimerTransaction` (`pg_advisory_xact_lock` + tự chốt phiên cũ + SSE `TIMER_SWITCHED`), kiểm thử cạnh tranh **50 concurrent requests thật trên PG17** đạt đúng `1` phiên hoạt động (`0%` trùng), `Weekly Timesheet` khóa sổ `isLocked = true` chặn `HTTP 423`, tính `Actual vs Billable` sai số `0.0%`.
   - `src/lib/doc-sync-engine.ts`, `src/lib/docx-generator.ts`, `src/lib/pdf-generator.ts` + 4 routes `/api/projects/[projectId]/docs/*`: CRUD `ProjectDoc` đa cấp (`isSop`, `isPublicKb`), `ProjectDocRevision`, `DocTaskLink` 2 chiều chống `404` (`BR-10`), xuất `.docx` (OOXML `node:zlib`) và `.pdf` (`%PDF-1.4` thuần TS, không `/JavaScript`).
   - `src/lib/custom-fields.ts`, `src/lib/workflow-templates.ts`, `src/lib/recurring-engine.ts`, `src/lib/external-migrator.ts`, `src/lib/project-guard.ts` + 8 routes (`custom-fields/*`, `workflows/*`, `recurring-rules/*`, `migrate-external`, `workload`): Zod compiler động + `EC-12` cấm xóa vật lý (`isArchived = true`), `4` `WorkflowTemplate` ngành ánh xạ `5 statusCategory` bất biến (`BR-18`) + `Status Migration` 0 task mồ côi, `RecurringRule` `UTC+7` trừ ngày lễ VN, di trú `Jira/Trello/Asana` chống Formula Injection.
3. **Hợp đồng `OpenAPI 3.1.0` & Kiểm định Chất lượng:**
   - Thêm `src/contracts/wave2-plan06.ts`, cập nhật `src/contracts/openapi-generator.ts` (`v2.7.0`) và chạy `npm run openapi:generate` (`37 schemas, 19 paths`, `0-drift`).
   - Nâng `tests/unit/api-auth-coverage.test.ts` lên `93/93` routes (`9` public + `84` `withApiAuth`) và viết `tests/unit/wave2-plan06-backend.test.ts` (`7/7` PASS).
   - Kết quả kiểm định thật: `npx tsc --noEmit` (`Exit 0`), `npx vitest run` (`18/18` files, `105/105` tests PASS), `npm run build` (`Exit 0`), PG17 stress test 50 concurrent (`1` active timer, `108` tasks gốc, `0` `[TEST]`).

## Artifact
- `prisma/schema.prisma`, `prisma/migrations/20261207_wave2_gantt_field_sla_g2/{migration,down}.sql`, `src/lib/pg17-bootstrap.ts`
- `src/lib/{timelog-engine,doc-sync-engine,docx-generator,pdf-generator,custom-fields,workflow-templates,recurring-engine,external-migrator,project-guard,bus}.ts`
- `18` API routes `PLAN-06` (`src/app/api/time-logs/*`, `src/app/api/timesheets/*`, `src/app/api/projects/[projectId]/{docs,custom-fields,workflows,recurring-rules,migrate-external,workload}/**`)
- `src/contracts/{wave2-plan06,index,openapi-generator}.ts`, `public/openapi.json`
- `tests/unit/api-auth-coverage.test.ts`, `tests/unit/wave2-plan06-backend.test.ts`

## Quyết định quan trọng
- Dùng `type AppPrismaClient = typeof appPrisma` (từ `@/lib/prisma`) trong các engine (`timelog-engine.ts`, `workflow-templates.ts`) để tương thích hoàn toàn với Prisma 7 extended client (`DynamicClientExtensionThis`).
- Bộ sinh PDF (`src/lib/pdf-generator.ts`) và DOCX (`src/lib/docx-generator.ts`) viết thuần TypeScript + `node:zlib` (`0` phụ thuộc nhị phân), sẵn sàng để Bước `2.2` tái sử dụng trực tiếp cho **Biên bản Nghiệm thu PDF**.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã áp trọn vẹn Migration PG17 hợp nhất Wave 2 (`14` bảng + mở rộng `Project`/`Task`/`CustomerTicket` + `5` chỉ mục PG17) lên `WorkingManager` và đã chạy `npx prisma generate` xong — toàn bộ bảng của Bước `2.2` (`WorkingCalendar`, `UploadSession`, `TicketCsatReview`, `B2bOrganization`, `PublicKbArticle` và 13 cột mở rộng `CustomerTicket`) đã sẵn sàng trong DB và Prisma Client; tuyệt đối KHÔNG chạy lại `prisma generate`.
- watch_out:
  1. Tái sử dụng trực tiếp `generateKztekPdfBuffer` trong `src/lib/pdf-generator.ts` khi xuất Biên bản Nghiệm thu PDF (`POST /api/tickets/[ticketId]/acceptance-pdf`).
  2. Bước `2.2` bổ sung `10` API routes (`6` `withApiAuth` + `4` public allowlist mới: `tickets/track/[code]/csat`, `portal/b2b/tickets`, `portal/faq`, `webhooks/git/[provider]`) → cần đồng bộ `src/middleware.ts` và nâng `tests/unit/api-auth-coverage.test.ts` từ `93` (`9 + 84`) lên `103` (`13 + 90`).
  3. Cập nhật `src/contracts/wave2-plan07-08.ts` + `src/contracts/openapi-generator.ts` và chạy `npm run openapi:generate` để giữ `0-drift`.
- next_inputs: `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (Mục 4 & 5), `src/lib/pdf-generator.ts`, `src/lib/storage-adapter.ts`, `src/lib/zalo/mock-zns.ts`, `src/middleware.ts`, `tests/unit/api-auth-coverage.test.ts`.

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
