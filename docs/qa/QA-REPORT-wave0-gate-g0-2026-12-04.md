# QA VERIFICATION & E2E AUTOMATION REPORT: Gói PLAN-01 (Wave 0 / Gate G0) — Kiểm Thử Ứng Dụng Thật, Zero-Trust API, Customer Portal Scoped Upload, Công Thái Học Di Động & Avalonia Headless

- **Mã tài liệu:** `QA-REPORT-wave0-gate-g0-2026-12-04`
- **Phiên bản:** `1.0` — Báo cáo Thực thi Kiểm thử Thực tế & Bộ Kiểm thử Tự động 3 Tầng (`Bước 3.3`)
- **Ngày thực hiện:** `2026-12-04 19:47 (GMT+7)`
- **Người thực hiện:** `QA Engineer (L5 — Junior IC)` — Báo cáo trực tiếp: `QA Lead (L3 — Lead)`
- **Kế hoạch điều phối:** `docs/plans/PLAN-wave0-security-portal-and-ui-tokens-2026-12-04/PLAN-MASTER.md` *(Bước 3.3 chạy song song `∥` với Bước 3.2)*
- **Môi trường kiểm thử thực tế:**
  - **Máy chủ ứng dụng Web/API:** Next.js `16.3.1` Production Server cô lập tại `http://127.0.0.1:3011` (tách biệt hoàn toàn bộ đếm Rate-Limit RAM với tiến trình Bước 3.2 trên cổng `3010`).
  - **Cơ sở dữ liệu:** PostgreSQL `17` (`localhost:5432/WorkingManager`) — dữ liệu kiểm thử gắn tiền tố `[TEST]` & tên miền nội bộ `test_wave0_*@test.internal`.
  - **Trình duyệt E2E:** Google Chrome (Playwright `1.65.2`, `channel: "chrome"`, khung nhìn Desktop `1440×900` & Mobile `390×844`, `360×800`).
  - **Unit / Security Runner:** Vitest `3.2.4` (`Node.js v24.15.0`).
  - **Mobile C# Runner:** `.NET 8.0` xUnit + `Avalonia.Headless` (`KztekWorkManagement.Mobile.HeadlessTests`).
- **Kết luận của QA Engineer:** **`✅ PASS 100% (46/46 Automated Tests PASS — 0 P0/P1/P2 Open Bugs — Đủ điều kiện trình QA Lead Sign-off ở Bước 3.4)`**

---

## 1. Tóm Tắt Điều Hành & Bảng Tổng Hợp Kết Quả 3 Tầng Kiểm Thử

Toàn bộ hạng mục thuộc **Gói `PLAN-01` (Wave 0 / Gate G0)** đã được khởi chạy và xác minh trực tiếp trên máy chủ thật kết nối PostgreSQL 17, kết hợp kiểm thử giao diện đa khung nhìn bằng Playwright, kiểm toán bảo mật đơn vị bằng Vitest và kiểm thử giao diện di động C# bằng Avalonia Headless:

| Tầng Kiểm Thử | Bộ Công Cụ & Lệnh Thực Thi | Số Lượng Bài Test | Kết Quả | Thời Gian Chạy | Phạm Vi Nghiệm Thu Cốt Lõi |
|---|---|---:|---|---:|---|
| **Tầng 1 — Real App E2E (`Playwright`)** | `npx playwright test tests/e2e/wave0-gate-g0.spec.ts` | **`5 / 5`** | **100% PASS** | `15.5s` | Zero-Trust Middleware (`401`/`403` + OWASP Headers), `/portal` Scoped Upload + Magic Bytes + `0%` lộ `internalNotes` (`< 1.4s`), Mobile Ergonomics `390×844` & `360×800` (`≥ 44px`, `0px` tràn ngang), Theme Sync `.dark` + `data-theme`, `Auto-Size *` R14.3, `/desktop` `cancelReason`, Mobile Live REST + Full Task CRUD. |
| **Tầng 2 — Unit & Security (`Vitest`)** | `npx vitest run` | **`36 / 36`** *(7 files)* | **100% PASS** | `1.78s` | Phủ `65/65` API routes (`withApiAuth`), Fail-fast secrets, HKDF Scoped Upload Token & Magic Bytes 7 định dạng, khử XSS Markdown `javascript:`, Electron `safeOpenExternal` + Single-Instance Tray, WCAG 2.1 AA Contrast W3C Luminance (`≥ 4.5:1`), xóa sạch `35/35` `confirm/alert`, chu trình `Task` lifecycle. |
| **Tầng 3 — Mobile Headless (`xUnit`)** | `dotnet test mobile/KztekWorkManagement.sln --no-build` | **`5 / 5`** | **100% PASS** | `730ms` | Xóa `100%` mật khẩu cứng trên `LoginView`, phủ `DynamicResource` Light/Obsidian Dark (`0` mã HEX cứng), ghim Header ngoài `ScrollViewer` (`GOTCHAS G012`), `ListBoxItemResolver` (`GOTCHAS G018`), khớp DTO REST API. |
| **TỔNG HỢP TOÀN GÓI WAVE 0** | **3 Tầng Tự Động Hóa Đồng Bộ** | **`46 / 46`** | **`✅ 100% PASS`** | **`~18.0s`** | **Không phát sinh lỗi mở mức `P0 / P1 / P2`; dữ liệu `[TEST]` sau kiểm thử đạt `COUNT = 0`.** |

