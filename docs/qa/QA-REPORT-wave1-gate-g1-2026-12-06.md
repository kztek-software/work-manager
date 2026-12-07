# BÁO CÁO KIỂM THỬ E2E, BENCHMARK HIỆU NĂNG & HỒI QUY ĐA TẦNG — WAVE 1 (`GATE G1`)

| Thuộc tính | Giá trị |
|---|---|
| **Mã tài liệu** | `QA-REPORT-wave1-gate-g1-2026-12-06` |
| **Kế hoạch liên quan** | `PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06` (Bước `4.3/12` — `WF-FEATURE`) |
| **Môi trường kiểm thử thực địa** | `Next.js 16.3.1` Production (`http://127.0.0.1:3014`) + `PostgreSQL 17.11` (`WorkingManager`) + `.NET 8` Avalonia Headless (`Release`) |
| **Người thực hiện** | QA Engineer (L5 — Junior IC, báo cáo lên QA Lead L3) |
| **Ngày thực hiện** | 2026-12-07 |
| **Phán quyết kỹ thuật** | **✅ 100% PASS (125/125 TESTS ACROSS 3 LAYERS) — ĐẠT TOÀN BỘ TIÊU CHÍ ĐỊNH LƯỢNG `GATE G1`** |

---

## 1. Tóm tắt Điều hành & Phán quyết

Đã triển khai mới bộ kiểm thử E2E & Benchmark thực địa `tests/e2e/wave1-gate-g1.spec.ts` (`5` tổ hợp kịch bản `TC-G1-01..05`) và thực thi toàn bộ chuỗi kiểm thử hồi quy đa tầng trên ứng dụng production thật nối trực tiếp `PostgreSQL 17.11 (WorkingManager)`:

- **Tổng hợp 3 tầng kiểm thử tự động — `125/125` PASS (`100%`):**
  1. **Playwright E2E & Benchmark (Production `:3014`):** **`16/16` PASS** (`37.2s`), gồm `5/5` Wave 1 Gate G1 (`wave1-gate-g1.spec.ts`), `6/6` PLAN-02 Backbone (`plan02-backbone.spec.ts`), và `5/5` Wave 0 Gate G0 (`wave0-gate-g0.spec.ts` — đã cập nhật selector tương thích giao diện `/desktop` 3-Pane Workstation mới).
  2. **Vitest Unit & Security Suite:** **`17/17` files, `98/98` tests PASS** (`5.67s`), xác nhận bảo vệ Zero-Trust `75/75` API routes, bảo mật Electron, Formula Injection, Web Push SSRF/AES-256-GCM và Zalo Anti-Replay.
  3. **Native Mobile `.NET 8` Avalonia Headless (`dotnet test --no-build`):** **`11/11` tests PASS** (`2s`), xác nhận `100% KztekComponentAvalonia` (Rule R9), cố định Header ngoài `ScrollViewer` (`G012`), `5` `PathIcon` vector sạch Emoji và sạch thẻ HTML thô.
- **Tất cả chỉ số định lượng `GATE G1` đều vượt ngưỡng yêu cầu:**
  - Chuyển góc nhìn ấm `Kanban+ → List Grid` (80 tasks): **`P50 = 14.7 ms`**, **`P95 = 19.8 ms`** (đạt mục tiêu `≤ 35 ms`, `< 50 ms`); tổng hợp 2 chiều `Kanban+ ↔ List Grid`: **`P50 = 17.7 ms`**, **`P95 = 43.7 ms`** (`< 50 ms`).
  - Lưới ảo hóa `KzVirtualTaskGrid Auto-Size *`: giữ tối đa **`38` DOM rows** (`≤ 45`) khi cuộn 80 tasks, **`0 px`** tràn ngang, cột `Auto-Size *` rộng **`456 px / 1.180 px`**, tốc độ khung hình ước tính **`60 FPS`** (`avgFrameMs = 11.11 ms`).
  - Đồng bộ `A1 ↔ A3` (`/board ↔ /desktop`): **`0%`** lệch dữ liệu, đủ 5 cột (`BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`), mã thật `TSTG1-...` và đa tab Khung Phải.
  - Đồng bộ 2 chiều `CustomerTicket ↔ Task`: **`51.03 ms`** (`IN_PROGRESS`) và **`41.41 ms`** (`DONE → RESOLVED`) — nhanh gấp ~20 lần ngưỡng `< 1.000 ms`, **`0%`** rò rỉ `internalNotes` (`BR-16`).
