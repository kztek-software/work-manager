---
step: 3.2
plan: ../PLAN-MASTER.md
agent: senior-developer
status: done
completed_at: 2026-12-08T00:20:00+07:00
deps: [2.1, 2.2]
---

# STEP 3.2 — `A4` Native Mobile Avalonia Wave 3 (`AI Voice Sheet`, `RemoteWipeService`, `MobilePortfolioView`, `QrServerOnboardingView`) & Web `/mobile` QR Hub (`∥ 3.1`)

## Input nhận
- Handoff Payload từ `STEP-2.1` (API `/api/ai/voice-to-task`) & `STEP-2.2` (API `/api/portfolio/summary`, `/api/security/remote-wipe`, mã `403 ACCOUNT_DEACTIVATED`).
- `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (Kiến trúc `A4` Wave 3 & Web `/mobile` QR Hub, File Ownership Matrix tách biệt tuyệt đối với Bước `3.1`).
- `mobile/` (`.NET 8` Avalonia `11.0.10`, `KztekComponentAvalonia` Rule R9, `Microsoft.Data.Sqlite 8.0.10`, `SkiaSharp 2.88.9`).

## Nhiệm vụ
Hoàn thiện trọn bộ Wave 3 cho **`A4` Native Mobile Avalonia** (`AI Voice-to-Task 10s`, `RemoteWipeService EC-11`, `MobilePortfolioView` chuẩn R9/R14, `QrServerOnboardingView`) và nâng cấp trang Web **`/mobile`** thành **Cổng QR Hub** (chạy song song an toàn `∥` Bước `3.1`).

## Definition of Done
- [x] `mobile/` bổ sung đầy đủ `VoiceToTaskService`, `AiVoiceSheetView`, `RemoteWipeService` (`EC-11`), `MobilePortfolioView` (R9/R14 HotKeys `Ctrl+F`, `Ctrl+N`, `F5`, `Escape`), `QrServerOnboardingService` & `QrServerOnboardingView` — tuân thủ 100% `KztekComponentAvalonia` (R9), `G008`, `G009`, `G012`, `G018`.
- [x] `dotnet build mobile/KztekWorkManagement.sln -warnaserror` = `0` warnings / `0` errors và `dotnet test mobile/KztekWorkManagement.sln --no-build` PASS **21/21** (`MobileWave3HeadlessTests` kiểm chứng `401` giữ queue ↔ `403 ACCOUNT_DEACTIVATED` xóa sạch 100% SQLite WAL & ảnh đệm, `VoiceToTaskService`, `QrServerOnboarding`, `R9/R14/Solar`).
- [x] Web `/mobile` QR Hub (`src/app/mobile/page.tsx` + `src/components/mobile-hub/*`, 100% `< 280` dòng/file, `0` `!important`) hoạt động sạch, `npx vitest run tests/unit/wave3-mobile-hub.test.ts` PASS **5/5**, `npx tsc --noEmit` PASS `0` lỗi.
- [x] Cập nhật `STEP-3.2` (kèm Handoff Payload 3 khóa) + xuất DOCX (`md_to_docx_kztek.py --no-pdf`). *(Git commit & `PLAN-MASTER.md` giao Dispatcher chốt sạch sau khi `3.1 ∥ 3.2` hoàn tất.)*

## Đã làm
1. **Avalonia Wave 3 Services (`mobile/KztekWorkManagement.Mobile.Core/Services/`):**
   - `VoiceToTaskService.cs`: Giới hạn thu âm `10s`, sinh sóng âm trực quan, gọi `POST /api/ai/voice-to-task` với fallback heuristic tiếng Việt cục bộ (luôn trả `PreviewOnly = true` theo `BR-12`).
   - `RemoteWipeService.cs` (`EC-11`): Phân nhánh `HTTP 401` → giữ nguyên `OfflineMutationQueue` trên SQLite WAL chờ đăng nhập lại; **`HTTP 403 ACCOUNT_DEACTIVATED`** (hoặc `remoteWipe: true`) → xóa sạch `100%` `ISecureTokenStore`, tệp SQLite + `-wal` + `-shm`, toàn bộ ảnh đệm hiện trường và phát sự kiện `RemoteWiped`.
   - `QrServerOnboardingService.cs`: Giải mã 3 định dạng (`kztek-work://onboard?server=...`, JSON `kztek-onboard`, URL `http(s)://`), chặn giao thức không an toàn (`javascript:`, `file:`) và kiểm tra `/api/health` với timeout cứng `2000 ms`.
2. **Avalonia Wave 3 ViewModels & Views chuẩn Rule R9 / R14 / G008 / G012 / Field Solar:**
   - `AiVoiceSheetViewModel.cs` + `AiVoiceSheetView.axaml(.cs)`
   - `MobilePortfolioViewModel.cs` + `MobilePortfolioView.axaml(.cs)` (gắn đủ `HotKey` `Ctrl+F`, `Ctrl+N`, `F5`, `Escape`, căn giữa dọc/ngang, lọc `GREEN/AMBER/RED` + OKRs rút gọn)
   - `QrServerOnboardingViewModel.cs` + `QrServerOnboardingView.axaml(.cs)`
3. **Headless Unit & UI Tests (`mobile/KztekWorkManagement.Mobile.HeadlessTests/MobileWave3HeadlessTests.cs`):**
   - Bổ sung 5 test mới (tổng `21/21` PASS) xác minh `RemoteWipeService` (`401` vs `403`), `VoiceToTaskService`, `QrServerOnboardingService` và `[AvaloniaFact]` kiểm định `R9/R14/G008/FieldSolar`.
4. **Web `/mobile` QR Hub (`src/app/mobile/page.tsx` & `src/components/mobile-hub/*`):**
   - `qr-onboarding-uri.ts` (`193` dòng): Validate URL, sinh URI `kztek-work://onboard?server=...`, JSON payload và ma trận QR SVG `25×25` thuần TypeScript (`0` phụ thuộc ngoài).
   - `qr-hub-panel.tsx` (`247` dòng): Hiển thị mã QR SVG nền trắng (chuẩn cả Light/Dark), sửa LAN URL, sao chép URI và kiểm tra `/api/health` (`2s`).
   - `download-and-oem-guide.tsx` (`133` dòng): Thẻ tải `.apk` / TestFlight / `.msi` và hướng dẫn chống giết tiến trình ngầm Samsung One UI & Xiaomi MIUI/HyperOS.
   - `src/app/mobile/page.tsx` (`60` dòng): Cổng `/mobile` QR Hub hoàn chỉnh thay thế simulator cũ `1.107` dòng.
   - `tests/unit/wave3-mobile-hub.test.ts` (`67` dòng): 5/5 test PASS.

## Artifact
- `mobile/KztekWorkManagement.Mobile.Core/Services/VoiceToTaskService.cs`
- `mobile/KztekWorkManagement.Mobile.Core/Services/RemoteWipeService.cs`
- `mobile/KztekWorkManagement.Mobile.Core/Services/QrServerOnboardingService.cs`
- `mobile/KztekWorkManagement.Mobile.Core/ViewModels/AiVoiceSheetViewModel.cs`
- `mobile/KztekWorkManagement.Mobile.Core/ViewModels/MobilePortfolioViewModel.cs`
- `mobile/KztekWorkManagement.Mobile.Core/ViewModels/QrServerOnboardingViewModel.cs`
- `mobile/KztekWorkManagement.Mobile.Core/Views/AiVoiceSheetView.axaml` (+ `.cs`)
- `mobile/KztekWorkManagement.Mobile.Core/Views/MobilePortfolioView.axaml` (+ `.cs`)
- `mobile/KztekWorkManagement.Mobile.Core/Views/QrServerOnboardingView.axaml` (+ `.cs`)
- `mobile/KztekWorkManagement.Mobile.HeadlessTests/MobileWave3HeadlessTests.cs`
- `src/components/mobile-hub/qr-onboarding-uri.ts`
- `src/components/mobile-hub/qr-hub-panel.tsx`
- `src/components/mobile-hub/download-and-oem-guide.tsx`
- `src/app/mobile/page.tsx`
- `tests/unit/wave3-mobile-hub.test.ts`

## Quyết định quan trọng
- **Avalonia `11.0.10` không hỗ trợ `Grid.ColumnSpacing`:** Sử dụng `Margin` trên phần tử con trong `Grid` để giữ nguyên bản khóa Avalonia `11.0.10` và đạt `0` warning với `-warnaserror`.
- **QR SVG thuần TypeScript (`0` npm dependency):** Tránh cài thêm thư viện ngoài trong phiên song song `3.1 ∥ 3.2`, bảo đảm tương thích tuyệt đối với `QrServerOnboardingService` qua chuẩn `kztek-work://onboard?server=...&name=...`.
- **Giữ nguyên khóa NuGet:** `Microsoft.Data.Sqlite 8.0.10`, `SkiaSharp 2.88.9`, conditional `EnableMobileWorkloads=true`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất 100% Wave 3 cho `mobile/` (`VoiceToTaskService`, `RemoteWipeService EC-11`, `MobilePortfolioView`, `QrServerOnboardingView`, `21/21` HeadlessTests PASS, `-warnaserror = 0`) và Web `/mobile` QR Hub (`5/5` Vitest PASS, `< 280` dòng/file, `0` `!important`). Không cần viết lại các module này ở Bước `4.1`–`4.3`.
- watch_out: Avalonia `11.0.10` không có `Grid.ColumnSpacing` (dùng `Margin`); giữ nguyên khóa `SkiaSharp 2.88.9` & `Microsoft.Data.Sqlite 8.0.10`; kiểm tra `/mobile` trên cổng `:3017`/`:3018` xác nhận QR SVG luôn có nền trắng `#FFFFFF` ở Dark Mode.
- next_inputs: Bước `4.1` (Tech Lead Review & OpenAPI/ASVS L2) có thể đọc trực tiếp `mobile/KztekWorkManagement.Mobile.Core/Services/RemoteWipeService.cs` + `src/components/mobile-hub/qr-onboarding-uri.ts`; Bước `4.2`/`4.3` chụp ảnh & kiểm thử E2E trang `/mobile` (QR Hub + thẻ `.apk`/TestFlight/`.msi` + hướng dẫn Samsung/Xiaomi).

## Commit
- Hash: *(Chờ Dispatcher commit sau khi hoàn tất cặp song song `3.1 ∥ 3.2`)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
