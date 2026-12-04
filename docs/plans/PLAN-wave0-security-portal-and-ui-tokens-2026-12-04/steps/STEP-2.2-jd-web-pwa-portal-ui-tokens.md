---
step: 2.2
plan: ../PLAN-MASTER.md
agent: junior-developer
status: todo
completed_at:
deps: ["2.1"]
---

# STEP 2.2 — Triển khai Design Tokens WCAG AA, Web Core, Mobile Web PWA, Portal UI & `/desktop` Web UI

## Input nhận
- `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` và Handoff Payload từ Bước 2.1.

## Nhiệm vụ
Thực thi `A1-UI-01`, `A1-UX-01`, `A2-FEAT-01`, `A2-UI-01`, `A3-UI-01`, `A5-UI-01` và phần Web `/desktop` của `A3-FEAT-01` (chỉ chạm các file trong `src/` và `public/manifest.json`): đồng bộ `.dark` + `data-theme`, nâng `--kz-accent-strong: #D94814` (`4.62:1` AA) & tách `danger #DC2626`, sửa chữ trắng tàng hình trên `ticket-drawer.tsx` & `/portal/tickets/[trackingCode]`, thay toàn bộ `window.confirm` / `alert` bằng `KzConfirmPopover` + gắn `<kbd>` Tooltips (Rule R14.2), sửa bảng `users/page.tsx` về `100% Auto-Size *` (Rule R14.3), nâng vùng chạm Mobile Web `≥ 44×44px` + nâng cấp `public/manifest.json`, đồng bộ Light/Dark & hộp thoại nhập `cancelReason` trên `/desktop`.

## Definition of Done
- [ ] Light & Dark theme đồng bộ 100% lớp `.dark` và `data-theme`, tương phản nút cam `#D94814` và `ticket-drawer.tsx` đạt `≥ 4.5:1`.
- [ ] `0` lệnh `window.confirm` / `window.alert` còn sót trong `src/`; bảng `users/page.tsx` co giãn `100% Auto-Size *` không tràn ngang; vùng chạm Mobile Web đạt `≥ 44×44px`.
- [ ] `/desktop` đồng bộ Light/Dark tokens và hủy việc bắt buộc nhập `cancelReason` hợp lệ (`3–1.000` ký tự); `npx tsc --noEmit` tiếp tục đạt `0` lỗi.
- [ ] Cập nhật `STEP-2.2` (`--no-pdf`, chờ Dispatcher đồng bộ song song với 2.3).

## Đã làm


## Artifact
- 

## Quyết định quan trọng


## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: 
- watch_out: 
- next_inputs: 

## Commit
- Hash: 
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
