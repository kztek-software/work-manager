# KẾ HOẠCH KIỂM THỬ TỔNG THỂ & BIÊN BẢN NGHIỆM THU CHẤT LƯỢNG PHÁT HÀNH (MASTER TEST PLAN & QA RELEASE SIGN-OFF): Gói PLAN-01 (Wave 0 / Gate G0)

- **Mã tài liệu:** `QA-SIGNOFF-wave0-gate-g0-2026-12-04`
- **Phiên bản:** `1.0` — Biên bản Thẩm định Chất lượng P0 & Ký Duyệt Phát hành Cổng Kiểm duyệt `Gate G0` (`Bước 3.4`)
- **Ngày ký duyệt:** `2026-12-04`
- **Người thẩm định & ký duyệt:** `QA Lead (L3 — Lead)` — Báo cáo trực tiếp: `Engineering Manager (L2)`
- **Kế hoạch điều phối:** `docs/plans/PLAN-wave0-security-portal-and-ui-tokens-2026-12-04/PLAN-MASTER.md`
- **Hồ sơ bằng chứng đầu vào đã kiểm định độc lập:**
  1. Đặc tả Thiết kế Kỹ thuật: `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` (`Bước 1.1 — Tech Lead`)
  2. Báo cáo Code Review & Kiểm toán OWASP/STRIDE: `docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md` (`Bước 3.1 — Tech Lead`)
  3. Báo cáo Phản biện Trực quan Ứng dụng Thật (`30` ảnh `.png` Light/Dark): `docs/ux-review/UXR-wave0-gate-g0-2026-12-04.md` (`Bước 3.2 — UX-UI Reflection`)
  4. Báo cáo Thực thi Kiểm thử Tự động 3 Tầng (`46/46 PASS`): `docs/qa/QA-REPORT-wave0-gate-g0-2026-12-04.md` (`Bước 3.3 — QA Engineer`)
- **Quyết định Quyền Phủ quyết (`Rule R5 — VETO Power`):** **KHÔNG KÍCH HOẠT VETO (`P0 = 0`, `P1 = 0`, `Regression = 100% PASS`)**
- **Phán quyết chính thức của QA Lead:** **`✅ QA SIGN-OFF APPROVED — ĐỦ ĐIỀU KIỆN BÀN GIAO SANG BƯỚC 3.5 (DEVOPS ENGINEER) & ĐÓNG CỔNG GATE G0`**

---

## 1. Phạm Vi Kiểm Thử Tổng Thể (`Scope — In Scope & Out of Scope`)

### 1.1. Trong Phạm Vi Nghiệm Thu Cổng `Gate G0` (`In Scope`)

Toàn bộ các thay đổi kiến trúc bảo mật, hợp đồng API và giao diện người dùng thuộc **Gói `PLAN-01` (`Wave 0 / Sprint 0` — mức ưu tiên `P0`)** trên cả **5 bề mặt sản phẩm (`A1 → A5`)**:

