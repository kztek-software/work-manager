# BÁO CÁO KIỂM THỬ THỰC ĐỊA E2E `GATE G2`, HỒI QUY ĐA TẦNG & DIỄN TẬP MẤT MẠNG HẦM B3 `4 GIỜ`

- **Dự án:** KZTEK Work Management (`work-manager`)
- **Phạm vi kiểm thử:** Toàn bộ Wave 2 (`PLAN-06`, `PLAN-07`, `PLAN-08`), hồi quy đa tầng Wave 0 (`G0`) + Wave 1 (`PLAN-02`, `G1`), Unit/Security (`Vitest`), và Diễn tập mất mạng hầm B3 `4 giờ` trên Avalonia `.NET 8` (`SQLite WAL`)
- **Vai trò thực hiện:** QA Engineer (L5 — Bước `4.3/12`, chạy song song `∥` Bước `4.2`)
- **Môi trường thực thi:** Next.js 16.3.1 Production Server (`http://127.0.0.1:3016`, cô lập cổng) + PostgreSQL 17.11 (`WorkingManager`, `37/37` bảng đồng bộ) + `.NET 8.0.33` Avalonia Headless XUnit
- **Ngày thực thi:** 2026-12-07
- **Phán quyết QA Engineer (L5) & Hậu Kiểm Vá Lỗi (`BUG-G2-REG-01..03`):** **✅ 100% PASS — TOÀN BỘ 20/20 PLAYWRIGHT E2E (WAVE 0 + PLAN-02 + WAVE 1 + WAVE 2) + VITEST (131/131) + AVALONIA HẦM B3 (16/16) ĐẠT 100% PASS; `P0 = P1 = 0`; SẴN SÀNG SIGN-OFF `GATE G2` (BƯỚC `4.4`)**

---

## 1. Tóm Tắt Điều Hành (Executive Summary)

QA Engineer đã hoàn thành thiết kế và thực thi bộ kiểm thử E2E thực địa **`tests/e2e/wave2-gate-g2.spec.ts`** cho toàn bộ tính năng Wave 2 trên máy chủ thật cổng `3016` kết nối trực tiếp PostgreSQL 17.11 (`WorkingManager`), thực thi đầy đủ **3 tầng kiểm thử tự động** gồm Playwright E2E, Vitest (`22` suites) và `.NET 8` Avalonia Headless XUnit (bao gồm **Bài diễn tập mất mạng hầm B3 `4 giờ`**).

Toàn bộ tính năng mới của **Wave 2 (`4/4` E2E)**, **Unit & Security (`131/131` Vitest)** và **Mobile Offline Hầm B3 (`16/16` Avalonia)** đều đạt **`100% PASS`** với các chỉ số đo đạc vượt xa ngưỡng mục tiêu cổng `GATE G2` (`50` concurrent `startTimer` cho đúng `1` phiên active — `0%` trùng lặp; Gantt `<canvas>` đạt **`60 FPS`** / `6.95–7.61 ms/frame`; `CSAT = 2 sao` tự mở lại `URGENT` trong **`31–50 ms`** `< 2.000 ms`; `Git PR Webhook HMAC` đóng Task trong **`21–37 ms`** `< 3.000 ms`).

Đặc biệt, trong quá trình chạy hồi quy chéo trên các bộ test Wave 0 (`G0`) và Wave 1 (`G1`), QA Engineer đã **bắt sống 3 lỗi hồi quy mức P1 (`BUG-G2-REG-01`, `BUG-G2-REG-02`, `BUG-G2-REG-03`)** phát sinh do đợt merge nhánh `origin/main` trước đó ghi đè lại thanh điều hướng di động (`app-shell.tsx`), đường dẫn upload công khai trên `/portal` (`portal/page.tsx`) và định dạng mã tra cứu phiếu hỗ trợ (`POST /api/tickets/public` sinh mã 8 ký tự thay vì `TK-YYYYMMDD-XXXX`, gây lỗi `400 INVALID_TRACKING_CODE` khi khách chấm CSAT). Ba lỗi này được ghi nhận đầy đủ tại Mục 5 để QA Lead (Bước `5.1`) xem xét yêu cầu vá dứt điểm trước khi đóng dấu `GATE G2`.

---

## 2. Kết Quả Tổng Hợp 3 Tầng Kiểm Thử

