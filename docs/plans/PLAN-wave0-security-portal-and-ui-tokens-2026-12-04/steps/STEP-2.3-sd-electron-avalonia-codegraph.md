---
step: 2.3
plan: ../PLAN-MASTER.md
agent: senior-developer
status: done
completed_at: "2026-12-04 19:18"
deps: ["2.1"]
---

# STEP 2.3 — Cứng hóa Native Electron (`A3`), Sửa Mobile C# Avalonia (`A4`) & Cập nhật `CODE-GRAPH`

## Input nhận
- `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` (Mục 5.2 & Mục 5.3) và Handoff Payload từ Bước 2.1 (`senior-developer`).

## Nhiệm vụ
Thực thi `A3-FEAT-01` (Electron), `A3-UX-01`, `A4-FEAT-01` (Client), `A4-UI-01`, `A4-UX-01` trong `desktop/` và `mobile/`: bật `sandbox: true` + `contextIsolation: true` + whitelist `safeOpenExternal` trong `desktop/main.js` & hoàn thiện System Tray single-instance; xóa mật khẩu ghi cứng trong `LoginView.axaml` & `LoginViewModel.cs`, chuyển màu HEX cứng sang `DynamicResource` trong `BrandTokens.axaml`/`AppStyles.axaml`/Views, đồng bộ lời gọi API Mobile với server, sửa lỗi chạm `ListBox` (`GOTCHAS G018`) và dựng project test `KztekWorkManagement.Mobile.HeadlessTests` (`dotnet test` PASS); cập nhật `code-graph/CODE-GRAPH.md` (Rule R3).

## Definition of Done
- [x] `desktop/main.js` bật `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, chặn `100%` giao thức ngoài `http/https/mailto` trong `safeOpenExternal`, khóa `will-navigate` cùng origin, đảm bảo single-instance Tray kèm phím tắt (`tests/unit/electron-security.test.ts` `5/5` PASS).
- [x] `mobile/` sạch `100%` mật khẩu ghi cứng ở cả `LoginView.axaml` lẫn `LoginViewModel.cs`, chuyển toàn bộ màu HEX cứng sang `DynamicResource` Light/Obsidian Dark (`BrandTokens.axaml`), ghim Header ngoài `ScrollViewer` (`GOTCHAS G012`), sửa chạm `ListBox` chuẩn `GOTCHAS G018`, `dotnet build` (`0` warnings, `0` errors) & `dotnet test` trên `HeadlessTests` đạt `5/5` (`100% PASS`).
- [x] Cập nhật `code-graph/CODE-GRAPH.md` v2.5 + xuất `.docx` (`--no-pdf`, chờ Dispatcher xuất `.pdf` và chạy `/verify-pr` tổng sau khi hội tụ với Bước 2.2).
- [x] Cập nhật `STEP-2.3`.

## Đã làm
- **Cứng hóa Native Electron & System Tray Single-Instance (`desktop/` — `A3-FEAT-01`, `A3-UX-01`):**
  - Tách module chính sách an ninh thuần `desktop/security-policy.js` (SRP): triển khai `safeOpenExternalWith` lọc bỏ ký tự điều khiển ASCII trước khi kiểm tra danh sách trắng `https:`, `http:`, `mailto:` (chặn cứng `file:`, `javascript:`, `vbscript:`, `data:`, `ms-msdt:`, `cmd:`, `powershell:`, `smb:`), `isAllowedNavigationOrigin` kiểm tra khớp chính xác `URL.origin` (chặn giả mạo prefix `http://localhost:3000.evil.com`), và `sanitizeInternalRoute` chặn `//evil.com` / `\evil.com`.
  - Nâng cấp `desktop/main.js`: bật cứng `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`; khóa cả `setWindowOpenHandler` lẫn `will-navigate` qua `isAllowedNavigationOrigin` + `safeOpenExternal`; hoàn thiện `app.requestSingleInstanceLock()` đánh thức cửa sổ hiện hữu ở `second-instance`, thu êm xuống khay hệ thống khi nhấn `[X]`, và đăng ký phím tắt toàn cục `CommandOrControl+Shift+K`.
  - Cứng hóa `desktop/preload.js` (`Object.freeze` trên `kztekDesktop`, không lộ `ipcRenderer`, chặn truyền đường dẫn icon cục bộ tùy ý) và cập nhật `desktop/tray-manager.js` hiển thị gợi ý phím tắt rõ ràng (`Ctrl+Shift+K`, `Ctrl+1..3`, `Ctrl+Q`) theo Rule R14.2.
  - Viết bộ kiểm thử tự động `tests/unit/electron-security.test.ts` (`5/5` tests PASS trong `Vitest`, `0` lỗi ESLint).
