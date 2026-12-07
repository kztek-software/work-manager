---
step: 3.1
plan: ../PLAN-MASTER.md
agent: junior-developer
status: todo
completed_at: null
deps: [2.1, 2.2, 2.3]
---

# STEP 3.1 — Giao Diện Wave 3 Web `A1` + Mobile Web `A2` + Portal `A5` (`< 280 dòng/file`, `0` `!important`, Dọn `UXR-NOTE-G2-01..03`) (`∥ 3.2`)

## Input nhận
- Handoff Payload từ `STEP-2.1`, `STEP-2.2`, `STEP-2.3`.
- `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (Kiến trúc UI Wave 3 & File Ownership Matrix tách biệt tuyệt đối với Bước `3.2` — KHÔNG đụng `/mobile` hay `mobile/`).
- `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md` (`UXR-NOTE-G2-01..03` cần xử lý dứt điểm).
- `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` (Design Tokens Light/Dark, WCAG AA `≥ 4.5:1`, Rule R14).

## Nhiệm vụ
Triển khai trọn bộ giao diện Wave 3 cho **Web `A1`**, **Mobile Web `A2`** và **Customer Portal `A5`** (chạy song song `∥` với Bước `3.2`; mọi tệp `.tsx` bắt buộc **`< 280` dòng/file**, **`0` `!important`**, **`0` `window.confirm/alert`**, đồng bộ Light & Obsidian Dark):
1. **Dọn dứt điểm `UXR-NOTE-G2-01..03` từ Wave 2:**
   - Khắc phục triệt để 3 ghi chú polish P3 được ghi nhận tại `UX-REFLECTION-wave2-gate-g2-2026-12-07.md` trong cùng đợt UI Wave 3.
2. **Giao diện `Sovereign AI Copilot` (`PLAN-09` `A1`):**
   - **`Sovereign Shield Badge`:** huy hiệu trạng thái chủ quyền AI (`Local LAN 0-Egress` màu lục / `Hybrid` / `Cloud` có cảnh báo) hiển thị nhất quán trên Header & AI Copilot Drawer.
   - **`AiPreviewDiffCard` (`Human-in-the-Loop` `BR-12`):** hộp xem trước thay đổi AI đề xuất (bóc tách WBS, tóm tắt bình luận, dự báo rủi ro Sprint) với phím tắt **`Enter`** chấp nhận / **`Esc`** từ chối — tuyệt đối không ghi thẳng DB khi chưa có xác nhận người dùng.
   - **`Ctrl+K` NLP `Filter Chips`:** nâng cấp thanh lệnh `Ctrl+K` gọi `/api/ai/nl-filter` sinh ra dải `Filter Chips` có thể bấm xóa/sửa trực quan bằng tiếng Việt tự nhiên.
3. **Giao diện `Visual Automation Builder` (`PLAN-10` `A1`):**
   - Trang `/automations` với trình dựng quy tắc trực quan **`When – If – Then`**, thư viện **`12` mẫu tự động hóa 1 chạm**, thanh thử nghiệm rule & nhật ký `AutomationExecutionLog` (hiển thị trạng thái `hopCount ≤ 3`).
4. **Giao diện `Executive Portfolio & OKR Command Center` & `Mobile Executive Digest` (`PLAN-11` `A1` + `A2`):**
   - Trang `/portfolio` cho Ban Giám đốc: bảng sức khỏe `100+` dự án (`GREEN / AMBER / RED` `BR-17`), cây **`Company OKRs`** liên kết tiến độ dự án, nút **Xuất Báo cáo Giao ban 1 chạm (`DOCX / PDF / XLSX`)**, và khu vực quản trị bảo mật doanh nghiệp (`TOTP 2FA`, `SSO Providers`, `SecurityAuditLog` kiểm tra chuỗi băm, `Calendar Sync`).
   - Thành phần **`Mobile Executive Digest`** tối ưu cho màn hình Mobile Web `A2` (`390 × 844`, vùng chạm `≥ 44×44px`, `0px` tràn ngang).
5. **Giao diện `AI Smart Deflection Bar` & `AI Triage` (`/portal` `A5`) + Bảng Phím Tắt (`?`):**
   - Trên `/portal`: thanh trượt **`AI Smart Deflection Bar`** (`debounce 300ms` từ ký tự thứ 5, hiển thị tối đa 3 hướng dẫn tự khắc phục kèm nút `Đã khắc phục xong`, **mở mượt `180ms` với `CLS = 0.00`** và tuyệt đối không che nút gửi yêu cầu).
   - Trên `TicketDrawer`: thẻ cảnh báo **`AI Triage & Vé Trùng Lặp (≥ 85%)`** đặt gọn đầu ngăn kéo cho CSKH.
   - Hộp thoại **Bảng phím tắt toàn hệ thống (`?`)** niêm yết đầy đủ phím tắt `A1..A5` (gồm `Ctrl+K`, `J/K`, `Enter/Esc`, `Ctrl+Alt+Space`, `Ctrl+Alt+B`, `1..6`).

## Definition of Done
- [ ] Toàn bộ giao diện Wave 3 cho `A1`, `A2`, `A5` hoạt động thông suốt với API thật, tương thích hoàn toàn Light & Obsidian Dark.
- [ ] `100%` tệp UI tạo mới/sửa đạt **`< 280` dòng/file**, **`0` `!important`**, **`0` `window.confirm/alert`**.
- [ ] Đóng dứt điểm `UXR-NOTE-G2-01..03`; `AI Smart Deflection Bar` không gây giật bố cục (`CLS = 0.00`).
- [ ] `npx tsc --noEmit = 0`, `npm run build = 0`, `npx vitest run` PASS 100%.
- [ ] Cập nhật `STEP-3.1` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `src/components/ai/*` (`sovereign-shield-badge.tsx`, `ai-preview-diff-card.tsx`, `nl-filter-chips.tsx`, ...)
- `src/app/automations/*` & `src/components/automations/*`
- `src/app/portfolio/*` & `src/components/portfolio/*` & `src/components/mobile/mobile-executive-digest.tsx`
- `src/components/portal/ai-smart-deflection-bar.tsx`, `src/components/tickets/ai-triage-card.tsx`, `src/components/ui/shortcuts-help-modal.tsx`

## Quyết định quan trọng
*(Chờ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn tất Bước 3.1)*
- watch_out: *(Điền sau khi hoàn tất Bước 3.1)*
- next_inputs: *(Điền sau khi hoàn tất Bước 3.1)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