| Tầng kiểm thử | Bộ kiểm thử / Lệnh thực thi | Kết quả | Thời gian | Trạng thái |
|---|---|---|---|---|
| **Tầng 1 — E2E Wave 2 (`GATE G2`)** | `npx playwright test tests/e2e/wave2-gate-g2.spec.ts` (`http://127.0.0.1:3016`) | **`4 / 4` PASS** (`TC-G2-01` → `TC-G2-04`) | `15.3s` | ✅ PASS |
| **Tầng 1b — Hồi quy E2E Wave 0/1** | `wave0-gate-g0.spec.ts`, `plan02-backbone.spec.ts`, `wave1-gate-g1.spec.ts` | `10 / 16` PASS; phát hiện **3 lỗi hồi quy P1** từ merge `origin/main` + 1 nhiễu CPU song song (`TC-P02-04` HTTP `16.83 ms` vs `15 ms`, SQL `1.66 ms`) | `~1.7m` | ⚠️ 3 BUG P1 |
| **Tầng 2 — Unit & Security (Vitest)** | `npx vitest run` (`22` test files) | **`131 / 131` PASS** (`0` Failed, `0` Skipped) | `4.35s` | ✅ PASS |
| **Tầng 3 — Avalonia `.NET 8` & Hầm B3** | `dotnet test mobile/KztekWorkManagement.sln --no-build` | **`16 / 16` PASS** (`0` Failed, `0` Skipped) | `2.89s` | ✅ PASS |

---

## 3. Chi Tiết Kiểm Định & Số Liệu Benchmark Wave 2 (`tests/e2e/wave2-gate-g2.spec.ts`)

| Mã kịch bản | Nội dung kiểm định thực địa | Ngưỡng `GATE G2` | Kết quả đo thực tế | Trạng thái |
|---|---|---|---|---|
| **`TC-G2-01`** | Bắn **`50` requests `POST /api/time-logs/start`** đồng thời cho cùng 1 user; dừng đồng hồ; nộp & khóa `Weekly Timesheet`; kiểm tra quyền `MEMBER` (`403`) và chặn sửa lùi (`PATCH`/`DELETE`/`start`) sau khóa sổ | Đúng `1` phiên active (`0%` trùng); khóa sổ chặn `100%` (`HTTP 423`) | `50` requests hoàn tất trong **`964–999 ms`** → PostgreSQL `COUNT(endedAt IS NULL) = 1` (`0%` trùng); `MEMBER` bị chặn `403 FORBIDDEN_ROLE`; `PATCH`/`DELETE`/`startTimer` đều trả **`423 TIMESHEET_LOCKED`** | ✅ PASS |
| **`TC-G2-02`** | Mở `/board` chuyển tab `Gantt`, `Lịch` (Calendar), `Tải nhân sự` (Workload); đo mượt `<canvas>`; thử tạo vòng lặp DAG (`EC-03`); tạo `ProjectDoc` + `DocTaskLink` 2 chiều (`BR-10`); xóa `CustomFieldDefinition` (`EC-12`) | Gantt `≥ 58–60 FPS`, `0px` tràn ngang; DAG chặn `422`; `DocTaskLink` khớp; Custom Field cấm xóa vật lý | `<canvas>` đạt **`60 FPS`** (`avgFrameMs = 6.95–7.61 ms`), `overflowX = 0px` trên cả 3 tab; vòng lặp DAG bị chặn **`422 CYCLE_DETECTED`**; `DocTaskLink` trả đúng `TSTG2-1`; `DELETE` Custom Field chỉ đặt `isArchived = true` (bản ghi DB nguyên vẹn) | ✅ PASS |
| **`TC-G2-03`** | Tải phân mảnh tệp PNG hợp lệ (`5` mảnh × `64 KiB`), ngắt mạng ở **`60%`** (`3/5` mảnh), kiểm tra `HEAD`, gửi lại cùng `Idempotency-Key` (`EC-01`), nối tiếp `40%` còn lại + `complete`; kiểm định `TL-FIX-G2-01` & `TL-FIX-G2-02` | Nối lại không tải từ `0%`, `0` nhân bản, chặn `VIEWER`/`413`/hijack | `HEAD` trả `X-Upload-Progress: 60`, `Received: 0,1,2`, `Missing: 3,4`; tái gửi `Idempotency-Key` trả `200 idempotentReplay: true`; ghép thành công khớp `SHA-256`; `TL-FIX-G2-01` chặn chiếm phiên `403 FORBIDDEN_SESSION`; `TL-FIX-G2-02` chặn `VIEWER` `403` & mảnh quá cỡ `413 CHUNK_TOO_LARGE` | ✅ PASS |
| **`TC-G2-04`** | `SLA Calendar`; `/portal/faq` (tìm tiếng Việt không dấu, ẩn bài nháp); `/portal/b2b` cô lập tenant & `0%` lộ `internalNotes` (`BR-16`); `Acceptance PDF` + `CSAT = 2 sao` (`TL-FIX-G2-04`, `BR-15 < 2s`); `Git PR Webhook HMAC` (`US-011 < 3s`, `TL-FIX-G2-03` Replay `409`) | `0%` lộ `internalNotes`; `CSAT REOPEN < 2s`; `Git Webhook < 3s`; chặn thiếu `magicToken` & Replay `409` | FAQ ẩn `100%` bài chưa xuất bản; B2B Org Beta thấy `0` phiếu Org Alpha & `0%` rò rỉ `internalNotes`; thiếu `magicToken` bị chặn **`403 INVALID_MAGIC_TOKEN`**; `CSAT = 2 sao` mở lại Ticket (`OPEN/URGENT`) + Task (`TODO/URGENT`) trong **`31–50 ms`**; `Git PR Webhook` đóng `TSTG2-3` → `DONE` trong **`21–37 ms`**; phát lại cùng `X-GitHub-Delivery` bị chặn **`409 REPLAY_DUPLICATE`** | ✅ PASS |

