---
task: wave2-gantt-field-sla-g2
created: 2026-12-07
updated: 2026-12-07
status: in_progress
workflow: WF-FEATURE
priority: P1
---

# PLAN MASTER: Thực Thi Toàn Bộ 3 Gói Wave 2 (`PLAN-06` + `PLAN-07` + `PLAN-08` = `330 MD`) & Đóng Cổng Nghiệm Thu `GATE G2`

> File này CHỈ chứa tổng quan + trạng thái. Chi tiết từng bước (mô tả đầy đủ, Definition of Done, Handoff Payload, artifact chi tiết) nằm ở `steps/STEP-[N.M]-[tên].md` tương ứng — xem cột "Step file" bên dưới.

## Mô tả
Triển khai trọn vẹn 3 gói tính năng khác biệt hóa và vận hành hiện trường của **Wave 2 (`PLAN-06: 168 MD` + `PLAN-07: 104 MD` + `PLAN-08: 58 MD` = `330 Man-Days`, mức ưu tiên `P1`)** đã được mở khóa sau biên bản phát hành `DEPLOY-wave1-gate-g1-2026-12-06.md`, phủ toàn bộ 5 bề mặt (`A1..A5`) và hướng tới đóng dứt điểm **Cổng Nghiệm Thu `GATE G2` (Field Moat & Omnichannel)**:

1. **Gói `PLAN-06` — Interactive Gantt Canvas 60 FPS, TimeLog Đơn Phiên, Timesheet, Project Docs 2 Chiều, Custom Fields/Workflows & Mobile Web A2 (`168 MD` — `A1-FEAT-04 [16 MD]`, `A1-FEAT-05`, `A1-FEAT-06`, `A1-UI-04`, `A1-UI-05`, `A1-UX-03`, `A2-FEAT/UI/UX-03 [22 MD]`):**
   - Áp **Migration PostgreSQL 17 hợp nhất Wave 2** lên `WorkingManager` (chạy `npx prisma generate` đúng 1 lần duy nhất tránh khóa file Windows): `TimeLog` gắn `Partial Unique Index` đơn phiên (`BR-06`), `TimesheetApproval` khóa sổ (`BR-07`), `ProjectDoc` / `ProjectDocRevision` / `DocTaskLink` 2 chiều (`BR-10`), `CustomFieldDefinition` + `Task.customFields JSONB GIN` (`EC-12` cấm xóa vật lý), `WorkflowTemplate` / `WorkflowStatus` (4 mẫu ngành `BR-18`), `RecurringRule`, và trình di trú `Jira/Trello/Asana`.
   - Xây dựng giao diện `Interactive Gantt Canvas 60 FPS` (WBS 4 tầng + `<canvas>` HiDPI vẽ mũi tên `DAG`, `Critical Path`, `Baseline`, kéo nối `DAG` chặn vòng lặp `EC-03` & cầu nối `EC-06`), `Calendar View`, `Workload Heatmap` kéo-thả cân bằng tải, `Project Docs Slash Editor` (nhúng `@Task` sống + bôi đen tạo Task `2s`), `Weekly Timesheet` grid, `Custom Fields` & `Status Migration Wizard` (`EC-12`), `HTTP 409 Merge Dialog` (`EC-02`), và Mobile Web `A2` (`Vertical Agenda Timeline`, `Quick Mobile Worklog` & `1-Tap Tel/Zalo Sheet`).

2. **Gói `PLAN-07` — Native Mobile Avalonia `.NET 8` Offline-First Hầm B3, GPS Watermark, Field Solar `16.2:1`, Chữ Ký Số & Desktop Floating Timer (`104 MD` — `A4-FEAT/UI/UX-03`, `A3-FEAT/UI/UX-03`):**
   - Nâng cấp `mobile/` (`.NET 8` Avalonia chuẩn `KztekComponentAvalonia` Rule R9): `SQLite WAL` 5 bảng cục bộ + `OfflineMutationQueue`, `ChunkedUploadClient 1MB` + `Idempotency-Key 72h` (`EC-01`), `QrScannerService`, `SkiaWatermarkProcessor` tái dùng `SKBitmap` (`0` rác LOH `G009`) khắc `GPS + TickCount64` chống chỉnh lùi giờ `> 5 phút` (`BR-14`/`EC-10`), `Field Solar Mode (16.2:1)` + `ClipToBounds="True"` (`G008`), `OfflineSyncBannerView`, `FieldContactCardView`, `DigitalSignaturePadView`, và `Mobile.HeadlessTests` PASS.
   - Nâng cấp `A3 Desktop` (`/desktop` + `desktop/main.js`): `Offline SOP Cache` (`IndexedDB`), `Floating Mini-Timer Pill (190×36px)` + `Snap-to-Edge` / `No Focus Steal` IPC, và `Windows Taskbar Overlay Badge` (`setOverlayIcon`).

