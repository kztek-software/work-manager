---
step: 3.2
plan: ../PLAN-MASTER.md
agent: senior-developer
status: todo
completed_at: null
deps: [2.1, 2.2]
---

# STEP 3.2 — `A4` Native Mobile Avalonia Wave 3 (`AI Voice Sheet`, `RemoteWipeService`, `MobilePortfolioView`, `QrServerOnboardingView`) & Web `/mobile` QR Hub (`∥ 3.1`)

## Input nhận
- Handoff Payload từ `STEP-2.1` (API `/api/ai/voice-to-task`) & `STEP-2.2` (API `/api/portfolio/summary`, `/api/security/remote-wipe`, mã `403 ACCOUNT_DEACTIVATED`).
- `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (Kiến trúc `A4` Wave 3 & Web `/mobile` QR Hub, File Ownership Matrix tách biệt tuyệt đối với Bước `3.1`).
- `mobile/` (`.NET 8` Avalonia `11.0.10`, `KztekComponentAvalonia` Rule R9, `Microsoft.Data.Sqlite 8.0.10`, `SkiaSharp 2.88.9` — cấm nâng `SkiaSharp 3.x`).

## Nhiệm vụ
Thực thi trọn bộ Wave 3 cho **`A4` Native Mobile Avalonia** và trang Web **`/mobile` QR Hub** (chạy song song `∥` với Bước `3.1`, tuyệt đối chỉ chỉnh sửa `mobile/*` và `src/app/mobile/*` + `src/components/mobile/qr-hub-*`):
1. **`AI Voice Sheet` (`10s` Voice-to-Task — `PLAN-09` `A4`):**
   - Thiết kế `AiVoiceSheetView.axaml` + `AiVoiceSheetViewModel.cs` chuẩn `KztekComponentAvalonia` (Rule R9): nút thu âm giọng nói `10s`, biểu đồ sóng âm trực quan, gọi `/api/ai/voice-to-task` hiển thị khung xem trước tiêu đề/dự án/hạn chót để kỹ sư xác nhận (`Human-in-the-Loop`) trước khi tạo việc.
2. **`RemoteWipeService` (`EC-11` — `PLAN-11` `A4`):**
   - Triển khai `RemoteWipeService.cs` phân nhánh rõ ràng khi đồng bộ nhận lỗi phiên:
     - `HTTP 401` (đổi mật khẩu / hết hạn token): giữ nguyên hàng đợi `OfflineMutationQueue` trên SQLite chờ người dùng đăng nhập lại.
     - **`HTTP 403 ACCOUNT_DEACTIVATED`** (hoặc lệnh từ `DeviceRemoteWipeToken`): kích hoạt **`Remote Wipe`** xóa sạch `100%` tệp `SQLite` cục bộ, toàn bộ ảnh đệm hiện trường và token trong Secure Storage, đưa ứng dụng về màn hình đăng nhập kèm thông báo an ninh.
3. **`MobilePortfolioView` & `QrServerOnboardingView` chuẩn Rule R9/R14 (`A4`):**
   - `MobilePortfolioView.axaml` + `MobilePortfolioViewModel.cs`: thẻ sức khỏe dự án (`GREEN/AMBER/RED`) & tiến độ OKRs rút gọn cho Ban Giám đốc, đạt `VerticalContentAlignment="Center"`, `HorizontalContentAlignment="Center"`, `ClipToBounds="True"` (`G008`), tương thích 3 giao diện (`Light / Dark / Field Solar 16.2:1`) và gắn đủ `HotKey` (`Ctrl+F`, `Ctrl+N`, `F5`, `Escape`) cho `Mobile.Windows` theo Rule R14.
   - `QrServerOnboardingView.axaml` + `QrServerOnboardingViewModel.cs`: quét 1 mã QR từ trang `/mobile` để tự động điền `ServerUrl` LAN/Cloud và kiểm tra kết nối `/api/health` trong `< 2 giây`.
4. **Kiểm thử Tự Động `Mobile.HeadlessTests` (PASS 100%):**
   - Bổ sung các bài test `Avalonia.Headless.XUnit` kiểm chứng `AiVoiceSheetViewModel`, kịch bản **`RemoteWipeService` (`401` giữ queue ↔ `403 ACCOUNT_DEACTIVATED` xóa sạch 100% SQLite & ảnh đệm)**, `MobilePortfolioView` (R9/R14/Solar) và `QrServerOnboardingView`.
   - Xác minh `dotnet build -warnaserror` = `0` lỗi & `dotnet test` PASS 100%.
5. **Trang Web `/mobile` — QR Hub Tải `.apk` & Cấu Hình Nhanh Máy Chủ LAN (`PLAN-11`):**
   - Nâng cấp `src/app/mobile/page.tsx` (`< 280` dòng/file, `0` `!important`, tương thích Light/Dark) thành **QR Hub** hiển thị mã QR cấu hình nhanh máy chủ LAN (JSON payload tương thích `QrServerOnboardingView`), nút tải gói `.apk` / hướng dẫn TestFlight iOS và trạng thái kiểm tra kết nối LAN.

## Definition of Done
- [ ] `mobile/` bổ sung đầy đủ `AiVoiceSheetView`, `RemoteWipeService` (`EC-11`), `MobilePortfolioView` (R9/R14 HotKeys), `QrServerOnboardingView` — tuân thủ 100% `KztekComponentAvalonia` (R9), `G008`, `G009`, `G012`, `G018`.
- [ ] `dotnet build -warnaserror = 0` và `dotnet test` (`Mobile.HeadlessTests`) PASS 100% (bao gồm test `Remote Wipe` xóa sạch 100% SQLite & ảnh đệm).
- [ ] Web `/mobile` QR Hub (`< 280` dòng/file, `0` `!important`) hoạt động sạch, `npx tsc --noEmit = 0`, `npm run build = 0`.
- [ ] Cập nhật `STEP-3.2` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `mobile/KztekWorkManagement.Mobile.Core/Services/RemoteWipeService.cs`
- `mobile/KztekWorkManagement.Mobile.Core/ViewModels/*` (`AiVoiceSheetViewModel.cs`, `MobilePortfolioViewModel.cs`, `QrServerOnboardingViewModel.cs`)
- `mobile/KztekWorkManagement.Mobile.Core/Views/*` (`AiVoiceSheetView.axaml`, `MobilePortfolioView.axaml`, `QrServerOnboardingView.axaml`)
- `mobile/KztekWorkManagement.Mobile.HeadlessTests/*`
- `src/app/mobile/page.tsx` & `src/components/mobile/qr-hub-panel.tsx`

## Quyết định quan trọng
*(Chờ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn tất Bước 3.2)*
- watch_out: *(Điền sau khi hoàn tất Bước 3.2)*
- next_inputs: *(Điền sau khi hoàn tất Bước 3.2)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
