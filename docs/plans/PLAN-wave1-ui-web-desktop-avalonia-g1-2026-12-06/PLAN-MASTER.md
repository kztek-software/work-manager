---
task: wave1-ui-web-desktop-avalonia-g1
created: 2026-12-06
updated: 2026-12-07
status: done
workflow: WF-FEATURE
priority: P0
---

# PLAN MASTER: Thực Thi Toàn Bộ 3 Gói Giao Diện Wave 1 (`PLAN-03` + `PLAN-04` + `PLAN-05` = `236 MD`) & Đóng Cổng Nghiệm Thu `GATE G1`

> File này CHỈ chứa tổng quan + trạng thái. Chi tiết từng bước (mô tả đầy đủ, Definition of Done, Handoff Payload, artifact chi tiết) nằm ở `steps/STEP-[N.M]-[tên].md` tương ứng — xem cột "Step file" bên dưới.

## Mô tả
Triển khai trọn vẹn 3 gói giao diện và trải nghiệm đa bề mặt của **Wave 1 (`PLAN-03: 106 MD` + `PLAN-04: 42 MD` + `PLAN-05: 88 MD` = `236 Man-Days`, mức ưu tiên `P0`)** đã được mở khóa sau biên bản phát hành `DEPLOY-plan02-backbone-2026-12-04.md`, phủ toàn bộ 5 bề mặt (`A1..A5`) và hướng tới đóng dứt điểm **Cổng Nghiệm Thu `GATE G1` (Core Parity & Rule R9)**:

1. **Gói `PLAN-03` — Web 60 FPS, Giải phẫu 5 God-Components, Peek Drawer, Excel I/O & Mobile Web PWA (`106 MD` — `A1-UI-02`, `A1-UI-03`, `A1-UX-02`, `A1-FEAT-04 [Excel 10 MD]`, `A2-FEAT-02`, `A2-UI-02`, `A2-UX-02`):**
   - Xây dựng bộ `KzUI Primitives` (`KzDrawer`, `KzModal`, `KzCombobox`, `KzToast`, `KzBadge`), dọn sạch `825+` dòng `!important` trong `src/app/globals.css`, nâng cấp `src/lib/tab-cache.ts` thành `Normalized Store + IndexedDB < 50ms` nối `GET /api/sync/delta` & SSE, và giải phẫu 5 God-Components (`app-shell.tsx`, `board-view.tsx`, `task-dialog.tsx`, `settings/page.tsx`, `users/page.tsx`) thành các module con `< 280 dòng/file`.
   - Xây dựng `UnifiedViewSwitcher`, bảng lưới ảo hóa `KzVirtualTaskGrid Auto-Size *` (`@tanstack/react-virtual`, cây WBS 4 tầng, `60 FPS`, 3 mật độ `Compact/Standard/Touch`, chuẩn Rule R14.3), `Kanban+ Swimlanes` + huy hiệu đỏ `isBlocked`, ngăn kéo trượt phải `TaskInspectorDrawer (560px)` + phím `J/K`, thanh nổi `Floating Bulk Action Bar + Undo Ctrl+Z 8s`, và luồng `Excel/CSV Import-Export` streaming (`5.000` dòng `< 8s`).
   - Xây dựng `PWA Service Worker` + `POST /api/push/web-subscribe` (`Web Push VAPID` bọc `withApiAuth` nối `TransactionalOutbox`), tái cấu trúc `Persistent Bottom Bar` 5 nút vàng (`Việc của tôi • Bảng việc • (+) Cam • Thông báo • Menu`), `MobileFullSheet` & `Bottom Sheet Picker`, và cử chỉ vuốt thẻ `Swipe Right Complete / Swipe Left Reschedule`.

