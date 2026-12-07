# KẾ HOẠCH KIỂM THỬ TỔNG THỂ & BIÊN BẢN NGHIỆM THU CHẤT LƯỢNG PHÁT HÀNH (`MASTER TEST PLAN & QA RELEASE SIGN-OFF`): Đóng Cổng Nghiệm Thu `GATE G2` — Toàn Bộ Làn Sóng 2 (`PLAN-06` + `PLAN-07` + `PLAN-08` = `330 MD`) Trên 5 Bề Mặt (`A1..A5`)

| Thuộc tính | Giá trị |
|---|---|
| **Mã tài liệu** | `QA-SIGNOFF-wave2-gate-g2-2026-12-07` |
| **Phiên bản** | `1.0` — Biên bản Thẩm định Độc lập Chất lượng `P1` & Ký Duyệt Đóng Cổng **`GATE G2`** (`Bước 4.4/12`) |
| **Ngày ký duyệt** | `2026-12-07 23:05 (GMT+7)` |
| **Người thẩm định & ký duyệt** | **QA Lead (L3 — Lead)** — Báo cáo trực tiếp: **Engineering Manager (L2)** |
| **Kế hoạch điều phối** | `docs/plans/PLAN-wave2-gantt-field-sla-g2-2026-12-07/PLAN-MASTER.md` *(Bước `4.4/12` — `WF-FEATURE`)* |
| **Hồ sơ đầu vào đã thẩm định độc lập (`Two-Eyes Principle — Rule R4`)** | 1. `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`Chương 2–8`, Bảng Cổng `GATE G2` §7.3) • 2. `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (Bước 1.1) • 3. `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.md` (Bước 4.1 — `OWASP 10/10`, `STRIDE 6/6`, `TL-FIX-G2-01..04`) • 4. `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md` (Bước 4.2 — `24` ảnh Light/Dark + `16/16` Avalonia Headless, `4/4` trục R1–R4 PASS) • 5. `docs/qa/QA-REPORT-wave2-gate-g2-2026-12-07.md` (Bước 4.3 + phụ lục vá `BUG-G2-REG-01..03` commit `5ee37bb` — `167/167` PASS trên 3 tầng, `COUNT([TEST]) = 0`) |
| **Quyết định Quyền Phủ quyết (`Rule R5 — VETO Power`)** | **KHÔNG KÍCH HOẠT VETO (`P0 = 0`, `P1 = 0`, `P2 = 0`, `Regression = 0.0%`, `COUNT([TEST]) = 0`)** |
| **Phán quyết chính thức của QA Lead** | **✅ GO / GATE G2 QA RELEASE SIGN-OFF APPROVED — ĐỦ ĐIỀU KIỆN BÀN GIAO SANG BƯỚC 4.5 (`devops-engineer`) & BƯỚC 4.6 (`devops-lead`) ĐỂ ĐÓNG CỔNG `GATE G2` VÀ MỞ KHÓA WAVE 3 (`PLAN-09..11` → `GA 3.0`)** |

---

## 1. Phạm Vi Nghiệm Thu Tổng Thể Cổng `GATE G2` & Chiến Lược Kiểm Thử Đa Tầng

### 1.1. Phạm Vi Nghiệm Thu Wave 2 (`In Scope` — `330 Man-Days` = `PLAN-06` `168 MD` + `PLAN-07` `104 MD` + `PLAN-08` `58 MD`)

Cổng **`GATE G2 (Field Moat & Omnichannel)`** đánh dấu mốc hoàn tất toàn bộ **Làn sóng 2 (`Wave 2`, ưu tiên `P1`)** trên cả **5 bề mặt sản phẩm (`A1..A5`)** của hệ sinh thái KZTEK Work OS 3.0, xây dựng lợi thế khác biệt hóa vận hành hiện trường không mất dữ liệu và trải nghiệm khách hàng đa kênh:

| Bề Mặt / Gói Thực Thi | Mã Lộ Trình & Effort | Phạm Vi Cấu Phần Đã Kiểm Định Toàn Diện Tại Cổng `GATE G2` |
|---|---|---|
| **Gói `PLAN-06` — Gantt 60 FPS, TimeLog/Timesheet, Docs 2 Chiều, Custom Fields & Mobile Web `A2`** | `A1-FEAT-04..06`, `A1-UI-04..05`, `A1-UX-03`, `A2-FEAT/UI/UX-03` (`168 MD`) | Migration PostgreSQL 17 hợp nhất Wave 2 (`37/37` bảng đồng bộ), `TimeLog` đơn phiên gắn `Partial Unique Index` (`BR-06`), `Weekly Timesheet` khóa sổ (`BR-07` `HTTP 423`), `ProjectDoc` / `DocTaskLink` 2 chiều (`BR-10`), `CustomFieldDefinition` + `Task.customFields JSONB GIN` cấm xóa vật lý (`EC-12`), `4` `WorkflowTemplate` ngành (`BR-18`), `Interactive Gantt Canvas 60 FPS` (WBS 4 tầng, `DAG`, `Critical Path`, `Baseline`), `Calendar`, `Workload Heatmap`, `HTTP 409 Merge Dialog` (`EC-02`), và Mobile Web `A2` (`Vertical Agenda Timeline`, `Quick Mobile Worklog`, `1-Tap Tel/Zalo Sheet`). |
| **Gói `PLAN-07` — Native Mobile `A4` Avalonia `.NET 8` Offline Hầm B3 & Desktop `A3` Floating Timer** | `A4-FEAT/UI/UX-03`, `A3-FEAT/UI/UX-03` (`104 MD`) | `mobile/` (`.NET 8` Avalonia chuẩn `Rule R9` — `60` lượt `<kz:*>`): `SQLite WAL` 5 bảng cục bộ + `OfflineMutationQueue`, `ChunkedUploadClient 1MB` + `Idempotency-Key 72h` (`EC-01`), `QrScannerService`, `SkiaWatermarkProcessor` tái dùng `SKBitmap` (`0` rác LOH `G009`) + `ClockTamperGuard` neo `TickCount64` bắt chỉnh lùi giờ `> 5 phút` (`BR-14`/`EC-10`), `Field Solar Mode (16.2:1)` + `ClipToBounds="True"` (`G008`), `OfflineSyncBannerView`, `FieldContactCardView`, `DigitalSignaturePadView`; và `A3 Desktop` (`Offline SOP Cache`, `Floating Mini-Timer Pill 190×36px` `Snap-to-Edge`/`No Focus Steal`, `Taskbar Overlay Badge`, `sandbox: true`). |
| **Gói `PLAN-08` — Customer Portal v2, SLA Nghỉ Lễ VN, Biên Bản PDF Zalo ZNS, CSAT Tự `REOPEN`, B2B & Git Webhook** | `A5-FEAT/UI/UX-03`, `A2-UX-03` (`58 MD`) | `WorkingCalendar` nghỉ lễ VN (`EC-04`) + `src/lib/sla-calendar.ts` (tự `PAUSE` chờ khách `BR-09`), `POST/PUT/HEAD /api/uploads/sessions/*` (`Chunked Upload 1MB`), xuất **Biên bản Nghiệm thu PDF** + `Zalo ZNS / MockZnsProvider`, khảo sát **`CSAT 1–5 sao`** (chấm `≤ 2 sao` tự `REOPEN` cả Ticket lẫn Task ở mức `URGENT` `< 2s` theo `BR-15`), `B2B Organization Portal` (`/portal/b2b`), kho `Public FAQ` (`/portal/faq`), `/portal/tickets/[trackingCode]` (`Visual SLA Stepper 5 Bước`, đồng hồ `SLA` kép 4 màu), và `POST /api/webhooks/git/[provider]` (`HMAC` + Replay `409`, tự đóng Task `< 3s`). |

### 1.2. Trạng Thái Phủ 5 Tầng Kiểm Thử (`Test Levels Coverage`)

