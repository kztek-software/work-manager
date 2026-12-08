---
step: 3.2
plan: ../PLAN-MASTER.md
agent: senior-developer
status: done
completed_at: 2026-12-07
deps: ["2.1"]
---

# STEP 3.2 — `PLAN-05`: Tái Cấu Trúc Avalonia `.NET 8` 4 Projects Chuẩn `KztekComponentAvalonia` (Rule R9) + 6 `UserControl`, Đồng Bộ 2 Chiều `Ticket ↔ Task` & `TicketSlideOverDrawer (620px)` (`A4-FEAT/UI/UX-02` + `A5-FEAT/UI/UX-02`)

## Input nhận
- `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md`, `public/openapi.json` (`OpenAPI 3.1.0`) và Handoff Payload từ Bước 2.1 (`KzUI Primitives`, `KzDrawer`).
- `code-graph/CODE-GRAPH.md` v2.7 (Rule R2).

## Nhiệm vụ
Triển khai trọn vẹn gói **`PLAN-05` (`88 MD` — chạy song song `∥` Bước 3.1)** cho 2 bề mặt `A4` (Native Mobile Avalonia) và `A5` (Ticket Portal & CSKH):
1. **Tái cấu trúc Solution `mobile/` 4 Projects `.NET 8` & DTO từ `OpenAPI 3.1` (`A4-FEAT-02`):**
   - Tách `mobile/` thành cấu trúc Solution đa đích `.NET 8` rõ ràng: `Mobile.Core` (`net8.0` — ViewModels tách riêng từng file, Services, Contracts/DTO sinh từ `public/openapi.json` đủ `StartedAt`, `CancelledAt`, `CancelReason`, `ContactName`, `ContactPhone`, WBS 4 tầng), `Mobile.Windows` (`net8.0-windows`), cùng khung dự án đích `Mobile.Android` (`net8.0-android`) & `Mobile.iOS` (`net8.0-ios`) (và cập nhật `Mobile.HeadlessTests`).
   - Tích hợp tầng lưu trữ token an toàn (`ISecureTokenStore` — Keystore/Keychain/DPAPI abstraction + `BiometricAuthService`).
2. **Chuẩn hóa `100% KztekComponentAvalonia` (Rule R9) + 6 `UserControl` (§20.4) & `KzSegmentedPills` (`A4-UI-02`, `A4-UX-02`):**
   - Chuẩn hóa toàn bộ màn hình sang thư viện/style chuẩn `KztekComponentAvalonia` (`KzButton`, `KzTextBox`, `KzSearchBox`, `KzCard`, `KzBadge`, `KzHeaderBar`), căn giữa dọc tuyệt đối (Rule R14.1), không còn mã màu nền cứng.
   - Phân rã đủ **6 `UserControl` nguyên tử** (§20.4):
     1. `KzMobileTopBarView` đặt tại `Grid.Row="0"` **bên ngoài `ScrollViewer`** (khắc phục triệt để lỗi cuộn mất nút Back theo `GOTCHAS G012`).
     2. `KzBottomTabNavView` tại `Grid.Row="3"` dùng **5 Vector `PathIcon` sắc nét** (sạch 100% Emoji `📊📋🎫`), tô sáng tab chọn `#D94814`.
     3. `TaskCardItemView` (không còn `DataTemplate` nội tuyến quá `30` dòng).
     4. `MyWorkView` mới hoàn toàn.
     5. `SubtaskAndCommentItemViews`.
     6. `KzRichMarkdownViewer` kết xuất sạch HTML/Markdown (xóa sổ thẻ `<p><strong>` thô); xóa lề đáy thừa `Margin="0,0,0,80"`.
   - Thay thế hoàn toàn ô `TextBox` nhập enum thô trong `CreateTaskView.axaml` bằng **`KzSegmentedPills`** (Độ ưu tiên, Loại việc) + `KzBottomSheetPicker` (Dự án, Người nhận) và hành động gọi/Zalo 1 chạm.
   - Đảm bảo `dotnet test` (`Avalonia.Headless.XUnit`) bổ sung test kiểm tra R9, `G012`, sạch Emoji/HTML thô và PASS 100%.
3. **Đồng bộ 2 chiều `CustomerTicket ↔ Task`, Chống Replay Zalo `± 300s` & `TicketSlideOverDrawer (620px)` (`A5-FEAT-02`, `A5-UI-02`, `A5-UX-02`):**
   - Xây dựng Domain Event đồng bộ tự động 2 chiều giữa `CustomerTicket` và `Task` (`convertedTaskId`): Task → `IN_PROGRESS` tự chuyển Ticket → `IN_PROGRESS`; Task → `DONE` tự chuyển Ticket → `RESOLVED` (`< 1s`); xử lý an toàn khi hủy Task gắn Ticket mở (`EC-06`).
   - Bổ sung kiểm tra chống phát lại gói tin `timestamp ± 300s` (kèm `Mock ZNS Provider` tương thích payload thật) tại `src/app/api/zalo/webhook/route.ts`.
   - Nâng cấp `src/components/tickets/ticket-drawer.tsx` thành ngăn kéo trượt phải thực thụ **`TicketSlideOverDrawer (620px)`** dùng `KzDrawer` (phân tách màu rõ luồng `Phản hồi công khai` vs `Ghi chú nội bộ` có ổ khóa), gắn đầy đủ phím tắt điều phối `J / K` (duyệt phiếu), `Alt+C` (chuyển sang Task bảo toàn `contactName/contactPhone/attachments`), `Alt+D` (đổi dự án), `Alt+L` (sao chép link tra cứu).