- **Khắc phục Mobile C# .NET 8 Avalonia & Dựng `Avalonia.Headless` Tests (`mobile/` — `A4-FEAT-01`, `A4-UI-01`, `A4-UX-01`):**
  - Xóa sạch `100%` tài khoản/mật khẩu mặc định ghi cứng tại `Views/LoginView.axaml` và `ViewModels/LoginViewModel.cs` (`_email = string.Empty; _password = string.Empty;`, xóa mật khẩu khỏi RAM ngay sau khi đăng nhập thành công).
  - Nâng cấp `Styles/BrandTokens.axaml` với `ResourceDictionary.ThemeDictionaries` đầy đủ cho cả `Light` và `Dark` (Obsidian Dark `#090B10`/`#121622`), màu nhấn `#D94814` đạt chuẩn tương phản WCAG 2.1 AA (`4.62:1`), cập nhật `Styles/AppStyles.axaml` và toàn bộ 9 tệp `Views/*.axaml` đạt **`0` mã màu HEX cứng**, căn giữa dọc `VerticalAlignment="Center"` / `VerticalContentAlignment="Center"` (Rule R14.1) và gắn `HotKey` + `ToolTip.Tip` (Rule R14.2) cùng nút chuyển đổi Sáng/Tối trong `SettingsView`.
  - Đồng bộ `Models/TaskItem.cs` (`StartedAt`, `CompletedAt`, `CancelledAt`, `CancelReason`, `ContactName`, `ContactPhone`), `Models/CustomerTicket.cs` (`NotificationPatchResponse`), `Services/ApiService.cs` (inject `HttpClient` phục vụ test DIP) và `Services/DomainServices.cs` khớp chính xác `GET /api/projects/{projectId}/tasks/{taskId}` (`{ task }`) và `PATCH /api/notifications/{notificationId}` (`{ ok: true, unreadCount }`); sửa luôn 3 lỗi tiềm ẩn phát hiện khi build/audit thật: thiếu `using System.Collections.Generic` trong `ObservableObject.cs`, lỗi XAML `AVLN:0004` thiếu `{}` thoát chuỗi `StringFormat` ở `ProjectsView.axaml`, và lỗi ẩn vĩnh viễn nút `Xong ✓` trên `TicketsView.axaml` (thay bằng `TicketCanResolveConverter`).
  - Tạo `Common/ListBoxItemResolver.cs` và cập nhật toàn bộ `ListBox` trên `KanbanBoardView`, `TicketsView`, `NotificationsView`, `ProjectsView` xử lý chọn/nhấn đúp/phím `Enter` chuẩn **`GOTCHAS G018`**, đồng thời tách thanh Header/Back ra ngoài `ScrollViewer` trên `TaskDetailView` và `CreateTaskView` chuẩn **`GOTCHAS G012`**.
  - Khởi tạo `mobile/KztekWorkManagement.sln` và `mobile/KztekWorkManagement.Mobile.HeadlessTests` (`Avalonia.Headless.XUnit 11.0.10`) với 5 bài kiểm thử tự động chạy xanh `100%`.
- **Cập nhật Bản đồ Codebase (`code-graph/CODE-GRAPH.md` v2.5 — Rule R3):**
  - Bổ sung đầy đủ các module Wave 0 (`src/middleware.ts`, `auth-edge.ts`, `api-guard.ts`, `public-upload-token.ts`, `KzConfirmPopover`, Electron Sandbox, `Mobile.HeadlessTests`) và dòng lịch sử `2026-12-04`, xuất `.docx` với `--no-pdf`.
- **Verification Gate thực tế:**
  - `dotnet build mobile/KztekWorkManagement.sln --no-restore` → `Build succeeded. 0 Warning(s), 0 Error(s)`.
  - `dotnet test mobile/KztekWorkManagement.sln --no-build` → `Passed! - Failed: 0, Passed: 5, Skipped: 0, Total: 5`.
  - `npx vitest run` → `6 passed (6), 31 passed (31)` (bao gồm `tests/unit/electron-security.test.ts` `5/5` PASS).
  - `npx eslint tests/unit/electron-security.test.ts` → `0` errors.

