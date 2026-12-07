---
step: 2.3
plan: ../PLAN-MASTER.md
agent: junior-developer
status: todo
completed_at: null
deps: ["2.1"]
---

# STEP 2.3 — Xây `PWA Service Worker`, `Web Push VAPID`, `Persistent Bottom Bar` 5 Nút & Cử Chỉ `Swipe` Di Động (`A2-FEAT-02` + `A2-UI-02` + `A2-UX-02`)

## Input nhận
- `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` và Handoff Payload từ Bước 2.1 (`senior-developer`: `KzUI Primitives`, `Normalized Store + IndexedDB`, vỏ `app-shell` đã tách).
- `code-graph/CODE-GRAPH.md` v2.7 (Rule R2).

## Nhiệm vụ
Hoàn thiện toàn bộ bề mặt `A2 Mobile Responsive Web (Zero-Install Companion PWA)` trong gói `PLAN-03` (có thể chạy song song `∥` Bước 2.2):
1. **`PWA Service Worker` & `Web Push VAPID` (`A2-FEAT-02`):**
   - Xây dựng `public/sw.js` (và đăng ký an toàn trong client shell) theo chiến lược `Stale-While-Revalidate` cho tài nguyên tĩnh kết hợp `IndexedDB` giúp `/my-work` mở lại `< 800ms` kể cả khi mạng yếu.
   - Xây dựng API `POST /api/push/web-subscribe` (và hủy đăng ký `DELETE`) bọc `withApiAuth`, xác thực payload subscription bằng Zod và nối thẳng vào hạ tầng bền vững `TransactionalOutbox` (`src/lib/durable-queue.ts`); cập nhật `tests/unit/api-auth-coverage.test.ts`.
2. **Tái cấu trúc `Persistent Bottom Bar` 5 nút vàng & `MobileFullSheet` (`A2-UI-02`):**
   - Bố trí lại thanh điều hướng đáy di động cao `64px` kèm đệm tai thỏ `.safe-bottom` gồm đúng 5 nút (`≥ 44×44px`, căn giữa dọc Rule R14.1):
     `1. Việc của tôi` • `2. Bảng việc` • `3. Nút nổi (+) Tạo nhanh màu Cam #D94814` • `4. Thông báo kèm badge đỏ` • `5. Menu & Dự án`.
   - Chuyển ngăn kéo chi tiết trên màn hình `< 640px` sang `MobileFullSheet (100vw × 96dvh)` và đồng bộ các hộp chọn di động sang `Bottom Sheet Picker`.
3. **Cử chỉ vuốt thẻ `Swipe Right Complete / Swipe Left Reschedule` (`A2-UX-02`):**
   - Triển khai thao tác vuốt cảm ứng mượt `60 FPS` trên danh sách `Việc của tôi` và danh sách di động: vuốt phải mở nền xanh lá `#10B981` đánh dấu `DONE` kèm `navigator.vibrate(15)` và thanh `Hoàn tác` `5 giây`; vuốt trái mở 2 nút `Hẹn lại hạn` và `Giao người`.
   - Khóa chống xung đột cuộn dọc: chỉ kích hoạt vuốt ngang khi góc lệch `< 25 độ`.

## Definition of Done
- [ ] `public/sw.js` đăng ký thành công, lưu đệm vỏ ứng dụng và hỗ trợ sự kiện `push` + `notificationclick` mở đúng deep-link.
- [ ] `POST /api/push/web-subscribe` bọc `withApiAuth`, nối `TransactionalOutbox`, có Unit Tests `Vitest` & cập nhật `api-auth-coverage.test.ts`.
- [ ] `Persistent Bottom Bar` 5 nút vàng, `MobileFullSheet`, `Bottom Sheet Picker` và cử chỉ `Swipe Right/Left` hoạt động chuẩn xác trên viewport `360×800` & `390×844` không tràn ngang (`0px` overflow), vùng chạm `≥ 44×44px`.
- [ ] Mọi file mới/sửa đều `< 280 dòng/file`; `npx tsc --noEmit` báo `0` lỗi và `npx vitest run` PASS 100%.
- [ ] Cập nhật `STEP-2.3` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `public/sw.js`, `src/lib/pwa-register.ts` (dự kiến)
- `src/app/api/push/web-subscribe/route.ts` (dự kiến)
- `src/components/mobile/mobile-bottom-nav.tsx`, `mobile-full-sheet.tsx`, `mobile-bottom-sheet-picker.tsx`, `swipeable-task-card.tsx` (dự kiến)
- Unit Tests `Vitest` cho Web Push & Swipe gesture logic (dự kiến)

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