- **Hậu kiểm vệ sinh hệ thống & CSDL:** Đã tắt sạch tiến trình máy chủ test cổng `3014` (`ACTIVE_TEST_PORTS = 0`) và chạy truy vấn SQL hậu kiểm trực tiếp xác nhận **`COUNT([TEST]) = 0`** trên toàn bộ **11 bảng** của `WorkingManager`.

---

## 2. Bảng Tổng Hợp Kết Quả Kiểm Thử Đa Tầng

| Tầng kiểm thử | Bộ kiểm thử / Lệnh thực thi | Kết quả | Thời gian | Trạng thái |
|---|---|---|---|---|
| **E2E Wave 1 (`GATE G1`)** | `tests/e2e/wave1-gate-g1.spec.ts` (`http://127.0.0.1:3014`) | `5/5` PASS (`TC-G1-01..05`) | `12.5 s` | ✅ PASS |
| **E2E Hồi quy `PLAN-02`** | `tests/e2e/plan02-backbone.spec.ts` (`http://127.0.0.1:3014`) | `6/6` PASS (`TC-P02-01..06`, `0%` hồi quy) | `9.0 s` | ✅ PASS |
| **E2E Hồi quy `Wave 0`** | `tests/e2e/wave0-gate-g0.spec.ts` (`http://127.0.0.1:3014`) | `5/5` PASS (`TC-G0-01..05`, `0%` hồi quy) | `9.1 s` | ✅ PASS |
| **Unit & Security (Vitest)** | `npx vitest run` | `17/17` files, `98/98` tests PASS | `5.67 s` | ✅ PASS |
| **Native Mobile `.NET 8`** | `dotnet test mobile\KztekWorkManagement.sln -c Release --no-build` | `11/11` Headless XUnit PASS | `2.0 s` | ✅ PASS |
| **Tổng cộng toàn hệ thống** | **Toàn bộ 3 tầng (Playwright + Vitest + Avalonia)** | **`125/125` PASS (`0` fail, `0` skipped)** | **`44.9 s`** | **✅ 100% PASS** |

---

## 3. Chi Tiết Kiểm Chứng 5 Tổ Hợp Kịch Bản `Wave 1 Gate G1` (`TC-G1-01..05`)

| Mã Test Case | Phạm vi kiểm chứng thực địa | Kết quả xác minh chính | Trạng thái |
|---|---|---|---|
| `TC-G1-01` | Chuyển góc nhìn ấm `Kanban+ ↔ List Grid` (80 tasks) & `KzVirtualTaskGrid Auto-Size *` | `Kanban+ → List Grid`: `P50 = 14.7 ms`, `P95 = 19.8 ms` (`≤ 35 ms`); tổng hợp 2 chiều `P95 = 43.7 ms` (`< 50 ms`); Virtual Grid giữ `38` DOM rows (`≤ 45`), `60 FPS`, cột `Auto-Size *` `456 px`, `0 px` tràn ngang. | ✅ PASS |
| `TC-G1-02` | `TaskInspectorDrawer (560px)`, `Bulk Edit + Undo RESTORE`, `TL-FIX-G1-01` IDOR Guard & `Excel/CSV I/O` | `VIEWER` bị chặn `403 FORBIDDEN_VIEWER` trên `bulk` & `import`; `TL-FIX-G1-01` chặn `sprintId` ngoại dự án trả `400 INVALID_SPRINT`; `RESTORE` khôi phục 3/3 task; xuất CSV có UTF-8 BOM, `Cache-Control: no-store`, vô hiệu hóa Formula Injection (`'=CMD...`); xuất XLSX đúng header ZIP `PK`; `TaskInspectorDrawer` mở rộng `≥ 480 px` hỗ trợ `J`/`K`/`Esc`. | ✅ PASS |
| `TC-G1-03` | Mobile Web PWA (`390×844`), `Persistent Bottom Bar`, `/sw.js` & Web Push SSRF/Auth | `0 px` tràn ngang; `5/5` nút `Persistent Bottom Bar` đo `76×51 px` (4 tab) và `48×48 px` (nút `+`) đều `≥ 44×44 px`; `/sw.js` trả `200 OK`; `/api/push/web-subscribe` chặn `401` khi chưa đăng nhập, chặn SSRF `169.254.169.254` & non-HTTPS (`400`), lưu thành công (`201`, mã hóa AES-256-GCM) và hủy sạch (`200`). | ✅ PASS |
| `TC-G1-04` | Đồng bộ `A1 ↔ A3` (`0%` lệch) & Desktop `3-Pane Multi-Tab Workstation` (`/desktop`) | Xác nhận đủ 5 cột (`BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`), mã thật `TSTG1-...`, mở nhiều tab ở Khung Phải; cập nhật Task qua `PATCH /api/projects/[id]/tasks/[taskId]` đồng bộ tức thì sang `/desktop` với **`0%` lệch** tiêu đề & trạng thái. | ✅ PASS |
| `TC-G1-05` | Đồng bộ 2 chiều `CustomerTicket ↔ Task (< 1s)`, `TicketSlideOverDrawer (620px)`, `BR-16` & Zalo Anti-Replay (`± 300s`) | Chuyển Ticket → Task, cập nhật Task `IN_PROGRESS` (`51.03 ms`) và `DONE` (`41.41 ms`) tự động đồng bộ Ticket sang `IN_PROGRESS` và `RESOLVED`; `/api/tickets/track/[code]` lộ **`0%`** `internalNotes` & `isInternalOnly`; Zalo Webhook xác thực chữ ký trước Nonce Cache (`TL-FIX-G1-03`), chặn timestamp cũ quá `± 300s` (`401 REPLAY_EXPIRED`), chặn phát lại (`401 REPLAY_DUPLICATE`); mở `TicketSlideOverDrawer (620px)` trên `/projects/[id]/tickets` sạch lỗi. | ✅ PASS |

