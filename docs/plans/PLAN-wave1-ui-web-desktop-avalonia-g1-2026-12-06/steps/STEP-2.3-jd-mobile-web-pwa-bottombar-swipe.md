---
step: 2.3
plan: ../PLAN-MASTER.md
agent: junior-developer
status: done
completed_at: 2026-12-07
deps: ["2.1"]
---

# STEP 2.3 — Xây `PWA Service Worker`, `Web Push VAPID`, `Persistent Bottom Bar` 5 Nút & Cử Chỉ `Swipe` Di Động (`A2-FEAT-02` + `A2-UI-02` + `A2-UX-02`)

## Input nhận
- `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` (Mục 4 & 7) và Handoff Payload từ Bước 2.1 & 2.2 (`KzDrawer variant="sheet"`, `KzToast`, `Normalized Store`, `74` API routes).
- `code-graph/CODE-GRAPH.md` v2.7 (Rule R2).

## Nhiệm vụ
Hoàn thiện toàn bộ bề mặt `A2 Mobile Responsive Web (Zero-Install Companion PWA)` trong gói `PLAN-03`:
1. `PWA Service Worker` (`public/sw.js`), `src/lib/pwa-register.ts` và `POST/DELETE /api/push/web-subscribe` bọc `withApiAuth`, chống SSRF, mã hóa `auth` AES-256-GCM và nối `TransactionalOutbox`.
2. Tái cấu trúc `Persistent Bottom Bar` 5 nút vàng cao `64px` kèm `.safe-bottom` (`≥ 44×44px`), `MobileFullSheet (100vw × 96dvh)` và `MobileBottomSheetPicker`.
3. Cử chỉ vuốt thẻ `SwipeableTaskCard` (`Swipe Right Complete #10B981 + vibrate(15) + Undo 5s`, `Swipe Left` mở `Hẹn lại hạn` & `Giao người`, khóa góc `< 25°`) tích hợp vào `/my-work`.

