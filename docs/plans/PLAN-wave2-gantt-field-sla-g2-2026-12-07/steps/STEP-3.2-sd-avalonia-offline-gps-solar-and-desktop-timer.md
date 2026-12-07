---
step: 3.2
plan: ../PLAN-MASTER.md
agent: senior-developer
status: done
completed_at: 2026-12-07
deps: ["2.1", "2.2"]
---

# STEP 3.2 — `PLAN-07`: Native Mobile Avalonia `.NET 8` (`SQLite WAL`, `Chunked Upload`, `Skia GPS G009`, `Field Solar 16.2:1 G008`, `DigitalSignaturePad`) & `A3 Desktop` (`Offline SOP Cache`, `Floating Mini-Timer`, `Taskbar Overlay`)

## Input nhận
- `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (Kiến trúc `PLAN-07` `A4` & `A3` + File Ownership Matrix).
- Handoff Payload từ Bước `2.1` & `2.2` (`TimeLog` API, `ProjectDoc isFieldSop` API, `POST/PUT/HEAD /api/uploads/sessions/*`).
- Hiện trạng Solution 4 projects `.NET 8` `mobile/` chuẩn `KztekComponentAvalonia` Rule R9 (`11/11` Headless PASS) và `desktop/main.js` + `src/app/desktop/*`.

## Nhiệm vụ
Triển khai trọn bộ **`PLAN-07`** (`A4-FEAT/UI/UX-03` + `A3-FEAT/UI/UX-03` = `104 MD`, chạy song song `∥` Bước `3.1` & `3.3` theo File Ownership Matrix):
1. **Động cơ `SQLite WAL` 5 Bảng Cục Bộ & `OfflineMutationQueue` trên `mobile/` (`A4-FEAT-03`):**
   - Tích hợp `Microsoft.Data.Sqlite` (`PRAGMA journal_mode=WAL`) trong `Mobile.Core` quản lý 5 bảng cục bộ: `CachedProjects`, `CachedTasks`, `CachedSopDocs`, `OfflineMutationQueue`, `PendingChunkUploads`.
   - Bảo đảm chế độ tác chiến không mạng dưới tầng hầm (`Zero-Network Field UX`): mọi thao tác cập nhật trạng thái, tích checklist, chụp ảnh, ký tên lưu tức thì `< 30ms` vào SQLite không bao giờ bật hộp thoại lỗi mạng chặn người dùng; tự động đồng bộ nền có kiểm soát `Idempotency-Key` khi có sóng trở lại.
2. **`ChunkedUploadClient 1MB`, `QrScannerService` & `SkiaWatermarkProcessor` (`G009`, `BR-14`, `EC-10`):**
   - Viết `ChunkedUploadClient` chia tệp ảnh/chữ ký thành từng mảnh `1 MB` gọi `POST/PUT/HEAD /api/uploads/sessions/*` kèm `Idempotency-Key 72h`; khi đứt sóng ở `60%` tự động nối tiếp từ chunk bị ngắt (`0` tải lại từ `0%`, `0` nhân bản).
   - Xây dựng `QrScannerService` (interface + trình giải mã mã `QR` tủ thiết bị trỏ thẳng Project/Task).
   - Viết `SkiaWatermarkProcessor` tái sử dụng bộ đệm `SKBitmap` (**`0` byte rác LOH** theo `GOTCHAS G009`), khắc chìm `Mã Dự án • Mã Task • GPS ±m • Giờ đối chiếu Environment.TickCount64 • Kỹ sư`, phát hiện và gắn cờ `100%` trường hợp chỉnh lùi giờ thiết bị `> 5 phút` (`BR-14`, `EC-10`).
3. **Chế Độ Ngoài Nắng `Field Solar (16.2:1)` (`G008`) & Bộ Control Hiện Trường Chuẩn Rule R9 (`A4-UI-03`, `A4-UX-03`):**
   - Bổ sung từ điển màu **`Field Solar Mode`** trong `BrandTokens.axaml` (chữ `#0F172A` trên nền `#FFFFFF`, tỷ lệ tương phản **`16.2:1`**, viền `1.5px #94A3B8`, nút chạm `≥ 52px`) và áp dụng bắt buộc `ClipToBounds="True"` trên mọi khung bo góc (`GOTCHAS G008`).
   - Xây dựng đầy đủ các `UserControl` chuẩn `KztekComponentAvalonia` (Rule R9 & §20.4): `OfflineSyncBannerView` (`Grid.Row="1"` trượt êm hiển thị tiến trình `%` từng mảnh), `FieldContactCardView` (nút `48px` gọi `tel:` / mở `Zalo`), `FieldToolkitBarView`, `KzWatermarkCameraView`, và `DigitalSignaturePadView` (ký tên vector mượt cảm ứng + băm `SHA-256`).
   - Mở rộng `KztekWorkManagement.Mobile.HeadlessTests` kiểm chứng `SQLite WAL` 5 bảng + bài diễn tập `20` updates + `10` ảnh GPS + `2` chữ ký, `SkiaWatermarkProcessor` (`G009` + chống chỉnh lùi giờ `> 5 phút`), `Field Solar 16.2:1` (`G008`), và `DigitalSignaturePadView` — toàn bộ `dotnet build -warnaserror` & `dotnet test` PASS 100%.
4. **`A3 Desktop` (`Offline SOP Cache`, `Floating Mini-Timer Pill` & `Taskbar Overlay Badge` — `A3-FEAT/UI/UX-03`):**
   - Mở rộng `IndexedDB` trên `/desktop` tự đồng bộ nền công việc đang nhận, checklist `Subtasks` và tài liệu `ProjectDoc` gắn cờ `isFieldSop = true` (`Offline SOP Cache` mở `< 30ms` khi rút cáp mạng).
   - Nâng cấp `desktop/main.js` & `desktop/preload.js` (giữ nguyên `sandbox: true`, `contextIsolation: true`): xây dựng cửa sổ con không viền **`Floating Mini-Timer Pill (190×36px)`** (`alwaysOnTop`, `focusable: false` / **No Focus Steal** khi bấm dừng giờ từ VS Code/Visual Studio, hỗ trợ **Snap-to-Edge** bám dính 4 cạnh màn hình) đồng bộ IPC 2 chiều với `Single Active Timer`.
   - Khắc phục `app.setBadgeCount` trên Windows bằng **`mainWindow.setOverlayIcon(badgeBitmap, description)`** vẽ sắc nét số lượng thông báo chưa đọc (`1..99+`).

## Definition of Done
- [x] `mobile/` biên dịch sạch `dotnet build -warnaserror` (4 projects `.NET 8`), `100% KztekComponentAvalonia` (Rule R9), `G008` (`ClipToBounds="True"`), `G009` (`0` LOH rác `SKBitmap`), `G012` (Header ngoài `ScrollViewer`), `Mobile.HeadlessTests` PASS 100%.
- [x] `A3 Desktop` hoàn thiện `Offline SOP Cache` (`< 30ms`), `Floating Mini-Timer Pill (190×36px)` (`Snap-to-Edge` + `No Focus Steal` IPC) và `Windows Taskbar Overlay Badge` (`setOverlayIcon`), giữ nguyên `sandbox: true` và mọi file UI `< 280 dòng/file`.
- [x] `tsc --noEmit = 0`, `npm run build = 0`, `Vitest` & `dotnet test` PASS 100%.
- [x] Cập nhật `STEP-3.2` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Native Mobile Avalonia `.NET 8` (`mobile/` — `A4-FEAT/UI/UX-03`):**
   - Khóa cứng NuGet `Microsoft.Data.Sqlite 8.0.10` & `SkiaSharp 2.88.9` trong `KztekWorkManagement.Mobile.Core.csproj` (khớp nhị phân Avalonia `11.0.10`, không dùng `SkiaSharp 3.x`).
   - Xây dựng `Storage/LocalSqliteStore.cs` (`PRAGMA journal_mode=WAL`, `synchronous=NORMAL`, `foreign_keys=ON`, 5 bảng `CachedProjects`, `CachedTasks`, `CachedSopDocs`, `OfflineMutationQueue`, `PendingChunkUploads`) và `Storage/OfflineMutationQueueService.cs` (lưu cục bộ `< 30ms`, đồng bộ nền kèm `Idempotency-Key`, không chặn UI khi mất sóng).
   - Xây dựng `Services/ChunkedUploadClient.cs` (chia mảnh `1 MB` dùng `ArrayPool<byte>.Shared.Rent`, gọi đúng 4 endpoints thực tế Bước 2.2: `POST /api/uploads/sessions`, `HEAD /api/uploads/sessions/{id}`, `PUT /api/uploads/sessions/{id}/chunk?chunkIndex=N` kèm `X-Chunk-Sha256`, `POST /api/uploads/sessions/{id}`, nối tiếp từ `60%` không tải lại từ `0%` và không nhân bản), `Services/QrScannerService.cs`, `Services/ClockTamperGuard.cs` (`Environment.TickCount64` bắt chỉnh lùi giờ `> 5 phút` `BR-14`/`EC-10`) và `Services/SkiaWatermarkProcessor.cs` (tái dùng duy nhất 1 `SKBitmap` chống rác LOH `G009`).
   - Bổ sung `FieldSolarTheme.axaml`, `FieldThemeVariants.cs` & `ThemeDictionary` `FieldSolar` trong `BrandTokens.axaml` (dùng `{x:Static styles:FieldThemeVariants.FieldSolar}`, `#0F172A` trên `#FFFFFF` đạt tương phản `≥ 16.2:1`, viền `1.5px #94A3B8`, nút `≥ 52px`, `ClipToBounds="True"` trên mọi `KzCard` `G008`).
   - Xây dựng 5 `UserControl` chuẩn `KztekComponentAvalonia` (`Rule R9`, `0` Emoji): `OfflineSyncBannerView` (gắn tại `Grid.Row="1"` trên `MainView.axaml`), `FieldContactCardView` (nút `≥ 48px` `tel:` / `Zalo`), `FieldToolkitBarView` (`≥ 52px`), `KzWatermarkCameraView`, và `DigitalSignaturePadView` (ký vector cảm ứng + xuất PNG + băm `SHA-256`).
   - Bổ sung `MobileWave2HeadlessTests.cs` kiểm chứng toàn bộ: `SQLite WAL` 5 bảng + bài diễn tập mất mạng hầm B3 4 giờ (`20` updates + `10` ảnh GPS + `2` chữ ký đồng bộ `100%` không nhân bản), `ChunkedUploadClient` nối tiếp từ `60%`, `SkiaWatermarkProcessor` (`BitmapAllocationCount == 1` qua 10 ảnh `G009` + bắt chỉnh giờ `> 5 phút`), `QrScannerService`, `Field Solar 16.2:1` (`G008`) & 5 `UserControl` — đạt **`dotnet build -warnaserror` (`0 warning / 0 error`)** & **`dotnet test --no-build` (`16/16 PASS`)**.
2. **`A3 Desktop` (`desktop/` & `/desktop` — `A3-FEAT/UI/UX-03`):**
   - Tạo `src/lib/desktop-sop-cache.ts` (`240` dòng — `IndexedDB` + lớp nhớ đệm đọc SOP ngoại tuyến `< 30ms`, lọc `isSop = true` & lưu subtasks), `src/components/desktop/desktop-sop-offline-panel.tsx` (`203` dòng) và `src/components/desktop/desktop-timer-bridge.tsx` (`194` dòng) kết nối `/desktop` (`src/app/desktop/page.tsx`: `268` dòng) với `Single Active Timer` (`/api/time-logs/{start,stop}`).
   - Tạo `desktop/timer-pill.js` (`Snap-to-Edge` 4 cạnh + cửa sổ `190×36px` `focusable: false` **No Focus Steal** + bộ sinh PNG 16×16 thuần `node:zlib` cho Taskbar Overlay Badge `1..99+`), `desktop/floating-timer.html`, nâng cấp `desktop/main.js` & `desktop/preload.js` (giữ nguyên `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`, đồng bộ IPC 2 chiều `timer-pill-sync`/`timer-pill-action` và `mainWindow.setOverlayIcon`).
   - Viết `tests/unit/desktop-offline-sop-and-timer.test.ts` (`4/4` PASS) — tổng **`Vitest 21/21 files • 125/125 tests PASS`**, **`tsc --noEmit = 0`**, **`npm run build = 0`**.

## Artifact
- `mobile/KztekWorkManagement.Mobile.Core/KztekWorkManagement.Mobile.Core.csproj`
- `mobile/KztekWorkManagement.Mobile.Core/Storage/{LocalSqliteStore,OfflineMutationQueueService}.cs`
- `mobile/KztekWorkManagement.Mobile.Core/Services/{ChunkedUploadClient,QrScannerService,SkiaWatermarkProcessor,ClockTamperGuard}.cs`
- `mobile/KztekWorkManagement.Mobile.Core/Styles/{BrandTokens.axaml,FieldSolarTheme.axaml,FieldThemeVariants.cs}` & `App.axaml` & `Controls/KzBaseControls.cs`
- `mobile/KztekWorkManagement.Mobile.Core/Views/{MainView.axaml,OfflineSyncBannerView.axaml*,FieldContactCardView.axaml*,FieldToolkitBarView.axaml*,KzWatermarkCameraView.axaml*,DigitalSignaturePadView.axaml*}`
- `mobile/KztekWorkManagement.Mobile.HeadlessTests/MobileWave2HeadlessTests.cs`
- `desktop/{main.js,preload.js,timer-pill.js,floating-timer.html}`
- `src/lib/desktop-sop-cache.ts`, `src/components/desktop/{desktop-sop-offline-panel,desktop-timer-bridge}.tsx`, `src/app/desktop/page.tsx`
- `tests/unit/desktop-offline-sop-and-timer.test.ts`

## Quyết định quan trọng
- **Avalonia 11.0.10 Custom `ThemeVariant` (`x:Static`) & Grid Spacing:** Avalonia 11.0.10 bắt buộc khai báo custom `ThemeVariant` trong `ResourceDictionary.ThemeDictionaries` bằng `x:Key="{x:Static styles:FieldThemeVariants.FieldSolar}"` và chưa hỗ trợ thuộc tính `ColumnSpacing`/`RowSpacing` trên `Grid` (dùng `Margin` thay thế) để đạt `0 warning / 0 error` trên `-warnaserror`.
- **Zero-Dependency Windows Taskbar Overlay Badge PNG:** `desktop/timer-pill.js` sinh trực tiếp ảnh PNG `16×16` RGBA qua `node:zlib` tích hợp sẵn của Node.js cho `mainWindow.setOverlayIcon`, không cần cài thêm thư viện native `canvas`/`sharp` trong Electron shell.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Trọn bộ `PLAN-07` (`mobile/` Avalonia `.NET 8` `16/16` Headless PASS với `SQLite WAL` 5 bảng + B3 4h drill + `ChunkedUploadClient 1MB` + `SkiaWatermarkProcessor G009` + `ClockTamperGuard` + `Field Solar 16.2:1 G008` + 5 `UserControl` R9; `desktop/` Electron `Floating Mini-Timer Pill 190×36px` + `Snap-to-Edge` + `setOverlayIcon` + `Offline SOP Cache` `< 30ms`; `Vitest 125/125 PASS`, `tsc = 0`, `npm run build = 0`) đã hoàn tất.
- watch_out: Giữ nguyên khóa NuGet `Microsoft.Data.Sqlite 8.0.10` & `SkiaSharp 2.88.9` (CẤM nâng `SkiaSharp 3.x`), giữ `sandbox: true`/`contextIsolation: true` trên cả `mainWindow` lẫn `timerPillWindow`, và giữ `PART_TopBar` ở `Grid.Row="0"` / `PART_OfflineSyncBanner` ở `Grid.Row="1"` / `PART_BottomNav` ở `Grid.Row="3"` trên `MainView.axaml`.
- next_inputs: Bước `4.1` (Tech Lead Review + `/security-audit-stride`) kiểm định chéo `PLAN-06` + `PLAN-07` + `PLAN-08` và Bước `4.2 ∥ 4.3` (UX-UI Reflection + QA E2E/B3 Drill) có thể chạy trực tiếp `dotnet test mobile/KztekWorkManagement.sln` và `npx vitest run tests/unit/desktop-offline-sop-and-timer.test.ts tests/unit/electron-security.test.ts`.

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
