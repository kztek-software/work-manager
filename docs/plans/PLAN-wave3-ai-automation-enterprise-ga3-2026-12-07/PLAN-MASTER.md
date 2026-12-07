---
task: wave3-ai-automation-enterprise-ga3
created: 2026-12-07
updated: 2026-12-08
status: done
workflow: WF-FEATURE
priority: P1
---

# PLAN MASTER: Thực Thi Toàn Bộ 3 Gói Wave 3 (`PLAN-09` + `PLAN-10` + `PLAN-11` = `310 MD`) & Đóng Cổng Phát Hành Thương Mại `GATE G3 — KZTEK Work OS 3.0 GA`

> File này CHỈ chứa tổng quan + trạng thái. Chi tiết từng bước (mô tả đầy đủ, Definition of Done, Handoff Payload, artifact chi tiết) nằm ở `steps/STEP-[N.M]-[tên].md` tương ứng — xem cột "Step file" bên dưới.

## Mô tả
Triển khai trọn vẹn 3 gói cuối cùng của **Làn sóng 3 (`Wave 3`: `PLAN-09: 124 MD` + `PLAN-10: 68 MD` + `PLAN-11: 118 MD` = `310 Man-Days`, mức ưu tiên `P1`)** đã được mở khóa sau biên bản phát hành `DEPLOY-wave2-gate-g2-2026-12-07.md`, hoàn thiện tích lũy **`1.040 / 1.040 MD` (`100%`)** phủ trọn 5 bề mặt sản phẩm (`A1..A5`) và chốt hạ **Cổng Nghiệm Thu Phát Hành Thương Mại `GATE G3 — KZTEK Work OS 3.0 GA`**:

1. **Gói `PLAN-09` — Sovereign AI Copilot (`Ollama LAN 0-Byte Egress`), Hybrid RAG `pgvector`, Voice-to-Task & AI Portal Deflection/Triage (`124 MD` — `A1-FEAT-07`, `A1-UX-04 [26 MD]`, `A4-FEAT-04 [10 MD]`, `A4-UI-04`, `A5-FEAT-04`, `A5-UI-04`):**
   - Kiến trúc `IAIProviderAdapter` hỗ trợ 3 chế độ (`OllamaVllmLocalAdapter` LAN `0-byte Egress` `BR-11`, `CloudLlmAdapter` tùy chọn, `LocalHeuristicAdapter` dự phòng không cần GPU), kèm chốt chặn `Sovereign Egress Guard`, `Zod Output Validator` và `CircuitBreaker 8s` (`EC-08`).
   - Kho tri thức `Hybrid RAG` (`AiDocumentChunk` + `pgvector HNSW` hoặc Fallback FTS tiếng Việt khi môi trường không có extension) bắt buộc tiền lọc SQL RBAC `FieldPolicyGuard.buildAiWhereClause(user)` (`EC-05`, `0%` rò rỉ chéo dự án/ghi chú nội bộ `BR-16`).
   - Trọn bộ kỹ năng AI có kiểm soát `Human-in-the-Loop` (`AiPreviewDiffCard`, phím `Enter/Esc` `BR-12`): bóc tách `WBS`, tóm tắt chuỗi bình luận, dự báo rủi ro Sprint, lọc tự nhiên `Ctrl+K` sinh `Filter Chips`, `Faster-Whisper` Voice-to-Task (`10s` hiện trường), `AI Smart Deflection` (`CLS = 0.00` trên `/portal`) và `AI Auto-Triage` cảnh báo vé trùng `≥ 85%`.

2. **Gói `PLAN-10` — No-Code Visual Automation Engine & Desktop OS Tools (`68 MD` — `A1-UI-06 [14 MD]`, `A3-FEAT-04`, `A3-UI-04`, `A3-UX-04`):**
   - Động cơ `No-Code Automation` (`AutomationRule` + `AutomationExecutionLog`, kiến trúc `When – If – Then`, chặn vòng lặp vô hạn `hopCount ≤ 3`) và giao diện `Visual Automation Builder` kèm `12` mẫu tự động hóa 1 chạm.
   - Công cụ hệ điều hành `A3 Desktop` (`desktop/` Electron): phím tắt toàn cục `globalShortcut` `Ctrl+Alt+Space` (`Global Quick-Capture < 100ms` với `Smart Tokens`), `Ctrl+Alt+B` (`desktopCapturer` + `Screen-Clipping Annotator` + công cụ `Blur` che mật khẩu tạo Bug `≤ 3s` `US-007`), cấu hình đóng gói doanh nghiệp ký số `NSIS/MSI`.
   - Gỡ bỏ hoàn toàn phụ thuộc `node_modules` trong `windows-tools/KztekWorkApp.cs`, nâng cấp hộp thoại cấu hình `ServerUrl` Windows Forms sử dụng **100% thư viện `KztekComponent` (Rule R9)**.