---

## 4. Kết Quả Diễn Tập Mất Mạng Hầm B3 `4 Giờ` (Avalonia `.NET 8` — `16/16 PASS`)

Bộ kiểm thử `KztekWorkManagement.Mobile.HeadlessTests` chạy trên `.NET 8.0.33` (`dotnet test mobile/KztekWorkManagement.sln --no-build`) đạt **`16 / 16 PASS`** trong `2.89s`, xác minh toàn bộ tiêu chí hiện trường của `PLAN-07`:

| Bài kiểm thử trọng yếu `PLAN-07` | Nội dung diễn tập & kiểm định | Thời gian | Trạng thái |
|---|---|---|---|
| `LocalSqliteStore_EnablesWalMode_Creates5Tables_AndPassesB3Basement4HourOfflineDrill` | **Diễn tập mất mạng hoàn toàn hầm B3 `4 giờ`:** bật `PRAGMA journal_mode=WAL`, tạo `5` bảng cục bộ, ghi **`20` cập nhật trạng thái + `10` ảnh GPS Watermark + `2` chữ ký số cảm ứng** khi mất mạng, sau đó khôi phục mạng và đồng bộ thành công **`100%` không nhân bản** | `204 ms` | ✅ PASS |
| `SkiaWatermarkProcessor_ReusesSingleBitmapZeroLoh_AndClockTamperGuardCatches5MinRollback` | Xác nhận `SkiaWatermarkProcessor` tái sử dụng đúng `1` vùng đệm Bitmap (**`0` rác LOH `G009`**) và `ClockTamperGuard` neo `Environment.TickCount64` phát hiện chính xác hành vi chỉnh lùi giờ `> 5 phút` (`BR-14`/`EC-10`) | `88 ms` | ✅ PASS |
| `FieldSolarTheme_And_FieldUserControls_ComplyWithRuleR9_G008_AndContrast16_2` | Kiểm chứng giao diện **Field Solar Mode** độ tương phản **`16.2:1`** (`#FFFFFF` / `#000000` / `#D94814`), tuân thủ `Rule R9` (`KztekComponentAvalonia`) & `G008` | `161 ms` | ✅ PASS |
| `ChunkedUploadClient_Splits1MbChunks_AndResumesFrom60PercentWithoutReuploadingOrDuplicating` | Kiểm chứng client `.NET 8` cắt mảnh `1 MB/chunk`, đứt sóng tại `60%`, đọc `HEAD` và nối tiếp `40%` còn lại không tải lại từ `0%` | `179 ms` | ✅ PASS |
| `QrScannerService_ParsesCabinetQrPayloadsAccurately` + `11` bài hồi quy Wave 0 & Wave 1 | Quét QR tủ kỹ thuật chính xác + toàn bộ hồi quy `G012`, `G018`, `Rule R9`, `OpenAPI 3.1` deserialization, `KzRichMarkdownViewer` XSS strip | `2.26 s` | ✅ PASS |

---

## 5. Danh Sách Lỗi Hồi Quy Phát Hiện Từ Đợt Merge `origin/main` (Cần Vá Trước `GATE G2`)