2. **Gói `PLAN-04` — Desktop 3-Pane IDE, Đồng bộ Store/SSE `0%` Lệch & Đa Tab Không Chuột (`42 MD` — `A3-FEAT-02`, `A3-UI-02`, `A3-UX-02`):**
   - Hợp nhất 100% `/desktop` vào `Normalized Store + SSE`, xóa bỏ toàn bộ `useState`/`fetch` rời rạc, sửa dứt điểm 3 lỗi lệch dữ liệu (`"IN_REVIEW"` + `"BACKLOG"`, mã thật `projectKey-number`, `st.done`) và bổ sung đủ 9 trường thiếu (`assigneeId`, `startedAt`, `dueDate`, `sprintId`, `type`, `contactName`, `contactPhone`, `labels`, `attachments`).
   - Xây dựng kiến trúc `3-Pane Multi-Tab Workstation` (`Ctrl+Tab`, `Ctrl+Shift+Tab`, `Ctrl+W`, `Middle-Click`, kéo chia tỷ lệ khung `65:35 ↔ 50:50 ↔ 35:65`).

3. **Gói `PLAN-05` — Nền tảng `C# .NET 8` Avalonia 4 Projects Chuẩn `KztekComponentAvalonia` (Rule R9) & Đồng bộ 2 Chiều `Ticket ↔ Task` (`88 MD` — `A4-FEAT/UI/UX-02`, `A5-FEAT/UI/UX-02`):**
   - Tái cấu trúc `mobile/` thành Solution 4 projects `.NET 8` (`Mobile.Core`, `Mobile.Android`, `Mobile.iOS`, `Mobile.Windows`), tự sinh DTO từ `public/openapi.json` (`OpenAPI 3.1.0`), chuẩn hóa **100% `KztekComponentAvalonia` (Rule R9)** & phân rã đủ 6 `UserControl` (§20.4): `KzMobileTopBarView` ngoài `ScrollViewer` (`G012`), `KzBottomTabNavView` 5 `PathIcon` vector sạch Emoji, `TaskCardItemView`, `MyWorkView`, `SubtaskAndCommentItemViews`, `KzRichMarkdownViewer` sạch HTML thô; thay thế ô `TextBox` enum thô bằng `KzSegmentedPills` & `KzBottomSheetPicker`.
   - Xây dựng đồng bộ tự động 2 chiều `CustomerTicket ↔ Task` (`< 1s`), chống phát lại gói tin `timestamp ± 300s` trên Zalo Webhook, và nâng cấp `TicketSlideOverDrawer (620px)` kèm luồng điều phối bàn phím `J/K`, `Alt+C / Alt+D / Alt+L`.