3. **Gói `PLAN-11` — Executive Portfolio `100+` Dự Án, Company OKRs, Enterprise Security (`2FA/SSO/AuditLog/Remote Wipe`), QR Hub & 17 Tài Liệu SDLC (`118 MD` — `A1-FEAT-08`, `A1-UI-06 [14 MD]`, `A1-UX-04 [20 MD]`, `A2-FEAT/UI/UX-04`, `A4-FEAT-04 [6 MD]`, `A4-UX-04`, `A5-UX-04`):**
   - Động cơ sức khỏe `100+` dự án (`BR-17` `GREEN/AMBER/RED` `API P95 < 120ms`), cây `Company OKRs` (`CompanyOkr` + `OkrKeyResult` + `OkrProjectLink`), xuất Báo cáo Giao ban 1 chạm (`DOCX/PDF/XLSX`), `Mobile Executive Digest` (`A2`), đồng bộ lịch 2 chiều `Google Calendar / Microsoft Outlook` (`CalendarSyncConnection`) và bản tin `AI Weekly SLA & CSAT Briefing`.
   - Bảo mật cấp doanh nghiệp chuẩn **`OWASP ASVS Level 2`**: `FieldPolicyGuard` cắt bỏ `costRate`/`budgetHours` & che số điện thoại `0904***889` (`US-012`), `TOTP 2FA` (`UserTwoFactor`), `OIDC/SAML/LDAP SSO` (`SsoProviderConfig`), nhật ký `SecurityAuditLog` dùng **`SHA-256 Hash Chain` bất biến** (Trigger PG17 cấm cứng `UPDATE/DELETE/TRUNCATE`), cơ chế `Remote Wipe` (`DeviceRemoteWipeToken` + `EC-11` `403 ACCOUNT_DEACTIVATED` xóa sạch SQLite & ảnh đệm trên `A4` Avalonia), và trang Web `/mobile` **QR Hub Tải `.apk` & Cấu hình nhanh LAN**.
   - Hoàn thiện đủ **17/17 tài liệu SDLC (`docs/SDLC-INDEX.md` v2.0)**, `code-graph/CODE-GRAPH.md` (`v3.3`), diễn tập `Restore Drill` và phê duyệt phát hành thương mại **`KZTEK Work OS 3.0 GA`**.