- [x] **Tầng 1 — Production E2E & Cross-Wave Regression (`Playwright` + `Next.js 16.3.1` + `PostgreSQL 17.11`):** **`20/20` kịch bản PASS `100%`** (`48.3s` trên máy chủ Production cô lập cổng `3016` sau bản vá `BUG-G2-REG-01..03` commit `5ee37bb`): `4/4` Wave 2 Gate G2 (`wave2-gate-g2.spec.ts`), `5/5` Wave 1 Gate G1 (`wave1-gate-g1.spec.ts`), `6/6` PLAN-02 Backbone (`plan02-backbone.spec.ts`), và `5/5` Wave 0 Gate G0 (`wave0-gate-g0.spec.ts` — **`0%` hồi quy**).
- [x] **Tầng 2 — Unit, Concurrency, Contract & Zero-Trust Security (`Vitest 3.2.4`):** **`22/22` test files — `131/131` tests PASS `100%`** (chạy kiểm chứng độc lập bởi QA Lead: `4.99s`, `0` fail, `0` skipped, khóa **`111/111`** API routes chuẩn Zero-Trust và `OpenAPI 3.1.0` `45` schemas / `26` paths `0-drift`).
- [x] **Tầng 3 — Native Mobile `.NET 8` Avalonia Headless & Diễn Tập Hầm B3 (`xUnit` + `Avalonia.Headless`):** **`16/16` tests PASS `100%`** (chạy kiểm chứng độc lập bởi QA Lead: `1s`, `0` warning, `0` error).
- [x] **Tầng 4 — Visual & Ergonomic Audit (`UX-UI Reflection` 4 trục R1–R4):** **`4/4` trục PASS `100%`** trên **`24/24` ảnh chụp thực địa Light & Dark** (`docs/qa/images/wave2-g2/*.png`) cùng kiểm định Visual Tree `Field Solar 16.2:1` trên Avalonia Headless (`0` lỗi console, `0px` tràn ngang).
- [x] **Tầng 5 — Security Architecture Audit (`/security-audit-stride`):** Đạt **`10/10` OWASP Top 10 `PASS`** và **`6/6` STRIDE `MITIGATED`** sau khi áp dụng 4 bản vá cứng hóa `TL-FIX-G2-01..04`.

---

## 2. Ma Trận Đối Soát 100% Tiêu Chí Cổng `GATE G2` (`MASTER-PLAN §7.3`)