3. **Gói `PLAN-08` — Customer Portal 2.0, SLA Nghỉ Lễ VN, Biên Bản PDF Zalo ZNS, CSAT Tự `REOPEN`, B2B Portal, Public FAQ & Git PR Webhook (`58 MD` — `A5-FEAT/UI/UX-03`, `A2-UX-03 [8 MD]`):**
   - Backend lõi: `WorkingCalendar` nghỉ lễ VN (`EC-04`) + `src/lib/sla-calendar.ts` (tự `PAUSE` chờ khách `BR-09`, cảnh báo `75%/100%`), `POST/PUT/HEAD /api/uploads/sessions/*` (`Chunked Resumable Upload 1MB` + `Idempotency-Key 72h`), xuất **Biên bản Nghiệm thu PDF** + đẩy qua `Zalo ZNS / MockZnsProvider` (tuân thủ trần `BR-08`), khảo sát **`CSAT 1–5 sao`** (chấm `≤ 2 sao` tự `REOPENED` cả Ticket lẫn Task ở mức `URGENT` theo `BR-15`), `B2B Organization Portal` + `Public FAQ` API, và `POST /api/webhooks/git/[provider]` xác thực `HMAC` tự đóng Task khi merge PR (`[Closes KZ-xxx]`).
   - Giao diện `/portal/tickets/[trackingCode]` với **Visual SLA Stepper 5 Bước**, đồng hồ `SLA` kép `tabular-nums` 4 màu, thẻ xem **Biên bản Nghiệm thu PDF + Ảnh GPS**, khung chấm **`5 Ngôi sao CSAT`** (`Zero-Login Magic Tracking < 15s`), `B2B Organization Portal` (`/portal/b2b`) và kho `Public FAQ` (`/portal/faq`).