## Nguồn yêu cầu
- Yêu cầu gốc: Thực thi trọn bộ 3 gói Wave 3 (`PLAN-09` + `PLAN-10` + `PLAN-11` = `310 MD`) tối ưu chạy song song (`∥`) hướng tới đóng cổng **`GATE G3 — Work OS 3.0 GA`**.
- Hồ sơ gốc đã duyệt:
  - `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.md` (Handoff Payload mở khóa `PLAN-09`, `PLAN-10`, `PLAN-11`; nền móng `167` tests CI `GATE G2`, `111/111` Zero-Trust routes, `OpenAPI 3.1.0` `45` schemas / `26` paths, `83/83` files `< 300` dòng, `QAL-NOTE-G2-01` & `UXR-NOTE-G2-01..03`).
  - `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (§7.3 tiêu chí cứng `GATE G3` & Chương 8 bảng `PLAN-09..11`).
  - `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` (`EPIC-06`, `EPIC-07`, `EPIC-08`, `EPIC-09`, `EPIC-10`, `EPIC-11`, `EPIC-12`, `BR-11..17`, `EC-05`, `EC-08`, `EC-11`, `US-006`, `US-007`, `US-012`).
  - `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` (Design Tokens Light/Dark/Solar, Rule R9/R14/§20.4).
- Workflow: `WF-FEATURE` (Full-Stack PG17 Migration + Sovereign AI + Automation + Enterprise Security + Multi-App `A1..A5` + `OWASP ASVS L2 / STRIDE` + `UX-UI Reflection` + E2E/Security/Load Benchmark + `17` tài liệu SDLC + `QA Lead Sign-off` + `DevOps Lead GA Release Approval`).
- Agent chain tối ưu song song (`∥`):
  - `1.1 TECH LEAD (TDD & Schema PG17 Wave 3)`
  - `2.1 SENIOR DEV (Migration PG17 Wave 3 + Sovereign AI PLAN-09)`
  - `2.2 SENIOR DEV (Portfolio/OKRs/2FA/SSO/AuditLog PLAN-11)` **`∥`** `2.3 SENIOR DEV (Automation Engine + Desktop OS Tools PLAN-10)`
  - `3.1 JUNIOR DEV (Web A1 + Mobile Web A2 + Portal A5 UI)` **`∥`** `3.2 SENIOR DEV (Avalonia A4 Voice/RemoteWipe/Portfolio + Web /mobile QR Hub)`
  - `4.1 TECH LEAD (Review + OpenAPI 0-Drift + OWASP ASVS L2 / STRIDE)`
  - `4.2 UX-UI REFLECTION (:3017)` **`∥`** `4.3 QA ENGINEER (E2E + Security + Load :3018)`
  - `4.4 QA LEAD (Gate G3 GA Sign-off)` → `4.5 DEVOPS ENGINEER (CI G3 + 17 SDLC Docs + Restore Drill)` → `4.6 DEVOPS LEAD (Work OS 3.0 GA Release Approval)`.

## Phases & Steps

> **Session isolation (Rule R10, R11, R12 — `GEMINI.md §16.5`):** Mỗi bước ⬜/🔄 chạy tách session qua `invoke_subagent`, tự cập nhật step file (kèm Handoff Payload 3 khóa `do_not_redo`, `watch_out`, `next_inputs`), xuất `.docx` (Rule R1), commit đúng các file thuộc bước đó (KHÔNG `git add -A`, KHÔNG `git push`), rồi cập nhật đúng 1 dòng status ở bảng dưới đây.

### Phase 1: TDD & Schema PostgreSQL 17 Hợp Nhất Wave 3
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 1.1 | Thiết kế `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (+ `.docx`, `.pdf` + 2 sơ đồ `300 DPI`) cho Migration PG17 hợp nhất Wave 3 + `down.sql` 1:1 (`AiDocumentChunk`, `AutomationRule` + `AutomationExecutionLog`, `CompanyOkr` + `OkrKeyResult` + `OkrProjectLink`, `UserTwoFactor`, `SsoProviderConfig`, `SecurityAuditLog` `SHA-256 Hash Chain` + Trigger cấm `UPDATE/DELETE/TRUNCATE`, `CalendarSyncConnection`, `DeviceRemoteWipeToken`), kiến trúc `Sovereign AI Copilot`, `Visual Automation`, `Desktop OS Tools` (WinForms `KztekComponent` R9), `Executive Portfolio & OKRs`, `2FA/SSO`, `Remote Wipe` & File Ownership Matrix không chồng chéo cho `2.2 ∥ 2.3`, `3.1 ∥ 3.2`, `4.2 ∥ 4.3` | `tech-lead-exec` | ✅ | `steps/STEP-1.1-tl-wave3-ga-tdd-and-schema.md` | 2026-12-07 23:47 |

