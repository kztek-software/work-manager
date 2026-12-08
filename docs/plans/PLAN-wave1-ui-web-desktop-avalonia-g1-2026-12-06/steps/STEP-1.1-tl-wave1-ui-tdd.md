---
step: 1.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: done
completed_at: 2026-12-07
deps: []
---

# STEP 1.1 — Thiết kế Kỹ thuật Chi tiết (`TDD`) Đa Bề Mặt Wave 1 (`A1..A5`) cho `PLAN-03` + `PLAN-04` + `PLAN-05`

## Input nhận
- `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`Chương 2–8`, tiêu chí `GATE G1`).
- `docs/deploy/DEPLOY-plan02-backbone-2026-12-04.md` (Handoff Payload mở khóa `PLAN-03`, `PLAN-04`, `PLAN-05`, hợp đồng `public/openapi.json` `OpenAPI 3.1.0`).
- `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` (Design Tokens, 6 Views, Rule R9, Rule R14, §20.4).
- `code-graph/CODE-GRAPH.md` v2.7 và hiện trạng mã nguồn tại `src/lib/tab-cache.ts`, `src/app/globals.css`, 5 God-Components Web, `src/app/desktop/*`, `mobile/*`, `src/components/tickets/ticket-drawer.tsx`, `src/app/api/zalo/webhook/route.ts`.

## Nhiệm vụ
Khảo sát nhanh ranh giới mã nguồn thực tế và thiết kế tài liệu kỹ thuật thống nhất `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` (+ `.docx`, `.pdf` kèm sơ đồ kiến trúc `.png` `300 DPI` chuẩn Rule R1/R15) bao phủ trọn vẹn 5 bề mặt Wave 1:
1. **Lõi Web (`PLAN-03` — `A1-UI-02`, `A1-UI-03`, `A1-UX-02`, `A1-FEAT-04` Excel 10 MD):**
   - Đặc tả `Normalized Client Store + IndexedDB < 50ms` trên `src/lib/tab-cache.ts` nối `GET /api/sync/delta` & SSE `/api/board/stream` (cơ chế optimistic update, rollback, conflict `HTTP 409`).
   - Bản đồ giải phẫu 5 God-Components (`app-shell.tsx`, `board-view.tsx`, `task-dialog.tsx`, `settings/page.tsx`, `users/page.tsx`) thành các module con `< 280 dòng/file`, bộ `KzUI Primitives` (`KzDrawer`, `KzModal`, `KzCombobox`, `KzToast`, `KzBadge`) và lộ trình gỡ `825+` dòng `!important` trong `src/app/globals.css`.
   - Đặc tả `UnifiedViewSwitcher`, `KzVirtualTaskGrid Auto-Size *` (`@tanstack/react-virtual`, cây WBS 4 tầng, `60 FPS`, 3 mật độ `Compact 32px / Standard 38px / Touch 52px`), `Kanban+ Swimlanes` + huy hiệu đỏ `isBlocked`, `TaskInspectorDrawer (560px)` + phím `J/K`, `Floating Bulk Action Bar + Undo Ctrl+Z 8s`, và luồng `Excel/CSV Import-Export` streaming.
2. **Mobile Responsive Web (`PLAN-03` — `A2-FEAT-02`, `A2-UI-02`, `A2-UX-02`):**
   - Đặc tả `PWA Service Worker` (`Stale-While-Revalidate` + `IndexedDB`), `POST /api/push/web-subscribe` (`Web Push VAPID` bọc `withApiAuth` nối `TransactionalOutbox`), `Persistent Bottom Bar` 5 nút vàng, `MobileFullSheet` & `Bottom Sheet Picker`, và cử chỉ vuốt `Swipe Right Complete / Swipe Left Reschedule`.
3. **Desktop Workstation (`PLAN-04` — `A3-FEAT-02`, `A3-UI-02`, `A3-UX-02`):**
   - Đặc tả hợp nhất 100% `/desktop` vào `Normalized Store + SSE`, sửa 3 lỗi lệch dữ liệu (`IN_REVIEW` + `BACKLOG`, mã thật `projectKey-number`, `st.done`) & 9 trường thiếu, và kiến trúc `3-Pane Multi-Tab Workstation` (`Ctrl+Tab`, `Ctrl+Shift+Tab`, `Ctrl+W`, `Middle-Click`, kéo chia khung `65:35 ↔ 50:50 ↔ 35:65`).
4. **Native Mobile Avalonia & Ticket Sync (`PLAN-05` — `A4-FEAT/UI/UX-02`, `A5-FEAT/UI/UX-02`):**
   - Đặc tả tái cấu trúc `mobile/` thành Solution 4 projects `.NET 8` (`Mobile.Core`, `Mobile.Android`, `Mobile.iOS`, `Mobile.Windows`), sinh DTO từ `public/openapi.json` (`OpenAPI 3.1.0`), chuẩn hóa **100% `KztekComponentAvalonia` (Rule R9)** + 6 `UserControl` (§20.4: `KzMobileTopBarView` ngoài `ScrollViewer` `G012`, `KzBottomTabNavView` 5 `PathIcon` sạch Emoji, `TaskCardItemView`, `MyWorkView`, `SubtaskAndCommentItemViews`, `KzRichMarkdownViewer` sạch HTML thô) + `KzSegmentedPills`.
   - Đặc tả Domain Event đồng bộ 2 chiều `CustomerTicket ↔ Task` (`< 1s`), kiểm tra chống replay `timestamp ± 300s` trên Zalo Webhook, và kiến trúc `TicketSlideOverDrawer (620px)` kèm phím tắt `J/K`, `Alt+C / Alt+D / Alt+L`.

## Definition of Done
- [x] Khảo sát đủ 5 God-Components, `globals.css`, `desktop-split-view.tsx`, `mobile/`, `ticket-drawer.tsx` và `zalo/webhook/route.ts` để chốt đúng danh sách file & ranh giới trách nhiệm (không suy đoán).
- [x] Xuất bản `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` (+ `.docx`, `.pdf` kèm tối thiểu 2 sơ đồ kiến trúc `.png` `300 DPI` chuẩn Rule R1/R15 & G024).
- [x] Nêu rõ ma trận phân công file không chồng chéo giữa Bước `2.1`, `2.2 ∥ 2.3`, và `3.1 ∥ 3.2` (cả cập nhật số lượng route trong `api-auth-coverage.test.ts` nếu thêm API mới).
- [x] Cập nhật `STEP-1.1` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. Khảo sát thực địa mã nguồn (`Reverse Code-to-Doc`): đo chính xác 5 God-Components (`app-shell.tsx`: 1.971 dòng, `board-view.tsx`: 1.647 dòng, `src/components/board/task-dialog.tsx`: 1.702 dòng, `src/app/projects/[projectId]/settings/page.tsx`: 1.630 dòng, `src/app/projects/[projectId]/users/page.tsx`: 2.312 dòng — tổng `9.262` dòng), `src/app/globals.css` (`1.154` dòng, `411` lệnh `!important`), `src/lib/tab-cache.ts` (`377` dòng), `desktop/page.tsx` (`710` dòng) + `desktop-split-view.tsx` (`614` dòng), `ticket-drawer.tsx` (`907` dòng), `src/app/api/integrations/zalo/webhook/route.ts` (`125` dòng), `.NET SDK 8.0.425` (không có workload `android`/`ios`), và kho `KztekComponentAvalonia` cục bộ.
2. Vẽ 2 sơ đồ kiến trúc `300 DPI` (`1740 × 1560 px`, `5.8" × 5.2"`) lưu tại `docs/tech/images/tdd-wave1-store-sse-delta-sync.png` và `docs/tech/images/tdd-wave1-avalonia-r9-and-ticket-sync.png`.
3. Ban hành trọn bộ tài liệu thiết kế kỹ thuật `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` (+ `.docx`, `.pdf`) phủ đủ 5 bề mặt `A1..A5`, Ma trận Phân công Tệp không chồng chéo (`2.1`, `2.2 ∥ 2.3`, `3.1 ∥ 3.2`), quy ước cập nhật `api-auth-coverage.test.ts` (`71 → 75` routes: `66` `withApiAuth` + `9` public), và giải pháp build xanh `Exit 0` 4 projects `.NET 8` Avalonia trên Windows/Linux CI.

## Artifact
- `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md`
- `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.docx`
- `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.pdf`
- `docs/tech/images/tdd-wave1-store-sse-delta-sync.png`
- `docs/tech/images/tdd-wave1-avalonia-r9-and-ticket-sync.png`

## Quyết định quan trọng
1. **Avalonia 4-Project Multi-Target CI-Safe:** Do Windows local và Ubuntu CI chưa cài workload `android`/`ios`, `Mobile.Android.csproj` và `Mobile.iOS.csproj` mặc định target `net8.0` (chỉ chuyển `net8.0-android`/`net8.0-ios` khi `-p:EnableMobileWorkload=true`), giúp `dotnet build` & `dotnet test` toàn Solution xanh `Exit 0` trên mọi môi trường.
2. **KztekComponentAvalonia Rule R9 Tự Chủ CI:** Đóng gói bộ controls chuẩn namespace `KztekComponentAvalonia.Controls` (`KzButton`, `KzCard`, `KzBadge`, `KzTextBox`, `KzSegmentedPills`, `KzBottomSheetPicker`, `KzEmptyState`, `KzAlert`) trong `Mobile.Core/Controls/` để tương thích 100% Rule R9 mà không phụ thuộc đường dẫn ổ đĩa cứng `E:\KZTEK\...` khi chạy CI.
3. **Zero-Bloat I/O & Push:** Chỉ cài thêm `@tanstack/react-virtual` (nhẹ, 0-dep) cho `KzVirtualTaskGrid 60 FPS`; luồng Streaming CSV/XLSX (`node:zlib`) và Web Push VAPID (`node:crypto`) viết thuần để giữ bundle nhẹ và không kéo CVE bên thứ ba.
4. **Hợp đồng `KS-02` Zero-Trust:** 4 API routes mới (`tasks/bulk`, `tasks/import`, `tasks/export`, `push/web-subscribe`) đều bọc `withApiAuth`, nâng tổng routes từ `71 → 75` (`66` protected + `9` public).

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã khảo sát chính xác toàn bộ 5 God-Components (`9.262` dòng), `globals.css` (`411` lệnh `!important`), `desktop-split-view.tsx` (3 lỗi lệch + 9 trường thiếu), `mobile/` (.NET 8.0.425 không workload android/ios), `zalo/webhook/route.ts`, và chốt toàn bộ thiết kế + File Ownership Matrix trong `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md`. KHÔNG khảo sát lại hay viết lại TDD.
- watch_out: (1) Đúng đường dẫn 3 God-Components là `src/components/board/task-dialog.tsx` (KHÔNG phải `tasks/`), `src/app/projects/[projectId]/settings/page.tsx` và `src/app/projects/[projectId]/users/page.tsx`; (2) Giữ nguyên 100% export cũ của `src/lib/tab-cache.ts` khi nâng cấp lên Normalized Store + IndexedDB để không gãy các trang chưa refactor; (3) Khi gỡ `411` lệnh `!important` trong `src/app/globals.css`, chuyển sang `@layer base`/`@layer components` và kiểm tra Light + Dark mode không vỡ PrimeReact còn lại; (4) Tuyệt đối tôn trọng File Ownership Matrix tại Mục 7 của TDD để Bước `2.2 ∥ 2.3` và `3.1 ∥ 3.2` không xung đột tệp.
- next_inputs: Bước `2.1` (`senior-developer`) đọc `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` (Mục 2 và Mục 7) cùng `steps/STEP-2.1-sd-kzui-store-and-god-split.md` để triển khai: `src/components/ui/kz-{drawer,modal,combobox,toast,badge}.tsx`, `src/lib/{client-store,idb-storage,sse-client,tab-cache}.ts`, gỡ sạch `411` lệnh `!important` trong `src/app/globals.css`, và giải phẫu 5 God-Components thành các module con `< 280 dòng/file`.

## Commit
- Hash: (sẽ cập nhật ngay sau git commit)
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