## Nguồn yêu cầu
- Yêu cầu gốc: Thực thi trọn bộ 3 gói Wave 2 (`PLAN-06` + `PLAN-07` + `PLAN-08` = `330 MD`) hướng tới đóng cổng **`GATE G2`**.
- Hồ sơ gốc đã duyệt:
  - `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`Chương 2–8`, bảng `GATE G2 §7.3` & Hàng đợi Chương 8)
  - `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.md` (Handoff Payload mở khóa `PLAN-06`, `PLAN-07`, `PLAN-08`, CI `GATE G1` `125` tests, `OpenAPI 3.1.0` `29` schemas / `12` paths)
  - `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` (Design Tokens Light/Dark/Field Solar, Rule R9/R14/§20.4)
  - `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` (`EPIC-02`, `EPIC-03`, `EPIC-04`, `EPIC-05`, `EPIC-07`, `EPIC-08`, `EPIC-09`, `EPIC-11`, `BR-06..18`, `EC-01..12`)
- Workflow: `WF-FEATURE` (Full-Stack PostgreSQL 17 Migration + Web + Mobile Web + Desktop Electron + Mobile Avalonia `.NET 8` — bắt buộc `UX-UI Reflection` 4 trục R1–R4, `/verify-pr`, `/security-audit-stride`, Diễn tập hầm B3 `4 giờ`, `QA Lead Sign-off` và `DevOps Lead Release Approval`).
- Agent chain: `TECH LEAD (TDD & Schema PG17)` → `SENIOR DEV (Migration PG17 + Core APIs PLAN-06)` → `SENIOR DEV (SLA + Chunked Upload + CSAT + Git Webhook)` → `JUNIOR DEV (Gantt + Workload + Docs + Timesheet + A2)` ∥ `SENIOR DEV (Avalonia Offline + GPS + Solar + Desktop Timer)` ∥ `JUNIOR DEV (Portal v2 + CSAT + B2B + CODE-GRAPH)` → `TECH LEAD (Review + STRIDE)` → `UX-UI REFLECTION` ∥ `QA ENGINEER (E2E + B3 Drill)` → `QA LEAD (Gate G2 Sign-off)` → `DEVOPS ENGINEER (CI G2 + INFRA + SDLC Index)` → `DEVOPS LEAD (Gate G2 Release Approval)`.

## Phases & Steps

> **Session isolation (Rule R10, R11, R12 — `GEMINI.md §16.5`):** Mỗi bước ⬜/🔄 chạy tách session qua `invoke_subagent`, tự cập nhật step file (kèm Handoff Payload 3 khóa `do_not_redo`, `watch_out`, `next_inputs`), xuất `.docx` (Rule R1), commit đúng các file thuộc bước đó (KHÔNG `git add -A`, KHÔNG `git push`), rồi cập nhật đúng 1 dòng status ở bảng dưới đây.

### Phase 1: Thiết kế Kỹ thuật Chi tiết (`TDD`) & Schema PostgreSQL 17 Hợp Nhất Wave 2
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 1.1 | Thiết kế `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (+ `.docx`, `.pdf` + 2 sơ đồ `300 DPI`) cho Migration PG17 hợp nhất Wave 2 (`TimeLog` `Partial Unique Index` `BR-06`, `TimesheetApproval`, `ProjectDoc`/`ProjectDocRevision`/`DocTaskLink`, `CustomFieldDefinition` + `Task.customFields JSONB GIN`, `WorkflowTemplate`/`WorkflowStatus`, `WorkingCalendar`, `UploadSession` + `Idempotency-Key 72h`, `RecurringRule`, `TicketCsatReview`, `B2bOrganization`, `PublicKbArticle`), kiến trúc `Gantt Canvas 60 FPS`, `Calendar`/`Workload`, `Slash Editor @Task`, `Avalonia SQLite WAL + Skia GPS (G009) + Field Solar 16.2:1 (G008) + DigitalSignaturePad`, `Desktop Floating Timer & Offline SOP`, và `Portal 2.0 SLA Stepper + Zalo ZNS PDF + CSAT ≤ 2 sao REOPEN + Git PR Webhook` | `tech-lead-exec` | ✅ | `steps/STEP-1.1-tl-wave2-tdd-and-schema.md` | 2026-12-07 |

### Phase 2: Migration PostgreSQL 17 Hợp Nhất & Backend Wave 2 (`PLAN-06` + `PLAN-07/08` API)
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 2.1 | Áp **Migration PostgreSQL 17 hợp nhất Wave 2** lên `WorkingManager` + `npx prisma generate` (1 lần duy nhất tránh khóa file Windows) + Backend lõi `PLAN-06`: `TimeLog` đơn phiên (`startTimerTransaction` + `Partial Unique Index` `0` trùng dưới `50` concurrent requests) & khóa sổ `Weekly Timesheet` (`isLocked = true`), `ProjectDoc` + `DocTaskLink` 2 chiều (`BR-10`) + xuất `.docx/.pdf` + `Recurring Tasks`, `Custom Fields JSONB GIN` (`EC-12` cấm xóa vật lý) + 4 `WorkflowTemplate` ngành (`BR-18`) + trình di trú `Jira/Trello/Asana` + `Vitest` + `OpenAPI 3.1.0` & `api-auth-coverage` | `senior-developer` | ✅ | `steps/STEP-2.1-sd-pg17-wave2-migration-and-core-apis.md` | 2026-12-07 |
| 2.2 | Backend lõi **`PLAN-08`** (`A5-FEAT-03`) & `Chunked Upload` cho **`PLAN-07`**: `src/lib/sla-calendar.ts` (`WorkingCalendar` nghỉ lễ VN `EC-04`, tự `PAUSE` chờ khách `BR-09`, cảnh báo `75%/100%`), `POST/PUT/HEAD /api/uploads/sessions/*` (`Chunked Resumable Upload 1MB` + `Idempotency-Key 72h` `EC-01`), xuất **Biên bản Nghiệm thu PDF** + đẩy qua `Zalo ZNS / MockZnsProvider`, khảo sát **`CSAT 1–5 sao`** (chấm `≤ 2 sao` tự `REOPENED` cả Ticket lẫn Task ở mức `URGENT` theo `BR-15`), `B2B Organization Portal` + `Public FAQ` API, và `POST /api/webhooks/git/[provider]` xác thực `HMAC` tự đóng Task khi merge PR (`[Closes KZ-xxx]`) + `Vitest` + `OpenAPI 3.1.0` & `api-auth-coverage` | `senior-developer` | ✅ | `steps/STEP-2.2-sd-sla-chunked-upload-csat-and-git-webhook.md` | 2026-12-07 |