| Mã Bề Mặt | Tên Bề Mặt Ứng Dụng | Các Hạng Mục Thuộc Phạm Vi Nghiệm Thu Cứng (`Gate G0`) |
|---|---|---|
| **`A1`** | **Web Core Application** (`/login`, `/my-work`, `/board`, `/projects/[id]/users`, `65` API routes) | • Chốt chặn biên Zero-Trust `src/middleware.ts` + bọc `withApiAuth` đủ `56/56` API nội bộ (`9` API công khai có kiểm soát = `65/65` routes) kèm trọn bộ OWASP Security Headers. • Khóa xác thực `POST /api/attachments`, chặn cứng `VIEWER` sửa Ticket/Task/Project (`403`), fail-fast `AUTH_SECRET` & `ENCRYPTION_KEY` trên Production. • Khử Stored XSS `[text](javascript:...)` (kể cả HTML entities) tại `rich-markdown.tsx`; gỡ `ignoreBuildErrors: true` đạt `tsc --noEmit = 0` và `next build` thành công `39/39` trang. • Đồng bộ kép `data-theme` + lớp `.dark`, chuẩn hóa màu nhấn WCAG 2.1 AA (`#D14412` đạt `4.62:1`, `--danger: #DC2626` đạt `4.83:1`), thay sạch `35/35` lệnh `confirm/alert` bằng `KzConfirmDialogProvider` có phím tắt `<kbd>`, sửa bảng `users/page.tsx` đạt `100% Auto-Size *` (`Rule R14.3`). |
| **`A2`** | **Mobile Responsive Web & PWA** (`390×844` iPhone 14 & `360×800` Android) | • Nâng kích thước vùng chạm ngón cái tối thiểu `≥ 44×44px` cho cụm điều hướng và bộ lọc trên `AppShell`, `/board`, `/my-work`. • Triệt tiêu hoàn toàn tràn ngang (`horizontalOverflowPx = 0px`) trên màn hình hẹp `360px` và `390px`. • Chuẩn hóa `public/manifest.json` (`display: standalone`, maskable icons, shortcuts) và `viewportFit: "cover"`. |
| **`A3`** | **Desktop Workstation & Native Electron Shell** (`/desktop` & `desktop/main.js`) | • Xóa sạch mã màu tối gán cứng `#1A1438` trên `/desktop`, đồng bộ hoàn chỉnh biến ngữ nghĩa Light/Obsidian Dark. • Bổ sung hộp thoại bắt buộc nhập `cancelReason` (`3–1.000` ký tự kèm 4 gợi ý nhanh và phím tắt `Ctrl+Enter` / `Esc`) khi chuyển trạng thái sang `CANCELLED`, đồng bộ enum `IN_REVIEW`. • Cứng hóa Electron Main Process: bật `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, `safeOpenExternal` chỉ cho phép `https:`, `http:`, `mailto:`, khóa `will-navigate` cùng origin và Single-Instance System Tray. |
| **`A4`** | **Mobile C# .NET 8 Avalonia** (`mobile/KztekWorkManagement.sln`) | • Mở mới `GET /api/projects/[projectId]/tasks/[taskId]` (`405 → 200 OK`) và đồng bộ `PATCH /api/notifications/[notificationId]` (`404 → 200 OK`) phục vụ Bearer JWT. • Xóa sạch `100%` tài khoản và mật khẩu quản trị ghi cứng trên `LoginView.axaml` & `LoginViewModel.cs`. • Chuyển toàn bộ màu HEX cứng trên 9 tệp `Views/*.axaml` sang `DynamicResource` (`BrandTokens.axaml` Light/Obsidian Dark), cố định Header ngoài `ScrollViewer` (`GOTCHAS G012`), sửa lỗi chạm `ListBox` qua `ListBoxItemResolver` (`GOTCHAS G018`) và khởi tạo bộ test `Avalonia.Headless` (`5/5 PASS`). |
| **`A5`** | **Customer Ticket Portal & Staff TicketDrawer** (`/portal` & `ticket-drawer.tsx`) | • Khôi phục tính năng khách hàng đính kèm tệp không cần tài khoản qua `Scoped Public Upload Token` (`15m`, `HKDF-SHA256`, `maxFiles: 5`, `ipHash`) + `POST /api/upload/public` kiểm định `Magic Bytes` nhị phân 7 định dạng vào vùng cách ly `/uploads/portal-quarantine/`. • Tách riêng `GET /api/tickets/track/[code]` đảm bảo `0%` rò rỉ `internalNotes`, bình luận nội bộ hay `authorEmail` nhân sự (`BR-16`), tổng thời gian gửi phiếu `< 30s`. • Sửa dứt điểm lỗi tiêu đề chữ trắng tàng hình (`1.06:1 → 15.33:1`) trên `TicketDrawer` ở chế độ Sáng. |

### 1.2. Ngoài Phạm Vi `Wave 0` (`Out of Scope` — Đã Quy Hoạch Ở `Wave 1–2` Theo `ADR-002`)

1. Kho lưu trữ đối tượng phân tán `S3 / MinIO Presigned URL` kèm trình quét virus bất đồng bộ (quy hoạch tại `Wave 1–2`; ở `Wave 0` dùng kho cách ly cục bộ `portal-quarantine` kết hợp cấu hình Reverse Proxy tĩnh tại Bước 3.5).
2. Nâng cấp đồng bộ `Avalonia 11.0.10 → 12.1.2` để tích hợp thư viện chuẩn `KztekComponentAvalonia` và công tắc chuyển đổi Sáng/Tối trực tiếp trong ứng dụng di động C# (`Wave 1 — A4-UI-02`).
3. Xác thực đa yếu tố `2FA TOTP`, `OIDC / LDAP SSO`, bảng nhật ký bất biến `SecurityAuditLog` và bộ giới hạn tần suất phân tán trên `Redis` (`Wave 2 — EPIC-12`).
4. Kiểm thử chịu tải cao (`k6 Load / Stress Testing` cho `> 500` kết nối đồng thời) — sẽ thực hiện tại cổng hiệu năng của `Wave 2`.

---

## 2. Chiến Lược Các Tầng Kiểm Thử & Môi Trường Thực Nghiệm (`Test Levels & Environment`)

### 2.1. Trạng Thái Phủ Các Tầng Kiểm Thử (`Test Levels Checklist`)

- [x] **Tầng Unit & Security Policy (`Vitest 3.2.4`):** `7/7` tệp kiểm thử — **`36/36` bài test PASS `100%`** (`1.78s`), bao phủ quét tĩnh `65/65` API routes (`withApiAuth`), fail-fast biến môi trường bí mật, chữ ký `HKDF` & `Magic Bytes` 7 định dạng (kể cả chặn `/JavaScript` trong PDF), khử XSS Markdown, Electron `safeOpenExternal`, công thức độ chói W3C WCAG AA, xóa sạch `35/35` `confirm/alert` và vòng đời trạng thái `Task`.
- [x] **Tầng Integration & Live REST Contract (`Playwright APIRequestContext` + `PostgreSQL 17`):** Xác minh trực tiếp giao dịch Prisma ORM 7, RBAC theo vai trò (`ADMIN` / `VIEWER`), chu trình `CREATE → READ → UPDATE → DELETE → 404` cho Mobile Bearer JWT và cô lập dữ liệu khách hàng `BR-16`.
- [x] **Tầng Real App End-to-End (`Playwright 1.65.2` trên Google Chrome):** **`5/5` kịch bản liên hoàn (`TC-G0-01` → `TC-G0-05`) PASS `100%`** (`15.5s`) trên máy chủ Production thật kết nối CSDL thật ở 3 độ phân giải (`1440×900`, `390×844`, `360×800`).
- [x] **Tầng Mobile C# Headless UI (`xUnit` + `Avalonia.Headless 11.0.10`):** **`5/5` bài kiểm thử giao diện & kiến trúc PASS `100%`** (`730ms`), khóa cứng chống hồi quy mật khẩu mẫu, `DynamicResource`, `GOTCHAS G012` và `GOTCHAS G018`.
- [x] **Tầng Visual & Accessibility Reflection (`UX-UI Reflection`):** Khảo sát trực tiếp trên ứng dụng đang chạy, kết xuất và đo đạc DOM trên **`30/30` ảnh chụp thực tế Light & Obsidian Dark**, đạt điểm trung bình có trọng số **`9.48 / 10.0` (`PASS`)**.
- [x] **Tầng Security Architecture Audit (`/security-audit-stride`):** Tech Lead kiểm toán độc lập đạt **`10/10` hạng mục OWASP Top 10 `Pass`** và khóa an toàn cả **`5/5` ranh giới tin cậy STRIDE (`TB-01 → TB-05`)**.
- [ ] **Tầng Load / Stress (`k6`):** Hoãn có chủ đích sang `Wave 2` theo lộ trình kiến trúc `ADR-002` (không thuộc tiêu chí cổng `Gate G0`).

### 2.2. Cấu Hình Môi Trường Kiểm Thử Thực Nghiệm & Kỷ Luật Dữ Liệu

| Thành Phần Môi Trường | Thông Số Thực Tế Đã Vận Hành | Cơ Chế Cô Lập & Bảo Toàn Dữ Liệu |
|---|---|---|
| **Web Server (UX Reflection — Bước 3.2)** | `Next.js 16.3.1` Production (`http://127.0.0.1:3010`) | Chạy tách cổng riêng để không chạm bộ đếm Rate-Limit RAM của luồng E2E tự động. |
| **Web Server (QA E2E — Bước 3.3)** | `Next.js 16.3.1` Production (`http://127.0.0.1:3011`) | Khởi chạy sạch từ bản build `output: "standalone"` đã gỡ `src/proxy.ts` và `ignoreBuildErrors`. |
| **Cơ sở dữ liệu thực tế** | `PostgreSQL 17` (`localhost:5432/WorkingManager`) | Toàn bộ bản ghi kiểm thử gắn tiền tố `[TEST]` và email nội bộ `test_wave0_*@test.internal`. |
| **Trình duyệt & Khung nhìn** | `Google Chrome` (`1440×900`, `390×844`, `360×800`) | Đo đạc trực tiếp bằng `getComputedStyle()` và `getBoundingClientRect()` trên cây DOM thật. |
| **Mobile C# Runtime** | `.NET 8.0` + `Avalonia 11.0.10 Skia` (`412×860`) | Chạy `HeadlessTests` + kết xuất khung hình `CaptureRenderedFrame` ở cả `Light` và `Dark`. |
| **Hậu kiểm dọn dẹp (`Cleanup Gate`)** | Thực thi tự động trong `afterAll` + truy vấn SQL độc lập | Xác nhận **`COUNT([TEST]) = 0`** trên cả 7 bảng (`tickets`, `ticket_comments`, `tasks`, `projects`, `notifications`, `attachments`, `users`) và **`QUARANTINE_FILES_REMAINING = 0`**. |

---

## 3. Kết Quả Thẩm Định Độc Lập Của QA Lead Trên Bằng Chứng Thực Tế

Thực hiện đúng nguyên tắc **Two-Eyes Principle** và quy định bắt buộc trong `.gemini/agents/qa-lead.md` (*"KHÔNG chấp nhận lời báo cáo 'đã test' mà không tự đọc kiểm tra log và screenshot thực tế"*), QA Lead đã trực tiếp mở và thẩm định độc lập các tệp ảnh chụp kết xuất thật tại `docs/ux-review/screenshots/2026-12-04/` cùng toàn bộ nhật ký thực thi của Bước 3.1, 3.2 và 3.3:

### 3.1. Bảng Đối Chứng Độc Lập Của QA Lead Trên Mẫu Ảnh Chụp Thực Tế (`read_file` Verification)

| Tệp Ảnh Thực Tế QA Lead Đã Mở Kiểm Tra | Bề Mặt & Chế Độ | Kết Quả Đối Chứng Bằng Mắt Của QA Lead |
|---|---|---|
| `a1-users-table-light-1440x900.png` | `A1` Web Core — Light (`1440×900`) | Xác nhận bảng Quản trị Nhân sự hiển thị khít tuyệt đối `100%` chiều ngang vùng chứa (`1130px / 1130px`), hoàn toàn không có thanh cuộn ngang, cột `Nhân sự` giãn tự động cân đối, cột `Thao tác` rõ đủ 3 biểu tượng; thanh Topbar hiển thị sắc nét `<kbd>Ctrl+K</kbd>`, `<kbd>Alt+C</kbd>` và nút cam `+ Thêm nhân sự mới` (`#D14412`). |
| `a1-kzconfirm-danger-light-1440x900.png` | `A1` Web Core — Light (`1440×900`) | Xác nhận hộp thoại `KzConfirmDialog` ("Xóa tài khoản người dùng") thay thế hoàn toàn `window.confirm`, nút đỏ nguy hiểm `Xóa tài khoản [Enter]` (`#DC2626`) tách biệt rõ với màu cam thương hiệu, văn bản và huy hiệu `<kbd>Esc</kbd>` / `<kbd>Enter</kbd>` căn giữa trục dọc chuẩn xác. |
| `composite-a2-mobile-board-light-dark.png` | `A2` Mobile Web — Light & Dark (`390×844`) | Xác nhận bố cục Kanban di động không tràn ngang (`0px`), nút Hamburger, nút Đổi giao diện Sáng/Tối, nút Bộ lọc và dải chip chọn cột đều có kích thước chạm rộng rãi (`44px`), thanh điều hướng đáy 5 mục ghim gọn không che thẻ công việc, bảng màu Obsidian Dark đồng bộ sâu. |
| `a3-desktop-light-1440x900.png` & `a3-desktop-cancel-modal-dark-1440x900.png` | `A3` `/desktop` — Light & Dark (`1440×900`) | Xác nhận chế độ Sáng trên `/desktop` đã xóa bỏ hoàn toàn nền tím tối cứng `#1A1438` (Header và StatusBar chuyển sang nền sáng `#F7F6FB` dịu mắt); ở chế độ Tối, hộp thoại `"Xác Nhận Hủy Công Việc"` hiển thị đầy đủ 4 chip lý do gợi ý, ô nhập bắt buộc `0/1000` và nút `Quay lại [Esc]` / `Xác nhận hủy [Ctrl+Enter]`. |
| `composite-a4-avalonia-light-dark.png` | `A4` Avalonia C# — Light & Dark (`412×860`) | Xác nhận màn hình `LoginView` sạch `100%` email/mật khẩu mẫu (`admin@kztek.net` / `Kztek@2026` đã biến mất hoàn toàn), nút `ĐĂNG NHẬP (Enter)` và `+ Tạo việc` căn giữa dọc chuẩn xác; đồng thời xác nhận trực quan phát hiện `UI-W0-03` (dòng chữ `KZTEK WORK` trên nền Dark hơi chìm ở mức `1.58:1` — hợp lệ để xử lý khi mở công tắc Dark Mode ở `Wave 1`). |
| `a5-portal-tracking-light-1440x900.png`, `a5-ticket-drawer-light-1440x900.png` & `a5-ticket-drawer-dark-1440x900.png` | `A5` Portal & `TicketDrawer` — Light & Dark (`1440×900`) | Xác nhận tiêu đề sự cố `TK-20261204-BMCQ` trên `TicketDrawer` chế độ Sáng hiển thị màu tím than đậm `#251C53` cực kỳ sắc nét (`15.33:1`), xóa bỏ vĩnh viễn lỗi chữ trắng tàng hình `1.06:1`; trang tra cứu khách hàng sạch `100%` khối ghi chú nội bộ. Đồng thời xác nhận trực quan biểu tượng ảnh thu nhỏ bị `404` trên `portal-evidence-sample.png` khi chạy `next start` đơn lẻ không qua Reverse Proxy (`UI-W0-01`). |

### 3.2. Nghiệm Thu Bắt Buộc 3 Quy Chuẩn UI/UX Cứng Của KZTEK (`Rule R14 — §20.5 GEMINI.md`)

| Mã Quy Chuẩn | Nội Dung Quy Chuẩn Bắt Buộc | Bằng Chứng Đo Đạc Định Lượng & Kiểm Chứng Thực Tế | Phán Quyết |
|---|---|---|---|
| **`Rule R14.1`** | **Căn giữa dọc (`Center Vertical`)** cho mọi nút bấm, nhãn văn bản và cụm biểu tượng + chữ. | • Web/PWA/Portal: `100%` biến thể `Button`, nút di động `44×44px`, chip trạng thái và nút hộp thoại đều áp dụng `display: inline-flex; align-items: center; justify-content: center`. • Avalonia Mobile: `AppStyles.axaml` và `LoginView` / `KanbanBoardView` gắn đồng bộ `VerticalAlignment="Center"` và `VerticalContentAlignment="Center"`. | **`✅ PASS 100%`** |
| **`Rule R14.2`** | **Phím tắt (`Hotkeys`) & Huy hiệu trực quan (`<kbd>` / `Tooltip`)** cho mọi thao tác lặp lại. | Đã kiểm chứng hoạt động và hiển thị `<kbd>` trên: Command Palette (`Ctrl+K`), Máy tính (`Alt+C`), Ghi chú nhanh (`Alt+S`), Bảng phím tắt (`?`), Tạo việc nhanh `/desktop` (`C`), `KzConfirmDialog` (`Enter` / `Esc`), Hộp thoại hủy việc `/desktop` (`Ctrl+Enter` / `Esc`), `TicketDrawer` (`Alt+C`, `Ctrl+Enter`), Electron Tray (`Ctrl+Shift+K`) và Avalonia `LoginView` (`HotKey="Enter"`). | **`✅ PASS 100%`** |
| **`Rule R14.3`** | **Bảng dữ liệu `DataTable / DataGrid` co giãn `100% Auto-Size *`** lấp đầy khung hình, không tràn ngang hay hụt khoảng trắng. | Đo trực tiếp trên `/projects/[id]/users` (`1440×900`) trong cả Bước 3.2 và `TC-G0-04` Bước 3.3: `tableLayout = "fixed"`, `wrapperClientWidth = 1130px`, `tableScrollWidth = 1130px` (`0px` tràn ngang), cột chính `Nhân sự` tự động giãn nhận `274px` (`*`) khớp khít `100%` khung chứa. | **`✅ PASS 100%`** |

---

## 4. Chỉ Số Lỗi & Độ Tin Cậy Hồi Quy (`Bug Metrics & Regression Summary`)

| Nhóm Chỉ Số Chất Lượng | Giá Trị Đo Đạc Thực Tế | Ngưỡng Cổng `Gate G0` | Đánh Giá Của QA Lead |
|---|---:|---:|---|
| **Lỗi nghiêm trọng đang mở mức `P0` (`Critical / Blocker`)** | **`0`** | `= 0` *(Bắt buộc — Rule R5)* | **ĐẠT TUYỆT ĐỐI** |
| **Lỗi cao đang mở mức `P1` (`High Functional / Security Defect`)** | **`0`** | `= 0` *(Bắt buộc — Rule R5)* | **ĐẠT TUYỆT ĐỐI** |
| **Lỗi trung bình đang mở mức `P2` *(Lỗi nghiệp vụ)* ** | **`0`** | `≤ 2` | **ĐẠT TUYỆT ĐỐI** |
| **Lưu ý cấu hình hạ tầng triển khai (`Infra Handover Note`)** | **`1`** *(`UI-W0-01`)* | Phải có hướng xử lý rõ tại Bước 3.5 | **ĐÃ KHÓA ĐIỀU KIỆN BÀN GIAO BƯỚC 3.5** |
| **Hạng mục tinh chỉnh giao diện phụ (`UI Polish Backlog Wave 1`)** | **`6`** *(`UI-W0-02 → 07`)* | Không ảnh hưởng luồng chính & WCAG P0 | **ĐÃ ĐƯA VÀO BACKLOG WAVE 1** |
| **Tỷ lệ vượt kiểm thử tự động 3 tầng (`Automated Pass Rate`)** | **`100.0%` (`46 / 46`)** | `= 100.0%` | **ĐẠT TUYỆT ĐỐI** (`Playwright 5/5`, `Vitest 36/36`, `Avalonia 5/5`) |
| **Tỷ lệ lỗi hồi quy (`Regression Rate`)** | **`0.0%` (`0 / 46`)** | `= 0.0%` | **KHÔNG PHÁT SINH HỒI QUY** |
| **Thời gian khắc phục trung bình (`MTTR` trong Wave 0)** | **`< 15 phút`** | `< 4 giờ` | Xung đột tệp di sản `src/proxy.ts` được Tech Lead phát hiện & đóng dứt điểm ngay tại Bước 3.1 kèm test chống hồi quy. |
| **Điểm nghiệm thu trực quan toàn hệ thống (`UX-UI Reflection`)** | **`9.48 / 10.0`** | `≥ 8.5 / 10.0` | **XẾP LOẠI XUẤT SẮC** |

---

## 5. Ma Trận Quản Trị Rủi Ro Chất Lượng (`Quality Risk Matrix`)

| Mã Rủi Ro | Mô Tả Rủi Ro Chất Lượng & Vận Hành | Mức Tác Động (`Impact`) | Xác Suất (`Probability`) | Biện Pháp Kiểm Soát Đã Khóa & Kế Hoạch Giảm Thiểu |
|---|---|---|---|---|
| **`RISK-G0-01`** | **Tệp đính kèm tải động vào `/app/public/uploads/` trả `404` trên `next start` / Docker `standalone` (`UI-W0-01` & Mục 5.1 `QA-REPORT`):** Next.js Production chỉ lập chỉ mục tệp tĩnh trong `public/` tại thời điểm `next build`, nên tệp mới ghi xuống đĩa sau khi build không được Node server tự phục vụ nếu thiếu Reverse Proxy. | **Trung bình – Cao** *(Ảnh thu nhỏ bị vỡ trên UI dù tệp đã lưu đĩa an toàn)* | **Chắc chắn xảy ra** nếu chạy `standalone` trần không có Nginx | **Điều kiện Sign-off bắt buộc cho Bước 3.5 (`devops-engineer`):** Cấu hình volume bền vững + `chown -R nextjs:nodejs /app/data /app/public/uploads` trong `Dockerfile` và bổ sung cấu hình mẫu/hướng dẫn Reverse Proxy Nginx `location /uploads/ { alias ...; }` kèm 3 header cô lập (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`); sang `Wave 1` chuyển hẳn sang `S3 / MinIO Presigned Adapter`. |
| **`RISK-G0-02`** | **Lạm dụng cổng upload không đăng nhập `/portal` để phát tán tệp độc hại hoặc làm đầy ổ đĩa máy chủ:** Kẻ tấn công đổi đuôi `.exe`/`.html`/`.svg` sang `.png`/`.pdf` hoặc gửi bão request tải tệp. | **Nghiêm trọng (`Critical`)** | **Thấp** *(Đã khóa đa tầng)* | Đã kiểm chứng thực chiến bằng `TC-G0-02` & `public-upload-security.test.ts`: bắt buộc `Scoped Public Upload Token` (`15m`, `HKDF-SHA256`, `ipHash`, tối đa `5` tệp/phiên), Rate-Limit kép (`10 req/10m/IP`), kiểm tra `Magic Bytes` nhị phân 7 định dạng + quét chặn `/JavaScript` trong PDF, cô lập tại `portal-quarantine` và tự dọn tệp mồ côi `> 2h`. |
| **`RISK-G0-03`** | **Lộ lọt ghi chú nội bộ (`internalNotes`) hoặc email kỹ sư ra cổng tra cứu khách hàng (`BR-16`):** Rủi ro khi dùng chung API chi tiết Ticket giữa nhân sự nội bộ và khách hàng bên ngoài. | **Nghiêm trọng (`Critical`)** | **Rất thấp** *(Đã tách hẳn route)* | Đã tách độc lập `GET /api/tickets/track/[code]` với hàm lọc trắng `sanitizePublicTicketPayload`; đã xác minh bằng `TC-G0-02` trên dữ liệu tiêm thật (`internalNotes` + `isInternalOnly: true` + `authorEmail` nhân sự đều bị cắt sạch `100%`), đồng thời `GET /api/tickets/[cuid]` ẩn danh bị chặn cứng `401`. |
| **`RISK-G0-04`** | **Hiển thị khối `Đăng nhập nhanh 1-Click` trên trang Web `/login` khi chạy Production (`UI-W0-04`):** Dù không lộ mật khẩu dạng rõ và vẫn chịu kiểm soát Rate-Limit, giao diện chọn nhanh tài khoản mẫu không phù hợp môi trường khách hàng thực tế. | **Thấp – Trung bình** *(Vệ sinh an ninh giao diện)* | **Trung bình** | Ghi nhận vào Backlog đầu `Wave 1 (EPIC-12)`: bọc điều kiện chỉ hiển thị khối `Quick Login` khi `process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === "true"` (mặc định tắt hoàn toàn trên Production). |
| **`RISK-G0-05`** | **Độ tương phản chữ thương hiệu `KZTEK WORK` trên Mobile Avalonia ở chế độ Dark (`UI-W0-03` — `1.58:1`):** Khóa `KzPrimary` (`#312564`) tối trên nền `#090B10`. | **Thấp** *(Wave 0 mặc định chạy chế độ Light đạt `15.33:1`)* | **Thấp** | Xử lý dứt điểm tại hạng mục `A4-UI-02` đầu `Wave 1` khi tích hợp `KztekComponentAvalonia` (`Avalonia 12.1.2`) và mở công tắc chuyển đổi Light/Dark cho người dùng di động. |

---

## 6. Điều Kiện Bàn Giao Hạ Tầng Cho Bước 3.5 & Backlog Tinh Chỉnh Sang `Wave 1`

### 6.1. Điều Kiện Bàn Giao Hạ Tầng Bắt Buộc Cho `devops-engineer` (`Bước 3.5`)

Khi thực hiện **Bước 3.5 (`Dockerfile`, `docker-compose.yml`, `.github/workflows/ci-gate-g0.yml`, `docs/SDLC-INDEX.md` & `INFRA-wave0-docker-and-ci-2026-12-04.md`)**, `devops-engineer` **BẮT BUỘC** thực thi đầy đủ 4 yêu cầu kỹ thuật sau để khép kín phát hiện `UI-W0-01` / Mục 5.1 `QA-REPORT`:

1. **Phân quyền & Thư mục Lưu trữ Bền vững trong `Dockerfile` / `docker-compose.yml`:** Tạo sẵn và cấp quyền sở hữu `mkdir -p /app/data /app/public/uploads/portal-quarantine && chown -R nextjs:nodejs /app/data /app/public/uploads`, đồng thời ánh xạ named volume / bind mount cho `/app/public/uploads` để tệp đính kèm không bị mất khi khởi động lại container.
2. **Cấu hình Phục vụ Tệp Tĩnh Động `/uploads/` Cho Chế Độ `standalone`:** Do `next start` (`output: "standalone"`) không tự động phục vụ tệp mới sinh sau thời điểm `next build` trong `/app/public/uploads/`, tài liệu triển khai hạ tầng Bước 3.5 (`INFRA-wave0-docker-and-ci-2026-12-04.md`) và cấu hình mẫu Reverse Proxy **phải quy định rõ khối `Nginx location /uploads/`** trỏ trực tiếp vào volume uploads kèm bắt buộc 3 header an ninh:
   - `add_header X-Content-Type-Options "nosniff" always;`
   - `add_header X-Frame-Options "DENY" always;`
   - `add_header Content-Security-Policy "default-src 'none'; sandbox" always;`
3. **Sửa Dứt Điểm Docker Healthcheck:** Thay lệnh `wget` (không tồn tại trên ảnh nền `node:20-bookworm-slim`) bằng biểu thức `node -e "fetch('http://127.0.0.1:3000/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"` để container đạt trạng thái `healthy` chuẩn xác.
4. **Khóa Tự Động 3 Tầng Kiểm Thử Trong GitHub Actions CI (`.github/workflows/ci-gate-g0.yml`):** Đưa toàn bộ chuỗi `npx tsc --noEmit`, `npx vitest run` (`36` tests), `npx playwright test` (`5` E2E specs) và `dotnet test mobile/KztekWorkManagement.sln` (`5` Headless tests) vào cổng chặn CI tự động trước mọi PR của `Wave 1`.

### 6.2. Danh Mục Các Hạng Mục Tinh Chỉnh Không Chặn Phát Hành (`Non-Blocking Polish Items`) Chuyển Tiếp Sang Backlog `Wave 1`

| Mã Hạng Mục | Nguồn Phát Hiện | Bề Mặt | Mức Độ | Nội Dung Tinh Chỉnh & Mã Gói Đích Tại `Wave 1` |
|---|---|---|---|---|
| **`UI-W0-02`** | `UXR` Bước 3.2 | `A2` `/my-work` (`390px`) | 🟡 Medium | Chuyển dòng chứa `<select>` lọc Dự án trong `src/app/my-work/my-work-view.tsx` sang `flex-col sm:flex-row` hoặc `w-full min-w-0 flex-1` để không bị cắt viền phải trên khung `390×844` (`Gói đích: A2-UI-02`). |
| **`UI-W0-03`** | `UXR` Bước 3.2 | `A4` Avalonia Dark | 🟡 Medium | Tách khóa màu `KzBrandWordmarkForeground` (`#251C53` ở Light, `#FFFFFF` ở Dark) cho tiêu đề `KZTEK WORK` trên `LoginView.axaml` khi nâng cấp `KztekComponentAvalonia` (`Gói đích: A4-UI-02`). |
| **`UI-W0-04`** | `UXR` Bước 3.2 | `A1` Web `/login` | 🟡 Medium | Ẩn khu vực `Đăng nhập nhanh 1-Click` trên `src/app/login/page.tsx` khi `NEXT_PUBLIC_ENABLE_DEMO_LOGIN !== "true"` (`Gói đích: EPIC-12`). |
| **`UI-W0-05`** | `UXR` Bước 3.2 | `A1` `/users` Table | 🟢 Low | Cân chỉnh độ rộng cột `Dự án` (`8% → 9%` hoặc `whitespace-nowrap`) để nhãn tiêu đề `DỰ ÁN` nằm gọn trên 1 dòng (`Gói đích: A1-UI-02`). |
| **`UI-W0-06`** | `UXR` Bước 3.2 | `A2` Mobile Header | 🟢 Low | Bổ sung vùng đệm chạm `min-h-[44px] min-w-[44px]` cho nút chuông thông báo phụ (`32×32px`) và nút `+` nhỏ đầu cột Kanban (`Gói đích: A2-UI-02`). |
| **`UI-W0-07`** | `UXR` Bước 3.2 | `A3` `/desktop` | 🟢 Low | Truyền prop `splitRatio` động xuống `DesktopStatusBar` để hiển thị đúng tỷ lệ đang chọn (`65:35` / `50:50` / `35:65`) thay vì nhãn tĩnh `50:50` (`Gói đích: A3-UI-02`). |

---

## 7. Đối Soát Tiêu Chí Đầu Vào / Đầu Ra & Khối Chữ Ký QA Release Sign-off

### 7.1. Kiểm Chứng Tiêu Chí Đầu Vào & Đầu Ra (`Entry & Exit Criteria`)

- **Tiêu chí Đầu vào (`Entry Criteria`):**
  - [x] Toàn bộ mã nguồn Phase 2 (`Bước 2.1`, `Bước 2.2`, `Bước 2.3`) đã hợp nhất sạch sẽ, vượt qua `/verify-pr` (`npm run build` `39/39` trang, `tsc --noEmit = 0`, `dotnet build = 0 Error`) và đạt `APPROVED` tại báo cáo kiểm toán OWASP/STRIDE của Tech Lead (`Bước 3.1`).
  - [x] Máy chủ ứng dụng thật (`PostgreSQL 17` + `Next.js 16.3.1 Production` + `.NET 8 Avalonia Skia`) khởi chạy ổn định và vượt qua Smoke Test.
- **Tiêu chí Đầu ra (`Exit Criteria` — Cổng Kiểm Duyệt Cứng `Gate G0`):**
  - [x] **Lỗi mở mức `P0` = `0` và `P1` = `0`** trên toàn bộ 5 bề mặt ứng dụng (`A1 → A5`).
  - [x] **Kiểm thử tự động hồi quy đạt `100%` (`46/46 PASS`):** `Playwright E2E` (`5/5`), `Vitest Unit & Security` (`36/36`), `Avalonia Headless xUnit` (`5/5`).
  - [x] **An ninh OWASP Top 10 (`10/10 Pass`) & STRIDE (`5/5` ranh giới tin cậy an toàn):** `65/65` API routes được kiểm soát, cổng `/portal` đính kèm tệp cách ly an toàn `< 30s` (`1.4s`) với `0%` lộ dữ liệu nội bộ, Electron bật cứng `sandbox: true`, Avalonia sạch `100%` mật khẩu cứng.
  - [x] **Đạt `100%` 3 Quy chuẩn UI/UX bắt buộc của KZTEK (`Rule R14.1` Căn giữa dọc, `Rule R14.2` Phím tắt `<kbd>`, `Rule R14.3` Bảng `DataTable` `100% Auto-Size *`)**, tương phản màu sắc đạt chuẩn **WCAG 2.1 AA (`≥ 4.5:1`)** và vùng chạm di động cốt lõi đạt **`≥ 44×44px` (`0px` tràn ngang)**.
  - [x] **Vệ sinh môi trường dữ liệu kiểm thử đạt tuyệt đối:** `COUNT([TEST]) = 0` trong PostgreSQL 17 và `0` tệp rác còn sót trong `portal-quarantine`.

### 7.2. Biên Bản Ký Duyệt Phát Hành Chính Thức (`Formal QA Lead Release Sign-off`)

```text
================================================================================
BIÊN BẢN NGHIỆM THU CHẤT LƯỢNG & CẤP PHÉP QUA CỔNG KIỂM DUYỆT (QA RELEASE SIGN-OFF)
================================================================================
Gói phát hành   : PLAN-01 — Wave 0 / Gate G0 (Multi-Surface Security, Portal & UI Tokens)
Mã biên bản     : QA-SIGNOFF-wave0-gate-g0-2026-12-04
Trạng thái Gate : [x] P0 = 0  |  [x] P1 = 0  |  [x] Regression 100% (46/46 PASS)
                  [x] OWASP/STRIDE 10/10 PASS  |  [x] UI/UX 3 Chuẩn KZTEK R14 PASS 100%
                  [x] WCAG 2.1 AA Contrast PASS  |  [x] DB Test Cleanup COUNT([TEST]) = 0
Quyền VETO (R5) : KHÔNG ÁP DỤNG (Không còn lỗi chặn P0/P1 hoặc vi phạm quy chuẩn R14)
Điều kiện đi kèm: DevOps Engineer (Bước 3.5) cấu hình volume + Nginx alias /uploads/ kèm
                  3 header cô lập (nosniff, DENY, CSP sandbox) cho chế độ standalone.
Phán quyết cuối : ✅ CHẤP THUẬN PHÁT HÀNH (APPROVED FOR STAGING / DOCKER CI PACKAGING)
Người ký duyệt  : QA Lead (L3 — Lead, KZTEK Quality Assurance)
Thời điểm ký    : 2026-12-04 20:05 (GMT+7)
Bàn giao tới    : DevOps Engineer (L5 — Bước 3.5) -> DevOps Lead (L3 — Bước 3.6 Gate G0)
================================================================================
```
