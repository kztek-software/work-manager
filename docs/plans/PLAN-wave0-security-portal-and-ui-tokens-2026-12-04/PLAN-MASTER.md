---
task: wave0-security-portal-and-ui-tokens
created: 2026-12-04
updated: 2026-12-04
status: done
workflow: WF-FEATURE
priority: P0
---

# PLAN MASTER: Thực Thi Gói PLAN-01 (Wave 0 / Gate G0) — Cứng Hóa An Ninh 61 APIs, Khôi Phục Upload Portal, Chuẩn Hóa UI Tokens WCAG AA & Đồng Bộ 5 Bề Mặt

> File này CHỈ chứa tổng quan + trạng thái. Chi tiết từng bước (mô tả đầy đủ, Handoff Payload, artifact chi tiết) nằm ở `steps/STEP-[N.M]-[tên].md` tương ứng — xem cột "Step file" bên dưới.

## Mô tả
Triển khai trọn vẹn gói mã nguồn đầu tiên **`PLAN-01` (`Wave 0 / Sprint 0` — `80 MD`, mức ưu tiên `P0`)** theo đúng `MASTER-PLAN-multi-app-roadmap-2026-12-03.md` và quyết định `ADR-002` của CTO để đạt **Cổng kiểm duyệt cứng `GATE G0`** trên toàn bộ **5 bề mặt ứng dụng (`A1` Web Core, `A2` Mobile Responsive Web, `A3` Desktop `/desktop` & Electron, `A4` Mobile C# .NET 8 Avalonia, `A5` Customer Ticket Portal `/portal`)**:
1. **An ninh & Hợp đồng API (`A1-FEAT-01`, `A5-FEAT-01`, `A4-FEAT-01` API):** Khóa xác thực `POST /api/attachments`; xây `Scoped Public Upload Token` + `POST /api/upload/public` khôi phục đính kèm khách hàng trên `/portal`; chặn `VIEWER` sửa Ticket; dựng `src/middleware.ts` + bọc `withApiAuth` đủ `61/61` routes; fail-fast secrets ở production; lọc trắng giao thức chặn XSS `[text](javascript:...)` tại `rich-markdown.tsx`; bổ sung `GET /api/projects/[projectId]/tasks/[taskId]` (`405 → 200`) & đồng bộ `PATCH /api/notifications` (`404 → 200`) cho Mobile; gỡ `ignoreBuildErrors: true` đạt `tsc --noEmit = 0`.
2. **Design Tokens WCAG AA, Web/PWA & Portal UI/UX (`A1-UI/UX-01`, `A2-FEAT/UI-01`, `A3-UI-01`, `A5-UI-01`):** Đồng bộ `.dark` + `data-theme` tại `theme-context.tsx`; nâng `--kz-accent-strong: #D94814` (`4.62:1` AA) & tách `danger` `#DC2626`; sửa chữ trắng tàng hình trên `ticket-drawer.tsx` & `/portal/tickets/[trackingCode]`; thay toàn bộ `window.confirm` / `alert` bằng `KzConfirmPopover` + gắn đủ `<kbd>` Tooltips (Rule R14.2); sửa bảng `users/page.tsx` về `100% Auto-Size *` (Rule R14.3); nâng vùng chạm Mobile Web `≥ 44×44px` + chuẩn hóa `public/manifest.json`; đồng bộ Light/Dark & hộp thoại bắt buộc `cancelReason` trên `/desktop`.
3. **Native Electron & Mobile C# .NET 8 Avalonia (`A3-FEAT/UX-01`, `A4-FEAT/UI/UX-01`):** Bật `sandbox: true` + `contextIsolation: true` + whitelist `safeOpenExternal` trong `desktop/main.js` + System Tray single-instance; xóa mật khẩu ghi cứng trong `LoginView.axaml`, chuyển màu cứng sang `DynamicResource` trong `BrandTokens.axaml`/`AppStyles.axaml`, sửa lỗi chạm `ListBox` (`GOTCHAS G018`) và khởi tạo bộ test `Avalonia.Headless`.
4. **Kiểm toán, Kiểm thử Ứng dụng Thật & Hạ tầng CI/Docker (`Gate G0`):** Review code + quét `/security-audit-stride`; chạy app thật chụp screenshot phản biện `ux-ui-reflection` ∥ kiểm thử tự động `Vitest + Playwright + Avalonia.Headless`; sửa `Dockerfile` + `docker-compose.yml` (`healthy`), dựng GitHub Actions CI, khởi tạo chỉ mục 17 tài liệu SDLC (`Rule R13`) và ký nghiệm thu `GATE G0`.

## Nguồn yêu cầu
- Yêu cầu gốc: "thực hiện" → Xác nhận Pre-0a: Khởi tạo & triển khai code gói `PLAN-01` (`Wave 0 / Gate G0`) trên toàn bộ 5 bề mặt ứng dụng (`A1..A5`).
- Hồ sơ gốc đã duyệt: `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md`, `docs/architecture/ADR-002-market-leader-product-roadmap.md`, `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md`, `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md`.
- Workflow: `WF-FEATURE` (Execution Chain đụng Auth/Security/UI đa nền tảng)
- Agent chain: `TECH LEAD` → `SENIOR DEV` → (`JUNIOR DEV` ∥ `SENIOR DEV`) → `TECH LEAD (Review + STRIDE)` → (`UX-UI REFLECTION` ∥ `QA ENGINEER`) → `QA LEAD` → `DEVOPS ENGINEER` → `DEVOPS LEAD`

## Phases & Steps

> **Session isolation (GEMINI.md §16.5):** Mỗi bước ⬜/🔄 PHẢI chạy tách session qua `invoke_subagent`, tự cập nhật step file, xuất DOCX/PDF (Rule R1), commit đúng các file thuộc bước đó (KHÔNG `git add -A`, KHÔNG `git push`), rồi cập nhật đúng 1 dòng status ở bảng dưới đây.

### Phase 1: Đặc tả Thiết kế Kỹ thuật Chi tiết (`TDD`) cho Gói Wave 0
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 1.1 | Rà soát `git diff` hiện hữu, viết TDD chi tiết cho `Scoped Public Upload Token`, `middleware.ts` + ma trận `withApiAuth` đủ `61/61` routes, sửa 2 API Mobile (`405/404`), xử lý `tsc` và khóa ranh giới file cho Phase 2 | `tech-lead-exec` | ✅ | `steps/STEP-1.1-tl-wave0-tdd.md` | 2026-12-04 18:27 |

### Phase 2: Triển khai Mã nguồn trên Toàn bộ 5 Bề mặt Ứng dụng (`A1 → A5`)
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 2.1 | Thực thi `A1-FEAT-01`, `A5-FEAT-01` & phần API `A4-FEAT-01`: Khóa `POST /api/attachments`, xây `Scoped Public Upload Token` + `POST /api/upload/public`, chặn `VIEWER` sửa Ticket, `middleware.ts` + `withApiAuth` đủ `61/61` routes, khử XSS `rich-markdown.tsx`, mở `GET` Task & `PATCH` Notifications cho Mobile, gỡ `ignoreBuildErrors` đạt `tsc=0` + `Vitest` tests | `senior-developer` | ✅ | `steps/STEP-2.1-sd-backend-auth-portal-tsc.md` | 2026-12-04 18:54 |
| 2.2 | *(Song song `∥` với 2.3)* Thực thi `A1-UI/UX-01`, `A2-FEAT/UI-01`, `A3-UI-01`, `A5-UI-01`: Đồng bộ `.dark`, nâng `#D94814` AA & tách `danger #DC2626`, sửa chữ trắng `ticket-drawer.tsx`, thay `confirm/alert` bằng `KzConfirmPopover` + `<kbd>` R14.2, sửa `users/page.tsx` `Auto-Size *` R14.3, nâng vùng chạm `A2 ≥ 44px` + `manifest.json`, đồng bộ Light/Dark & `cancelReason` trên `/desktop` | `junior-developer` | ✅ | `steps/STEP-2.2-jd-web-pwa-portal-ui-tokens.md` | 2026-12-04 19:21 |
| 2.3 | *(Song song `∥` với 2.2)* Thực thi `A3-FEAT/UX-01` (Electron) & `A4-FEAT/UI/UX-01` (C# Avalonia): Bật `sandbox + contextIsolation + safeOpenExternal` & Tray single-instance trong `desktop/`; xóa pass cứng `LoginView.axaml`, chuyển sang `DynamicResource`, sửa chạm `ListBox` (`G018`), dựng `Avalonia.Headless` tests; sau khi hợp nhất chạy `/verify-pr` & cập nhật `CODE-GRAPH.md`/`.pdf` (Rule R3) | `senior-developer` | ✅ | `steps/STEP-2.3-sd-electron-avalonia-codegraph.md` | 2026-12-04 19:18 |

### Phase 3: Kiểm toán An ninh, Phản biện UI Thật, Kiểm thử E2E & Đóng Cổng `GATE G0`
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 3.1 | Code review toàn bộ PR Wave 0 (SOLID, Clean Code, Rule R9/R14, `/verify-pr` toàn `PASS`) + chạy bắt buộc `/security-audit-stride` (OWASP Top 10 + STRIDE) | `tech-lead-exec` | ✅ | `steps/STEP-3.1-tl-code-review-and-stride.md` | 2026-12-04 19:34 |
| 3.2 | *(Song song `∥` với 3.3)* Chạy app thật & Avalonia Headless: chụp screenshot thực tế Light & Dark trên 5 bề mặt (`A1..A5`), phản biện 4 trục R1–R4, kiểm chứng tương phản WCAG AA `≥ 4.5:1`, vùng chạm `≥ 44px` & Rule R14 | `ux-ui-reflection` | ✅ | `steps/STEP-3.2-uxr-real-app-visual-reflection.md` | 2026-12-04 20:00 |
| 3.3 | *(Song song `∥` với 3.2)* Chạy app thật & Automation E2E: thực thi `Vitest` + `Playwright` (`A2-UX-01` Mobile Ergonomics + `A5-UX-01` Portal Isolation & Scoped Upload) + `Avalonia.Headless`, verify thực tế `61/61` routes Auth, XSS, Electron Sandbox | `qa-engineer` | ✅ | `steps/STEP-3.3-qae-real-app-e2e-verification.md` | 2026-12-04 19:49 |
| 3.4 | Thẩm định bằng chứng kiểm thử P0 từ QA Engineer & UX-UI Reflection, ký biên bản QA Release Sign-off cho Wave 0 | `qa-lead` | ✅ | `steps/STEP-3.4-qal-p0-gate-signoff.md` | 2026-12-04 20:06 |
| 3.5 | Sửa `Dockerfile` (`chown /app/data`) & `docker-compose.yml` (`node fetch` healthcheck), dựng `.github/workflows/ci-gate-g0.yml`, khởi tạo chỉ mục 17 tài liệu SDLC (`Rule R13`) & kiểm chứng build/healthcheck | `devops-engineer` | ✅ | `steps/STEP-3.5-doe-docker-ci-and-sdlc-index.md` | 2026-12-04 20:25 |
| 3.6 | Thẩm định hạ tầng CI/Docker, đối soát 100% chỉ tiêu **Cổng `GATE G0` (`ADR-002`)** và ký biên bản nghiệm thu mở khóa sang `Wave 1` | `devops-lead` | ✅ | `steps/STEP-3.6-dol-gate-g0-approval.md` | 2026-12-04 20:38 |

## Artifacts dự kiến (tổng)
- [x] `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` (+ `.docx`, `.pdf`)
- [x] Mã nguồn Backend/Auth/Portal (`src/middleware.ts`, `src/lib/permissions-server.ts`, `61/61` routes `src/app/api/**`, `POST /api/upload/public`, `rich-markdown.tsx`, `next.config.ts`)
- [x] Mã nguồn UI/UX Web, PWA & Portal (`theme-context.tsx`, `globals.css`, `KzConfirmPopover`, `users/page.tsx`, `app-shell.tsx`, `ticket-drawer.tsx`, `/desktop`, `public/manifest.json`)
- [x] Mã nguồn Electron & C# Avalonia (`desktop/main.js`, `mobile/...`, `KztekWorkManagement.Mobile.HeadlessTests`) + `code-graph/CODE-GRAPH.md` (`.docx`, `.pdf`)
- [x] `docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md` (+ `.docx`, `.pdf`)
- [x] `docs/ux-review/UXR-wave0-gate-g0-2026-12-04.md` (+ screenshots thật + `.docx`, `.pdf`)
- [x] `docs/qa/QA-REPORT-wave0-gate-g0-2026-12-04.md` & `docs/qa/QA-SIGNOFF-wave0-gate-g0-2026-12-04.md` (+ `.docx`, `.pdf`)
- [x] `Dockerfile`, `docker-compose.yml`, `.github/workflows/ci-gate-g0.yml`, `docs/SDLC-INDEX.md` & `docs/deploy/DEPLOY-wave0-gate-g0-2026-12-04.md` (+ `.docx`, `.pdf`)

## Blockers
Không có

## Quyết định / Ghi chú tổng
- **Bảo toàn thay đổi hợp lệ sẵn có:** Kiểm tra kỹ `git diff` trên `src/app/api/attachments/*` và `src/app/api/board/route.ts` ở Bước 1.1 & 2.1 trước khi chỉnh sửa để tích hợp mượt mà, không làm mất logic hợp lệ đã có.
- **Tách ranh giới file khi chạy song song (`2.2 ∥ 2.3` và `3.2 ∥ 3.3`):** Bước 2.2 chỉ sửa trong `src/` & `public/manifest.json`; Bước 2.3 chỉ sửa trong `desktop/` & `mobile/` (sau khi 2.2 hoàn tất mới chạy `/verify-pr` tổng và cập nhật `CODE-GRAPH`). Các nhánh chạy song song dùng `--no-pdf` và để Dispatcher đồng bộ `PLAN-MASTER.md` + `git commit` tránh xung đột khóa `.git/index.lock` & Word COM.
- **Quy tắc R1, R3, R9, R14:** Mọi file `.md` tạo/sửa phải chạy `python scripts/md_to_docx_kztek.py`; cập nhật code cấu trúc/API bắt buộc cập nhật `code-graph/CODE-GRAPH.md` + `.pdf`; tuân thủ R9 & R14 trên mọi giao diện đụng tới.

## Lịch sử cập nhật
| Ngày | Cập nhật | Agent |
|------|----------|-------|
| 2026-12-04 | User xác nhận `ok`, khởi tạo `PLAN-MASTER.md` và 10 step files cho gói `PLAN-01` (`Wave 0 / Gate G0`) | task-planner |
| 2026-12-04 18:27 | Hoàn thành Bước 1.1: Xuất bản `TDD-wave0-security-portal-and-ui-tokens-2026-12-04` (`.md`, `.docx`, `.pdf` + 2 sơ đồ `300 DPI`) và bàn giao sang Bước 2.1 | tech-lead-exec |
| 2026-12-04 18:54 | Hoàn thành Bước 2.1: Cứng hóa Zero-Trust `middleware.ts` + `65/65` API routes, `Scoped Public Upload Token` + `Magic Bytes`, khử XSS `rich-markdown.tsx`, mở 2 API Mobile (`200 OK`), gỡ `ignoreBuildErrors` (`tsc=0`, `Vitest 26/26 PASS`) | senior-developer |
| 2026-12-04 19:21 | Hoàn thành Bước 2.2 (`∥`): Đồng bộ `.dark` + WCAG AA Tokens (`4.62:1`), xóa `35/35` `confirm/alert`, bảng `users` `Auto-Size *` R14.3, Mobile `≥ 44px`, Portal & `/desktop` Light/Dark + `cancelReason` | junior-developer |
| 2026-12-04 19:18 | Hoàn thành Bước 2.3 (`∥`): Cứng hóa Electron (`sandbox + safeOpenExternal`), sửa Mobile Avalonia (sạch pass cứng, `DynamicResource`, `G012/G018`, `HeadlessTests 5/5 PASS`) & cập nhật `CODE-GRAPH` v2.5 | senior-developer |
| 2026-12-04 19:34 | Hoàn thành Bước 3.1: Ký `APPROVED` Code Review & OWASP/STRIDE Audit (`10/10 Pass`, gỡ `src/proxy.ts` xung đột giúp `npm run build` xanh `39/39` trang, `41/41` tests PASS) và xuất bản `REVIEW-wave0-stride-audit-2026-12-04` | tech-lead-exec |
| 2026-12-04 20:00 | Hoàn thành Bước 3.2 (`∥`): Khảo sát app thật & Avalonia Skia (`30/30` ảnh Light/Dark, `9.48/10 PASS`, WCAG AA `4.62:1`, `TicketDrawer` `15.33:1`, `users` `0px` tràn) và xuất bản `UXR-wave0-gate-g0-2026-12-04` | ux-ui-reflection |
| 2026-12-04 19:49 | Hoàn thành Bước 3.3 (`∥`): Thực thi `Playwright E2E` (`5/5 PASS` cổng `3011`) + `Vitest` (`36/36`) + `Avalonia Headless` (`5/5`) = **`46/46 PASS`**, dọn sạch `COUNT([TEST])=0` và xuất bản `QA-REPORT-wave0-gate-g0-2026-12-04` | qa-engineer |
| 2026-12-04 20:06 | Hoàn thành Bước 3.4: Thẩm định độc lập bằng chứng 3 tầng (`46/46 PASS`) & mẫu ảnh thật Light/Dark (`Rule R14.1–R14.3 PASS`, `P0=0`, `P1=0`), ký `APPROVED` biên bản `QA-SIGNOFF-wave0-gate-g0-2026-12-04` (+ `.docx`, `.pdf`) và bàn giao điều kiện Nginx `/uploads/` sang Bước 3.5 | qa-lead |
| 2026-12-04 20:25 | Hoàn thành Bước 3.5: Sửa `Dockerfile` & `docker-compose.yml` (`chown /app/data` & `portal-quarantine`, Node 20 `fetch` healthcheck `Exit 0`), dựng `infra/nginx/kztek-work-standalone.conf` (khép kín `RISK-G0-01`), tạo `.github/workflows/ci-gate-g0.yml` 3 tầng, xuất bản `docs/SDLC-INDEX.md` (`01_VS → 17_Admin_Guide`), `INFRA-wave0-docker-and-ci-2026-12-04` & `CODE-GRAPH` v2.5.2 | devops-engineer |
| 2026-12-04 20:38 | Hoàn thành Bước 3.6 & Đóng `PLAN-01` (`status: done`): Thẩm định Two-Eyes toàn bộ IaC/Nginx/CI/Rollback (`< 3 phút`), đối soát `16/16` chỉ tiêu `GATE G0` (`ADR-002`) đạt `100% PASS`, xuất bản `DEPLOY-wave0-gate-g0-2026-12-04` (+ `.docx`, `.pdf`) và ký phê duyệt **`GATE G0 PASSED — UNLOCK WAVE 1 (PLAN-02..05)`** | devops-lead |

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
**Cách đọc nhanh:** đọc MASTER trước → nếu cần chi tiết bước cụ thể mới mở step file tương ứng.
