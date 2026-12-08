---
step: 3.1
plan: ../PLAN-MASTER.md
agent: junior-developer
status: done
completed_at: 2026-12-08
deps: [2.1, 2.2, 2.3]
---

# STEP 3.1 — Giao Diện Wave 3 Web `A1` + Mobile Web `A2` + Portal `A5` (`< 280 dòng/file`, `0` `!important`, Dọn `UXR-NOTE-G2-01..03`) (`∥ 3.2`)

## Input nhận
- Handoff Payload từ `STEP-2.1`, `STEP-2.2`, `STEP-2.3`.
- `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (§2–§5, File Ownership Matrix tách biệt tuyệt đối với Bước `3.2`).
- `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md` (`UXR-NOTE-G2-01..03`).

## Nhiệm vụ
Triển khai trọn bộ giao diện Wave 3 cho **Web `A1`**, **Mobile Web `A2`** và **Customer Portal `A5`** (`100%` file mới `< 280` dòng/file, `0` `!important`, `0` `window.confirm/alert`, tuân thủ Rule R14.1–R14.3 & WCAG AA Light/Dark).

## Definition of Done
- [x] Toàn bộ giao diện Wave 3 cho `A1`, `A2`, `A5` nối đúng API thật, tương thích Light & Obsidian Dark.
- [x] `22/22` file mới đạt **`< 280` dòng/file** (max `272` dòng), **`0`** `!important` trong `globals.css`, **`0`** `window.confirm/alert`.
- [x] Đóng dứt điểm `UXR-NOTE-G2-01..03`; `AI Smart Deflection Bar` mở mượt `180ms` với `CLS = 0.00`.
- [x] `npx tsc --noEmit` (`Exit 0`) & `npx vitest run tests/unit/wave3-ui-logic.test.ts` (`9/9` PASS).
- [x] Cập nhật `STEP-3.1` kèm Handoff Payload 3 khóa & xuất `.docx` (không chạm `PLAN-MASTER.md`, không `git commit` để Dispatcher hợp nhất sạch `3.1 ∥ 3.2`).

## Đã làm
1. **Logic thuần & Kiểm thử đơn vị (`src/lib/wave3-ui-logic.ts`, `tests/unit/wave3-ui-logic.test.ts`):**
   - Triển khai các hàm thuần: `buildFallbackNlChips` (`EC-08`), `dedupeFilterChips`, `removeFilterChip`, `validateAutomationDraft` (`maxHops ≤ 3`), `healthStatusMeta`, `computeBr17TooltipLines`, `filterPortfolioProjects`, `shouldTriggerDeflection` (`≥ 5` ký tự, `300ms`, tối đa `3` bài), và danh mục `SYSTEM_HOTKEY_GROUPS` (`A1–A5`).
2. **Giao diện `Sovereign AI Copilot` (`src/components/ai/*` + `command-palette.tsx` + `app-shell.tsx`):**
   - `sovereign-shield-badge.tsx`: Huy hiệu `Nội bộ LAN — 0 byte ra Internet` (`LOCAL_ONLY`) / `Cloud AI` / `Heuristic Fallback` nối `/api/ai/status`, gắn lên Top Header `AppShell` và `Portfolio`.
   - `ai-preview-diff-card.tsx`: Khung duyệt `Human-in-the-Loop` (`BR-12`) viền tím `#7C3AED`, tô xanh dòng thêm mới, phím tắt `Enter` (Duyệt áp dụng) / `Esc` (Hủy bỏ), không tự ghi đè dữ liệu gốc.
   - `nlp-filter-bar.tsx`: Biên dịch câu tiếng Việt tự nhiên trong `Ctrl+K` (gọi `/api/ai/nl-filter`) thành dải `Filter Chips` có nút `×` gỡ từng điều kiện, hạ cấp êm dịu về heuristic cục bộ khi AI offline (`EC-08`).
3. **Giao diện `Visual No-Code Automation Builder` (`src/components/automation/*` + `src/app/(system)/automations/page.tsx`):**
   - `automation-builder-flow.tsx`: Luồng khối dọc 3 bước `KHI SỰ KIỆN` → `NẾU ĐIỀU KIỆN` → `THỰC HIỆN HÀNH ĐỘNG` kèm huy hiệu `Giới hạn chống lặp: ≤ 3 bước nhảy`.
   - `automation-templates-grid.tsx`: Thư viện `12` thẻ mẫu bật 1 chạm nối `/api/automations`.
   - `automation-hub-view.tsx` + `automation-rules-and-logs.tsx`: Bật/tắt, chạy thử Dry-run (`/api/automations/[ruleId]/test`), xóa an toàn qua `useKzConfirm`, và bảng `AutomationExecutionLog` (`tableLayout: "fixed"` R14.3).
4. **Trung tâm `Executive Portfolio & OKRs`, `Bảo mật ASVS L2` & `Mobile Executive Digest` (`src/components/portfolio/*`, `src/components/security/*`, `src/components/mobile/mobile-executive-digest.tsx`):**
   - `/portfolio`: 4 thẻ KPI danh mục, cây `Company OKRs` có tạo nhanh OKR, bảng sức khỏe đèn giao thông `GREEN / AMBER / RED` (Tooltip rõ công thức `BR-17`, `Auto-Size *` R14.3), nút xuất Báo cáo Giao ban 1 chạm (`PDF / DOCX / XLSX`) nối `/api/portfolio/export`.
   - `mobile-executive-digest.tsx`: Responsive Card Stack `A2` (`390×844`, `0px` tràn ngang, vùng chạm `≥ 44×44px`) duyệt nhanh Timesheet 1 chạm.
   - `/security`: Quản trị `TOTP 2FA`, `SSO Providers`, kiểm tra chuỗi băm `SecurityAuditLog SHA-256` (`/api/security/audit-logs/verify`) và `Calendar Sync`.
5. **Portal `AI Smart Deflection`, `AI Triage`, Bảng Phím Tắt (`?`) & Dọn `UXR-NOTE-G2-01..03`:**
   - `ai-smart-deflection-bar.tsx` tích hợp vào `src/app/portal/page.tsx` (`debounce 300ms` từ ký tự thứ 5, tối đa 3 bài FAQ + nút `Đã khắc phục xong`, `grid-rows-[0fr/1fr]` `180ms` `CLS = 0.00`).
   - `ai-triage-banner.tsx` tích hợp đầu `src/components/tickets/ticket-drawer.tsx` (cảnh báo trùng lặp `≥ 85%` & gợi ý kỹ sư rảnh tải).
   - `hotkey-cheatsheet-modal.tsx` (`?`) đồng bộ qua `src/components/desktop/shortcuts-modal.tsx`.
   - Đóng `UXR-NOTE-G2-01` (`GANTT_PX_PER_DAY.week: 22 → 28` + nhãn rút gọn `dd` trên Gantt), `UXR-NOTE-G2-02` (`max-w-[140px]` Project Picker trên `< 400px`), `UXR-NOTE-G2-03` (`min-w-[44px] min-h-[44px]` 2 nút header Portal Mobile).

## Artifact
- `src/lib/wave3-ui-logic.ts`
- `src/components/ai/{sovereign-shield-badge,ai-preview-diff-card,nlp-filter-bar}.tsx`
- `src/components/automation/{automation-builder-flow,automation-templates-grid,automation-rules-and-logs,automation-hub-view}.tsx`
- `src/app/(system)/{automations,portfolio,security}/page.tsx`
- `src/components/portfolio/{portfolio-kpi-cards,portfolio-projects-table,okr-tree-panel,portfolio-command-center}.tsx`
- `src/components/mobile/mobile-executive-digest.tsx`
- `src/components/security/security-center-view.tsx`
- `src/components/portal/ai-smart-deflection-bar.tsx`, `src/components/tickets/ai-triage-banner.tsx`, `src/components/shell/hotkey-cheatsheet-modal.tsx`
- Tích hợp & fix `UXR-NOTE-G2-01..03`: `src/app/portal/page.tsx`, `src/app/portal/tickets/[trackingCode]/page.tsx`, `src/components/desktop/{command-palette,shortcuts-modal}.tsx`, `src/components/tickets/ticket-drawer.tsx`, `src/components/app-shell.tsx`, `src/lib/plan06-ui-logic.ts`, `src/components/gantt/gantt-canvas-layer.tsx`, `src/components/board/board-project-picker.tsx`
- `tests/unit/wave3-ui-logic.test.ts` (`9/9` PASS)

## Quyết định quan trọng
- Tách `automation-rules-and-logs.tsx` khỏi `automation-hub-view.tsx` để giữ `100%` (`22/22`) file mới `< 280` dòng/file (tối đa `272` dòng).
- Dùng endpoint thật `/api/ai/nl-filter` (khớp Bước `2.1`) kèm hạ cấp êm dịu về `buildFallbackNlChips` khi AI offline (`EC-08`).
- Dùng CSS `grid-rows-[0fr] → grid-rows-[1fr]` (`180ms`) cho `AiSmartDeflectionBar` inline ngay dưới ô tiêu đề giúp đảm bảo `CLS = 0.00` và không che nút gửi phiếu.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Toàn bộ UI Wave 3 cho Web `A1`, Mobile Web `A2`, Portal `A5` (`/portfolio`, `/automations`, `/security`, `SovereignShieldBadge`, `AiPreviewDiffCard`, `NlpFilterBar` trong `Ctrl+K`, `MobileExecutiveDigest`, `AiSmartDeflectionBar` `CLS=0.00`, `AiTriageBanner`, `HotkeyCheatsheetModal ?`) và 3 điểm `UXR-NOTE-G2-01..03` đã hoàn tất (`22/22` file mới `< 280` dòng, `0` `!important`, `0` native `confirm/alert`, `tsc = 0`, `vitest wave3-ui-logic 9/9 PASS`).
- watch_out: Không chạm `mobile/**`, `src/app/mobile/**`, `prisma/**`, `desktop/**`, `windows-tools/**` (thuộc Bước `3.2`). Bước `4.1` cần đưa `/api/portal/ai-deflect` và các route Wave 3 vào `src/middleware.ts` & `src/contracts/openapi-generator.ts` khi hợp nhất.
- next_inputs: Dispatcher hợp nhất commit sạch sau khi cả `3.1 ∥ 3.2` xong, rồi chuyển Bước `4.1` (Tech Lead Code Review + OWASP ASVS L2 + STRIDE + OpenAPI 0-drift).

## Commit
- Hash: *(Chờ Dispatcher hợp nhất sau khi cặp `3.1 ∥ 3.2` hoàn tất)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