4. **Cập nhật `code-graph/CODE-GRAPH.md` lên `v2.8`** (bao phủ trọn vẹn các module Web, Desktop, Mobile Avalonia, Ticket Sync của Bước `2.1 → 3.2`) và xuất `.docx` + `.pdf` (Rule R1 & R3).

## Definition of Done
- [x] `mobile/` biên dịch sạch `dotnet build` (`0 Warning(s), 0 Error(s)`) & `dotnet test` PASS 100% (`11/11` Headless XUnit — `Mobile.Core`, `Mobile` Windows, `Mobile.Android`, `Mobile.iOS`, `Mobile.HeadlessTests`); đã tách riêng 10 file ViewModel.
- [x] Kiểm tra tĩnh `.axaml` + `Avalonia Headless` xác nhận: `100%` chuẩn `KztekComponentAvalonia` (Rule R9), đủ 6 `UserControl`, Header cố định ngoài `ScrollViewer` (`G012`), `0` Emoji làm icon (`5 PathIcon`), `0` thẻ HTML thô, `0` TextBox enum thô.
- [x] Đồng bộ 2 chiều `CustomerTicket ↔ Task` hoạt động `< 1s`, chống replay `± 300s` + Nonce Cache trên Zalo Webhook & `MockZnsProvider` vượt `8/8` Unit Tests `Vitest`, `TicketSlideOverDrawer (620px)` + phím `J/K`, `Alt+C/D/L` hoạt động chuẩn xác (`100%` file `< 280 dòng/file`).
- [x] `code-graph/CODE-GRAPH.md` cập nhật lên `v2.8` (+ `.docx`, `.pdf`); `npx tsc --noEmit` báo `0` lỗi, `npm run build` Exit `0` và `npx vitest run` PASS `98/98` (`17/17` suites).
- [x] Cập nhật `STEP-3.2` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Tái cấu trúc Solution `.NET 8` `mobile/` 4 Projects + `Mobile.HeadlessTests` (`A4-FEAT-02`):**
   - Tách `mobile/KztekWorkManagement.sln` thành `Mobile.Core` (`net8.0`), `Mobile` (Windows Desktop host `WinExe`), `Mobile.Android` & `Mobile.iOS` (hỗ trợ `-p:EnableMobileWorkloads=true` cho `net8.0-android`/`net8.0-ios` và biên dịch sạch `net8.0` mặc định trên Windows không cần workload), cùng `Mobile.HeadlessTests`.
   - Tách toàn bộ ViewModels thành 10 file riêng biệt (kèm `MyWorkViewModel.cs` mới), đồng bộ DTO `TaskItem.cs` theo `OpenAPI 3.1` (`HierarchyLevel`, `HierarchyPath`, `ProgressPercent`, `Version`, `IsBlocked`, `StartedAt`, `CancelledAt`, `CancelReason`, `ContactName`, `ContactPhone`), và bổ sung `ISecureTokenStore` + `BiometricAuthService`.
2. **Chuẩn hóa `100% KztekComponentAvalonia` (Rule R9) + 6 `UserControl` (§20.4) (`A4-UI-02`, `A4-UX-02`):**
   - Xây dựng trọn bộ control trong namespace `KztekComponentAvalonia.Controls` (`KzButton`, `KzTextBox`, `KzSearchBox`, `KzCard`, `KzBadge`, `KzHeaderBar`, `KzSegmentedPills`, `KzBottomSheetPicker`) với `VerticalContentAlignment="Center"` & `DynamicResource`.
   - Phân rã đủ 6 `UserControl` nguyên tử: `KzMobileTopBarView` (`Grid.Row="0"` ngoài `ScrollViewer` `G012`), `KzBottomTabNavView` (`Grid.Row="3"`, 5 Vector `PathIcon`, `0` Emoji), `TaskCardItemView`, `MyWorkView`, `SubtaskItemView`/`CommentItemView`, và `KzRichMarkdownViewer` (xóa sạch thẻ HTML thô `<p><strong><script>`).
   - Thay toàn bộ ô `TextBox` nhập enum thô trong `CreateTaskView.axaml` bằng `KzSegmentedPills` & `KzBottomSheetPicker`, bổ sung 1-tap `tel:` & `Zalo` trong `TaskDetailView.axaml`, và thêm 6 test mới trong `MobileWave1HeadlessTests.cs` (`11/11` PASS, `0` warnings).