## Definition of Done
- [x] `public/sw.js` đăng ký thành công (`Stale-While-Revalidate` static assets, network-first page, tuyệt đối không cache API nhạy cảm, xử lý `push` & `notificationclick` deep-link).
- [x] `POST/DELETE /api/push/web-subscribe` bọc `withApiAuth`, kiểm định Zod + chống SSRF non-HTTPS/IP nội bộ, mã hóa `auth` AES-256-GCM, nối `TransactionalOutbox`, cập nhật `OpenAPI 3.1.0` (`0` drift) & `api-auth-coverage.test.ts` lên `75` routes (`66` protected + `9` public).
- [x] `Persistent Bottom Bar` 5 nút vàng, `MobileFullSheet`, `MobileBottomSheetPicker` và `SwipeableTaskCard` tích hợp mượt vào `/my-work` (giải phẫu `/my-work` thành các module `< 280` dòng/file).
- [x] 100% file mới/sửa đều `< 280` dòng/file; `npx tsc --noEmit` Exit `0`, `npx vitest run` `82/82` PASS, `npm run build` Exit `0`.
- [x] Cập nhật `STEP-2.3` + `PLAN-MASTER.md` + xuất `.docx` + `git commit` đích danh (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **PWA Service Worker & Web Push VAPID (`A2-FEAT-02`):**
   - Xây dựng `public/sw.js` (182 dòng) áp dụng `Stale-While-Revalidate` cho `/_next/static/*`, `/icons/*`, `/manifest.json`; `Network-First` kèm offline fallback cho điều hướng; chặn tuyệt đối không cache `/api/auth/*`, `/api/admin/*`, `/api/system/*`, `/api/push/*`, `/api/upload/*`, `/api/board/stream`; xử lý sự kiện `push` và `notificationclick` mở đúng deep-link `/board?task=...` hoặc `/my-work`.
   - Xây dựng `src/lib/pwa-register.ts` (117 dòng) và `src/components/mobile/pwa-register-client.tsx` (12 dòng) gắn vào `AppShell`.
   - Xây dựng hợp đồng Zod `src/contracts/web-push.ts` (122 dòng) kiểm định chống SSRF nghiêm ngặt (`https:` bắt buộc, chặn localhost/RFC1918/metadata `169.254.169.254`/raw IP, allowlist FCM/Mozilla/Apple/WNS), đăng ký vào `src/contracts/openapi-generator.ts` và sinh lại `public/openapi.json` (`29` schemas, `12` paths, `0` drift).
   - Xây dựng `src/lib/web-push-store.ts` (161 dòng — mã hóa `auth` bằng `encryptSecret` AES-256-GCM, cô lập chủ sở hữu `userId`, lưu bền vững không đổi Prisma schema và đẩy sự kiện vào `TransactionalOutbox` qua `getDurableJobQueue()`) và `src/app/api/push/web-subscribe/route.ts` (108 dòng — `POST`/`DELETE` bọc `withApiAuth`).
   - Nâng `tests/unit/api-auth-coverage.test.ts` lên `75` routes (`66` protected + `9` public).
2. **Persistent Bottom Bar 5 Nút Vàng & Mobile Sheets (`A2-UI-02`):**
   - Xây dựng `src/components/mobile/mobile-bottom-nav.tsx` (168 dòng) cao `64px` + `.safe-bottom`, vùng chạm `≥ 44×44px`, căn giữa dọc Rule R14.1 gồm đúng 5 nút: `1. Việc của tôi` • `2. Bảng việc` • `3. Nút nổi (+) Tạo nhanh màu Cam #D94814` • `4. Thông báo kèm badge đỏ` • `5. Menu & Dự án`.
   - Xây dựng `src/components/mobile/mobile-full-sheet.tsx` (53 dòng — `100vw × 96dvh` trên `< 640px` trên `KzDrawer variant="sheet"`), `src/components/mobile/mobile-bottom-sheet-picker.tsx` (149 dòng — tùy chọn cao `≥ 48px` thuận ngón cái), `src/components/mobile/mobile-quick-create-sheet.tsx` (187 dòng) và `src/components/mobile/mobile-notifications-sheet.tsx` (152 dòng, có nút bật Web Push).
   - Nối `KzToastProvider` toàn cục tại `src/app/layout.tsx` (76 dòng) và gắn `PwaRegisterClient` + `MobileBottomNav` tại `src/components/app-shell.tsx` (277 dòng).
3. **Cử Chỉ Vuốt Thẻ Di Động (`A2-UX-02`) & Tích Hợp `/my-work`:**
   - Xây dựng `src/lib/mobile-swipe.ts` (77 dòng — toán học khóa góc `< 25°` chống xung đột cuộn dọc, giới hạn kéo và ngưỡng kích hoạt `±72px`) và `src/components/mobile/swipeable-task-card.tsx` (208 dòng — vuốt phải nền `#10B981` + `navigator.vibrate?.(15)`, vuốt trái mở `Hẹn lại hạn` & `Giao người` `≥ 44×44px`).
   - Giải phẫu `src/app/my-work/my-work-view.tsx` (từ `1.118` dòng → `238` dòng) thành 5 module SRP `< 280` dòng (`my-work-types.ts`, `use-my-work-actions.ts`, `my-work-kpi-and-filters.tsx`, `my-work-task-row.tsx`, `my-work-task-list.tsx`), tích hợp `SwipeableTaskCard` + `KzToast` Hoàn tác `5s` + `MobileBottomSheetPicker` cho Hẹn lại hạn & Giao người.
4. **Kiểm Định Tự Động (`Vitest`, `tsc`, `next build`):**
   - Viết `tests/unit/web-push-and-swipe.test.ts` (261 dòng, `6` test cases: Zod/SSRF/AES-256-GCM/Outbox/API auth + góc `< 25°`/ngưỡng vuốt).
   - Kết quả: `npx tsc --noEmit` Exit `0`, `npx vitest run` `15/15` files (`82/82` tests PASS), `npm run build` Exit `0`.

## Artifact
- `public/sw.js`, `src/lib/pwa-register.ts`, `src/components/mobile/pwa-register-client.tsx`
- `src/contracts/web-push.ts`, `src/contracts/index.ts`, `src/contracts/openapi-generator.ts`, `public/openapi.json`
- `src/lib/web-push-store.ts`, `src/app/api/push/web-subscribe/route.ts`
- `src/components/mobile/mobile-bottom-nav.tsx`, `mobile-full-sheet.tsx`, `mobile-bottom-sheet-picker.tsx`, `mobile-quick-create-sheet.tsx`, `mobile-notifications-sheet.tsx`, `swipeable-task-card.tsx`, `src/lib/mobile-swipe.ts`
- `src/components/shell/mobile-bottom-nav.tsx`, `src/components/app-shell.tsx`, `src/app/layout.tsx`
- `src/app/my-work/my-work-view.tsx`, `my-work-types.ts`, `use-my-work-actions.ts`, `my-work-kpi-and-filters.tsx`, `my-work-task-row.tsx`, `my-work-task-list.tsx`
- `tests/unit/web-push-and-swipe.test.ts`, `tests/unit/api-auth-coverage.test.ts`

## Quyết định quan trọng
- Không sửa `prisma/schema.prisma` và không chạy `npx prisma generate`; lưu Web Push subscription qua `src/lib/web-push-store.ts` (mã hóa `auth` AES-256-GCM + sao lưu JSON bền vững) và đẩy sự kiện vào `TransactionalOutbox` sẵn có (`getDurableJobQueue()`).
- Gắn `KzToastProvider` toàn cục tại `src/app/layout.tsx` để mọi bề mặt (`MyWork`, `Board`, `Desktop`, `Mobile`) dùng chung `useKzToast()` cho Undo `5s`/`8s`.
- Tách `my-work-view.tsx` (`1.118` dòng) thành 6 module SRP đều `< 280` dòng/file khi tích hợp `SwipeableTaskCard` và `MobileBottomSheetPicker`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất trọn vẹn gói `PLAN-03` (`2.1 + 2.2 + 2.3`): `KzUI Primitives`, `Normalized Store + IDB`, `0` `!important`, giải phẫu 5 God-Components + `/my-work`, Web 60 FPS Views, `Excel/CSV I/O`, `PWA Service Worker`, `Web Push VAPID`, `Persistent Bottom Bar` 5 nút, `MobileFullSheet` và `Swipe Right/Left`. `KzToastProvider` đã được gắn toàn cục trong `src/app/layout.tsx`.
- watch_out:
  1. `tests/unit/api-auth-coverage.test.ts` hiện khóa **`75` routes (`66` protected + `9` public)** và `public/openapi.json` đang ở trạng thái `29` schemas / `12` paths (`0` drift). Nếu Phase 3 thêm route API mới hoặc sửa contract, PHẢI cập nhật đồng bộ `api-auth-coverage.test.ts` và chạy `npm run openapi:generate`.
  2. Bước `3.1` (`PLAN-04` Desktop 3-Pane) chỉ sửa `src/app/desktop/*`, `src/components/desktop/*`; Bước `3.2` (`PLAN-05` Avalonia R9 + Ticket Sync) chỉ sửa `mobile/**`, `scripts/generate-csharp-dtos.ts`, `src/lib/ticket-task-sync.ts`, `src/app/api/integrations/zalo/webhook/route.ts`, `src/app/api/{tasks,tickets}/**`, `src/components/tickets/*`, `code-graph/CODE-GRAPH.md` — không chạm lại `src/components/mobile/*` hay `src/app/my-work/*`.
  3. Giữ nguyên quy chuẩn `< 280` dòng/file cho mọi file mới/sửa và `0` lỗi `tsc` / `vitest` (`82+` tests) / `next build`.
- next_inputs: Bước `3.1` đọc `steps/STEP-3.1-sd-desktop-3pane-ide-sync.md` và TDD Mục 5; Bước `3.2` đọc `steps/STEP-3.2-sd-avalonia-r9-and-ticket-sync.md` và TDD Mục 6.

## Commit
- Hash: pending
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
