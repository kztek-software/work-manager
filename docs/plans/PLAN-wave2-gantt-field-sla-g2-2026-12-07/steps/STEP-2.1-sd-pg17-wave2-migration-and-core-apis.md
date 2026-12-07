---
step: 2.1
plan: ../PLAN-MASTER.md
agent: senior-developer
status: todo
completed_at: null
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
- [ ] Migration PostgreSQL 17 hợp nhất Wave 2 áp sạch lên `WorkingManager` (không mất `108` tasks gốc), `npx prisma generate` thành công.
- [ ] `TimeLog` đơn phiên đạt `0` trùng dưới `50` concurrent requests; `Weekly Timesheet` khóa cứng `isLocked = true`; `ProjectDoc` + `DocTaskLink` 2 chiều + xuất `.docx/.pdf` + `Recurring Tasks` hoạt động chuẩn; `Custom Fields JSONB GIN` (`EC-12`) + `4 WorkflowTemplates` (`BR-18`) + trình di trú `Jira/Trello/Asana` hoàn thiện.
- [ ] `tsc --noEmit = 0`, `npm run build = 0`, `Vitest` PASS 100%, `public/openapi.json` `0-drift`, `api-auth-coverage.test.ts` PASS 100%.
- [ ] Cập nhật `STEP-2.1` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `prisma/schema.prisma` & `prisma/migrations/*_wave2_gantt_field_sla/*`
- `src/lib/timelog.ts`, `src/lib/timesheet.ts`, `src/lib/project-docs.ts`, `src/lib/recurring-tasks.ts`, `src/lib/custom-fields.ts`, `src/lib/workflow-templates.ts`, `src/lib/migration-importers.ts`
- Các API routes trong `src/app/api/timelogs/*`, `src/app/api/timesheets/*`, `src/app/api/projects/[projectId]/docs/*`, `src/app/api/projects/[projectId]/custom-fields/*`, `src/app/api/projects/[projectId]/workflows/*`, `src/app/api/projects/[projectId]/recurring/*`, `src/app/api/projects/[projectId]/migrate-external/*`
- `src/contracts/*`, `public/openapi.json`, `tests/api-auth-coverage.test.ts`, `tests/wave2-plan06-backend.test.ts`

## Quyết định quan trọng
*(Sẽ ghi nhận sau khi hoàn thành)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Sẽ cập nhật)*
- watch_out: *(Sẽ cập nhật)*
- next_inputs: *(Sẽ cập nhật)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