### Phase 3: Giao diện Wave 2 Đa Bề Mặt (`A1..A5` — `< 280 dòng/file`, Rule R9/R14)
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 3.1 | **`PLAN-06` UI/UX (`A1-UI-04`, `A1-UI-05`, `A1-UX-03` + `A2-FEAT/UI/UX-03`):** `Interactive Gantt Canvas 60 FPS` (WBS 4 tầng + `<canvas>` HiDPI vẽ mũi tên `DAG`, `Critical Path`, `Baseline`, kéo nối `DAG` chặn vòng lặp `EC-03` & cầu nối `EC-06`), `Calendar View`, `Workload Heatmap` kéo-thả cân bằng tải, `Project Docs Slash Editor` (nhúng `@Task` sống + bôi đen tạo Task `2s`), `Weekly Timesheet` grid + `Custom Fields` & `Status Migration Wizard` (`EC-12`), `HTTP 409 Merge Dialog` (`EC-02`), và Mobile Web `A2` (`Vertical Agenda Timeline`, `Quick Mobile Worklog` & `1-Tap Tel/Zalo Sheet`) | `junior-developer` | ✅ | `steps/STEP-3.1-jd-gantt-workload-docs-timesheet-and-a2.md` | 2026-12-07 |
| 3.2 | **`PLAN-07` (`A4-FEAT/UI/UX-03` + `A3-FEAT/UI/UX-03` — chạy `∥` Bước 3.1 & 3.3):** `mobile/` (`.NET 8` Avalonia R9): `SQLite WAL` 5 bảng cục bộ + `OfflineMutationQueue`, `ChunkedUploadClient 1MB`, `QrScannerService`, `SkiaWatermarkProcessor` tái dùng `SKBitmap` (`0` rác LOH `G009`) khắc `GPS + TickCount64` chống chỉnh lùi giờ `> 5 phút` (`BR-14`/`EC-10`), `Field Solar Mode (16.2:1)` + `ClipToBounds="True"` (`G008`), `OfflineSyncBannerView`, `FieldContactCardView`, `DigitalSignaturePadView` + `Mobile.HeadlessTests` PASS; `A3 Desktop` (`/desktop` + `desktop/main.js`): `Offline SOP Cache` (`IndexedDB`), `Floating Mini-Timer Pill (190×36px)` + `Snap-to-Edge` / `No Focus Steal` IPC, và `Windows Taskbar Overlay Badge` (`setOverlayIcon`) | `senior-developer` | ✅ | `steps/STEP-3.2-sd-avalonia-offline-gps-solar-and-desktop-timer.md` | 2026-12-07 |
| 3.3 | **`PLAN-08` UI/UX (`A5-UI-03`, `A5-UX-03`) + `CODE-GRAPH` v3.0 (chạy `∥` Bước 3.1 & 3.2):** Nâng cấp `/portal/tickets/[trackingCode]` với **Visual SLA Stepper 5 Bước**, đồng hồ `SLA` kép `tabular-nums` 4 màu, thẻ xem **Biên bản Nghiệm thu PDF + Ảnh GPS**, khung chấm **`5 Ngôi sao CSAT`** (`Zero-Login Magic Tracking < 15s`, chọn `≤ 2 sao` mở ô góp ý kích hoạt `REOPEN`), `B2B Organization Portal` (`/portal/b2b`), kho `Public FAQ` (`/portal/faq`), và cập nhật `code-graph/CODE-GRAPH.md` v3.0 (+ `.docx`, `.pdf`) | `junior-developer` | ⬜ | `steps/STEP-3.3-jd-portal-v2-sla-csat-b2b-and-codegraph.md` | - |

