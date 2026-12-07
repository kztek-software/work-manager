---
step: 3.2
plan: ../PLAN-MASTER.md
agent: senior-developer
status: todo
completed_at: null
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
- [ ] `mobile/` biên dịch sạch `dotnet build` & `dotnet test` PASS 100% (`Mobile.Core`, `Mobile.Windows`, `Mobile.HeadlessTests` + project files chuẩn `.NET 8` cho Android/iOS); không còn file `.cs` gộp nhiều ViewModel.
- [ ] Kiểm tra tĩnh `.axaml` + `Avalonia Headless` xác nhận: `100%` chuẩn `KztekComponentAvalonia` (Rule R9), đủ 6 `UserControl`, Header cố định ngoài `ScrollViewer` (`G012`), `0` Emoji làm icon, `0` thẻ HTML thô, `0` TextBox enum thô.
- [ ] Đồng bộ 2 chiều `CustomerTicket ↔ Task` hoạt động `< 1s`, chống replay `± 300s` trên Zalo Webhook vượt Unit Tests `Vitest`, `TicketSlideOverDrawer (620px)` + phím `J/K`, `Alt+C/D/L` hoạt động chuẩn xác (`< 280 dòng/file`).
- [ ] `code-graph/CODE-GRAPH.md` cập nhật lên `v2.8` (+ `.docx`, `.pdf`); `npx tsc --noEmit` báo `0` lỗi và `npx vitest run` PASS 100%.
- [ ] Cập nhật `STEP-3.2` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `mobile/` Solution 4 projects `.NET 8` + `Mobile.HeadlessTests` (dự kiến)
- `src/lib/ticket-task-sync.ts`, `src/app/api/zalo/webhook/route.ts`, `src/components/tickets/ticket-drawer.tsx` & các module con (dự kiến)
- `tests/unit/ticket-sync-and-zalo-replay.test.ts` (dự kiến)
- `code-graph/CODE-GRAPH.md` v2.8 (+ `.docx`, `.pdf`) (dự kiến)

## Quyết định quan trọng
*(Sẽ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn thành)*
- watch_out: *(Điền sau khi hoàn thành)*
- next_inputs: *(Điền sau khi hoàn thành)*

## Commit
- Hash: —
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
