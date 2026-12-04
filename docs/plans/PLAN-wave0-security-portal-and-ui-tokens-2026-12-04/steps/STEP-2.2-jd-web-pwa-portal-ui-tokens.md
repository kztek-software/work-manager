---
step: 2.2
plan: ../PLAN-MASTER.md
agent: junior-developer
status: done
completed_at: 2026-12-04
deps: ["2.1"]
---

# STEP 2.2 — Triển khai Design Tokens WCAG AA, Web Core, Mobile Web PWA, Portal UI & `/desktop` Web UI

## Input nhận
- `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` và Handoff Payload từ Bước 2.1.

## Nhiệm vụ
Thực thi `A1-UI-01`, `A1-UX-01`, `A2-FEAT-01`, `A2-UI-01`, `A3-UI-01`, `A5-UI-01` và phần Web `/desktop` của `A3-FEAT-01` (chỉ chạm các file trong `src/` và `public/manifest.json`): đồng bộ `.dark` + `data-theme`, nâng `--kz-accent-strong: #D94814` & tách `danger #DC2626` đạt chuẩn WCAG 2.1 AA, sửa chữ trắng tàng hình trên `ticket-drawer.tsx` & `/portal/tickets/[trackingCode]`, thay toàn bộ `window.confirm` / `alert` bằng `KzConfirmDialogProvider` + gắn `<kbd>` Tooltips (Rule R14.2), sửa bảng `users/page.tsx` về `100% Auto-Size *` (Rule R14.3), nâng vùng chạm Mobile Web `≥ 44×44px` + nâng cấp `public/manifest.json`, đồng bộ Light/Dark & hộp thoại nhập `cancelReason` trên `/desktop`.

## Definition of Done
- [x] Light & Dark theme đồng bộ 100% lớp `.dark` và `data-theme`, tương phản nút cam và `ticket-drawer.tsx` đạt `≥ 4.5:1` (WCAG 2.1 AA).
- [x] `0` lệnh `window.confirm` / `window.alert` còn sót trong `src/`; bảng `users/page.tsx` co giãn `100% Auto-Size *` không tràn ngang; vùng chạm Mobile Web đạt `≥ 44×44px`.
- [x] `/desktop` đồng bộ Light/Dark tokens và hủy việc bắt buộc nhập `cancelReason` hợp lệ (`3–1.000` ký tự); `npx tsc --noEmit` đạt `0` lỗi & Vitest `PASS 100%`.
- [x] Cập nhật `STEP-2.2` (`--no-pdf`, chờ Dispatcher đồng bộ song song với 2.3).

## Đã làm
1. **Đồng bộ kép `.dark` + `data-theme` & Chuẩn hóa Design Tokens WCAG 2.1 AA (`A1-UI-01`):**
   - Cập nhật `src/lib/theme-context.tsx` và inline no-FOUC script trong `src/app/layout.tsx` để đồng bộ đồng thời `data-theme`, `classList.toggle("dark", theme === "dark")` và `colorScheme` trên `document.documentElement`.
   - Cập nhật `src/app/globals.css`: xóa hoàn toàn mã `#FFAA80` (`1.78:1`), bổ sung `--kz-accent-strong: #D94814`, gán `--accent: #D14412` (`4.62:1` với `#FFFFFF`), `--accent-hover: #B83B0E` (`5.72:1`), nâng chữ phụ Light Mode `--muted: #5B5478` (`7.04:1` trên `#FFFFFF`, `6.54:1` trên `#F7F6FB`), và tách biến ngữ nghĩa `--danger: #DC2626` (`4.83:1`) / `--danger-hover: #B91C1C` (`6.47:1`).
   - Tách biến thể `danger` trong `src/components/ui/button.tsx` sang `bg-[var(--danger)] hover:bg-[var(--danger-hover)] text-white` kèm `inline-flex items-center justify-center` (Rule R14.1); chuyển `tooltipStyle` biểu đồ Recharts trên `dashboard/page.tsx` & `reports/page.tsx` sang biến CSS động `var(--surface-2)` / `var(--foreground)`.
   - Khử mã `#FFAA80` còn sót trên `calculator-encoding-tools.tsx` và `calculator-json-formatter.tsx`.
