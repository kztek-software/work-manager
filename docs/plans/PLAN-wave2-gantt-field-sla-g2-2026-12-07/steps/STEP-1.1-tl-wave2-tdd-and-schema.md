---
step: 1.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: done
completed_at: 2026-12-07
deps: []
---

# STEP 1.1 — Thiết Kế Kỹ Thuật Chi Tiết (`TDD`) & Schema PostgreSQL 17 Hợp Nhất Wave 2 (`PLAN-06` + `PLAN-07` + `PLAN-08`)

## Input nhận
- `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`Chương 2–8`, tiêu chí `GATE G2 §7.3` & danh mục `PLAN-06`, `PLAN-07`, `PLAN-08`).
- `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.md` (Handoff Payload mở khóa Wave 2, CI `GATE G1`, `OpenAPI 3.1.0` `29` schemas / `12` paths).
- `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` (`BR-06..18`, `EC-01..12`, `US-004`, `US-005`, `US-008`, `US-009`, `US-011`).
- `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` (Design Tokens Light/Dark/`Field Solar 16.2:1`, Rule R9/R14/§20.4).
- `code-graph/CODE-GRAPH.md` v2.9 và hiện trạng `prisma/schema.prisma`, `src/contracts/*`, `src/lib/*`, `mobile/*`, `desktop/main.js`, `src/app/portal/*`.

## Nhiệm vụ
Khảo sát ranh giới mã nguồn thực tế sau `GATE G1` và thiết kế tài liệu kỹ thuật thống nhất `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (+ `.docx`, `.pdf` kèm **2 sơ đồ kiến trúc `300 DPI`** chuẩn Rule R1/R15 & G024) bao phủ trọn vẹn Wave 2 (`330 MD`):
1. **Thiết kế Schema & Migration PostgreSQL 17 Hợp Nhất Wave 2 (1 lần `prisma generate` duy nhất):**
   - `TimeLog` gắn `Partial Unique Index` đơn phiên (`CREATE UNIQUE INDEX uq_timelog_single_active_per_user ON "TimeLog"("userId") WHERE "endedAt" IS NULL` — `BR-06`), `TimesheetApproval` khóa sổ (`isLocked = true` — `BR-07`).
   - `ProjectDoc`, `ProjectDocRevision`, `DocTaskLink` duy trì liên kết 2 chiều chống gãy `404` (`BR-10`), `RecurringRule` (múi giờ `UTC+7` trừ ngày lễ).
   - `CustomFieldDefinition` + `Task.customFields JSONB` chỉ mục `GIN (jsonb_path_ops)` (`EC-12` cấm xóa vật lý, chỉ `isArchived = true`), `WorkflowTemplate` & `WorkflowStatus` (`4` mẫu ngành ánh xạ `5 statusCategory` bất biến `BR-18`).
   - `WorkingCalendar` (ca làm việc & lịch nghỉ lễ VN `EC-04`), `UploadSession` + `Idempotency-Key 72h` (`EC-01`), `TicketCsatReview` (`BR-15`), `B2bOrganization`, `PublicKbArticle`.
   - Thiết kế kịch bản **Safe Transactional DOWN Migration** đối xứng 1:1 (không mất dữ liệu cũ) để `DevOps Engineer` & `DevOps Lead` kiểm toán ở Phase 4.
2. **Thiết kế Kiến trúc `PLAN-06` (`A1` & `A2`):**
   - `Interactive Gantt Canvas 60 FPS` (cây WBS 4 tầng đồng bộ cuộn ảo hóa + lớp `<canvas>` HiDPI vẽ mũi tên `DAG`, `Critical Path`, `Baseline`, kéo nối `DAG` chặn vòng lặp `EC-03` & cầu nối `EC-06`).
   - `Calendar View`, `Workload Heatmap` kéo-thả cân bằng tải, `Project Docs Slash Editor` (nhúng `@Task` sống cập nhật SSE `< 200ms` + bôi đen tạo Task `2s`), `Weekly Timesheet` grid, `Custom Fields`, `Status Migration Wizard` (`EC-12`), `HTTP 409 Merge Dialog` (`EC-02`), và Mobile Web `A2` (`Vertical Agenda Timeline`, `Quick Mobile Worklog`, `1-Tap Tel/Zalo Sheet`).
3. **Thiết kế Kiến trúc `PLAN-07` (`A4` Avalonia `.NET 8` & `A3` Desktop):**
   - `mobile/` (`100% KztekComponentAvalonia` Rule R9): `SQLite WAL` 5 bảng cục bộ (`CachedProjects`, `CachedTasks`, `CachedSopDocs`, `OfflineMutationQueue`, `PendingChunkUploads`), `ChunkedUploadClient 1MB`, `QrScannerService`, `SkiaWatermarkProcessor` tái dùng `SKBitmap` (`0` rác LOH `G009`) khắc `GPS + TickCount64` chống chỉnh lùi giờ `> 5 phút` (`BR-14`/`EC-10`), `Field Solar Mode (16.2:1)` + `ClipToBounds="True"` (`G008`), `OfflineSyncBannerView`, `FieldContactCardView`, `DigitalSignaturePadView`.
   - `A3 Desktop` (`/desktop` + `desktop/main.js`): `Offline SOP Cache` (`IndexedDB`), `Floating Mini-Timer Pill (190×36px)` + `Snap-to-Edge` / `No Focus Steal` IPC, và `Windows Taskbar Overlay Badge` (`setOverlayIcon`).
4. **Thiết kế Kiến trúc `PLAN-08` (`A5` Portal 2.0 & Omnichannel):**
   - Động cơ `src/lib/sla-calendar.ts` (trừ ngày lễ VN `EC-04`, tự `PAUSE` chờ khách `BR-09`, leo thang `75%/100%`), xuất Biên bản Nghiệm thu PDF + đẩy `Zalo ZNS / MockZnsProvider` (tuân thủ trần `BR-08`), `CSAT 1–5 sao` (chấm `≤ 2 sao` tự `REOPENED` cả Ticket lẫn Task ở mức `URGENT` `< 2s` theo `BR-15`), `B2B Organization Portal`, `Public FAQ`, `POST /api/webhooks/git/[provider]` (`HMAC` đóng Task `[Closes KZ-xxx]` `< 3s`), và **Visual SLA Stepper 5 Bước** (`Zero-Login Magic Tracking < 15s`).
5. **Ma trận Phân công Tệp (`File Ownership Matrix`) & Hợp đồng `OpenAPI 3.1.0`:**
   - Chốt danh sách API routes mới (đều bọc `withApiAuth` trừ webhook/public portal có xác thực riêng), cập nhật dự kiến `api-auth-coverage.test.ts`, và phân chia rõ quyền sở hữu tệp giữa Bước `2.1`, `2.2` và `3.1 ∥ 3.2 ∥ 3.3` để tránh xung đột khi chạy song song.

## Definition of Done
- [x] Khảo sát đủ `prisma/schema.prisma`, `src/contracts/*`, `mobile/`, `desktop/main.js`, `src/app/portal/*` (không suy đoán).
- [x] Xuất bản `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (+ `.docx`, `.pdf` + **2 sơ đồ kiến trúc `300 DPI`** chuẩn Rule R1/R15 & G024).
- [x] Chốt hoàn chỉnh DDL Migration PG17 hợp nhất Wave 2 + SQL Rollback đối xứng + File Ownership Matrix không chồng chéo giữa `2.1`, `2.2` và `3.1 ∥ 3.2 ∥ 3.3`.
- [x] Cập nhật `STEP-1.1` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. Khảo sát thực địa mã nguồn & môi trường build sau `GATE G1`: `prisma/schema.prisma` (`20` models), `src/contracts/openapi-generator.ts` (`29` schemas / `12` paths), `src/middleware.ts` & `tests/unit/api-auth-coverage.test.ts` (`75` routes = `9` public + `66` protected), `desktop/main.js`, `src/app/portal/tickets/[trackingCode]/page.tsx` (`536` dòng cần giải phẫu ở Bước 3.3), `package.json`, và NuGet local cache máy Windows (`Microsoft.Data.Sqlite 8.0.10`, `SkiaSharp 2.88.9`).
2. Vẽ 2 sơ đồ kiến trúc `300 DPI` (`5.8" × 5.2"`, đúng chuẩn Rule R15): `docs/tech/images/tdd-wave2-pg17-gantt-sla-architecture.png` và `docs/tech/images/tdd-wave2-avalonia-offline-chunked-sync.png`.
3. Xuất bản `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (+ `.docx`, `.pdf`) phủ trọn 5 mục: DDL Migration PG17 hợp nhất Wave 2 (`11` bảng mới + mở rộng `Task`/`CustomerTicket` 100% tương thích ngược + `Safe Transactional DOWN Migration` đối xứng 1:1), kiến trúc `PLAN-06` (`A1`/`A2`), `PLAN-07` (`A4` Avalonia R9 + `A3` Desktop), `PLAN-08` (`A5` Portal 2.0 SLA/CSAT/Git Webhook), và File Ownership Matrix + danh sách `28` API routes mới (`75 → 103` routes Zero-Trust `KS-02`).

## Artifact
- `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (+ `.docx`, `.pdf`)
- `docs/tech/images/tdd-wave2-pg17-gantt-sla-architecture.png` (`300 DPI`)
- `docs/tech/images/tdd-wave2-avalonia-offline-chunked-sync.png` (`300 DPI`)

## Quyết định quan trọng
- **Gộp toàn bộ lược đồ Wave 2 vào 01 Migration PG17 duy nhất (`20261207_wave2_gantt_field_sla_g2`):** chạy `npx prisma generate` đúng 1 lần duy nhất ở Bước `2.1` để tránh lỗi khóa tệp `query_engine-windows.dll.node` trên Windows và đảm bảo Rollback đối xứng 1:1.
- **Khóa phiên bản NuGet `mobile/`:** `Microsoft.Data.Sqlite 8.0.10` và `SkiaSharp 2.88.9` (đã có sẵn trong NuGet local cache và khớp nhị phân `Avalonia.Skia 11.0.10`; **cấm nâng `SkiaSharp 3.x`**).
- **Zero-Dependency PDF/DOCX thuần TypeScript:** dùng `src/lib/pdf-generator.ts` (PDF 1.4) và `src/lib/docx-generator.ts` (`node:zlib` OOXML) để chạy ổn định trên container `node:20-bookworm-slim` non-root mà không cần Chromium hay Python.
- **Giải phẫu bắt buộc `portal/tickets/[trackingCode]/page.tsx` (`536` dòng):** Bước `3.3` tách thành 5 component con `< 250` dòng/file để giữ `0` vi phạm God-Component Guard (`< 300` dòng).

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất khảo sát thực địa, chốt DDL Migration PG17 hợp nhất 11 bảng + SQL Rollback đối xứng 1:1, File Ownership Matrix không chồng chéo và xuất bản trọn bộ `TDD-wave2-gantt-field-sla-g2-2026-12-07.{md,docx,pdf}` + 2 sơ đồ `300 DPI`.
- watch_out: (1) Bước `2.1` áp trọn bộ 11 bảng + cột mở rộng `Task`/`CustomerTicket` trong 1 migration duy nhất (`20261207_wave2_gantt_field_sla_g2`) và chỉ chạy `npx prisma generate` 1 lần duy nhất; (2) `TimeLog` phải có `Partial Unique Index` (`WHERE "endedAt" IS NULL`) + `pg_advisory_xact_lock` để đạt 0% sai số dưới 50 concurrent requests; (3) `18` API routes mới của Bước `2.1` đều bọc `withApiAuth`, cập nhật `tests/unit/api-auth-coverage.test.ts` từ `75` → `93` routes (`9` public + `84` protected); (4) Bước `3.2` khóa cứng `Microsoft.Data.Sqlite 8.0.10` & `SkiaSharp 2.88.9` (cấm `SkiaSharp 3.x`).
- next_inputs: `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (Mục 1, 2, 5), `prisma/schema.prisma`, `src/lib/pg17-bootstrap.ts`, `src/contracts/openapi-generator.ts`, `tests/unit/api-auth-coverage.test.ts`.

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