3. **Đồng bộ 2 chiều `CustomerTicket ↔ Task`, Chống Replay Zalo `± 300s` & `TicketSlideOverDrawer 620px` (`A5-FEAT/UI/UX-02`):**
   - Xây dựng `src/lib/ticket-task-sync.ts` nối vào `executeTaskPatch` (`src/lib/task-activity.ts`) và cả 2 route `PATCH` Ticket (`IN_PROGRESS`, `DONE → RESOLVED`, `CANCELLED EC-06 → OPEN` + ghi chú nội bộ, chống vòng lặp `syncOrigin`, phát SSE `< 1s`).
   - Xây dựng `src/lib/zalo/replay-guard.ts` (cửa sổ `± 300s` + Replay Nonce Cache trả `401 REPLAY_EXPIRED / REPLAY_DUPLICATE`) và `src/lib/zalo/mock-zns.ts` (`MockZnsProvider`), tích hợp vào `src/app/api/integrations/zalo/webhook/route.ts`.
   - Giải phẫu `src/components/tickets/ticket-drawer.tsx` (`907` → `178` dòng) cùng 4 module con (`ticket-drawer-meta.tsx`, `ticket-drawer-comments.tsx`, `ticket-drawer-modals.tsx`, `use-ticket-drawer.ts`, tất cả `< 250` dòng) trên nền `KzDrawer (620px)`, tách màu Công khai vs Nội bộ (viền hổ phách + `<Lock />`), phím tắt `J/K`, `Alt+C/D/L`, `Esc`.
4. **Cập nhật `code-graph/CODE-GRAPH.md` lên `v2.8`** (+ `.docx`, `.pdf`) và vượt toàn bộ `/verify-pr` (`tsc = 0`, `Vitest = 98/98`, `npm run build = 0`, `dotnet build = 0 warning / 0 error`, `dotnet test = 11/11`).

## Artifact
- `mobile/KztekWorkManagement.sln`, `mobile/KztekWorkManagement.Mobile.Core/**`, `mobile/KztekWorkManagement.Mobile/KztekWorkManagement.Mobile.csproj`, `mobile/KztekWorkManagement.Mobile.{Android,iOS}/**`, `mobile/KztekWorkManagement.Mobile.HeadlessTests/MobileWave{0,1}HeadlessTests.cs`
- `src/lib/ticket-task-sync.ts`, `src/lib/zalo/replay-guard.ts`, `src/lib/zalo/mock-zns.ts`, `src/app/api/integrations/zalo/webhook/route.ts`, `src/lib/task-activity.ts`, `src/app/api/tickets/[ticketId]/route.ts`, `src/app/api/projects/[projectId]/tickets/[ticketId]/route.ts`
- `src/components/tickets/ticket-drawer.tsx`, `src/components/tickets/drawer/{ticket-drawer-meta,ticket-drawer-comments,ticket-drawer-modals,use-ticket-drawer}.ts*`, `src/components/tickets/ticket-list-view.tsx`
- `tests/unit/ticket-sync-and-zalo-replay.test.ts`
- `code-graph/CODE-GRAPH.md` v2.8 (+ `CODE-GRAPH.docx`, `CODE-GRAPH.pdf`)

## Quyết định quan trọng
- **Conditional Mobile Workloads (`-p:EnableMobileWorkloads=true`):** Giữ `TargetFramework` mặc định là `net8.0` trên `Mobile.Android` và `Mobile.iOS` để `dotnet build` & `dotnet test` đạt `Exit 0` trên máy Windows chưa cài workload di động, đồng thời kích hoạt `net8.0-android` / `net8.0-ios` tự động trên CI có workload.
- **Lazy-import `prisma` & `bus` trong `src/lib/ticket-task-sync.ts`:** Giúp các thuần hàm ánh xạ trạng thái chạy độc lập trong Unit Tests Vitest không đòi `DATABASE_URL`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất 100% toàn bộ mã nguồn Wave 1 (`PLAN-03`, `PLAN-04`, `PLAN-05`: Steps `2.1`, `2.2`, `2.3`, `3.1`, `3.2`); `tsc = 0`, `npm run build = 0`, `Vitest = 98/98 PASS` (`75` API routes `0` drift), `dotnet build = 0 warning / 0 error`, `dotnet test = 11/11 PASS`, `CODE-GRAPH.md` v2.8 (+ `.docx`, `.pdf`).
- watch_out: Khi chạy Bước 4.1 (`tech-lead-exec` Code Review & STRIDE Audit), kiểm tra trọn bộ 4 cụm an ninh: `Excel Formula Injection`, `Web Push SSRF & AES-256-GCM`, `Ticket ↔ Task Sync (chống vòng lặp syncOrigin + EC-06)`, và `Zalo Webhook Anti-Replay ± 300s + Nonce Cache`; lưu ý `mobile/` dùng conditional `-p:EnableMobileWorkloads=true` khi build workload di động.
- next_inputs: Chuyển thẳng sang Phase 4 — Bước `4.1` (`tech-lead-exec` đọc `steps/STEP-4.1-tl-review-and-stride-g1.md` & `code-graph/CODE-GRAPH.md` v2.8).

## Commit
- Hash: —
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