---

## 2. Ma Trận Kịch Bản Kiểm Thử Thực Chiến Trên Ứng Dụng Thật (`TC-G0-01` → `TC-G0-05`)

| Mã TC | Hạng Mục Liên Quan (`PLAN-01`) | Các Bước Thao Tác & Dữ Liệu Thực Thi Trên `http://127.0.0.1:3011` | Kết Quả Mong Đợi (Acceptance Criteria) | Kết Quả Thực Tế & Bằng Chứng Đo Đạc | Trạng Thái |
|---|---|---|---|---|---|
| **`TC-G0-01`** | `A1-FEAT-01`, `KS-02` *(Zero-Trust Middleware & RBAC)* | 1. Gửi `GET` không phiên tới `/api/projects`, `/api/attachments`, `/api/tickets`, `/api/admin/projects` và `POST /api/attachments`. 2. Truy cập ẩn danh `/board` (`maxRedirects: 0`). 3. Dùng tài khoản `VIEWER` (`test_wave0_viewer@test.internal`) gọi `GET /api/admin/projects`. | • Toàn bộ API nội bộ không phiên trả `401 UNAUTHENTICATED` kèm đủ OWASP Headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, `X-DNS-Prefetch-Control: off`). • `/board` chuyển hướng `307` về `/login`. • `VIEWER` gọi `/api/admin/*` bị chặn `403 FORBIDDEN_ROLE`. | • `5/5` request API ẩn danh trả đúng `401` (`code: "UNAUTHENTICATED"`) kèm đầy đủ 5 header bảo mật OWASP. • `/board` trả `307 Temporary Redirect` tới `/login`. • `VIEWER` bị biên middleware chặn tức thì `403` (`code: "FORBIDDEN_ROLE"`). Thời gian thực thi: `64ms`. | **PASS** |
| **`TC-G0-02`** | `A5-FEAT-01`, `A5-UX-01`, `BR-16` *(Customer Portal Scoped Upload & Data Isolation)* | 1. Mở thật `/portal` trên Chrome Headless, tải ảnh PNG hợp lệ (`[TEST]-wave0-evidence.png`, chữ ký `89 50 4E 47`) qua `FileUploadZone`. 2. Kiểm tra tệp cách ly và header `/uploads/portal-quarantine/*`. 3. Gửi tệp `.exe` (`MZ...`) và `.html` (`<script>alert(1)</script>`) đổi đuôi `.png` kèm `X-Public-Upload-Token` lên `/api/upload/public`; gửi thiếu token. 4. Điền & gửi phiếu `[TEST] Wave0 Gate G0 Ticket`, đo tổng thời gian. 5. Tiêm `internalNotes`, bình luận nội bộ `isInternalOnly: true` & bình luận kỹ sư có email nội bộ; thử dùng `VIEWER` sửa Ticket; gọi ẩn danh `GET /api/tickets/track/[code]` và `GET /api/tickets/[cuid]`. | • Tải PNG hợp lệ trả `200 OK`, lưu vào `/uploads/portal-quarantine/`, header tĩnh trả `X-Frame-Options: DENY`, `nosniff`, `CSP: sandbox`. • Tệp giả mạo `.exe`/`.html` bị chặn `400 INVALID_FILE_SIGNATURE`; thiếu token trả `401`. • Gửi phiếu hoàn tất `< 30s`, `0` lỗi JS Console. • `VIEWER` sửa Ticket bị chặn `403 FORBIDDEN_VIEWER`. • Tra cứu mã `TK-*` trả `200 OK`, `0%` lộ `internalNotes`, bình luận nội bộ hay `authorEmail` nhân sự; tra cứu theo `[cuid]` ẩn danh bị chặn `401`. | • Upload PNG qua `FileUploadZone` trả `200 OK`, tệp ghi đúng `67 bytes` tại `portal-quarantine`, đủ 3 header `DENY` + `nosniff` + `sandbox`. • Cả 2 tệp giả mạo `.exe` và `.html` bị bác bỏ `400` (`INVALID_FILE_SIGNATURE`); không token trả `401`. • Tổng thời gian mở trang + upload + gửi phiếu đạt **`1.4s` (`< 30s`)**, `consoleErrors = []`. • `VIEWER` nhận `403 FORBIDDEN_VIEWER`. • Payload `GET /api/tickets/track/[code]` sạch `100%` `internalNotes`, bình luận mật & email kỹ sư (`authorEmail: null`); `GET /api/tickets/[cuid]` trả `401`. | **PASS** |
| **`TC-G0-03`** | `A2-UI-01`, `A2-UX-01` *(Mobile Ergonomics `390×844` & `360×800`)* | 1. Đăng nhập thật qua biểu mẫu `/login` trên khung nhìn di động `390×844` bằng `test_wave0_admin@test.internal`. 2. Duyệt lần lượt `/my-work` và `/board` ở cả 2 độ phân giải `390×844` (iPhone 14) và `360×800` (Android phổ thông). 3. Đo `getBoundingClientRect()` trực tiếp trên nút Hamburger, bộ lọc dự án, nút Bộ lọc & sắp xếp, chip cột trạng thái; đo `document.documentElement.scrollWidth` so với `window.innerWidth`. | • Đăng nhập mượt trên di động. • Nút Hamburger, nút Bộ lọc, bộ chọn lọc và chip cột trên `/my-work` & `/board` đạt `height ≥ 44px` (nút vuông đạt `≥ 44×44px`). • Không tràn ngang trên cả `390px` và `360px` (`scrollWidth ≤ innerWidth`). | • Đăng nhập thành công và chuyển hướng vào không gian làm việc. • Trên cả `390×844` và `360×800`: nút Hamburger đạt `44×44px`, nút Lọc `/board` đạt `44×44px`, `select` lọc `/my-work` đạt `height = 44px`, chip cột trạng thái đạt `height ≥ 44px`. • `scrollWidth === innerWidth` (`390 ≤ 390` và `360 ≤ 360` — `0px` tràn ngang). Thời gian: `5.8s`. | **PASS** |
| **`TC-G0-04`** | `A1-UI-01`, `A1-UX-01`, `A3-UI-01`, `A3-FEAT-01`, `Rule R14` *(Theme Sync, R14.3 Table & `/desktop` Cancel Reason)* | 1. Trên khung Desktop `1440×900`, mở `/projects/[id]/users`, đo `tableLayout`, bề rộng bảng so với khung chứa và `scrollWidth`. 2. Bật/tắt nút chuyển giao diện Sáng/Tối trên `AppShell`, đọc đồng thời `data-theme` và `classList.contains("dark")`. 3. Mở `/desktop`, bật/tắt Theme Sáng/Tối, chọn `[TEST] Wave0 Gate G0 Task`, đổi trạng thái trên Inspector sang `"Đã hủy"` (`CANCELLED`), thử gửi chuỗi ngắn `"ab"` (`< 3` ký tự), sau đó nhập lý do hợp lệ và xác nhận. | • Bảng nhân sự áp dụng `table-layout: fixed`, lấp khít `100%` khung chứa (`Auto-Size *` Rule R14.3), không tràn ngang. • `data-theme` và class `.dark` luôn đồng bộ tuyệt đối trên cả `AppShell` lẫn `/desktop`. • Chuyển sang `CANCELLED` trên `/desktop` mở hộp thoại bắt buộc nhập `cancelReason` (`3–1.000` ký tự), chặn chuỗi `"ab"` và lưu thành công khi hợp lệ kèm phím tắt `<kbd>`. | • `.p-datatable-table` có `tableLayout = "fixed"`, `tableWidth ≤ wrapperWidth`, `docScrollWidth ≤ 1440`. • Bật/tắt Theme trên cả `AppShell` và `/desktop` giữ `dataTheme === "dark"` khớp `100%` với `hasDarkClass` (`--danger: #DC2626`). • Hộp thoại `"Xác Nhận Hủy Công Việc"` chặn `"ab"` với thông báo `"tối thiểu 3 ký tự"`, sau đó `PATCH` trả `200 OK` lưu `status: "CANCELLED"` & `cancelReason`. Thời gian: `3.8s`. | **PASS** |
| **`TC-G0-05`** | `A4-FEAT-01` *(Live Mobile REST Endpoints & CRUD Coverage)* | Sử dụng `Authorization: Bearer <JWT>` thuần (mô phỏng `ApiService` của ứng dụng C# Avalonia Mobile, không kèm Cookie): 1. Gọi `GET /api/projects/[projectId]/tasks/[taskId]`. 2. Gọi `PATCH /api/notifications/[notificationId]` với `{ read: true }` và đối chiếu bảng `Notification`. 3. Thực thi trọn vòng đời CRUD Task (`POST` tạo mới → `PATCH` sang `IN_PROGRESS` → `DELETE` xóa → `GET` kiểm tra `404`). | • `GET .../tasks/[taskId]` trả `200 OK` `{ task }` đầy đủ `comments` & `creator` (triệt tiêu lỗi `405`). • `PATCH /api/notifications/[id]` trả `200 OK` `{ ok: true, unreadCount }` và cập nhật `read = true` trong PostgreSQL (triệt tiêu lỗi `404`). • Chu trình `CREATE → READ → UPDATE → DELETE → 404` hoạt động nguyên tử, chính xác. | • `GET .../tasks/[taskId]` trả `200 OK` khớp `id` và mảng `comments`. • `PATCH /api/notifications/[id]` trả `200 OK`, truy vấn SQL xác nhận `Notification.read = true`. • Tạo mới trả `201/200`, cập nhật trả `200` (`IN_PROGRESS`), xóa trả `200`, đọc lại sau xóa trả đúng `404`. Thời gian: `140ms`. | **PASS** |

---

## 3. Kiểm Tra 3 Quy Chuẩn UI/UX Cốt Lõi Của KZTEK (Rule R14 — §20.5 `GEMINI.md`)

1. **R14.1 — Căn giữa trục dọc (`Center Vertical`):** Đã xác minh trên trình duyệt thật và mã nguồn kết xuất: toàn bộ biến thể `Button` (`inline-flex items-center justify-center`), nút di động `44×44px` trên `AppShell` / `/board` / `/my-work`, hộp thoại `KzConfirmDialog` và các điều khiển `AppStyles.axaml` trên Avalonia đều căn giữa trục dọc, không xảy ra hiện tượng lệch chữ hoặc trồi sụt biểu tượng.
2. **R14.2 — Phím tắt & Huy hiệu trực quan (`Keyboard Shortcuts & Tooltips`):** Đã kiểm chứng hiển thị và hoạt động của `<kbd>Ctrl+K</kbd>` (Command Palette), `<kbd>C</kbd>` (Tạo việc nhanh trên `/desktop`), `<kbd>Alt+C</kbd>` (Máy tính), `<kbd>Alt+S</kbd>` (Ghi chú nhanh), `<kbd>?</kbd>` (Bảng phím tắt), `<kbd>Enter</kbd>` / `<kbd>Esc</kbd>` trên `KzConfirmDialog`, và `<kbd>Ctrl+Enter</kbd>` / `<kbd>Esc</kbd>` trên hộp thoại hủy công việc `/desktop`.
3. **R14.3 — Bảng dữ liệu `Auto-Size *` lấp đầy khung hình (`DataTable Star Sizing`):** Đã đo thực tế bằng `TC-G0-04` trên `/projects/[id]/users` ở độ phân giải `1440×900`: bảng áp dụng `table-layout: fixed; width: 100%`, cột `Nhân sự` co giãn tự động lấp đầy không gian còn lại, không phát sinh thanh cuộn ngang thừa hay xén mất cột `Thao tác`.

---

## 4. Bằng Chứng Log Thực Thi Mới Nhất Của 3 Tầng Kiểm Thử & Dọn Sạch Test Data

### 4.1. Log Thực Thi Tầng 1 — Playwright E2E Trên Máy Chủ Thật (`http://127.0.0.1:3011`)

- **Thời điểm chạy thực tế:** `2026-12-04 19:46:55 — 19:47:11 (GMT+7)`
- **Lệnh thực thi:** `npx playwright test tests/e2e/wave0-gate-g0.spec.ts`

```text
[WebServer] ▲ Next.js 16.3.1
[WebServer] - Local:         http://127.0.0.1:3011
[WebServer] - Network:       http://127.0.0.1:3011
[WebServer] ✓ Ready in 179ms
[WebServer] ✓ Running next.config.ts took 44ms

Running 5 tests using 1 worker

  ok 1 [chrome-wave0-g0] › tests\e2e\wave0-gate-g0.spec.ts:237:3 › Wave 0 Gate G0 — Real Application E2E Verification Suite › TC-G0-01: Zero-Trust Middleware, Unauthenticated 401 Guard, RBAC & OWASP Security Headers (64ms)
  ok 2 [chrome-wave0-g0] › tests\e2e\wave0-gate-g0.spec.ts:282:3 › Wave 0 Gate G0 — Real Application E2E Verification Suite › TC-G0-02: Customer Portal Scoped Upload, Magic Bytes Rejection & BR-16 0% Internal Leak (< 30s) (1.4s)
  ok 3 [chrome-wave0-g0] › tests\e2e\wave0-gate-g0.spec.ts:445:3 › Wave 0 Gate G0 — Real Application E2E Verification Suite › TC-G0-03: Mobile Ergonomics Suite on 390x844 & 360x800 (/my-work & /board >= 44px, Zero Horizontal Overflow) (5.8s)
  ok 4 [chrome-wave0-g0] › tests\e2e\wave0-gate-g0.spec.ts:541:3 › Wave 0 Gate G0 — Real Application E2E Verification Suite › TC-G0-04: Light/Dark Theme Sync (.dark + data-theme), Rule R14.3 Auto-Size Table & /desktop Mandatory cancelReason (3.8s)
[CLEANUP_VERIFY_COUNTS] {"tickets":0,"tasks":0,"projects":0,"notifications":0,"attachments":0,"users":0}
  ok 5 [chrome-wave0-g0] › tests\e2e\wave0-gate-g0.spec.ts:660:3 › Wave 0 Gate G0 — Real Application E2E Verification Suite › TC-G0-05: Live Mobile REST Endpoints (Bearer JWT GET Task Detail, PATCH Notification & Full Task CRUD) (140ms)

  5 passed (15.5s)
```

### 4.2. Log Thực Thi Tầng 2 — Vitest Unit & Security Suite (`36/36 PASS`)

- **Thời điểm chạy thực tế:** `2026-12-04 19:47:09 (GMT+7)`
- **Lệnh thực thi:** `npx vitest run`

```text
 RUN  v3.2.4 E:/KZTEK/Code_Git/1.Window/24.KzSoftWorkManager/work-manager

 ✓ tests/unit/electron-security.test.ts (5 tests) 23ms
 ✓ tests/unit/task-lifecycle.test.ts (10 tests) 8ms
 ✓ tests/unit/wave0-ui-tokens-and-confirm.test.ts (5 tests) 55ms
 ✓ tests/unit/env-failfast.test.ts (3 tests) 88ms
 ✓ tests/unit/public-upload-security.test.ts (4 tests) 28ms
 ✓ tests/unit/api-auth-coverage.test.ts (6 tests) 36ms
 ✓ tests/unit/rich-markdown-xss.test.ts (3 tests) 6ms

 Test Files  7 passed (7)
      Tests  36 passed (36)
   Start at  19:47:09
   Duration  1.78s (transform 781ms, setup 0ms, collect 2.97s, tests 244ms, environment 1ms, prepare 2.57s)
```

### 4.3. Log Thực Thi Tầng 3 — C# .NET 8 Avalonia Headless Suite (`5/5 PASS`)

- **Thời điểm chạy thực tế:** `2026-12-04 19:47:14 (GMT+7)`
- **Lệnh thực thi:** `dotnet test mobile/KztekWorkManagement.sln --no-build`

```text
Test run for E:\KZTEK\Code_Git\1.Window\24.KzSoftWorkManager\work-manager\mobile\KztekWorkManagement.Mobile.HeadlessTests\bin\Debug\net8.0\KztekWorkManagement.Mobile.HeadlessTests.dll (.NETCoreApp,Version=v8.0)
A total of 1 test files matched the specified pattern.

Passed!  - Failed:     0, Passed:     5, Skipped:     0, Total:     5, Duration: 730 ms - KztekWorkManagement.Mobile.HeadlessTests.dll (net8.0)
```

### 4.4. Bằng Chứng Chu Trình Dữ Liệu Kiểm Thử & Dọn Sạch Sau Nghiệm Thu (`COUNT([TEST]) = 0`)

Tuân thủ nghiêm ngặt quy trình `SETUP → EXECUTE → CLEANUP` trong `.gemini/agents/qa-engineer.md`:

| Nhóm Dữ Liệu Kiểm Thử Tạm | Định Danh / Tiền Tố Tạo Lập Trong `beforeAll` & Test | Thứ Tự Xóa Trong `afterAll` | Kết Quả Hậu Kiểm Trên PostgreSQL 17 & Ổ Đĩa |
|---|---|---:|---|
| **Tệp cách ly tải lên (`portal-quarantine`)** | `[TEST]-wave0-evidence.png` (`/uploads/portal-quarantine/<ts>-<uuid>.png`) | Bước 1 *(File)* | `QUARANTINE_FILES_REMAINING: 0` |
| **Đính kèm & Bình luận phiếu (`Attachment`, `TicketComment`)** | Gắn vào phiếu `[TEST] Wave0 Gate G0 Ticket` & `[TEST_INTERNAL_ONLY_COMMENT_SECRET]` | Bước 2 *(Child Records)* | `attachments: 0`, `ticket_comments: 0` |
| **Phiếu khách hàng (`CustomerTicket`)** | `[TEST] Wave0 Gate G0 Ticket` (`test_wave0_customer@test.internal`) | Bước 3 *(Ticket)* | `tickets: 0` |
| **Hoạt động, Bình luận & Công việc (`Activity`, `Task`)** | `[TEST] Wave0 Gate G0 Task`, `[TEST] Wave0 Mobile CRUD Verification Task` | Bước 4 *(Task & Activity)* | `tasks: 0` |
| **Thành viên & Dự án kiểm thử (`ProjectMember`, `Project`)** | `[TEST] Wave0 Gate G0 Project` (`key = TSTG0`) | Bước 5 *(Project)* | `projects: 0` |
| **Thông báo & Tài khoản QA (`Notification`, `User`)** | `[TEST] Wave0 Gate G0 Notification`, `test_wave0_admin@test.internal`, `test_wave0_viewer@test.internal` | Bước 6 *(Account)* | `notifications: 0`, `users: 0` |

**Kết quả truy vấn đối chiếu độc lập sau khi đóng tiến trình cổng `3011` (`2026-12-04 19:47:45 GMT+7`):**

```text
DB_POST_VERIFY: {"tickets":0,"ticket_comments":0,"tasks":0,"projects":0,"notifications":0,"attachments":0,"users":0}
QUARANTINE_FILES_REMAINING: 0
```

---

## 5. Ghi Nhận Kỹ Thuật (Non-Blocking Observation Cho Wave 1) & Verification Gate

### 5.1. Ghi nhận kỹ thuật khi vận hành Production Standalone (`FYI — Non-Blocking`)
- **Hiện tượng ghi nhận thực tế:** Khi chạy máy chủ Next.js ở chế độ Production (`next build` + `next start` / `output: "standalone"`), Next.js lập chỉ mục danh sách tệp tĩnh trong `public/` tại thời điểm biên dịch. Các tệp mới phát sinh sau lúc build trong `public/uploads/portal-quarantine/*` vẫn được ghi xuống ổ đĩa chính xác `100%` và vẫn nhận đầy đủ bộ Header bảo mật (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`), nhưng nếu truy xuất trực tiếp qua tiến trình Node đơn lẻ không có Nginx/Reverse Proxy đứng trước thì Next.js trả `404` cho tệp sinh mới sau build.
- **Đánh giá mức độ & khuyến nghị:** **Không ảnh hưởng `Gate G0`** (do đặc tả kiến trúc Wave 1–2 đã quy hoạch chuyển kho lưu trữ tệp sang `S3 / MinIO Presigned URL` hoặc cấu hình Nginx `location /uploads/` / Streaming Route Handler kèm kiểm tra quyền truy cập). Ghi nhận để Tech Lead và DevOps lưu ý khi đóng gói Docker Compose / Reverse Proxy ở **Bước 3.5 & Wave 1**.

### 5.2. QA Verification Gate Sign-off Handoff (Chuyển Giao Sang QA Lead — Bước 3.4)

```text
Verification run: 2026-12-04 19:47 — http://127.0.0.1:3011 (Next.js 16.3.1 Prod + PostgreSQL 17 + Chrome Headless + .NET 8 Avalonia)
Test case cuối đã chạy: TC-G0-05 Live Mobile REST Endpoints & Full Task CRUD (+ Vitest 36/36 + Avalonia xUnit 5/5)
Kết quả: Pass (46/46 tests PASS 100%, 0 Open P0/P1/P2 Bugs, Cleanup COUNT([TEST]) = 0, Port 3011 stopped cleanly)
```