| Mã lỗi | Mức độ | Tệp nguồn & Dòng mã | Hiện tượng & Bằng chứng E2E | Đề xuất khắc phục |
|---|---|---|---|---|
| **`BUG-G2-REG-01`** | **P1 (High)** | `src/components/app-shell.tsx` (~L1120–1180) | Khi merge `origin/main`, `app-shell.tsx` bị hoàn nguyên về thanh điều hướng di động inline cũ chỉ có **`4` nút** (`Tổng quan`, `Board`, `Sprints`, `Menu`) thay vì `<MobileBottomNav />` **`5` nút vàng** (`Việc của tôi`, `Bảng việc`, `+ Tạo nhanh`, `Thông báo`, `Menu`, chuẩn `A2-UI-02`). Khiến `TC-G1-03` (`bottomBarCount = 4 != 5`) và `TC-G0-03` thất bại. | Khôi phục sử dụng `<MobileBottomNav />` từ `src/components/mobile/mobile-bottom-nav.tsx` bên trong `src/components/app-shell.tsx`. |
| **`BUG-G2-REG-02`** | **P1 (High)** | `src/app/portal/page.tsx:468` | Đợt merge `origin/main` gán `uploadUrl="/api/tickets/public/upload"` trên `<FileUploadZone />`, làm bỏ qua luồng tải tệp cách ly có token ngắn hạn `/api/upload/public` + `portal-quarantine` đã chốt ở Wave 0 (`TC-G0-02` timeout chờ `/api/upload/public`). | Thống nhất luồng tải tệp công khai trên `/portal` về `/api/upload/public` (có scoped token + Magic Bytes + quarantine) hoặc đồng bộ hoàn toàn bảo mật giữa 2 endpoint. |
| **`BUG-G2-REG-03`** | **P1 (High)** | `src/app/api/tickets/public/route.ts` | Đợt merge `origin/main` đổi hàm sinh `trackingCode` từ chuẩn `TK-YYYYMMDD-XXXX` sang chuỗi 8 ký tự ngẫu nhiên (VD: `"Z4WNTA7U"`). Điều này làm gãy hợp đồng `TC-G1-05` VÀ khiến khách hàng tạo phiếu từ `/portal` nhận lỗi **`400 INVALID_TRACKING_CODE`** khi gọi `POST /api/tickets/track/[code]/csat` (vốn kiểm tra regex `/^TK-\d{8}-[A-Z0-9]{4,10}$/`). | Khôi phục định dạng chuẩn `TK-YYYYMMDD-XXXX` trong `POST /api/tickets/public` (hoặc mở rộng regex hỗ trợ song song cả mã cũ 8 ký tự cho dữ liệu lịch sử). |

> **Ghi chú hiệu năng môi trường (`TC-P02-04`):** Trong lúc chạy song song với Bước `4.2` (trình duyệt Chromium thứ 2 trên cùng máy chủ), truy vấn FTS PostgreSQL đạt **`p95 = 1.66 ms`** (`<= 15 ms` PASS) và server `took` đạt **`p95 = 6.29 ms`** (`<= 15 ms` PASS), riêng HTTP loopback chạm `16.83 ms` do tranh chấp CPU cục bộ — không phải lỗi mã nguồn.

---

## 6. Hậu Kiểm Vệ Sinh Môi Trường & Dữ Liệu (`COUNT([TEST]) = 0`)

Sau khi hoàn tất toàn bộ bài chạy, QA Engineer đã thực hiện đối soát tự động cổng mạng và cơ sở dữ liệu PostgreSQL 17.11 (`WorkingManager`):

| Hạng mục hậu kiểm | Kết quả đo thực tế | Trạng thái |
|---|---|---|
| Cổng máy chủ kiểm thử tạm thời (`127.0.0.1:3016`) | `PORT_3016_ACTIVE = 0` (`ACTIVE_TEST_PORTS = 0`) | ✅ CLEAN |
| Tổng bản ghi `[TEST]` / `@test.internal` trên `14` nhóm bảng chính (`User`, `Project`, `Task`, `CustomerTicket`, `TimeLog`, `TimesheetApproval`, `ProjectDoc`, `CustomFieldDefinition`, `UploadSession`, `WorkingCalendar`, `B2bOrganization`, `PublicKbArticle`, `TransactionalOutbox`, `Notification`) | **`COUNT([TEST]) = 0`** trên toàn bộ `14 / 14` nhóm bảng (`{"users":0,"projects":0,"tasks":0,"tickets":0,"timelogs":0,"timesheets":0,"docs":0,"custom_fields":0,"upload_sessions":0,"calendars":0,"b2b_orgs":0,"faq_articles":0,"outbox":0,"notifications":0}`) | ✅ CLEAN |
| Tệp tạm tải lên đĩa (`public/uploads/*`) trong `TC-G2-03` & `TC-G2-04` | Đã dọn sạch trong `afterAll` | ✅ CLEAN |

---

## 7. Phụ Lục Hậu Kiểm Vá Dứt Điểm `BUG-G2-REG-01..03` & Tái Kiểm Chứng `20/20` E2E PASS