### Phase 2: Migration PG17 Wave 3 + Parallel Backend (`2.1` → `2.2 ∥ 2.3`)
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 2.1 | Áp Migration PG17 hợp nhất Wave 3 lên `WorkingManager` + `npx prisma generate` (1 lần duy nhất) + dọn `QAL-NOTE-G2-01` (`globals.css:734` `!important` → `0`) + **`PLAN-09` Backend (`Sovereign AI Copilot`)**: `IAIProviderAdapter` (`OllamaVllmLocalAdapter`, `CloudLlmAdapter`, `LocalHeuristicAdapter`), `Sovereign Egress Guard` (`0-byte` ngoài LAN `BR-11`), `Hybrid RAG` tiền lọc SQL `FieldPolicyGuard.buildAiWhereClause(user)` (`EC-05`), API bóc tách `WBS`, tóm tắt bình luận, dự báo rủi ro Sprint, lọc tự nhiên `Ctrl+K`, `Faster-Whisper` Voice-to-Task, `AI Smart Deflection` & `AI Auto-Triage` (`≥ 85%`), `Zod Output Validator` + `CircuitBreaker 8s` (`EC-08`) | `senior-developer` | ✅ | `steps/STEP-2.1-sd-pg17-wave3-migration-and-sovereign-ai.md` | 2026-12-07 23:59 |
| 2.2 | **`PLAN-11` Backend (`∥ 2.3`):** Động cơ sức khỏe `100+` dự án (`BR-17` `GREEN/AMBER/RED` `< 120ms`), cây `Company OKRs`, `FieldPolicyGuard` cắt bỏ `costRate`/`budgetHours` & che số `0904***889` (`US-012`), `TOTP 2FA`, `OIDC/SAML/LDAP SSO`, `SecurityAuditLog` `SHA-256 Hash Chain` bất biến (Trigger DB cấm `UPDATE/DELETE/TRUNCATE`), `Remote Wipe` (`EC-11` `403 ACCOUNT_DEACTIVATED`), `Google/Outlook` iCal/OAuth2 sync & `AI Weekly SLA Briefing` | `senior-developer` | ✅ | `steps/STEP-2.2-sd-portfolio-okrs-2fa-sso-auditlog.md` | 2026-12-08 00:09 |
| 2.3 | **`PLAN-10` Backend + `A3` OS Tools (`∥ 2.2`):** Động cơ `No-Code Automation` (`When – If – Then`, `hopCount ≤ 3`), `desktop/` Electron (`globalShortcut` `Ctrl+Alt+Space < 100ms`, `Ctrl+Alt+B` `desktopCapturer` + `Screen-Clipping Annotator` + Blur tạo Bug `≤ 3s`, cấu hình `NSIS/MSI`), gỡ phụ thuộc `node_modules` ở `windows-tools/KztekWorkApp.cs` chuẩn **`KztekComponent` (Rule R9)** | `senior-developer` | ✅ | `steps/STEP-2.3-sd-automation-engine-and-desktop-os-tools.md` | 2026-12-08 00:09 |

### Phase 3: Parallel Multi-App Wave 3 UI (`3.1 ∥ 3.2`)
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 3.1 | **Web `A1` + Mobile Web `A2` + Portal `A5` Wave 3 UI (`∥ 3.2`, `< 280 dòng/file`, `0` `!important`, dọn `UXR-NOTE-G2-01..03`):** `Sovereign Shield Badge` + `AiPreviewDiffCard` (`Enter/Esc` `BR-12`) + `Ctrl+K` NLP `Filter Chips` + `Visual Automation Builder` (`12` mẫu 1 chạm) + `Executive Portfolio & OKR Command Center` + Xuất Báo cáo Giao ban 1 chạm (`DOCX/PDF/XLSX`) + `Mobile Executive Digest` (`A2`) + `AI Smart Deflection Bar` (`CLS = 0.00`) & `AI Triage` (`/portal` `A5`) + bảng phím tắt (`?`) | `junior-developer` | ✅ | `steps/STEP-3.1-jd-ai-automation-portfolio-and-portal-ui.md` | 2026-12-08 00:23 |
| 3.2 | **`A4` Native Mobile Avalonia Wave 3 + Web `/mobile` QR Hub (`∥ 3.1`):** `AI Voice Sheet` (`10s`), `RemoteWipeService` xóa sạch SQLite & ảnh đệm khi `403 ACCOUNT_DEACTIVATED` (`EC-11`), `MobilePortfolioView` chuẩn R14 HotKeys, `QrServerOnboardingView`, `Mobile.HeadlessTests` PASS 100% + Web `/mobile` **QR Hub Tải `.apk` & Cấu hình nhanh LAN** | `senior-developer` | ✅ | `steps/STEP-3.2-sd-avalonia-voice-remotewipe-and-qr-hub.md` | 2026-12-08 00:23 |