---

## 4. Bảng Số Liệu Benchmark Thực Đo Cho Cổng `GATE G1`

| Chỉ số Benchmark | Ngưỡng yêu cầu `GATE G1` | Giá trị đo thực tế (`Next.js 16.3.1` + `PG 17.11`) | Đánh giá |
|---|---|---|---|
| Chuyển góc nhìn `Kanban+ → List Grid` (80 tasks, 10 mẫu ấm) | `P95 ≤ 35 ms` (`< 50 ms`) | `Min 13.1 ms` • **`P50 14.7 ms`** • **`P95 19.8 ms`** • `Avg 15.38 ms` | ✅ ĐẠT |
| Chuyển góc nhìn tổng hợp `Kanban+ ↔ List Grid` (20 mẫu ấm) | `P95 < 50 ms` | `Min 13.1 ms` • **`P50 17.7 ms`** • **`P95 43.7 ms`** • `Avg 25.88 ms` | ✅ ĐẠT |
| Số DOM rows tối đa `KzVirtualTaskGrid` khi cuộn 80 tasks | `≤ 45` DOM rows | **`38` DOM rows** (`0 px` tràn ngang, cột `Auto-Size *` rộng `456 px / 1.180 px`) | ✅ ĐẠT |
| Độ mượt cuộn bảng ảo hóa `KzVirtualTaskGrid` | `60 FPS` (`≤ 16.67 ms/frame`) | **`60 FPS`** (`avgFrameMs = 11.11 ms`) | ✅ ĐẠT |
| Đồng bộ `CustomerTicket ↔ Task` (`IN_PROGRESS`) | `< 1.000 ms` | **`51.03 ms`** | ✅ ĐẠT |
| Đồng bộ `CustomerTicket ↔ Task` (`DONE → RESOLVED`) | `< 1.000 ms` | **`41.41 ms`** | ✅ ĐẠT |
| Đồng bộ dữ liệu `A1 (/board) ↔ A3 (/desktop)` | `0%` lệch trường/trạng thái | **`0%` lệch** (khớp tuyệt đối 5 cột, `projectKey-number`, tiêu đề & trạng thái) | ✅ ĐẠT |
| Hồi quy `PLAN-02` — Kiểm tra chu trình DAG trên PG 17 DFS | `P95 < 15 ms` | `P50 0.64 ms` • **`P95 1.04 ms`** (HTTP Loopback `P95 14.53 ms`) | ✅ ĐẠT |
| Hồi quy `PLAN-02` — Tìm kiếm FTS tiếng Việt không dấu (`GET /api/search`) | `P95 ≤ 15 ms` | SQL **`P95 2.97 ms`** • Server **`P95 6.20 ms`** • HTTP **`P95 12.92 ms`** | ✅ ĐẠT |

---