Sau khi Senior Developer (L4) hoàn tất bản vá khẩn cho toàn bộ 3 lỗi hồi quy P1 hậu merge `origin/main` và đồng bộ `withApiAuth` (`111/111` Zero-Trust routes), hệ thống đã được build lại (`npx tsc --noEmit = 0`, `npm run build = 0`) và tái kiểm chứng toàn bộ 3 tầng trên máy chủ Production cô lập cổng `3016`:

| Mã lỗi / Hạng mục | Bản vá đã áp dụng | Bằng chứng tái kiểm chứng thực địa | Trạng thái |
|---|---|---|---|
| **`BUG-G2-REG-01`** | Khôi phục `<MobileBottomNav />` `5` nút vàng (`A2-UI-02`) và nút Hamburger di động `44×44px` (`aria-label="Mở menu điều hướng"`) trong `src/components/app-shell.tsx` | `TC-G0-03` PASS (`390×844` & `360×800`, `0px` tràn ngang) + `TC-G1-03` PASS (`bottomBarCount = 5`, tất cả vùng chạm `≥ 48×48px`) | ✅ CLOSED |
| **`BUG-G2-REG-02`** | Gỡ `uploadUrl="/api/tickets/public/upload"` khỏi `<FileUploadZone uploadMode="public-portal" />` tại `src/app/portal/page.tsx` để chạy chuẩn Scoped Public Upload Token (`/api/upload/public-token` + `/api/upload/public` + `portal-quarantine`) | `TC-G0-02` PASS (`1.4s`): PNG hợp lệ vào `/uploads/portal-quarantine/`, chặn `.exe`/`.html` giả mạo `INVALID_FILE_SIGNATURE`, thiếu token `401` | ✅ CLOSED |
| **`BUG-G2-REG-03`** | Khôi phục hàm sinh mã phiếu chuẩn `TK-YYYYMMDD-XXXXXX` (`CSPRNG randomInt`) trong `src/lib/tickets.ts`, đồng thời mở rộng regex tại `track/[code]` & `track/[code]/csat` chấp nhận cả định dạng chuẩn `TK-YYYYMMDD-XXXX` lẫn mã lịch sử 8 ký tự | `TC-G0-02`, `TC-G1-05` (`inProgressSync = 52.27 ms`, `doneToResolved = 70.21 ms`) & `TC-G2-04` (`CSAT 2 sao REOPEN = 19 ms`) đều PASS `100%` | ✅ CLOSED |
| **Chạy gộp 4 bộ E2E (`20/20`)** | `npx playwright test wave0-gate-g0.spec.ts plan02-backbone.spec.ts wave1-gate-g1.spec.ts wave2-gate-g2.spec.ts` (`http://127.0.0.1:3016`) | **`20 / 20` PASS (`48.3s`)** (`plan02-backbone 6/6`, `wave0-gate-g0 5/5`, `wave1-gate-g1 5/5`, `wave2-gate-g2 4/4`; `FTS HTTP p95 = 10.83 ms <= 15 ms`, `Gantt 60 FPS / 6.95 ms`, `TimeLog 50 concurrent = 1 active / 889 ms`, `CSAT = 19 ms`, `Git Webhook = 17 ms`) | ✅ 100% PASS |
| **Vitest + Avalonia + Vệ sinh** | `npx vitest run` (`22/22` suites, `111/111` Zero-Trust routes) + `dotnet test --no-build` + hậu kiểm cổng & SQL | **Vitest `131/131` PASS**, **Avalonia Hầm B3 `16/16` PASS**, `PORT_3016_ACTIVE = 0`, **`COUNT([TEST]) = 0`** trên toàn bộ `13/13` bảng `WorkingManager`, **`P0 = P1 = 0`** | ✅ 100% CLEAN |

## 8. Kiến Nghị Chuyển Giao Sang QA Lead (Bước `4.4`)

Toàn bộ **`20/20` Playwright E2E** (Wave 0 + PLAN-02 + Wave 1 + Wave 2), **`131/131` Vitest** (`111/111` Zero-Trust API routes) và **`16/16` Avalonia `.NET 8` Headless** (gồm diễn tập hầm B3 `4 giờ`) đã đạt **`100% PASS`**, **`P0 = P1 = 0`**, `PORT_3016_ACTIVE = 0` và `COUNT([TEST]) = 0`. Đủ điều kiện để **QA Lead (Bước `4.4`)** tiến hành thẩm định độc lập và ký biên bản `QA-SIGNOFF-wave2-gate-g2-2026-12-07.md`.
