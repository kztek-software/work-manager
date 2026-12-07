---
step: 3.2
plan: ../PLAN-MASTER.md
agent: senior-developer
status: todo
completed_at: null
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
- [ ] `mobile/` biên dịch sạch `dotnet build -warnaserror` (4 projects `.NET 8`), `100% KztekComponentAvalonia` (Rule R9), `G008` (`ClipToBounds="True"`), `G009` (`0` LOH rác `SKBitmap`), `G012` (Header ngoài `ScrollViewer`), `Mobile.HeadlessTests` PASS 100%.
- [ ] `A3 Desktop` hoàn thiện `Offline SOP Cache` (`< 30ms`), `Floating Mini-Timer Pill (190×36px)` (`Snap-to-Edge` + `No Focus Steal` IPC) và `Windows Taskbar Overlay Badge` (`setOverlayIcon`), giữ nguyên `sandbox: true` và mọi file UI `< 280 dòng/file`.
- [ ] `tsc --noEmit = 0`, `npm run build = 0`, `Vitest` & `dotnet test` PASS 100%.
- [ ] Cập nhật `STEP-3.2` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `mobile/KztekWorkManagement.Mobile.Core/Storage/*` (`LocalSqliteStore.cs`, `OfflineMutationQueueService.cs`)
- `mobile/KztekWorkManagement.Mobile.Core/Services/*` (`ChunkedUploadClient.cs`, `QrScannerService.cs`, `SkiaWatermarkProcessor.cs`, `ClockTamperGuard.cs`)
- `mobile/KztekWorkManagement.Mobile.Core/Controls/*` & `Views/*` (`OfflineSyncBannerView.axaml`, `FieldContactCardView.axaml`, `FieldToolkitBarView.axaml`, `KzWatermarkCameraView.axaml`, `DigitalSignaturePadView.axaml`, `FieldSolarTheme.axaml`)
- `mobile/KztekWorkManagement.Mobile.HeadlessTests/*` (bổ sung test Wave 2: SQLite WAL, Chunked Resume, Skia G009, Solar G008, SignaturePad)
- `desktop/main.js`, `desktop/preload.js`, `desktop/floating-timer.html`, `src/lib/desktop-sop-cache.ts`, `src/components/desktop/desktop-timer-bridge.tsx`, `src/components/desktop/desktop-sop-offline-panel.tsx`

## Quyết định quan trọng
*(Sẽ ghi nhận sau khi hoàn thành)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Sẽ cập nhật)*
- watch_out: *(Sẽ cập nhật)*
- next_inputs: *(Sẽ cập nhật)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