## Nguồn yêu cầu
- Yêu cầu gốc: Thực thi trọn bộ 3 gói giao diện Wave 1 đã mở khóa (`PLAN-03` + `PLAN-04` + `PLAN-05`) hướng tới đóng cổng **`GATE G1`**.
- Hồ sơ gốc đã duyệt:
  - `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`Chương 2–8`, bảng `Gate G1`)
  - `docs/deploy/DEPLOY-plan02-backbone-2026-12-04.md` (Handoff Payload mở khóa `PLAN-03`, `PLAN-04`, `PLAN-05`, hợp đồng `OpenAPI 3.1.0`)
  - `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` (Design Tokens, 6 Views, Rule R9/R14/§20.4)
  - `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` (`EPIC-01`, `EPIC-02`, `EPIC-07`, `EPIC-08`, `EPIC-09`, `EPIC-11`)
- Workflow: `WF-FEATURE` (Full-Stack Web + Desktop + Mobile Avalonia `.NET 8` — bắt buộc `UX-UI Reflection` 4 trục R1–R4, `/verify-pr`, `/security-audit-stride`, E2E Benchmark, `QA Lead Sign-off` và `DevOps Lead Release Approval`).
- Agent chain: `TECH LEAD (TDD)` → `SENIOR DEV (KzUI + Store + God-Split)` → `JUNIOR DEV (Virtual Grid + Drawer + Excel)` ∥ `JUNIOR DEV (PWA + Bottom Bar + Swipe)` → `SENIOR DEV (Desktop 3-Pane)` ∥ `SENIOR DEV (Avalonia R9 + Ticket Sync)` → `TECH LEAD (Review + STRIDE)` → `UX-UI REFLECTION` ∥ `QA ENGINEER (E2E + Perf)` → `QA LEAD (Gate G1 Sign-off)` → `DEVOPS ENGINEER (CI + SDLC Index)` → `DEVOPS LEAD (Gate G1 Release Approval)`.

## Phases & Steps

> **Session isolation (Rule R10, R11, R12 — `GEMINI.md §16.5`):** Mỗi bước ⬜/🔄 chạy tách session qua `invoke_subagent`, tự cập nhật step file (kèm Handoff Payload 3 khóa `do_not_redo`, `watch_out`, `next_inputs`), xuất `.docx` (Rule R1), commit đúng các file thuộc bước đó (KHÔNG `git add -A`, KHÔNG `git push`), rồi cập nhật đúng 1 dòng status ở bảng dưới đây.

### Phase 1: Thiết kế Kỹ thuật Chi tiết (`TDD`) Đa Bề Mặt Wave 1 (`A1..A5`)
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 1.1 | Thiết kế `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` (+ `.docx`, `.pdf`) cho kiến trúc `Normalized Store + IndexedDB < 50ms`, giải phẫu 5 God-Components (`< 280 dòng`), `KzUI Primitives`, `KzVirtualTaskGrid Auto-Size *`, `TaskInspectorDrawer`, `A2 PWA + Bottom Bar 5 nút + Swipe`, `A3 /desktop 3-Pane IDE`, `A4 4-Project .NET 8 + KztekComponentAvalonia R9 + 6 UserControl` (`G012`), và `A5 Ticket ↔ Task 2-way sync + TicketSlideOverDrawer (620px)` | `tech-lead-exec` | ✅ | `steps/STEP-1.1-tl-wave1-ui-tdd.md` | 2026-12-07 |

### Phase 2: Thực thi `PLAN-03` — Web 60 FPS, Giải phẫu 5 God-Components, Peek Drawer, Excel I/O & Mobile Web PWA (`106 MD`)
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 2.1 | `A1-UI-02` + `A1-UX-02` (Lõi): Xây `KzUI Primitives` (`KzDrawer`, `KzModal`, `KzCombobox`, `KzToast`, `KzBadge`), gỡ `825+` dòng `!important` trong `globals.css`, nâng cấp `src/lib/tab-cache.ts` thành `Normalized Store + IndexedDB < 50ms` nối `GET /api/sync/delta` & SSE, giải phẫu 5 God-Components (`app-shell.tsx`, `board-view.tsx`, `task-dialog.tsx`, `settings/page.tsx`, `users/page.tsx`) thành các module con `< 280 dòng/file` | `senior-developer` | ✅ | `steps/STEP-2.1-sd-kzui-store-and-god-split.md` | 2026-12-07 |
| 2.2 | `A1-UI-03` + `A1-UX-02` (UI) + `A1-FEAT-04` (Excel 10 MD): Xây `UnifiedViewSwitcher`, bảng lưới ảo hóa `KzVirtualTaskGrid Auto-Size *` (`@tanstack/react-virtual`, cây WBS 4 tầng, `60 FPS`, 3 mật độ `Compact/Standard/Touch`), `Kanban+ Swimlanes` + huy hiệu đỏ `isBlocked`, ngăn kéo trượt `TaskInspectorDrawer (560px)` + phím `J/K`, `Floating Bulk Action Bar + Undo Ctrl+Z 8s`, và luồng `Excel/CSV Import-Export` streaming | `junior-developer` | ✅ | `steps/STEP-2.2-jd-virtual-grid-drawer-excel.md` | 2026-12-07 |
| 2.3 | `A2-FEAT-02` + `A2-UI-02` + `A2-UX-02` (có thể chạy `∥` Bước 2.2): Xây `PWA Service Worker` + `POST /api/push/web-subscribe` (`Web Push VAPID` bọc `withApiAuth` nối `TransactionalOutbox`), tái cấu trúc `Persistent Bottom Bar` 5 nút vàng (`Việc của tôi • Bảng việc • (+) Cam • Thông báo • Menu`), `MobileFullSheet` & `Bottom Sheet Picker`, và cử chỉ vuốt thẻ `Swipe Right Complete / Swipe Left Reschedule` | `junior-developer` | ✅ | `steps/STEP-2.3-jd-mobile-web-pwa-bottombar-swipe.md` | 2026-12-07 |

### Phase 3: Thực thi Song song `PLAN-04` (Desktop 3-Pane) `∥` `PLAN-05` (Avalonia R9 + Ticket Sync) (`130 MD`)
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 3.1 | `PLAN-04` (`A3-FEAT-02`, `A3-UI-02`, `A3-UX-02`): Hợp nhất 100% `/desktop` vào `Normalized Store + SSE`, sửa 3 lỗi lệch dữ liệu (`IN_REVIEW` + `BACKLOG`, mã thật `projectKey-number`, `st.done`) & 9 trường thiếu, xây `3-Pane Multi-Tab Workstation` (`Ctrl+Tab`, `Ctrl+Shift+Tab`, `Ctrl+W`, `Middle-Click`, kéo chia khung `65:35 ↔ 50:50 ↔ 35:65`) | `senior-developer` | ✅ | `steps/STEP-3.1-sd-desktop-3pane-ide-sync.md` | 2026-12-07 |
| 3.2 | `PLAN-05` (`A4-FEAT/UI/UX-02` + `A5-FEAT/UI/UX-02` — chạy `∥` Bước 3.1): Tái cấu trúc `mobile/` C# `.NET 8` Avalonia 4 projects (`Mobile.Core/Android/iOS/Windows`, DTO từ `OpenAPI 3.1`), chuẩn hóa `100% KztekComponentAvalonia` (Rule R9) + 6 `UserControl` (`G012`, 5 `PathIcon` sạch Emoji, sạch HTML thô) + `KzSegmentedPills`; đồng bộ 2 chiều `CustomerTicket ↔ Task`, chống replay `± 300s` Zalo Webhook, nâng cấp `TicketSlideOverDrawer (620px)` + phím tắt `J/K`, `Alt+C/D/L`, cập nhật `code-graph/CODE-GRAPH.md` v2.8 (+ `.docx`, `.pdf`) | `senior-developer` | ✅ | `steps/STEP-3.2-sd-avalonia-r9-and-ticket-sync.md` | 2026-12-07 |

### Phase 4: Kiểm duyệt Chéo, Phản biện Trực quan `UX-UI Reflection`, E2E & Đóng Cổng `GATE G1`
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 4.1 | Code Review toàn diện (Rule R4, `< 300 dòng/file`, `0%` lệch `A1 ↔ A3`, Rule R9 & R14), `/verify-pr` (`tsc = 0`, `npm run build = 0`, `Vitest`, `dotnet test`) & `/security-audit-stride` (`Web Push`, `Excel I/O`, `Ticket Sync`, `Zalo Replay`) | `tech-lead-exec` | ✅ | `steps/STEP-4.1-tl-review-and-stride-g1.md` | 2026-12-07 |
| 4.2 | Chạy ứng dụng thật (Web `/board`, `/desktop`, `/tickets`, Mobile `390×844` + `Avalonia Headless`) chụp ảnh Light/Dark, phản biện 4 trục R1–R4 (tương phản WCAG AA, Rule R14.1–R14.3, `G012` Header cố định, sạch Emoji/HTML thô) | `ux-ui-reflection` | ✅ | `steps/STEP-4.2-uxr-wave1-visual-reflection.md` | 2026-12-07 |
| 4.3 | Viết & chạy `tests/e2e/wave1-gate-g1.spec.ts` + regression `wave0-gate-g0.spec.ts` + `plan02-backbone.spec.ts` + `Vitest` + `dotnet test`, đo benchmark chuyển góc nhìn `< 50ms`, cuộn `60 FPS`, đồng bộ `A1 ↔ A3` `0%` lệch, đồng bộ `Ticket ↔ Task` `< 1s`, dọn sạch `COUNT([TEST]) = 0` | `qa-engineer` | ✅ | `steps/STEP-4.3-qae-wave1-e2e-and-perf-g1.md` | 2026-12-07 |
| 4.4 | Thẩm định độc lập toàn bộ tiêu chí **`GATE G1`**, xác nhận `P0 = P1 = 0`, ký `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf`) | `qa-lead` | ✅ | `steps/STEP-4.4-qal-wave1-g1-signoff.md` | 2026-12-07 |
| 4.5 | Cập nhật `.github/workflows/ci-gate-g0.yml` bổ sung `wave1-gate-g1.spec.ts` & kiểm soát God-Component (`< 300 dòng`), cập nhật `docs/SDLC-INDEX.md` & `code-graph/CODE-GRAPH.md` (+ `.docx`, `.pdf`) | `devops-engineer` | ✅ | `steps/STEP-4.5-doe-ci-g1-and-sdlc-index.md` | 2026-12-07 |
| 4.6 | Thẩm định Two-Eyes toàn bộ cổng **`GATE G1`** (`PLAN-03 + PLAN-04 + PLAN-05`), xuất `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.{md,docx,pdf}` & đóng `PLAN-MASTER.md` (`status: done`), mở khóa Wave 2 (`PLAN-06..08`) | `devops-lead` | ✅ | `steps/STEP-4.6-dol-gate-g1-release-approval.md` | 2026-12-07 |

## Artifacts dự kiến (tổng)
- [x] `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` (+ `.docx`, `.pdf`)
- [x] `src/components/ui/kz-*.tsx`, `src/lib/tab-cache.ts` (Normalized Store + IndexedDB), 5 cụm module đã tách `< 280 dòng/file` & `src/app/globals.css` sạch `!important`
- [x] `KzVirtualTaskGrid`, `UnifiedViewSwitcher`, `Kanban+ Swimlanes`, `TaskInspectorDrawer (560px)`, `Floating Bulk Action Bar + Undo 8s`, API & UI `Excel/CSV Import-Export`
- [x] `public/sw.js`, `POST /api/push/web-subscribe`, `Persistent Bottom Bar` 5 nút, `MobileFullSheet`, `Swipe Right/Left`
- [x] `src/app/desktop/*` & `src/components/desktop/*` (`3-Pane Multi-Tab Workstation`, `0%` lệch `/board ↔ /desktop`)
- [x] `mobile/` Solution 4 projects `.NET 8` (`Mobile.Core/Android/iOS/Windows`, `100% KztekComponentAvalonia` R9, 6 `UserControl` §20.4, `G012`, `KzSegmentedPills`, `Avalonia.Headless` tests)
- [x] Đồng bộ 2 chiều `CustomerTicket ↔ Task`, chống replay `± 300s` Zalo Webhook, `TicketSlideOverDrawer (620px)` + phím tắt `J/K`, `Alt+C/D/L`
- [x] `code-graph/CODE-GRAPH.md` v2.8+ (+ `.docx`, `.pdf`) & `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md` (+ `.docx`, `.pdf`)
- [x] `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.md`, `tests/e2e/wave1-gate-g1.spec.ts`, `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.md`, `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf`)
- [x] `.github/workflows/ci-gate-g0.yml`, `docs/SDLC-INDEX.md` & `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf`)

## Blockers
Không có

## Quyết định / Ghi chú tổng
- **Tối ưu song song hóa an toàn (`CORE.md §7b`):** Bước `2.2 ∥ 2.3` và Bước `3.1 ∥ 3.2` độc lập nhau (nhận input đã chốt từ bước liền trước, không review/approve chéo) nên được phép chạy song song khi triển khai để rút ngắn tổng thời gian Wave 1 mà vẫn bảo toàn tuyệt đối Two-Eyes Principle (`Rule R4`).
- **Ngưỡng đóng Cổng `GATE G1` bất biến (`MASTER-PLAN §7.3`):** Chuyển góc nhìn ấm trên `1.000` tasks `P95 ≤ 35ms` (`< 50ms`); bảng lưới ảo hóa `10.000` dòng đạt `60 FPS`; độ lệch `/board ↔ /desktop` = `0%`; đồng bộ `Ticket ↔ Task < 1s`; 5 God-Components `< 300 dòng/file`; ứng dụng `A4` biên dịch sạch 4 projects `.NET 8`, `100% KztekComponentAvalonia` (Rule R9), 6 `UserControl` (§20.4), Header ngoài `ScrollViewer` (`G012`), sạch Emoji & HTML thô; `P0 = P1 = 0`.
- **Quy tắc xuất bản & Git (`Rule R1, R3, R10, G024`):** Mọi file `.md` xuất `.docx` qua `scripts/md_to_docx_kztek.py`; tuyệt đối tuân thủ `GOTCHAS G024` (không dùng thẻ ngắt dòng HTML, không dùng ký tự pipe thoát trong bảng, không dùng công thức LaTeX thô — chỉ dùng Unicode chuẩn); KHÔNG `git add -A` và KHÔNG `git push`.

## Lịch sử cập nhật
| Ngày | Cập nhật | Agent |
|------|----------|-------|
| 2026-12-06 | Khởi tạo thư mục kế hoạch chuẩn `Rule R12` gồm `PLAN-MASTER.md` và 12 step files cho đợt thực thi Wave 1 (`PLAN-03 + PLAN-04 + PLAN-05 = 236 MD`) hướng tới đóng cổng `GATE G1` | task-planner |
| 2026-12-07 | Hoàn thành Bước `1.1`: Ban hành `TDD-wave1-ui-web-desktop-avalonia-2026-12-06` (+ `.docx`, `.pdf`, 2 sơ đồ `300 DPI`) phủ đủ `A1..A5` và File Ownership Matrix cho Wave 1 | tech-lead-exec |
| 2026-12-07 | Hoàn thành Bước `2.1`: Xây 5 `KzUI Primitives`, gỡ `411 → 0` `!important` trong `globals.css`, dựng `Normalized Store + IndexedDB < 50ms + Delta Sync + SSE`, tách 5 God-Components (`9.262` dòng) thành 43 files `< 280` dòng (`tsc = 0`, `build = 0`, `70/70` Vitest PASS) | senior-developer |
| 2026-12-07 | Hoàn thành Bước `2.2`: Xây `UnifiedViewSwitcher`, `KzVirtualTaskGrid Auto-Size *` (`@tanstack/react-virtual` WBS 4 tầng), `Kanban+ Swimlanes`, `TaskInspectorDrawer (560px)`, `Floating Bulk Action Bar + Undo 8s`, và `Excel/CSV I/O` chống Formula Injection (`17/17` files `< 280` dòng, `74/74` API routes, `76/76` Vitest PASS, `tsc = 0`, `build = 0`) | junior-developer |
| 2026-12-07 | Hoàn thành Bước `2.3`: Xây `PWA Service Worker` (`public/sw.js`), `Web Push VAPID` (`POST/DELETE /api/push/web-subscribe` bọc `withApiAuth` chống SSRF + AES-256-GCM + `TransactionalOutbox`), `Persistent Bottom Bar` 5 nút vàng, `MobileFullSheet` + `MobileBottomSheetPicker`, cử chỉ `Swipe Right Complete / Swipe Left` (`< 25°`) và giải phẫu `/my-work` (`100%` files `< 280` dòng, `75/75` API routes, `82/82` Vitest PASS, `tsc = 0`, `build = 0`) | junior-developer |
| 2026-12-07 | Hoàn thành Bước `3.1` (`PLAN-04`): Hợp nhất 100% `/desktop` vào `Normalized Store + SSE + BroadcastChannel + Delta Sync`, vá triệt để 3 lỗi lệch dữ liệu (`BACKLOG + IN_REVIEW`, `${projectKey}-${number}`, `st.done`) & bổ sung đủ 9 trường chi tiết; xây dựng `3-Pane Multi-Tab Workstation` (`Ctrl+Tab`, `Ctrl+Shift+Tab`, `Ctrl+W`, `Middle-Click`, kéo chia khung `65:35 ↔ 50:50 ↔ 35:65` lưu `localStorage`; `14/14` files `< 280` dòng, `90/90` Vitest PASS, `tsc = 0`, `build = 0`) | senior-developer |
| 2026-12-07 | Hoàn thành Bước `3.2` (`PLAN-05` — `A4` & `A5`): Tái cấu trúc Solution `.NET 8` `mobile/` 4 projects (`Mobile.Core`, Windows, Android, iOS) + `Mobile.HeadlessTests`, chuẩn hóa `100% KztekComponentAvalonia` (Rule R9) + 6 `UserControl` (`G012`, 5 `PathIcon` sạch Emoji, `KzRichMarkdownViewer` sạch HTML thô, `KzSegmentedPills` & `KzBottomSheetPicker`), `11/11` Headless XUnit PASS (`0` warning); đồng bộ 2 chiều `CustomerTicket ↔ Task (< 1s)` kèm `EC-06` & chống vòng lặp `syncOrigin`, chống Replay Zalo `± 300s` + Nonce Cache + `MockZnsProvider`, `TicketSlideOverDrawer (620px)` tách màu Công khai/Nội bộ + phím `J/K`, `Alt+C/D/L` (`100%` file `< 280` dòng), cập nhật `CODE-GRAPH.md` v2.8 (+ `.docx`, `.pdf`), `98/98` Vitest PASS, `tsc = 0`, `build = 0` | senior-developer |
| 2026-12-07 | Hoàn thành Bước `4.1` (Code Review, `/verify-pr` & `/security-audit-stride`): Xác minh 5 God-Components `≤ 256` dòng/file, `0` `!important`, `0` OpenAPI drift, `71` điểm `kz:Kz*` R9 (`0` HTML thô); vá 4 điểm cứng hóa `TL-FIX-G1-01..04` (Bulk RESTORE IDOR, Ticket ↔ Task cross-project isolation, Zalo pre-auth signature trước Nonce Cache + trần `10.000`, trần `10.000` dòng XLSX); vượt `100%` `/verify-pr` (`tsc = 0`, `build = 0`, `98/98` Vitest, `11/11` Headless) & `10/10` OWASP + `6/6` STRIDE, xuất `REVIEW-wave1-g1-stride-audit-2026-12-06.{md,docx,pdf}` (`APPROVED FOR UX-UI REFLECTION & GATE G1 E2E`) | tech-lead-exec |
| 2026-12-07 | Hoàn thành Bước `4.2` (`UX-UI Reflection` 4 trục R1–R4 trên ứng dụng thật & `Avalonia.Headless`): Chụp & thẩm định trực tiếp 12 ảnh Light/Dark (`A1`, `A2`, `A3`, `A5`) + `11/11` Avalonia Headless (`A4`); phát hiện & vá dứt điểm `UXR-FIX-01` (CSS Cascade Layer PrimeReact Light Mode giữ `0` `!important`) & `UXR-FIX-02` (`Realtime Live` badge Light Mode), rebuild (`tsc = 0`, `build = 0`), re-capture xác nhận `0px` tràn ngang, Mobile Bottom Bar `76×51px`/`48×48px ≥ 44px`, xuất `UX-REFLECTION-wave1-gate-g1-2026-12-06.{md,docx,pdf}` (`PASS ALL 4 AXES`) | ux-ui-reflection |
| 2026-12-07 | Hoàn thành Bước `4.3` (E2E & Benchmark `GATE G1` + Hồi quy đa tầng): Viết & chạy `tests/e2e/wave1-gate-g1.spec.ts` (`5/5` PASS) cùng regression `plan02-backbone.spec.ts` (`6/6` PASS) + `wave0-gate-g0.spec.ts` (`5/5` PASS) trên Next.js 16.3.1 Production (`:3014`) + PostgreSQL 17.11, `98/98` Vitest PASS, `11/11` Avalonia Headless PASS (tổng **`125/125` PASS**); đo thực địa `Kanban+ → List Grid P95 = 19.8ms` (`Combined P95 = 43.7ms < 50ms`), `KzVirtualTaskGrid` `38` DOM rows / `60 FPS`, `A1 ↔ A3` `0%` lệch, `Ticket ↔ Task` `51.03ms / 41.41ms`, `ACTIVE_TEST_PORTS = 0`, SQL `COUNT([TEST]) = 0`, xuất `QA-REPORT-wave1-gate-g1-2026-12-06.{md,docx,pdf}` | qa-engineer |
| 2026-12-07 | Hoàn thành Bước `4.4` (Thẩm định Độc lập `GATE G1` & `QA Release Sign-off` — Rule R4 & R5): Kiểm chứng trực tiếp `98/98` Vitest PASS, `11/11` Avalonia Headless PASS, `26` tệp thuộc 5 cụm God-Components + `ticket-drawer` (`0` tệp ≥ 300 dòng, max `277` dòng), `0` `!important`, `12/12` ảnh Light/Dark, SQL chỉ đọc `PostgreSQL 17.11` xác nhận `COUNT([TEST]) = 0` trên `11/11` bảng & `108/108` tasks gốc toàn vẹn; đối soát đạt `10/10` tiêu chí `GATE G1` (`P0 = P1 = P2 = 0`, không kích hoạt `VETO`), ký duyệt `GO` và xuất `QA-SIGNOFF-wave1-gate-g1-2026-12-06.{md,docx,pdf}` | qa-lead |
| 2026-12-07 | Hoàn thành Bước `4.5` (Khóa cứng CI `GATE G1`, `.env.example` Fail-Closed, `SDLC-INDEX` v1.3 & `CODE-GRAPH` v2.9): Nâng cấp `.github/workflows/ci-gate-g0.yml` chạy trọn `125` tests (`98` Vitest + `16` Playwright gồm `wave1-gate-g1.spec.ts` + `11` `.NET 8` Avalonia Headless), khóa `OpenAPI 3.1.0` (`29` schemas / `12` paths `0-drift`), bổ sung God-Component & CSS Hygiene Guard (`49` files `< 300` dòng max `279`, `0` `!important`, xác thực YAML & Guard `Exit 0`), bổ sung ghi chú Production Fail-Closed (`ENCRYPTION_KEY 64 hex`, `ZALO_WEBHOOK_SECRET`) trong `.env.example`, xuất `docs/SDLC-INDEX.{md,docx,pdf}` v1.3 (`01..17` Rule R13) & `code-graph/CODE-GRAPH.{md,docx,pdf}` v2.9 | devops-engineer |
| 2026-12-07 | Hoàn thành Bước `4.6` (Thẩm định `Two-Eyes` Cuối & Đóng Cổng **`GATE G1`** — `PLAN-MASTER.md` chuyển `status: done`): Xác minh độc lập CI `GATE G1` (`125` tests), `OpenAPI 3.1.0` (`29` schemas / `12` paths `0-drift`), God-Component Guard (`49` files max `279 < 300`, `0` `!important`), `Dockerfile` non-root (`USER nextjs`) + healthcheck (`/api/health`), `.env.example` Fail-Closed & `10/10` tiêu chí `GATE G1`; ban hành **`✅ GATE G1 PASSED — APPROVED FOR PRODUCTION RELEASE & UNLOCKING WAVE 2 (PLAN-06, PLAN-07, PLAN-08)`** tại `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.{md,docx,pdf}` (kèm Runbook & Rollback Plan `< 90s`), nâng `docs/SDLC-INDEX.{md,docx,pdf}` lên `v1.4` và đóng sổ trọn bộ Wave 1 (`320 MD`) | devops-lead |

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
**Cách đọc nhanh:** đọc MASTER trước → nếu cần chi tiết bước cụ thể mới mở step file tương ứng.