### Phase 4: Review, Parallel Reflection/E2E & Đóng Cổng `GATE G3 — Work OS 3.0 GA`
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 4.1 | Code Review toàn diện, hợp nhất `api-auth-coverage` + `OpenAPI 3.1.0` `0-drift`, `/verify-pr` & kiểm toán **`OWASP ASVS Level 2` / `STRIDE`** (`0-byte Egress`, `RAG RBAC`, `FieldPolicyGuard`, `SecurityAuditLog` bất biến, `2FA/SSO`, `Remote Wipe`) | `tech-lead-exec` | ✅ | `steps/STEP-4.1-tl-review-and-asvs-l2-stride-g3.md` | 2026-12-08 00:30 |
| 4.2 | Chụp ảnh Light/Dark/Solar 5 bề mặt Wave 3 (`:3017`) + `Avalonia Headless`, phản biện trực quan 4 trục R1–R4 (`∥ 4.3`) | `ux-ui-reflection` | ✅ | `steps/STEP-4.2-uxr-wave3-ga-visual-reflection.md` | 2026-12-08 00:53 |
| 4.3 | Viết & chạy `tests/e2e/wave3-gate-g3-ga.spec.ts` (`:3018`) + trọn bộ hồi quy `G0 + PLAN-02 + G1 + G2 + G3` + benchmark `100+` dự án `< 120ms`, `0-byte Egress`, `0%` rò rỉ `FieldPolicyGuard`/`RAG`, `SecurityAuditLog` chặn `DELETE`, `Remote Wipe`, `Vitest` + `dotnet test`, `COUNT([TEST]) = 0` (`∥ 4.2`) | `qa-engineer` | ✅ | `steps/STEP-4.3-qae-wave3-e2e-security-and-load-g3.md` | 2026-12-08 00:53 |
| 4.4 | Thẩm định độc lập **`GATE G3 — GA 3.0`**, xác nhận `P0 = P1 = 0`, ký `docs/qa/QA-SIGNOFF-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}` | `qa-lead` | ✅ | `steps/STEP-4.4-qal-wave3-g3-ga-signoff.md` | 2026-12-08 00:59 |
| 4.5 | Nâng cấp CI `GATE G3 GA`, xuất `docs/deploy/INFRA-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}` (kèm `down.sql` `1:1` + `Restore Drill`), đồng bộ đủ **17 tài liệu SDLC (`docs/SDLC-INDEX.md` v2.0)** & `code-graph/CODE-GRAPH.md` (`v3.3`) | `devops-engineer` | ✅ | `steps/STEP-4.5-doe-ci-g3-sdlc17-and-restore-drill.md` | 2026-12-08 01:07 |
| 4.6 | Thẩm định `Two-Eyes` đối xứng Migration/Rollback PG17 Wave 3 & đóng Cổng **`GATE G3 — Work OS 3.0 GA`**, xuất `docs/deploy/DEPLOY-work-os-3.0-ga-2026-12-07.{md,docx,pdf}` & đóng `PLAN-MASTER.md` (`status: done`) | `devops-lead` | ✅ | `steps/STEP-4.6-dol-work-os-30-ga-release-approval.md` | 2026-12-08 01:12 |