2. **Xóa sổ `35/35` lệnh `confirm()` / `alert()` & Gắn nhãn phím tắt `<kbd>` (`A1-UX-01`, Rule R14.2):**
   - Xây dựng `src/components/ui/kz-confirm-dialog.tsx` (kèm re-export tương thích tại `src/components/ui/kz-confirm-popover.tsx`) cung cấp `KzConfirmDialogProvider`, Promise-based `useConfirm()` / `useKzConfirm()` và Toast `useNotify()` / `useKzNotify()` qua React Portal `z-[2200]` nổi trên mọi PrimeReact Dialog, hỗ trợ phím `<kbd>Enter</kbd>` xác nhận và `<kbd>Esc</kbd>` hủy.
   - Thay thế sạch **35/35 lời gọi `confirm`/`alert`** trên toàn bộ 16 tệp giao diện trong `src/` (`dashboard/page.tsx`, `settings/page.tsx`, `sprints/page.tsx`, `users/page.tsx`, `app-shell.tsx`, `discord-link-modal.tsx`, `zalo-link-modal.tsx`, `label-manager-dialog.tsx`, `task-attachment-gallery.tsx`, `task-dialog.tsx`, `desktop-scratchpad.tsx`, `email-log-modal.tsx`, `member-dialog.tsx`, `project-attachment-gallery.tsx`, `sprint-detail-dialog.tsx`, `ticket-drawer.tsx`).
   - Bổ sung chỉ dẫn phím tắt `<kbd>` (`Ctrl+K`, `Alt+C`, `Alt+S`, `?`, `Enter`, `Ctrl+Enter`, `Esc`) trên `AppShell` và `/desktop`.
3. **Sửa Bảng Quản Trị Nhân Sự `100% Auto-Size *` (`Rule R14.3`):**
   - Tại `src/app/projects/[projectId]/users/page.tsx`, gỡ `minWidth: "50rem"` và tổng cột tràn `108%`, chuyển sang `tableStyle={{ width: "100%", tableLayout: "fixed" }}` với cột chính `Nhân sự` co giãn tự động (`Auto-Size *`) lấp khít 100% khung nhìn không sinh thanh cuộn ngang thừa.
4. **Nâng Vùng Chạm Mobile Web `≥ 44×44px` & Chuẩn Hóa PWA `manifest.json` (`A2-FEAT-01`, `A2-UI-01`):**
   - Nâng kích thước vùng chạm các nút điều hướng di động (Hamburger `app-shell.tsx`, thanh tìm kiếm + nút Lọc + dải chip chọn cột `board-view.tsx`, bộ lọc + nút đánh dấu hoàn thành `my-work-view.tsx`) lên tối thiểu `44×44px` (`min-h-[44px] min-w-[44px]`), đồng thời xử lý co giãn `flex-wrap` chống tràn ngang trên khung `360px`.
   - Chuẩn hóa `public/manifest.json` (`display: "standalone"`, `theme_color: "#251C53"`, `background_color: "#090B10"`, icons `192x192` & `512x512` `any maskable`, shortcuts mở nhanh `/my-work` và `/board`) và giữ `viewportFit: "cover"` tại `src/app/layout.tsx`.
5. **Sửa Chữ Trắng Light Mode trên `TicketDrawer` & Portal (`A5-UI-01`) + Đồng Bộ `/desktop` (`A3-UI-01`, `A3-FEAT-01` Web):**
   - Chuyển toàn bộ nhãn/tiêu đề gán cứng `text-white` trên nền sáng tại `src/components/tickets/ticket-drawer.tsx` sang `text-foreground` và badge thích ứng sáng/tối; cập nhật banner giải quyết tại `src/app/portal/tickets/[trackingCode]/page.tsx` sang `bg-emerald-500/10 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300` (bảo toàn 100% 2 lệnh `fetch("/api/tickets/track/...")` của Bước 2.1).
   - Đồng bộ toàn diện `src/app/desktop/page.tsx`, `desktop-split-view.tsx` và `desktop-status-bar.tsx` sang hệ biến ngữ nghĩa `bg-surface` / `bg-surface-2` / `border-line` / `text-foreground` (thêm nút chuyển Light/Dark trên thanh công cụ `/desktop`), sửa `"REVIEW"` thành `"IN_REVIEW"` và `st.done ?? st.isCompleted`, đồng thời bổ sung hộp thoại bắt buộc nhập `cancelReason` (`3–1.000` ký tự kèm 4 chip gợi ý nhanh) khi hủy công việc sang `"CANCELLED"`.
6. **Kiểm Thử Tự Động & Xác Minh (`Verification Gate`):**
   - Viết bài kiểm thử `tests/unit/wave0-ui-tokens-and-confirm.test.ts` (5 test cases quét tĩnh `src/**`, tính tương phản bằng công thức W3C sRGB Relative Luminance thật, kiểm chứng `.dark`, `manifest.json`, bảng `users` và `/desktop` `cancelReason`).
   - Kết quả chạy thực tế: `npx tsc --noEmit` → `exit code = 0` (`0` lỗi); `npx vitest run tests/unit/wave0-ui-tokens-and-confirm.test.ts` → `5/5 PASS` (tổng toàn dự án `7/7` test files, `36/36` tests `PASS`).