### Phase 4: Kiểm duyệt Chéo, Phản biện Trực quan, Diễn tập Hầm B3 & Đóng Cổng `GATE G2`
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 4.1 | Code Review toàn diện (Rule R4, God-Component `< 300 dòng/file`, `0` `!important`, `G008`/`G009`), `/verify-pr` (`tsc = 0`, `npm run build = 0`, `Vitest`, `dotnet test`) & `/security-audit-stride` (`Chunked Upload`, `Git Webhook HMAC`, `B2B Portal Tenant Isolation`, `TimeLog Concurrency`, `SQLite Offline`) | `tech-lead-exec` | ⬜ | `steps/STEP-4.1-tl-review-and-stride-g2.md` | - |
| 4.2 | Chụp ảnh thực tế Light/Dark/Solar trên ứng dụng thật (`Gantt Canvas`, `Workload`, `Project Docs`, `Timesheet`, `/portal` `SLA Stepper` & `CSAT`, `/desktop` `Floating Timer`, Mobile `390×844` `Agenda` & `1-Tap Tel/Zalo`) + `Avalonia Headless` (`Field Solar 16.2:1`, `G008`, `DigitalSignaturePad`), phản biện 4 trục R1–R4 | `ux-ui-reflection` | ⬜ | `steps/STEP-4.2-uxr-wave2-visual-reflection.md` | - |
| 4.3 | Viết & chạy `tests/e2e/wave2-gate-g2.spec.ts` + regression `G0`/`PLAN-02`/`G1` + `Vitest` + `dotnet test` (gồm cạnh tranh `50` requests `TimeLog` đơn phiên, tính `SLA` xuyên nghỉ lễ VN, `Chunked Upload` đứt mạng `60%`, `CSAT ≤ 2 sao` tự `REOPEN < 2s`, `Git PR Webhook` `< 3s`, diễn tập **mất mạng hầm B3 4 giờ** `20` updates + `10` ảnh GPS + `2` chữ ký trên Avalonia `SQLite WAL`), dọn sạch `COUNT([TEST]) = 0` | `qa-engineer` | ⬜ | `steps/STEP-4.3-qae-wave2-e2e-and-b3-drill-g2.md` | - |
| 4.4 | Thẩm định độc lập toàn bộ tiêu chí **`GATE G2`**, xác nhận `P0 = P1 = 0`, ký `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf`) | `qa-lead` | ⬜ | `steps/STEP-4.4-qal-wave2-g2-signoff.md` | - |
| 4.5 | Nâng cấp `.github/workflows/ci-gate-g0.yml` bổ sung `wave2-gate-g2.spec.ts` & migration PG17 Wave 2, xuất `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.{md,docx,pdf}` (kèm SQL Rollback an toàn), cập nhật `docs/SDLC-INDEX.md` & `code-graph/CODE-GRAPH.md` (+ `.docx`, `.pdf`) | `devops-engineer` | ⬜ | `steps/STEP-4.5-doe-ci-g2-infra-and-sdlc-index.md` | - |
| 4.6 | Thẩm định Two-Eyes đối xứng Migration/Rollback PG17 Wave 2 & toàn bộ cổng **`GATE G2`**, xuất `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.{md,docx,pdf}` & đóng `PLAN-MASTER.md` (`status: done`), chính thức mở khóa **Wave 3 (`PLAN-09`, `PLAN-10`, `PLAN-11` → `GA 3.0`)** | `devops-lead` | ⬜ | `steps/STEP-4.6-dol-gate-g2-release-approval.md` | - |