## Artifacts dự kiến (tổng)
- [x] `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.{md,docx,pdf}` + 2 sơ đồ kiến trúc `300 DPI`
- [x] `prisma/schema.prisma` + Migration PostgreSQL 17 hợp nhất Wave 3 (`migration.sql` + `down.sql` đối xứng `1:1`) + `public/openapi.json` (`OpenAPI 3.1.0` `0-drift`)
- [x] Backend `PLAN-09` (`Sovereign AI Copilot`): `IAIProviderAdapter` (`OllamaVllmLocalAdapter`, `CloudLlmAdapter`, `LocalHeuristicAdapter`), `Sovereign Egress Guard`, `Hybrid RAG` tiền lọc `FieldPolicyGuard`, API `WBS`, tóm tắt bình luận, dự báo rủi ro Sprint, `Ctrl+K` NLP, `Faster-Whisper`, `AI Smart Deflection/Triage`, `Zod Output Validator`, `CircuitBreaker 8s`
- [x] Backend `PLAN-11` (`Enterprise & Portfolio`): `Portfolio` `100+` dự án (`BR-17` `< 120ms`), `Company OKRs`, `FieldPolicyGuard` masking (`US-012`), `TOTP 2FA`, `OIDC/SAML/LDAP SSO`, `SecurityAuditLog` `SHA-256 Hash Chain` + Trigger PG17 cấm `UPDATE/DELETE/TRUNCATE`, `Remote Wipe` (`EC-11`), `Google/Outlook` sync & `AI Weekly SLA Briefing`
- [x] Backend `PLAN-10` + `A3` OS Tools: `No-Code Automation Engine` (`When – If – Then`, `hopCount ≤ 3`), Electron `Ctrl+Alt+Space < 100ms` & `Ctrl+Alt+B` `Screen-Clipping Annotator` + `Blur` (`≤ 3s`), cấu hình `NSIS/MSI`, `windows-tools/KztekWorkApp.cs` sạch `node_modules` chuẩn `KztekComponent` (Rule R9)
- [x] UI Wave 3 (`A1`, `A2`, `A5` `< 280 dòng/file`, `0` `!important`): `Sovereign Shield Badge`, `AiPreviewDiffCard`, `Ctrl+K` NLP `Filter Chips`, `Visual Automation Builder` (`12` mẫu), `Executive Portfolio & OKR Command Center`, Báo cáo Giao ban 1 chạm (`DOCX/PDF/XLSX`), `Mobile Executive Digest`, `AI Smart Deflection Bar` (`CLS = 0.00`), `AI Triage`, bảng phím tắt (`?`)
- [x] `A4` Native Mobile Avalonia Wave 3 + Web `/mobile` QR Hub: `AI Voice Sheet` (`10s`), `RemoteWipeService` (`EC-11`), `MobilePortfolioView` (R14 HotKeys), `QrServerOnboardingView`, `Mobile.HeadlessTests` PASS 100% + `/mobile` QR Hub
- [x] `docs/tech/REVIEW-wave3-g3-asvs-l2-stride-2026-12-07.{md,docx,pdf}` (Bước 4.1) & `docs/qa/UX-REFLECTION-wave3-ga-2026-12-07.{md,docx,pdf}` (Bước 4.2)
- [x] `tests/e2e/wave3-gate-g3-ga.spec.ts`, `docs/qa/QA-REPORT-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}` & `docs/qa/QA-SIGNOFF-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`
- [x] `.github/workflows/ci-gate-g0.yml` (`GATE G3 GA`), `docs/deploy/INFRA-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`, `docs/SDLC-INDEX.{md,docx,pdf}` (`v2.1` — đủ `17/17` tài liệu SDLC), `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v3.3`) & `docs/deploy/DEPLOY-work-os-3.0-ga-2026-12-07.{md,docx,pdf}`

## Blockers
Không có

## Quyết định / Ghi chú tổng
- **Gộp Migration PostgreSQL 17 Wave 3 chạy 1 lần duy nhất ở Bước `2.1`:** Toàn bộ 10 bảng mới + Trigger chống sửa/xóa `SecurityAuditLog` + chỉ mục PG17 Wave 3 được đóng gói vào đúng 1 migration hợp nhất kèm `down.sql` đối xứng `1:1`; chỉ chạy `npx prisma generate` duy nhất 1 lần ở Bước `2.1` để tránh lỗi khóa tệp `.dll` Prisma trên Windows.
- **Tối ưu song song hóa an toàn (`CORE.md §7b`):** Thiết kế 3 cặp chạy song song hoàn toàn độc lập về phạm vi file và cổng kiểm thử: **`2.2 ∥ 2.3`** (Backend `PLAN-11` song song Backend `PLAN-10` + `A3` Desktop/WinForms), **`3.1 ∥ 3.2`** (Web `A1/A2/A5` UI song song `A4` Avalonia + `/mobile` QR Hub), và **`4.2 ∥ 4.3`** (`UX-UI Reflection` cổng `:3017` song song `QA Engineer` E2E/Load cổng `:3018`). Không cặp nào có quan hệ review/approve chéo (bảo toàn Two-Eyes Principle Rule R4).
- **Hợp nhất `api-auth-coverage` & `OpenAPI 3.1.0` tại Bước `4.1`:** Để cặp `2.2 ∥ 2.3` không đụng chung file `src/contracts/openapi-generator.ts` hay `tests/unit/api-auth-coverage.test.ts`, mỗi bước `2.1`, `2.2`, `2.3` khai báo contract riêng biệt theo File Ownership Matrix của TDD Bước `1.1`, sau đó Tech Lead hợp nhất và khóa `0-drift` toàn cục ở Bước `4.1`.
- **Ngưỡng đóng Cổng `GATE G3 — Work OS 3.0 GA` bất biến (`MASTER-PLAN §7.3`):** `0-byte` rò rỉ ra Internet ở chế độ `Sovereign AI Local Only` (`BR-11`); `0%` rò rỉ dữ liệu chéo dự án qua `RAG` (`EC-05`) & `FieldPolicyGuard` (`US-012`); `SecurityAuditLog` bất biến (Trigger PG17 chặn `UPDATE/DELETE/TRUNCATE`); benchmark `100+` dự án đạt `API P95 < 120ms`; `Ctrl+Alt+Space < 100ms` & `Ctrl+Alt+B ≤ 3s`; `KztekWorkApp.cs` sạch `node_modules` chuẩn `KztekComponent` (R9); `Remote Wipe` xóa sạch `100%` SQLite & ảnh đệm khi `403 ACCOUNT_DEACTIVATED` (`EC-11`); đạt `100% OWASP ASVS Level 2 / STRIDE`; đủ **17/17 tài liệu SDLC** chuẩn R13/R15; `0` `!important` (`QAL-NOTE-G2-01` = 0), `0` file UI ≥ 300 dòng, `P0 = P1 = 0`, `COUNT([TEST]) = 0`.
- **Quy tắc xuất bản & Git (`Rule R1, R3, R10, G024`):** Mọi file `.md` xuất `.docx` qua `scripts/md_to_docx_kztek.py`; tuyệt đối tuân thủ `GOTCHAS G024` (cấm thẻ ngắt dòng HTML, cấm ký tự pipe thoát trong bảng, cấm công thức LaTeX thô — chỉ dùng Unicode chuẩn); KHÔNG `git add -A` và KHÔNG `git push`.