QA Lead đã đối soát độc lập từng tiêu chí cứng của Cổng **`GATE G2`** trong `MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (§7.3) trên toàn bộ 5 bề mặt `A1..A5`:

| # | Tiêu Chí Cổng `GATE G2` (`MASTER-PLAN §7.3`) | Ngưỡng Yêu Cầu Bắt Buộc | Bằng Chứng Thực Đo & Xác Minh Độc Lập | Phán Quyết |
|---|---|---|---|---|
| **1** | Diễn tập mất sóng hầm B3 `4 giờ` (`PLAN-07` `A4`) | `20` cập nhật + `10` ảnh GPS + `2` chữ ký đồng bộ `100%` không nhân bản trên `SQLite WAL` | `LocalSqliteStore_EnablesWalMode_Creates5Tables_AndPassesB3Basement4HourOfflineDrill` PASS (`204 ms`): bật `PRAGMA journal_mode=WAL`, đủ `5` bảng, đồng bộ `100%` không trùng lặp; xác nhận lại qua `dotnet test --no-build` (`16/16` PASS). | **`✅ PASS`** |
| **2** | Chống rác bộ nhớ LOH `Skia` (`G009`) & chống chỉnh lùi giờ (`BR-14`/`EC-10`) | `0` rác LOH sinh thêm (`BitmapAllocationCount == 1`); bắt `100%` chỉnh lùi đồng hồ `> 5 phút` | `SkiaWatermarkProcessor_ReusesSingleBitmapZeroLoh_AndClockTamperGuardCatches5MinRollback` PASS (`88 ms`): tái sử dụng đúng `1` `SKBitmap`, `ClockTamperGuard` neo `Environment.TickCount64` bắt chính xác chỉnh lùi `> 5 phút`. | **`✅ PASS`** |
| **3** | Chế độ ngoài nắng `Field Solar`, `G008` & `UX-UI Reflection` 4 trục | Tương phản `Field Solar 16.2:1`, `ClipToBounds="True"` (`G008`), `Rule R9`, `4/4` trục R1–R4 PASS Light/Dark | `FieldSolarTheme_And_FieldUserControls_ComplyWithRuleR9_G008_AndContrast16_2` PASS (`161 ms`, `60` lượt `<kz:*>`); `UX-REFLECTION-wave2-gate-g2` PASS `4/4` trục trên `24/24` ảnh Light (`14.6:1`) & Dark (`17.5:1`), `0px` tràn ngang, `0` lỗi console. | **`✅ PASS`** |
| **4** | Đồng hồ `TimeLog` đơn phiên (`BR-06`) & khóa sổ `Timesheet` (`BR-07`) | Sai số `0%` dưới `50` requests đồng thời; khóa sổ chặn sửa `100%` (`HTTP 423`) | `TC-G2-01` bắn `50` concurrent `POST /api/time-logs/start` (`889–999 ms`) → PG17 `COUNT(endedAt IS NULL) = 1` (`0%` trùng); `MEMBER` bị chặn `403`; `PATCH`/`DELETE`/`start` sau khóa sổ trả **`423 TIMESHEET_LOCKED`**. | **`✅ PASS`** |
| **5** | `Gantt Canvas 60 FPS`, `Calendar`, `Workload`, `Project Docs` & `Custom Fields` | Gantt `60 FPS`, chặn vòng lặp `DAG 422`, `DocTaskLink` 2 chiều (`BR-10`), cấm xóa vật lý (`EC-12`) | `TC-G2-02`: `<canvas>` đạt **`60 FPS`** (`avgFrameMs = 6.95–7.61 ms`), `0px` tràn ngang cả 3 tab; vòng lặp `DAG` bị chặn **`422 CYCLE_DETECTED`**; `DocTaskLink` khớp 2 chiều; `DELETE` Custom Field chỉ đặt `isArchived = true`. | **`✅ PASS`** |
| **6** | `Chunked Resumable Upload 1MB` + `Idempotency-Key 72h` (`EC-01`) | Đứt mạng `60%` nối tiếp `40%` khớp `SHA-256`, `0` nhân bản, khóa bảo mật `TL-FIX-G2-01..02` | `TC-G2-03` & `ChunkedUploadClient` (`179 ms`): `HEAD` trả `X-Upload-Progress: 60`, tái gửi `Idempotency-Key` trả `200 idempotentReplay: true`, ghép khớp `SHA-256`; chặn chiếm phiên `403`, chặn `VIEWER 403` & quá cỡ `413`. | **`✅ PASS`** |
| **7** | `Customer Portal v2`, `SLA` nghỉ lễ VN, Biên bản PDF + `Zalo ZNS` & `CSAT ≤ 2 sao` | `Visual SLA Stepper 5 Bước`, nghiệm thu `< 15s`, `CSAT ≤ 2 sao` tự `REOPEN < 2s` (`BR-15`), `0%` lộ `internalNotes` (`BR-16`) | `TC-G2-04` + ảnh `a5-portal-ticket-*`: Stepper 5 bước + đồng hồ `SLA` kép hiển thị sắc nét Desktop/Mobile; B2B cô lập `100%` (`0%` lộ `internalNotes`); thiếu `magicToken` chặn `403` (`TL-FIX-G2-04`); `CSAT = 2 sao` tự mở lại Ticket + Task `URGENT` trong **`19–50 ms`** (`< 2.000 ms`). | **`✅ PASS`** |
| **8** | `Git PR Webhook HMAC` (`US-011`) & chống Replay (`TL-FIX-G2-03`) | Đóng Task `[Closes KZ-xxx]` trong **`< 3s`**, Fail-Closed `403`, chặn Replay `409` | `TC-G2-04`: `POST /api/webhooks/git/github` xác thực HMAC đóng Task → `DONE` trong **`17–37 ms`** (`< 3.000 ms`); phát lại cùng `X-GitHub-Delivery` bị chặn **`409 REPLAY_DUPLICATE`**. | **`✅ PASS`** |
| **9** | Hồi quy đa tầng `G0`/`PLAN-02`/`G1`, Zero-Trust, `OpenAPI 3.1.0` & `OWASP`/`STRIDE` | `0%` hồi quy, `100%` API routes Zero-Trust, `0-drift` OpenAPI, `0` lỗ hổng Critical/High | Sau vá `BUG-G2-REG-01..03` (`5ee37bb`): **`20/20` Playwright E2E PASS (`48.3s`)** (`FTS HTTP p95 = 10.83 ms ≤ 15 ms`); `111/111` Zero-Trust API routes; OpenAPI `45` schemas / `26` paths `0-drift`; `10/10` OWASP & `6/6` STRIDE PASS. | **`✅ PASS`** |
| **10** | Vệ sinh dữ liệu, kỷ luật mã nguồn Wave 2 & kho lỗi mở (`Rule R5`) | `P0 = 0`, `P1 = 0`, `COUNT([TEST]) = 0`, `0` file UI Wave 2 ≥ 300 dòng | QA Lead xác minh độc lập PG17: **`COUNT([TEST]) = 0`** trên `14/14` bảng, `37/37` bảng đồng bộ; `0/36` file UI Wave 2 ≥ 300 dòng (cao nhất `276` dòng); `ACTIVE_TEST_PORTS = 0`; kho lỗi mở **`P0 = 0, P1 = 0, P2 = 0`**. | **`✅ PASS`** |

---

## 3. Kết Quả Kiểm Chứng Độc Lập Trực Tiếp Của QA Lead (`Independent Two-Eyes Verification`)

Thực thi nguyên tắc **Two-Eyes Principle (Rule R4)** lúc `2026-12-07 23:01–23:03 (GMT+7)`, QA Lead đã trực tiếp chạy **4 phép kiểm định độc lập** không dựa vào lời báo cáo gián tiếp:

### 3.1. Chạy Độc Lập Bộ Kiểm Thử `Vitest` & `.NET 8 Avalonia Headless`

1. **`npx vitest run`:** **`Test Files 22 passed (22) — Tests 131 passed (131)`** (`Duration 4.99s`, `Exit Code = 0`). Toàn bộ 22 tệp unit/concurrency/contract/security từ Wave 0, PLAN-02, Wave 1 đến Wave 2 (`wave2-plan06-backend`, `wave2-plan06-ui-logic`, `wave2-plan08-and-upload`, `wave2-portal-ui-logic`, `desktop-offline-sop-and-timer`, `api-auth-coverage` `111/111` routes, `openapi-contracts`) đều xanh `100%`.
2. **`dotnet test mobile/KztekWorkManagement.sln --no-build --verbosity minimal`:** **`Passed! — Failed: 0, Passed: 16, Skipped: 0, Total: 16, Duration: 1 s`** (`Exit Code = 0`).

### 3.2. Kiểm Đếm Tĩnh Trực Tiếp Mã Nguồn Wave 2, `globals.css`, Ảnh Thực Địa & Cổng Mạng

| Hạng Mục Kiểm Đếm Trực Tiếp | Kết Quả Đo Độc Lập Của QA Lead | Ngưỡng `GATE G2` | Đánh Giá |
|---|---|---|---|
| Tổng tệp UI Wave 2 (`gantt`, `calendar`, `workload`, `docs`, `timesheet`, `custom-fields`, `mobile`, `portal`, `offline-sop-panel`, `desktop-floating-timer-bridge`) | `36` tệp — **`0` tệp ≥ 300 dòng**, cao nhất **`276` dòng** (`csat-rating-card.tsx`) | `< 300 dòng/file` (`< 280` mục tiêu) | **✅ ĐẠT CHUẨN** |
| Số khai báo `!important` trong `src/app/globals.css` | **`0`** khai báo phát sinh từ Wave 2; ghi nhận minh bạch `1` dòng kế thừa từ nhánh `origin/main` (`7ff1269`, dòng `734`: `max-height: 280px !important` cho PrimeReact dropdown — ghi nhận `QAL-NOTE-G2-01` mức P3 dọn ở Wave 3 bằng prop `scrollHeight`) | `0` phát sinh từ Wave 2 | **✅ ĐẠT (Ghi chú P3)** |
| Số ảnh chụp thực địa Light/Dark tại `docs/qa/images/wave2-g2/` | **`24 / 24`** tệp `.png` hiện hữu đầy đủ cho `A1`, `A2`, `A3`, `A5` | Đủ 24 trạng thái | **✅ ĐẠT CHUẨN** |
| Cổng máy chủ kiểm thử tạm (`3015`, `3016`) | `ACTIVE_TEST_PORTS = 0` (`0` tiến trình sót) | `= 0` | **✅ SẠCH TUYỆT ĐỐI** |

### 3.3. Kiểm Toán SQL Chỉ Đọc Trực Tiếp Trên `PostgreSQL 17.11 (WorkingManager)`

QA Lead đã kết nối chỉ đọc (`SELECT`) trực tiếp vào `PostgreSQL 17.11 on x86_64-windows` (`WorkingManager`) và xác nhận:

| Nhóm Kiểm Toán SQL Trực Tiếp | Kết Quả Thu Thập Độc Lập | Trạng Thái |
|---|---|---|
| **Quét bản ghi kiểm thử `[TEST]` / `@test.internal` trên 14/14 bảng** (`User`, `Project`, `Task`, `CustomerTicket`, `TimeLog`, `TimesheetApproval`, `ProjectDoc`, `CustomFieldDefinition`, `UploadSession`, `WorkingCalendar`, `B2bOrganization`, `PublicKbArticle`, `TransactionalOutbox`, `Notification`) | **`0 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 0`** → **`COUNT([TEST]) = 0`** | **✅ SẠCH TUYỆT ĐỐI** |
| **Cấu trúc lược đồ & toàn vẹn phân cấp hiện hành** | `total_tables = 37 / 37` • `valid_hierarchy_tasks = 2 / 2` (`100%` trên bộ seed `AI-Container` hiện hành hậu merge `origin/main`: `1` project, `2` tasks, `1` subtask, `0` tickets rác) | **✅ TOÀN VẸN 100%** |

---

## 4. Đánh Giá Kho Lỗi Mở & Quyết Định Quyền Phủ Quyết (`Rule R5 — VETO Evaluation`)

| Mức Độ Lỗi | Số Lỗi Phát Hiện Trong Chu Trình Wave 2 | Đã Đóng & Xác Minh Lại | Còn Mở Tại Thời Điểm Ký Duyệt | Ngưỡng Cho Phép (`Rule R5`) |
|---|---:|---:|---:|---|
| **P0 (Blocker / Critical)** | `1` (`TL-FIX-G2-04`: bỏ qua `magicToken` trên CSAT) | `1` | **`0`** | `= 0` (Bắt buộc VETO nếu `> 0`) |
| **P1 (High / Security / Regression)** | `6` (`TL-FIX-G2-01..03`, `BUG-G2-REG-01..03`) | `6` | **`0`** | `= 0` (Bắt buộc VETO nếu `> 0`) |
| **P2 (Medium / Polish)** | `0` | `0` | **`0`** | Không chặn Sign-off |
| **P3 (Low / Backlog Wave 3)** | `4` (`UXR-NOTE-G2-01..03`, `QAL-NOTE-G2-01`) | `0` | **`4`** *(Non-blocking)* | Không chặn Sign-off |

> **Phán quyết Quyền Phủ Quyết (`Rule R5`):** Toàn bộ **7/7** lỗi P0/P1 phát hiện trong Bước `4.1` (`TL-FIX-G2-01..04`) và Bước `4.3` (`BUG-G2-REG-01..03`, commit `5ee37bb`) đã được vá triệt để và tái kiểm chứng bằng tự động hóa đa tầng (**`167/167` PASS** = `20/20` Playwright E2E + `131/131` Vitest + `16/16` Avalonia Headless) cùng `24/24` ảnh thực địa Light/Dark. Kho lỗi chặn phát hành bằng **`0` (`P0 = 0, P1 = 0, P2 = 0`)**. **QA Lead quyết định KHÔNG KÍCH HOẠT VETO và chính thức ban hành phê duyệt `✅ GO / GATE G2 QA RELEASE SIGN-OFF APPROVED`.**

---

## 5. Ghi Chú Sẵn Sàng Vận Hành Production & Bàn Giao Sang Khối DevOps (`Production Readiness Notes`)

QA Lead bàn giao các yêu cầu vận hành & cấu hình CI/CD bắt buộc sang **Bước 4.5 (`devops-engineer`)** và **Bước 4.6 (`devops-lead`)**:

1. **Biến Môi Trường Bảo Mật Fail-Closed Mới Của Wave 2 Trên Production (Bắt Buộc):**
   - **`GITHUB_WEBHOOK_SECRET` / `GITLAB_WEBHOOK_TOKEN` (hoặc `GIT_WEBHOOK_SECRET`):** Bắt buộc cấu hình trước khi bật `POST /api/webhooks/git/[provider]` vì `resolveGitWebhookSecret` vận hành **Fail-Closed `HTTP 403`** khi thiếu khóa.
   - **`ZALO_ZNS_API_KEY` & `ZALO_ZNS_TEMPLATE_ID`:** Bắt buộc cấu hình khi chuyển từ `MockZnsProvider` sang kênh gửi Biên bản Nghiệm thu PDF qua Zalo ZNS thực tế (tuân thủ trần tần suất `BR-08`).
   - **Duy trì biến lõi từ `GATE G1`:** `ENCRYPTION_KEY` (64 hex — AES-256-GCM Fail-Closed) và `ZALO_WEBHOOK_SECRET` / `SystemSetting.oaSecretKey`.
2. **Yêu Cầu Khóa Cứng Cổng CI `GATE G2` Tại Bước 4.5 (`.github/workflows/ci-gate-g0.yml`):**
   - Áp tự động Migration PostgreSQL 17 hợp nhất Wave 2 và tích hợp chạy `tests/e2e/wave2-gate-g2.spec.ts` song hành với 3 bộ E2E hiện có (`wave0-gate-g0`, `plan02-backbone`, `wave1-gate-g1` — tổng **`20`** kịch bản Playwright).
   - Duy trì cổng `npx tsc --noEmit`, `npm run build`, `npx vitest run` (`131/131`), `dotnet test mobile/KztekWorkManagement.sln --no-build` (`16/16`), `0-drift` cho `public/openapi.json` (`45` schemas / `26` paths), và lập hồ sơ `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.{md,docx,pdf}` kèm kịch bản SQL Rollback đối xứng 1:1.
3. **Đồng Bộ Hồ Sơ SDLC & Code Graph Tại Bước 4.5:**
   - Cập nhật `docs/SDLC-INDEX.md` bổ sung trọn bộ hồ sơ Wave 2 (`TDD`, `REVIEW/STRIDE`, `UX-REFLECTION`, `QA-REPORT`, `QA-SIGNOFF`, `INFRA`) và xuất `.docx` + `.pdf`.
   - Đồng bộ `code-graph/CODE-GRAPH.md` phản ánh `111/111` Zero-Trust API routes và các bản vá hậu Bước `3.3` (`TL-FIX-G2-01..04`, `BUG-G2-REG-01..03`) + xuất `.docx` + `.pdf`.

---

## 6. Chữ Ký Phê Duyệt Chính Thức (`Formal Release Sign-Off`)

| Vai Trò | Đơn Vị / Cấp Bậc | Trạng Thái Phê Duyệt | Thời Điểm Ký |
|---|---|---|---|
| **QA Lead** | L3 — Lead (Quyền Phủ Quyết `Rule R5`) | **✅ APPROVED — `GO / GATE G2 QA RELEASE SIGN-OFF`** | `2026-12-07 23:05 (GMT+7)` |
| **Người tiếp nhận kế tiếp** | DevOps Engineer (L5 — Bước `4.5`) & DevOps Lead (L3 — Bước `4.6`) | Đã mở khóa nâng cấp CI `GATE G2`, `INFRA`, `SDLC-INDEX` và phê duyệt phát hành Wave 2 | — |