## Artifacts dự kiến (tổng)
- [x] `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (+ `.docx`, `.pdf` + 2 sơ đồ `300 DPI`)
- [x] `prisma/schema.prisma` + Migration PostgreSQL 17 hợp nhất Wave 2 + `public/openapi.json` (`OpenAPI 3.1.0` `0-drift`)
- [x] Backend `PLAN-06`: `TimeLog` đơn phiên (`Partial Unique Index`), `Weekly Timesheet` khóa sổ, `ProjectDoc` / `DocTaskLink` 2 chiều + xuất `.docx/.pdf`, `Recurring Tasks`, `Custom Fields JSONB GIN`, 4 `WorkflowTemplate` ngành & trình di trú `Jira/Trello/Asana`
- [x] Backend `PLAN-07/08`: `src/lib/sla-calendar.ts` (`WorkingCalendar` nghỉ lễ VN), `POST/PUT/HEAD /api/uploads/sessions/*` (`Chunked Upload 1MB` + `Idempotency-Key 72h`), Biên bản Nghiệm thu PDF + `Zalo ZNS / MockZnsProvider`, `CSAT ≤ 2 sao` tự `REOPEN`, `B2B Portal` & `Public FAQ` API, `POST /api/webhooks/git/[provider]` (`HMAC`)
- [x] UI `PLAN-06` (`< 280 dòng/file`): `Interactive Gantt Canvas 60 FPS`, `Calendar View`, `Workload Heatmap`, `Project Docs Slash Editor @Task`, `Weekly Timesheet`, `Custom Fields` & `Status Migration Wizard`, `HTTP 409 Merge Dialog`, Mobile Web `A2` (`Vertical Agenda Timeline`, `Quick Mobile Worklog`, `1-Tap Tel/Zalo Sheet`)
- [x] `PLAN-07` (`A4` & `A3`): `mobile/` `.NET 8` Avalonia R9 (`SQLite WAL` 5 bảng + `OfflineMutationQueue`, `ChunkedUploadClient 1MB`, `QrScannerService`, `SkiaWatermarkProcessor` `G009`, `Field Solar 16.2:1` `G008`, `OfflineSyncBannerView`, `FieldContactCardView`, `DigitalSignaturePadView`, `Mobile.HeadlessTests`) & `A3 Desktop` (`Offline SOP Cache`, `Floating Mini-Timer Pill 190×36px` `Snap-to-Edge`/`No Focus Steal`, `Taskbar Overlay Badge`)
- [ ] UI `PLAN-08`: `/portal/tickets/[trackingCode]` (`Visual SLA Stepper 5 Bước`, đồng hồ `SLA` kép 4 màu, Biên bản PDF + Ảnh GPS, `5 Ngôi sao CSAT` `< 15s`), `/portal/b2b`, `/portal/faq` & `code-graph/CODE-GRAPH.md` v3.0 (+ `.docx`, `.pdf`)
- [ ] `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.{md,docx,pdf}` & `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.{md,docx,pdf}`
- [ ] `tests/e2e/wave2-gate-g2.spec.ts`, `docs/qa/QA-REPORT-wave2-gate-g2-2026-12-07.{md,docx,pdf}` & `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.{md,docx,pdf}`
- [ ] `.github/workflows/ci-gate-g0.yml`, `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.{md,docx,pdf}`, `docs/SDLC-INDEX.{md,docx,pdf}` & `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.{md,docx,pdf}`

## Blockers
Không có

## Quyết định / Ghi chú tổng
- **Gộp Migration PostgreSQL 17 Wave 2 chạy 1 lần duy nhất:** Toàn bộ bảng và chỉ mục mới của `PLAN-06`, `PLAN-07`, `PLAN-08` được gộp trong 1 migration SQL hợp nhất ở Bước `2.1` và chỉ gọi `npx prisma generate` đúng 1 lần duy nhất nhằm tránh lỗi khóa tệp `.dll` của Prisma trên Windows và đảm bảo rollback đối xứng 1:1.
- **Tối ưu song song hóa an toàn (`CORE.md §7b`):** Bước `3.1 ∥ 3.2 ∥ 3.3` và Bước `4.2 ∥ 4.3` hoàn toàn độc lập về phạm vi file (khóa bằng File Ownership Matrix trong TDD Bước `1.1`) và không review/approve chéo nên được phép chạy song song để rút ngắn thời gian Wave 2 mà vẫn bảo toàn tuyệt đối Two-Eyes Principle (`Rule R4`).
- **Ngưỡng đóng Cổng `GATE G2` bất biến (`MASTER-PLAN §7.3`):** Bài test mất sóng hầm B3 `4 giờ` (`20` cập nhật + `10` ảnh GPS + `2` chữ ký đồng bộ thành công `100%` không nhân bản); `0` rác LOH sinh thêm khi đóng dấu ảnh `Skia` (`G009`); đồng hồ `TimeLog` đơn phiên sai số `0%` dưới `50` requests đồng thời; chấm `CSAT ≤ 2 sao` tự `REOPEN` trong `< 2s`; `Git PR Webhook` đóng Task `< 3s`; chế độ `Field Solar` đạt tương phản `16.2:1`, bo góc không xén cạnh (`G008`); `/portal` hiển thị `Visual SLA Stepper 5 Bước`, nghiệm thu từ `Zalo ZNS < 15s`; `0` file UI ≥ 300 dòng, `0` `!important`, `0-drift` OpenAPI, `P0 = P1 = 0`, `COUNT([TEST]) = 0`.
- **Quy tắc xuất bản & Git (`Rule R1, R3, R10, G024`):** Mọi file `.md` xuất `.docx` qua `scripts/md_to_docx_kztek.py`; tuyệt đối tuân thủ `GOTCHAS G024` (cấm thẻ ngắt dòng HTML, cấm ký tự pipe thoát trong bảng, cấm công thức LaTeX thô — chỉ dùng Unicode chuẩn); KHÔNG `git add -A` và KHÔNG `git push`.

## Lịch sử cập nhật
| Ngày | Cập nhật | Agent |
|------|----------|-------|
| 2026-12-07 | Khởi tạo thư mục kế hoạch chuẩn `Rule R12` gồm `PLAN-MASTER.md` và 12 step files cho đợt thực thi trọn bộ Wave 2 (`PLAN-06: 168 MD` + `PLAN-07: 104 MD` + `PLAN-08: 58 MD` = `330 MD`) hướng tới đóng cổng `GATE G2` | task-planner |
| 2026-12-07 | Hoàn tất Bước `1.1`: Xuất bản `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.{md,docx,pdf}` + 2 sơ đồ `300 DPI`, chốt Migration PG17 hợp nhất Wave 2 (11 bảng + Rollback 1:1), File Ownership Matrix & danh sách `28` API routes mới (`75 → 103` Zero-Trust) | tech-lead-exec |
| 2026-12-07 | Hoàn tất Bước `2.1`: Áp Migration PG17 hợp nhất Wave 2 (`14` bảng + `5` chỉ mục PG17, giữ nguyên `108` tasks gốc) + `npx prisma generate` (1 lần duy nhất); triển khai 9 domain engines & 18 API routes `PLAN-06` (`100% withApiAuth`), OpenAPI 3.1.0 (`37` schemas / `19` paths `0-drift`), `api-auth-coverage` `93/93`, `Vitest 105/105` PASS, stress test PG17 `50` concurrent `TimeLog` (`0%` trùng), `tsc = 0`, `npm run build = 0` | senior-developer |
| 2026-12-07 | Hoàn tất Bước `2.2`: Triển khai 5 domain engines (`sla-calendar`, `chunked-upload`, `acceptance-pdf`, `csat-reopen`, `git-webhook`) & 10 API routes `PLAN-07/08` (`6` protected `withApiAuth` + `4` public allowlist có xác thực riêng), nâng Zero-Trust `api-auth-coverage` lên `103/103` (`13` public + `90` protected), OpenAPI 3.1.0 (`45` schemas / `26` paths `0-drift`), `Vitest 115/115` PASS, `tsc = 0`, `npm run build = 0` | senior-developer |
| 2026-12-07 | Hoàn tất Bước `3.1`: Triển khai trọn bộ UI `PLAN-06` & Mobile Web `A2` (`Interactive Gantt Canvas 60 FPS`, `Calendar`, `Workload Heatmap`, `Project Docs Slash Editor @Task` + `/projects/[projectId]/docs`, `Weekly Timesheet` + `/timesheet`, `Custom Fields`, `Status Migration Wizard`, `HTTP 409 Merge Dialog`, `Vertical Agenda Timeline`, `Quick Mobile Worklog`, `1-Tap Tel/Zalo Sheet`) tích hợp `UnifiedViewSwitcher` (`1..6`) & `Normalized Store`; `24/24` files `< 280` dòng, `0` `!important`, `Vitest 121/121` PASS, `tsc = 0`, `npm run build = 0` | junior-developer |
| 2026-12-07 | Hoàn tất Bước `3.2`: Triển khai trọn bộ `PLAN-07` (`A4` Native Mobile Avalonia `.NET 8` `SQLite WAL` 5 bảng + B3 4h drill + `ChunkedUploadClient 1MB` + `SkiaWatermarkProcessor G009` + `ClockTamperGuard` + `Field Solar 16.2:1 G008` + 5 `UserControl` R9, `dotnet build -warnaserror = 0` & `16/16` Headless PASS; `A3 Desktop` `Offline SOP Cache < 30ms`, `Floating Mini-Timer Pill 190×36px` `Snap-to-Edge`/`No Focus Steal` & `Taskbar Overlay Badge`, `Vitest 125/125` PASS, `tsc = 0`, `npm run build = 0`) | senior-developer |

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
**Cách đọc nhanh:** đọc MASTER trước → nếu cần chi tiết bước cụ thể mới mở step file tương ứng.