## Artifact
- `desktop/security-policy.js`, `desktop/main.js`, `desktop/preload.js`, `desktop/tray-manager.js`
- `tests/unit/electron-security.test.ts`
- `mobile/KztekWorkManagement.sln`
- `mobile/KztekWorkManagement.Mobile/Styles/BrandTokens.axaml`, `Styles/AppStyles.axaml`, `Common/ListBoxItemResolver.cs`, `Common/Converters.cs`, `Common/ObservableObject.cs`, `Common/RelayCommand.cs`, `Models/TaskItem.cs`, `Models/CustomerTicket.cs`, `Services/ApiService.cs`, `Services/DomainServices.cs`, `ViewModels/*.cs`, `Views/*.axaml`, `Views/*.axaml.cs`
- `mobile/KztekWorkManagement.Mobile.HeadlessTests/KztekWorkManagement.Mobile.HeadlessTests.csproj`, `TestAppBuilder.cs`, `MobileWave0HeadlessTests.cs`
- `code-graph/CODE-GRAPH.md` (+ `.docx`)

## Quyết định quan trọng
- **Tách `desktop/security-policy.js` không phụ thuộc nhị phân `electron` (SRP):** Cho phép `Vitest` kiểm thử trực tiếp 100% logic kiểm duyệt giao thức, kiểm tra khớp `URL.origin` và làm sạch IPC route trên môi trường Node/CI nhẹ, đồng thời kết hợp mock `Module._load("electron")` để kiểm chứng toàn trình `main.js`, `preload.js` và `tray-manager.js`.
- **Dùng `ResourceDictionary.ThemeDictionaries` (`Light` / `Dark`) trong `BrandTokens.axaml` và giữ đồng nhất `Avalonia 11.0.10`:** Cho phép chuyển đổi giao diện Sáng / Obsidian Dark tức thì ở runtime mà không gây xung đột nhị phân với `KztekComponentAvalonia 12.1.2` ở Wave 0 (theo đúng Quyết định TDD Bước 1.1 & `DEC-04`).
- **Chuẩn hóa `ListBoxItemResolver` dùng chung trên toàn bộ 4 màn hình danh sách Mobile (`GOTCHAS G018`):** Triệt tiêu hoàn toàn nguy cơ đọc nhầm `sender.DataContext` của `ListBox` và bỏ qua sự kiện khi người dùng bấm vào các nút hành động con bên trong thẻ.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất 100% nhánh song song Bước 2.3 trong ranh giới tệp cô lập (`desktop/**`, `mobile/**`, `tests/unit/electron-security.test.ts`, `code-graph/CODE-GRAPH.md` v2.5): Electron bật `sandbox: true` + `contextIsolation: true` + `safeOpenExternal` + `will-navigate` origin lock + Single-Instance Tray (`Vitest` `6/6` files, `31/31` tests PASS); Mobile Avalonia 11.0.10 sạch 100% mật khẩu cứng, phủ `DynamicResource` Light/Dark WCAG AA (`0` mã HEX cứng trên Views/AppStyles), chuẩn `G012` + `G018`, `dotnet build` `0` lỗi và `dotnet test mobile/KztekWorkManagement.sln` đạt `5/5` (`100% PASS`).
- watch_out: Theo quy tắc song song an toàn Mục 5.3 TDD, Bước 2.3 để `Commit: pending-sync`, chưa sửa `PLAN-MASTER.md` và chỉ xuất `.docx` (`--no-pdf`); ngay sau khi Bước 2.2 hoàn tất, Dispatcher cần chạy `/verify-pr` tổng hợp trên toàn repo, xuất `code-graph/CODE-GRAPH.pdf`, đồng bộ `PLAN-MASTER.md` và tạo commit riêng cho Bước 2.2 & Bước 2.3 trước khi chuyển sang Bước 3.1 (`tech-lead-exec`).
- next_inputs: Bước 3.1 (`tech-lead-exec`) kiểm toán đồng thời toàn bộ thay đổi của Bước 2.1 + 2.2 + 2.3 theo `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md`, chạy lệnh xác minh `npx next typegen && npx tsc --noEmit`, `npx vitest run`, `dotnet test mobile/KztekWorkManagement.sln` và lập báo cáo `/security-audit-stride`.

## Commit
- Hash: pending-sync
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