## 5. Bằng Chứng Hậu Kiểm Vệ Sinh Hệ Thống & CSDL (`COUNT([TEST]) = 0`)

- **Cổng máy chủ kiểm thử cô lập (`3014`):** `Get-NetTCPConnection -LocalPort 3014` xác nhận **`ACTIVE_TEST_PORTS = 0`** (không còn tiến trình server kiểm thử chạy ngầm).
- **Truy vấn SQL hậu kiểm trực tiếp trên `PostgreSQL 17.11 (WorkingManager)` sau khi hoàn tất toàn bộ 16 bài E2E:**

| Bảng CSDL (`WorkingManager`) | Điều kiện quét dữ liệu kiểm thử | Số bản ghi tồn đọng (`COUNT`) | Trạng thái |
|---|---|---|---|
| `User` | `name LIKE '%[TEST]%' OR email LIKE 'test_%@test.internal'` | `0` | ✅ SẠCH |
| `Project` | `name LIKE '%[TEST]%' OR key IN ('TSTG0','TSTP2A','TSTP2B','TSTG1','TSTG1B')` | `0` | ✅ SẠCH |
| `Sprint` | `name LIKE '%[TEST]%'` | `0` | ✅ SẠCH |
| `Label` | `name LIKE '%[TEST]%'` | `0` | ✅ SẠCH |
| `Task` | `title LIKE '%[TEST]%'` | `0` | ✅ SẠCH |
| `Subtask` | `title LIKE '%[TEST]%'` | `0` | ✅ SẠCH |
| `CustomerTicket` | `title LIKE '%[TEST]%' OR customerEmail LIKE 'test_%@test.internal'` | `0` | ✅ SẠCH |
| `TicketComment` | `message LIKE '%[TEST]%'` | `0` | ✅ SẠCH |
| `Attachment` | `fileName LIKE '%[TEST]%'` | `0` | ✅ SẠCH |
| `Notification` | `title LIKE '%[TEST]%' OR message LIKE '%[TEST]%'` | `0` | ✅ SẠCH |
| `TransactionalOutbox` | `payload::text LIKE '%[TEST]%' OR '%test_wave%' OR '%test_plan02%'` | `0` | ✅ SẠCH |

> **Kết luận vệ sinh dữ liệu:** **`COUNT([TEST]) = 0`** trên toàn bộ **11/11** bảng kiểm toán của `PostgreSQL 17.11 (WorkingManager)`.

---

## 6. Bàn Giao (Handoff Payload) Cho Bước `4.4` (`qa-lead`)

- **`do_not_redo`:** Đã hoàn tất viết & thực thi `tests/e2e/wave1-gate-g1.spec.ts` (`5/5 PASS`), cập nhật tương thích `/desktop` 3-Pane trên `wave0-gate-g0.spec.ts` (`5/5 PASS`) và `plan02-backbone.spec.ts` (`6/6 PASS`), chạy trọn bộ hồi quy 3 tầng đạt **`125/125 PASS`** (`16/16` Playwright E2E + `98/98` Vitest + `11/11` Avalonia Headless), đo đầy đủ benchmark thực địa `GATE G1`, tắt sạch server test (`ACTIVE_TEST_PORTS = 0`), xác nhận SQL **`COUNT([TEST]) = 0`**, và xuất bản báo cáo `.md`/`.docx`/`.pdf`.
- **`watch_out`:**
  1. Khi triển khai Production thật cho Web Push (`/api/push/web-subscribe`), bắt buộc cấu hình biến môi trường `ENCRYPTION_KEY` (64 ký tự hex) vì cơ chế Fail-Closed AES-256-GCM sẽ từ chối mã hóa nếu thiếu khóa này.
  2. Zalo Webhook (`/api/integrations/zalo/webhook`) vận hành Fail-Closed `403` nếu chưa cấu hình `ZALO_WEBHOOK_SECRET` hoặc `oaSecretKey` trong `SystemSetting`.
  3. Không còn bất kỳ lỗi P0/P1/P2 nào tồn đọng từ cả 3 bước `4.1` (Code Review + STRIDE), `4.2` (UX-UI Reflection 4 trục R1–R4), và `4.3` (E2E + Benchmark + Regression).
- **`next_inputs`:** Đọc `steps/STEP-4.4-qal-wave1-gate-g1-signoff.md`, `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md`, `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.md`, và `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.md` để ban hành phán quyết ký duyệt `GATE G1 SIGN-OFF`.
