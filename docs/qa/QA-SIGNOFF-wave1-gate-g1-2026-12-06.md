# KẾ HOẠCH KIỂM THỬ TỔNG THỂ & BIÊN BẢN NGHIỆM THU CHẤT LƯỢNG PHÁT HÀNH (`MASTER TEST PLAN & QA RELEASE SIGN-OFF`): Đóng Cổng Nghiệm Thu `GATE G1` — Toàn Bộ Làn Sóng 1 (`PLAN-02` + `PLAN-03` + `PLAN-04` + `PLAN-05`) Trên 5 Bề Mặt (`A1..A5`)

| Thuộc tính | Giá trị |
|---|---|
| **Mã tài liệu** | `QA-SIGNOFF-wave1-gate-g1-2026-12-06` |
| **Phiên bản** | `1.0` — Biên bản Thẩm định Độc lập Chất lượng `P0` & Ký Duyệt Đóng Cổng **`GATE G1`** (`Bước 4.4/12`) |
| **Ngày ký duyệt** | `2026-12-07 16:25 (GMT+7)` |
| **Người thẩm định & ký duyệt** | **QA Lead (L3 — Lead)** — Báo cáo trực tiếp: **Engineering Manager (L2)** |
| **Kế hoạch điều phối** | `docs/plans/PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06/PLAN-MASTER.md` *(Bước `4.4/12` — `WF-FEATURE`)* |
| **Hồ sơ đầu vào đã thẩm định độc lập (`Two-Eyes Principle — Rule R4`)** | 1. `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`Chương 2–7`, Bảng Cổng `GATE G1` §7.3) • 2. `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` (Bước 1.1) • 3. `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md` (Bước 4.1 — `OWASP 10/10`, `STRIDE 6/6`, `TL-FIX-G1-01..04`) • 4. `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.md` (Bước 4.2 — `12` ảnh Light/Dark, `4/4` trục R1–R4 PASS, `UXR-FIX-01..02`) • 5. `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.md` (Bước 4.3 — `125/125` PASS trên 3 tầng, Benchmark thực địa `GATE G1`, `COUNT([TEST]) = 0`) |
| **Quyết định Quyền Phủ quyết (`Rule R5 — VETO Power`)** | **KHÔNG KÍCH HOẠT VETO (`P0 = 0`, `P1 = 0`, `P2 = 0`, `P3 = 0`, `Regression = 0.0%`, `COUNT([TEST]) = 0`)** |
| **Phán quyết chính thức của QA Lead** | **✅ GO / GATE G1 QA RELEASE SIGN-OFF APPROVED — ĐỦ ĐIỀU KIỆN BÀN GIAO SANG BƯỚC 4.5 (`devops-engineer`) & BƯỚC 4.6 (`devops-lead`) ĐỂ ĐÓNG CỔNG `GATE G1` VÀ MỞ KHÓA WAVE 2 (`PLAN-06..08`)** |

---

## 1. Phạm Vi Nghiệm Thu Tổng Thể Cổng `GATE G1` & Chiến Lược Kiểm Thử Đa Tầng

### 1.1. Phạm Vi Nghiệm Thu Wave 1 (`In Scope` — `320 Man-Days` = `PLAN-02` `84 MD` + `PLAN-03` `106 MD` + `PLAN-04` `42 MD` + `PLAN-05` `88 MD`)

Cổng **`GATE G1 (Core Parity & Rule R9)`** đánh dấu mốc hoàn tất toàn bộ **Làn sóng 1 (`Wave 1`, ưu tiên `P0`)** trên cả **5 bề mặt sản phẩm (`A1..A5`)** của hệ sinh thái KZTEK Work OS 3.0:

| Bề Mặt / Gói Thực Thi | Mã Lộ Trình & Effort | Phạm Vi Cấu Phần Đã Kiểm Định Toàn Diện Tại Cổng `GATE G1` |
|---|---|---|
| **Nền móng Dữ liệu & Hạ tầng Kép (`PLAN-02`)** | `A1-FEAT-02`, `A1-FEAT-03` (`84 MD`) | Lược đồ PostgreSQL 17 WBS 4 tầng (`ltree GIST`), `TaskDependency` (`Directed DFS < 15ms`, `isBlocked`), cuộn tiến độ loại trừ `CANCELLED`, `Field-Level Merge` (`EC-02`), `GET /api/sync/delta`, `OpenAPI 3.1.0` (`0` drift), `Dual-Mode Bus/Outbox/Storage`, tìm kiếm tiếng Việt bỏ dấu (`unaccent + tsvector + pg_trgm`). |
| **Bề mặt `A1` — Web App 60 FPS & Giải phẫu 5 God-Components (`PLAN-03`)** | `A1-UI-02`, `A1-UI-03`, `A1-UX-02`, `A1-FEAT-04` (`84 MD`) | Bộ `5 KzUI Primitives`, dọn `411 → 0` `!important` trong `globals.css`, `Normalized Store + IndexedDB < 50ms + SSE`, giải phẫu 5 God-Components (`app-shell`, `board-view`, `task-dialog`, `settings`, `users`) `< 280 dòng/file`, `UnifiedViewSwitcher`, `KzVirtualTaskGrid Auto-Size *` (`60 FPS`, WBS 4 tầng, R14.3), `Kanban+ Swimlanes`, `TaskInspectorDrawer (560px)` (`J/K`), `Floating Bulk Action Bar + Undo 8s`, `Excel/CSV I/O` streaming chống Formula Injection. |
| **Bề mặt `A2` — Mobile Web PWA (`PLAN-03`)** | `A2-FEAT-02`, `A2-UI-02`, `A2-UX-02` (`22 MD`) | `public/sw.js`, `POST/DELETE /api/push/web-subscribe` (bọc `withApiAuth`, chống SSRF, AES-256-GCM, nối `TransactionalOutbox`), `Persistent Bottom Bar` 5 nút vàng (`≥ 44×44px`), `MobileFullSheet` + `Bottom Sheet Picker`, cử chỉ `Swipe Right Complete / Swipe Left Reschedule` (`< 25°`). |
| **Bề mặt `A3` — Desktop 3-Pane Multi-Tab Workstation (`PLAN-04`)** | `A3-FEAT-02`, `A3-UI-02`, `A3-UX-02` (`42 MD`) | Hợp nhất `100%` `/desktop` vào `Normalized Store + SSE + BroadcastChannel`, vá 3 lỗi lệch dữ liệu (`BACKLOG + IN_REVIEW`, `${projectKey}-${number}`, `st.done`) và bổ sung đủ 9 trường chi tiết (`0%` lệch `/board ↔ /desktop`), kiến trúc `3-Pane Multi-Tab Workstation` (`Ctrl+Tab`, `Ctrl+W`, `Middle-Click`, kéo chia tỷ lệ `65:35 ↔ 50:50 ↔ 35:65`). |
| **Bề mặt `A4` — Native Mobile `.NET 8` Avalonia (`PLAN-05`)** | `A4-FEAT-02`, `A4-UI-02`, `A4-UX-02` (`62 MD`) | Solution `.NET 8` 4 projects (`Mobile.Core`, `Mobile.Windows`, `Mobile.Android`, `Mobile.iOS`) + `Mobile.HeadlessTests`, DTO từ `OpenAPI 3.1.0`, **`100% KztekComponentAvalonia` (Rule R9 — 71 điểm dùng `kz:Kz*`)**, 6 `UserControl` (§20.4), `KzMobileTopBarView` ghim ngoài `ScrollViewer` (`G012`), `5` `PathIcon` vector sạch Emoji, `KzRichMarkdownViewer` sạch HTML thô, `KzSegmentedPills` & `KzBottomSheetPicker` thay `TextBox` enum thô, `ISecureTokenStore` + `BiometricAuthService`. |
| **Bề mặt `A5` — Customer Ticket & Zalo Integration (`PLAN-05`)** | `A5-FEAT-02`, `A5-UI-02`, `A5-UX-02` (`26 MD`) | Đồng bộ tự động 2 chiều `CustomerTicket ↔ Task (< 1s)` kèm chống vòng lặp `syncOrigin`, xử lý hủy Task (`EC-06`), bảo vệ chéo dự án (`TL-FIX-G1-02`), cổng `/api/tickets/track/[code]` lọc sạch `internalNotes` (`BR-16`), Zalo Webhook xác thực HMAC trước Nonce Cache (`± 300s`, trần `10.000` entries — `TL-FIX-G1-03`), `TicketSlideOverDrawer (620px)` tách màu Công khai/Nội bộ + phím `J/K`, `Alt+C/D/L`. |

### 1.2. Trạng Thái Phủ 5 Tầng Kiểm Thử (`Test Levels Coverage`)

- [x] **Tầng 1 — Production E2E & Performance Benchmark (`Playwright` + `Next.js 16.3.1` + `PostgreSQL 17.11`):** **`16/16` kịch bản PASS `100%`** (`37.2s`): `5/5` Wave 1 Gate G1 (`wave1-gate-g1.spec.ts`), `6/6` PLAN-02 Backbone (`plan02-backbone.spec.ts`), `5/5` Wave 0 Gate G0 (`wave0-gate-g0.spec.ts` — `0%` hồi quy).
- [x] **Tầng 2 — Unit, Domain Algorithm, Contract & Security (`Vitest 3.2.4`):** **`17/17` test files — `98/98` tests PASS `100%`** (chạy kiểm chứng độc lập bởi QA Lead: `2.50s`, `0` fail, `0` skipped, khóa `75/75` API routes chuẩn Zero-Trust).
- [x] **Tầng 3 — Native Mobile `.NET 8` Avalonia Headless (`xUnit` + `Avalonia.Headless`):** **`11/11` tests PASS `100%`** (chạy kiểm chứng độc lập bởi QA Lead: `1s`, `0` warning, `0` error trên `Release`).
- [x] **Tầng 4 — Visual & Ergonomic Audit (`UX-UI Reflection` 4 trục R1–R4):** **`4/4` trục PASS `100%`** trên **`12/12` ảnh chụp thực địa Light & Dark** (`docs/qa/images/wave1-g1/*.png`) cùng cây Visual Tree Avalonia `412×860`, sau khi đóng triệt để `UXR-FIX-01..02`.
- [x] **Tầng 5 — Security Architecture Audit (`/security-audit-stride`):** Đạt **`10/10` OWASP Top 10 `PASS`** và **`6/6` STRIDE `MITIGATED`** sau khi áp dụng 4 bản vá cứng hóa `TL-FIX-G1-01..04`.

---

## 2. Ma Trận Đối Soát 100% Tiêu Chí Cổng `GATE G1` (`MASTER-PLAN §7.3`)

QA Lead đã đối soát độc lập từng tiêu chí cứng của Cổng **`GATE G1`** trong `MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (§7.3) across `A1..A5`:

| # | Tiêu Chí Cổng `GATE G1` (`MASTER-PLAN §7.3`) | Ngưỡng Yêu Cầu Bắt Buộc | Bằng Chứng Thực Đo & Xác Minh Độc Lập | Phán Quyết |
|---|---|---|---|---|
| **1** | Chuyển góc nhìn ấm (`Kanban+ ↔ List Grid`) | `P95 ≤ 35 ms` (`< 50 ms`) | `TC-G1-01` (80 tasks, 10 mẫu ấm `Kanban+ → List Grid`): **`P50 = 14.7 ms` • `P95 = 19.8 ms`** (`≤ 35 ms`); tổng hợp 2 chiều 20 mẫu: **`P50 = 17.7 ms` • `P95 = 43.7 ms`** (`< 50 ms`). | **`✅ PASS`** |
| **2** | Bảng lưới ảo hóa `KzVirtualTaskGrid Auto-Size *` | `60 FPS` (`≤ 16.67 ms/frame`), R14.3 `Auto-Size *` | `TC-G1-01`: giữ tối đa **`38` DOM rows** (`≤ 45`), **`60 FPS`** (`avgFrameMs = 11.11 ms`), cột `Auto-Size *` rộng `456 px / 1.180 px`, **`0 px`** tràn ngang. | **`✅ PASS`** |
| **3** | Chặn chu trình `DAG` & FTS tiếng Việt không dấu (`PLAN-02`) | `DAG < 15 ms` • `FTS P95 ≤ 15 ms` | Hồi quy `plan02-backbone.spec.ts` (`6/6` PASS): `DAG PG17 DFS` **`P95 = 1.04 ms`** (`HTTP 14.53 ms`); `FTS` **SQL `P95 = 2.97 ms` • Server `6.20 ms` • HTTP `12.92 ms`**. | **`✅ PASS`** |
| **4** | Độ lệch dữ liệu `A1 (/board) ↔ A3 (/desktop)` | **`= 0%`** lệch trường/trạng thái | `TC-G1-04` + `desktop-multitab-and-parity.test.ts` (`8/8` PASS): khớp tuyệt đối 5 cột (`BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`), mã `${projectKey}-${number}`, `st.done`, 9 trường chi tiết và đa tab Khung Phải. | **`✅ PASS`** |
| **5** | Đồng bộ tự động 2 chiều `CustomerTicket ↔ Task` | **`< 1.000 ms`**, `0%` rò rỉ `BR-16`, chống Replay `± 300s` | `TC-G1-05` + `ticket-sync-and-zalo-replay.test.ts` (`8/8` PASS): **`51.03 ms`** (`IN_PROGRESS`), **`41.41 ms`** (`DONE → RESOLVED`); `0%` rò rỉ `internalNotes`; Zalo Webhook xác thực chữ ký trước Nonce Cache (`TL-FIX-G1-03`). | **`✅ PASS`** |
| **6** | Giải phẫu 5 cụm God-Components Web & `globals.css` | **`< 300 dòng/file`** (`< 280` mục tiêu), **`0` `!important`** | QA Lead đo trực tiếp `26` tệp thuộc 5 cụm + `ticket-drawer`: **`0` file ≥ 300 dòng**, lớn nhất **`277` dòng** (`app-shell.tsx`); `src/app/globals.css` = **`0` `!important`**. | **`✅ PASS`** |
| **7** | Native Mobile `A4` `.NET 8` Avalonia (`Rule R9` & `G012`) | 4 projects `.NET 8` sạch, `100% KztekComponentAvalonia`, 6 `UserControl`, Header ngoài `ScrollViewer`, `0` Emoji/HTML thô | `dotnet build -c Release` (`0` warning, `0` error), `dotnet test --no-build` **`11/11` PASS**, `71` điểm `kz:Kz*`, `PART_TopBar` ở `Grid.Row=0` ngoài `ScrollViewer` (`G012`), `5` `PathIcon` vector sạch Emoji, `KzRichMarkdownViewer` sạch HTML thô, `KzSegmentedPills` + `KzBottomSheetPicker`. | **`✅ PASS`** |
| **8** | Phản biện trực quan `UX-UI Reflection` 4 trục R1–R4 & Rule R14 | `4/4` trục PASS Light & Dark, WCAG AA `≥ 4.5:1`, chạm di động `≥ 44×44px` | `UX-REFLECTION-wave1-gate-g1` xác nhận `4/4` trục PASS trên `12/12` ảnh Light/Dark sau `UXR-FIX-01..02`; `0px` tràn ngang; `100%` căn giữa dọc (R14.1); đủ `<kbd>`/Tooltip (R14.2); Mobile Bottom Bar `76×51px` & `48×48px` (`≥ 44×44px`). | **`✅ PASS`** |
| **9** | An ninh `OWASP Top 10` & `STRIDE` + `OpenAPI 3.1.0` | `0` lỗ hổng Critical/High, `0` OpenAPI drift, `75/75` API routes Zero-Trust | `REVIEW-wave1-g1-stride-audit`: `10/10` OWASP `PASS`, `6/6` STRIDE `MITIGATED`, `TL-FIX-G1-01..04` đã vá & verify; `public/openapi.json` (`29` schemas, `12` paths) `0` drift; `75/75` routes phủ `withApiAuth`. | **`✅ PASS`** |
| **10** | Vệ sinh dữ liệu & kho lỗi mở (`Rule R5`) | `P0 = 0`, `P1 = 0`, `COUNT([TEST]) = 0`, dữ liệu gốc toàn vẹn | QA Lead truy vấn trực tiếp `PG 17.11`: **`COUNT([TEST]) = 0`** trên `11/11` bảng; **`108/108`** tasks gốc toàn vẹn `100%`; `ACTIVE_TEST_PORTS = 0`; kho lỗi mở **`P0 = 0, P1 = 0, P2 = 0, P3 = 0`**. | **`✅ PASS`** |

---

## 3. Kết Quả Kiểm Chứng Độc Lập Trực Tiếp Của QA Lead (`Independent Two-Eyes Verification`)

Thực thi nguyên tắc **Two-Eyes Principle (Rule R4)** lúc `2026-12-07 16:22–16:23 (GMT+7)`, QA Lead đã trực tiếp chạy **4 phép kiểm định độc lập** không dựa vào lời báo cáo gián tiếp:

### 3.1. Chạy Độc Lập Bộ Kiểm Thử `Vitest` & `.NET 8 Avalonia Headless`

1. **`npx vitest run`:** **`Test Files 17 passed (17) — Tests 98 passed (98)`** (`Duration 2.50s`, `Exit Code = 0`). Toàn bộ 17 tệp unit/contract/security từ Wave 0, PLAN-02 đến Wave 1 (`normalized-store`, `excel-csv-and-bulk`, `web-push-and-swipe`, `desktop-multitab-and-parity`, `ticket-sync-and-zalo-replay`, `api-auth-coverage` `75/75` routes, `openapi-contracts`) đều xanh `100%`.
2. **`dotnet test mobile/KztekWorkManagement.sln -c Release --no-build`:** **`Passed! — Failed: 0, Passed: 11, Skipped: 0, Total: 11, Duration: 1 s`** (`Exit Code = 0`).

### 3.2. Kiểm Đếm Tĩnh Trực Tiếp 5 Cụm God-Components, `globals.css` & Bằng Chứng Ảnh `UX-UI Reflection`

| Hạng Mục Kiểm Đếm Trực Tiếp | Kết Quả Đo Độc Lập Của QA Lead | Ngưỡng `GATE G1` | Đánh Giá |
|---|---|---|---|
| Tổng tệp thuộc 5 cụm God-Components + `ticket-drawer` | `26` tệp (`app-shell`, `board-view`, `task-dialog`, `settings`, `users`, `ticket-drawer`) — **`0` tệp ≥ 300 dòng**, cao nhất **`277` dòng** (`app-shell.tsx`), kế tiếp `272` (`board-view.tsx`), `265` (`task-metadata-panel.tsx`), `264` (`task-dialog.tsx`), `247` (`ticket-drawer-comments.tsx`), `226` (`users/page.tsx`), `216` (`settings/page.tsx`) | `< 300 dòng/file` (`< 280` mục tiêu) | **✅ ĐẠT CHUẨN** |
| Số khai báo `!important` trong `src/app/globals.css` | **`0`** khai báo (bảo toàn sau bản vá CSS Cascade Layer `UXR-FIX-01`) | `= 0` | **✅ ĐẠT CHUẨN** |
| Số ảnh chụp thực địa Light/Dark tại `docs/qa/images/wave1-g1/` | **`12 / 12`** tệp `.png` hiện hữu đầy đủ cho `A1`, `A2`, `A3`, `A5` | Đủ 12 trạng thái | **✅ ĐẠT CHUẨN** |

### 3.3. Kiểm Toán SQL Chỉ Đọc Trực Tiếp Trên `PostgreSQL 17.11 (WorkingManager)`

QA Lead đã kết nối chỉ đọc (`SELECT`) trực tiếp vào `PostgreSQL 17.11 on x86_64-windows` (`WorkingManager`) và xác nhận:

| Nhóm Kiểm Toán SQL Trực Tiếp | Kết Quả Thu Thập Độc Lập | Trạng Thái |
|---|---|---|
| **Quét bản ghi kiểm thử `[TEST]` trên 11/11 bảng** (`User`, `Project`, `Sprint`, `Label`, `Task`, `Subtask`, `CustomerTicket`, `TicketComment`, `Attachment`, `Notification`, `TransactionalOutbox`) | **`0 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 0`** → **`COUNT([TEST]) = 0`** | **✅ SẠCH TUYỆT ĐỐI** |
| **Toàn vẹn dữ liệu dự án gốc hiện hữu** | `total_projects = 5` • `total_tasks = 108` • **`valid_hierarchy_tasks = 108 / 108` (`100%`)** • `total_subtasks = 11` • `total_tickets = 1` | **✅ TOÀN VẸN 100%** |

---

## 4. Đánh Giá Kho Lỗi Mở & Quyết Định Quyền Phủ Quyết (`Rule R5 — VETO Evaluation`)

| Mức Độ Lỗi | Số Lỗi Phát Hiện Trong Chu Trình Wave 1 | Đã Đóng & Xác Minh Lại | Còn Mở Tại Thời Điểm Ký Duyệt | Ngưỡng Cho Phép (`Rule R5`) |
|---|---:|---:|---:|---|
| **P0 (Blocker / Critical)** | `0` | `0` | **`0`** | `= 0` (Bắt buộc VETO nếu `> 0`) |
| **P1 (High / Security / Contrast)** | `4` (`TL-FIX-G1-01..03`, `UXR-FIX-01`) | `4` | **`0`** | `= 0` (Bắt buộc VETO nếu `> 0`) |
| **P2 (Medium / Polish)** | `2` (`TL-FIX-G1-04`, `UXR-FIX-02`) | `2` | **`0`** | Không chặn Sign-off |
| **P3 (Low / Cosmetic)** | `0` | `0` | **`0`** | Không chặn Sign-off |

> **Phán quyết Quyền Phủ Quyết (`Rule R5`):** Toàn bộ **6/6** điểm phát hiện trong Bước `4.1` (`TL-FIX-G1-01..04`) và Bước `4.2` (`UXR-FIX-01..02`) đã được vá triệt để, kiểm chứng lại bằng tự động hóa (`125/125` PASS) và chụp ảnh thực địa (`12/12` ảnh Light/Dark). Kho lỗi mở bằng **`0` trên mọi mức độ (`P0 = P1 = P2 = P3 = 0`)**. **QA Lead quyết định KHÔNG KÍCH HOẠT VETO và chính thức ban hành phê duyệt `✅ GO / GATE G1 QA RELEASE SIGN-OFF APPROVED`.**

---

## 5. Ghi Chú Sẵn Sàng Vận Hành Production & Bàn Giao Sang Khối DevOps (`Production Readiness Notes`)

QA Lead bàn giao các yêu cầu vận hành & cấu hình CI/CD bắt buộc sang **Bước 4.5 (`devops-engineer`)** và **Bước 4.6 (`devops-lead`)**:

1. **Biến Môi Trường Bảo Mật Fail-Closed Trên Production (Bắt Buộc):**
   - **`ENCRYPTION_KEY` (chuỗi 64 ký tự hex — 32 bytes):** Bắt buộc cấu hình trên Production cho cơ chế mã hóa **AES-256-GCM Fail-Closed** của Web Push (`/api/push/web-subscribe` — `web-push-store.ts`). Nếu thiếu biến này, hệ thống chủ động từ chối lưu khóa `auth` thay vì lưu bản rõ.
   - **`ZALO_WEBHOOK_SECRET` hoặc `SystemSetting.oaSecretKey`:** Bắt buộc cấu hình trước khi bật tích hợp Zalo OA Webhook trên Production vì `/api/integrations/zalo/webhook` vận hành **Fail-Closed `HTTP 403`** khi chưa có khóa xác thực chữ ký HMAC.
2. **Yêu Cầu Khóa Cứng Cổng CI `GATE G1` Tại Bước 4.5 (`.github/workflows/ci-gate-g0.yml`):**
   - Tích hợp chạy tự động `tests/e2e/wave1-gate-g1.spec.ts` song hành với `plan02-backbone.spec.ts` và `wave0-gate-g0.spec.ts` (tổng `16` kịch bản Playwright).
   - Bổ sung bước kiểm soát tĩnh **God-Component Guard (`< 300 dòng/file`)** cho 5 cụm đã giải phẫu (`app-shell`, `board-view`, `task-dialog`, `settings`, `users`) và `globals.css` (`0` `!important`) để chống phình mã ngược về sau.
   - Duy trì kiểm tra `npx tsc --noEmit`, `npm run build`, `npx vitest run` (`98/98`), `dotnet test mobile/KztekWorkManagement.sln -c Release --no-build` (`11/11`) và kiểm tra `0-drift` cho `public/openapi.json`.
3. **Đồng Bộ Hồ Sơ SDLC & Code Graph Tại Bước 4.5:**
   - Cập nhật `docs/SDLC-INDEX.md` (giữ nguyên chuẩn đánh số `01..17` theo Rule R13) bổ sung trọn bộ hồ sơ Wave 1 (`TDD`, `REVIEW/STRIDE`, `UX-REFLECTION`, `QA-REPORT`, `QA-SIGNOFF`) và xuất `.docx` + `.pdf`.
   - Đồng bộ `code-graph/CODE-GRAPH.md` phản ánh các thay đổi từ Bước `4.1 → 4.5` và xuất `.docx` + `.pdf`.

---

## 6. Chữ Ký Phê Duyệt Chính Thức (`Formal Release Sign-Off`)

| Vai Trò | Đơn Vị / Cấp Bậc | Trạng Thái Phê Duyệt | Thời Điểm Ký |
|---|---|---|---|
| **QA Lead** | L3 — Lead (Quyền Phủ Quyết `Rule R5`) | **✅ APPROVED — `GO / GATE G1 QA RELEASE SIGN-OFF`** | `2026-12-07 16:25 (GMT+7)` |
| **Người tiếp nhận kế tiếp** | DevOps Engineer (L5 — Bước `4.5`) & DevOps Lead (L3 — Bước `4.6`) | Đã mở khóa triển khai CI `GATE G1`, `SDLC-INDEX` và phê duyệt phát hành Wave 1 | — |