## Lịch sử cập nhật
| Ngày | Cập nhật | Agent |
|------|----------|-------|
| 2026-12-07 | Khởi tạo thư mục kế hoạch chuẩn `Rule R12` gồm `PLAN-MASTER.md` và 12 step files tối ưu chạy song song (`2.2 ∥ 2.3`, `3.1 ∥ 3.2`, `4.2 ∥ 4.3`) cho trọn bộ Wave 3 (`PLAN-09: 124 MD` + `PLAN-10: 68 MD` + `PLAN-11: 118 MD` = `310 MD`) hướng tới đóng cổng **`GATE G3 — Work OS 3.0 GA`** | task-planner |
| 2026-12-07 | Hoàn tất Bước `1.1`: Xuất bản `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.{md,docx,pdf}` + 2 sơ đồ `300 DPI`, chốt Migration PG17 hợp nhất Wave 3 (`11` bảng mới + Trigger bất biến `SecurityAuditLog` + `down.sql` `1:1`) & File Ownership Matrix không chồng chéo cho `2.2 ∥ 2.3`, `3.1 ∥ 3.2`, `4.2 ∥ 4.3` | tech-lead-exec |
| 2026-12-07 | Hoàn tất Bước `2.1`: Áp Migration PG17 hợp nhất Wave 3 (`48` bảng + Trigger `kz_prevent_audit_log_mutation` + `down.sql` `1:1`), `npx prisma generate` 1 lần duy nhất, dọn `QAL-NOTE-G2-01` (`0` `!important`), dựng `FieldPolicyGuard` & toàn bộ Backend `PLAN-09` (`10` API routes, `17/17` Vitest PASS, `tsc = 0`, `npm run build = 0`) | senior-developer |
| 2026-12-08 | Hoàn tất Bước `2.2 ∥ 2.3` (`433cba2`) & `3.1 ∥ 3.2` (`41a5e28`) và Bước `4.1`: Hợp nhất `OpenAPI 3.1.0` (`88` schemas / `45` paths `0-drift`), Zero-Trust `144/144` routes (`124` `withApiAuth` + `20` public), vá `TL-FIX-G3-01` (SSRF Cloud Metadata) & `TL-FIX-G3-02` (SSO SAML/LDAP Anti-CSRF + Rate Limit), `/verify-pr` `100% PASS` (`tsc=0`, `build=0`, `Vitest 27/27 — 183/183 PASS`, `.NET 8 Avalonia 21/21 PASS`, `0 !important`, `0` file UI ≥ 300 dòng), xuất `docs/tech/REVIEW-wave3-g3-asvs-l2-stride-2026-12-07.{md,docx,pdf}` & mở khóa `4.2 ∥ 4.3` | tech-lead-exec |
| 2026-12-08 | Hoàn tất Bước `4.2 ∥ 4.3` + Vòng 2 Vá `5/5` Lỗi & Tái Kiểm Chứng (`UXR-BUG-G3-01..03`, `QA-BUG-G3-01..02`): đạt **`229/229` (`100%`) PASS** (`25/25` Playwright E2E gồm `G0 + PLAN-02 + G1 + G2 + G3`, `183/183` Vitest, `21/21` Avalonia Headless, Portfolio `103` dự án `P95 = 14.39ms < 120ms`), chụp lại & soi mắt thật `8` ảnh Light/Dark đạt `4/4` trục R1–R4 PASS (`P0 = P1 = P2 = P3 = 0`, `PORT_3018_ACTIVE = 0`, `COUNT([TEST]) = 0`), xuất bản đủ `.docx/.pdf` cho `UX-REFLECTION` & `QA-REPORT`, mở khóa QA Lead (`Bước 4.4`) | senior-developer |
| 2026-12-08 | Hoàn tất Bước `4.4`: Kiểm chứng độc lập `Rule R4 & R5` (`Vitest 183/183`, `Avalonia 21/21`, PG17 `48` bảng + 2 Trigger `SecurityAuditLog` active `O` + `COUNT([TEST]) = 0`, `0` `!important`, `0/20` UI Wave 3 ≥ 300 dòng, `WINFORMS_NODE_REFS = 0`, `OpenAPI 3.1.0` `88` schemas / `45` paths, `ACTIVE_TEST_PORTS = 0`, `P0 = P1 = P2 = P3 = 0`), ký duyệt **`✅ GO / GATE G3 — WORK OS 3.0 GA QA RELEASE SIGN-OFF APPROVED`**, xuất `docs/qa/QA-SIGNOFF-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}` & mở khóa DevOps Engineer (`Bước 4.5`) | qa-lead |
| 2026-12-08 | Hoàn tất Bước `4.5`: Nâng cấp CI `.github/workflows/ci-gate-g0.yml` khóa Cổng **`GATE G3 GA`** (`229` tests: `183` Vitest + `25` Playwright + `21` Avalonia; PG17 `48` bảng + `21` chỉ mục + `2` Trigger `SecurityAuditLog`; `101` files `< 300` dòng; `0` `!important`; `yaml.safe_load` Exit `0`), cập nhật `.env.example` Fail-Closed Wave 3, diễn tập `Restore Drill` PG17 (`497.4 ms`, `357` TOC entries, `48/48` bảng, `2/2` Trigger), xuất `docs/deploy/INFRA-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}` (`down.sql 1:1`), đồng bộ `docs/SDLC-INDEX.{md,docx,pdf}` (`v2.0` — `17/17` tài liệu SDLC) & `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v3.3`), mở khóa DevOps Lead (`Bước 4.6`) | devops-engineer |
| 2026-12-08 | Hoàn tất Bước `4.6` & Đóng sổ **`PLAN-MASTER.md` (`status: done`, `12/12` bước ✅)**: Thực thi 6 phép kiểm toán độc lập `Two-Eyes` (dry-run đối xứng `BEGIN → DOWN → UP → ROLLBACK` PG17 Wave 3 đạt `1:1` `0` mất dữ liệu / `0` tồn dư; YAML CI & Compose Exit `0`; OpenAPI `3.1.0` `88` schemas / `45` paths `0-drift`; `101` files `< 300` dòng & `0` `!important`; Dockerfile non-root/healthcheck & `.env.example` Fail-Closed; `17/17` SDLC & `CODE-GRAPH v3.3`), ký ban hành **`docs/deploy/DEPLOY-work-os-3.0-ga-2026-12-07.{md,docx,pdf}`** (**`✅ GATE G3 PASSED — APPROVED FOR COMMERCIAL RELEASE KZTEK WORK OS 3.0 GA`** — Hoàn thành **`1.040 / 1.040 MD` `100%`**) & chốt `docs/SDLC-INDEX.{md,docx,pdf}` (`v2.1`) | devops-lead |

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
**Cách đọc nhanh:** đọc MASTER trước → nếu cần chi tiết bước cụ thể mới mở step file tương ứng.