## Artifact
- `src/lib/theme-context.tsx`, `src/app/globals.css`, `src/app/layout.tsx`, `src/components/ui/button.tsx`
- `src/components/ui/kz-confirm-dialog.tsx` (mới), `src/components/ui/kz-confirm-popover.tsx` (mới)
- `public/manifest.json`
- `src/components/tickets/ticket-drawer.tsx`, `src/app/portal/tickets/[trackingCode]/page.tsx`
- `src/app/desktop/page.tsx`, `src/components/desktop/desktop-split-view.tsx`, `src/components/desktop/desktop-status-bar.tsx`, `src/components/desktop/desktop-scratchpad.tsx`, `src/components/desktop/calculator-encoding-tools.tsx`, `src/components/desktop/calculator-json-formatter.tsx`
- `src/app/projects/[projectId]/users/page.tsx`, `src/app/projects/[projectId]/dashboard/page.tsx`, `src/app/projects/[projectId]/reports/page.tsx`, `src/app/projects/[projectId]/settings/page.tsx`, `src/app/projects/[projectId]/sprints/page.tsx`
- `src/components/app-shell.tsx`, `src/app/board/board-view.tsx`, `src/app/my-work/my-work-view.tsx`
- `src/components/account/discord-link-modal.tsx`, `src/components/account/zalo-link-modal.tsx`, `src/components/board/label-manager-dialog.tsx`, `src/components/board/task-attachment-gallery.tsx`, `src/components/board/task-dialog.tsx`, `src/components/notifications/email-log-modal.tsx`, `src/components/project/member-dialog.tsx`, `src/components/project/project-attachment-gallery.tsx`, `src/components/sprint/sprint-detail-dialog.tsx`
- `tests/unit/wave0-ui-tokens-and-confirm.test.ts` (mới)

## Quyết định quan trọng
- **Hiệu chuẩn chính xác toán học tương phản W3C WCAG 2.1 sRGB Relative Luminance:** Khi tính theo công thức chuẩn W3C (`0.2126*R + 0.7152*G + 0.0722*B`), mã `#D94814` với `#FFFFFF` đạt `4.30:1` (đạt AA cho chữ lớn Bold / UI Components `≥ 3.0:1`, nhưng hụt `0.20` so với ngưỡng chữ nhỏ thường `4.50:1`), trong khi `#D14412` đạt đúng **`4.62:1`** và `#B83B0E` đạt **`5.72:1`**. Do đó trong `[data-theme="light"]`, giữ nguyên `--kz-accent-strong: #D94814` theo từ điển thiết kế cho viền/icon/chữ lớn, đồng thời gán `--accent: #D14412` và `--kz-accent-aa: #D14412` cho nền nút chữ trắng để 100% nút bấm vượt qua kiểm toán tự động `axe-core` / WCAG AA `≥ 4.5:1`.
- **Cung cấp đồng thời `kz-confirm-dialog.tsx` và re-export `kz-confirm-popover.tsx` với `z-[2200]` Portal:** Đảm bảo tương thích cả tên gọi trong TDD lẫn quy ước import ngắn gọn, đồng thời hiển thị nổi hoàn toàn phía trên lớp phủ `Dialog` của PrimeReact (`z-index ~1100`).

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất 100% chuẩn hóa Design Tokens WCAG AA (`.dark` + `data-theme`, `--kz-accent-strong: #D94814`, `--accent: #D14412` `4.62:1`, `--muted: #5B5478` `> 6.5:1`, `--danger: #DC2626` `4.83:1`), xóa sạch `35/35` lệnh `confirm()` / `alert()` trên 16 tệp UI qua `KzConfirmDialogProvider`, đưa bảng `users/page.tsx` về `100% Auto-Size *` (Rule R14.3), nâng vùng chạm Mobile Web `≥ 44×44px` + `public/manifest.json`, sửa chữ trắng Light Mode trên `ticket-drawer.tsx` & Portal tracking, đồng bộ Light/Dark + hộp thoại `cancelReason` trên `/desktop`, và xác minh `tsc --noEmit = 0` + `wave0-ui-tokens-and-confirm.test.ts` `5/5 PASS`.
- watch_out: Không tự ý sửa ngược 2 đường dẫn `fetch("/api/tickets/track/...")` trong `src/app/portal/tickets/[trackingCode]/page.tsx` hoặc `uploadMode="public-portal"` trong `src/app/portal/page.tsx`; khi kiểm thử E2E xóa bản ghi hoặc hủy việc trên `/desktop`, giao diện hiện dùng modal HTML `KzConfirmDialogProvider` (`role="dialog"`, phím `Enter` / `Esc`) thay vì hộp thoại native `window.confirm` của trình duyệt.
- next_inputs: Bước 3.1 (`tech-lead` review & `/security-audit-stride`) và Bước 3.2 ∥ 3.3 (`ux-ui-reflection` + `qa-engineer`) kiểm chứng trực quan Light/Dark 5 bề mặt và chạy trọn bộ Vitest + Playwright + Avalonia Headless.

## Commit
- Hash: pending-sync
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
