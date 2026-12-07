# KẾ HOẠCH KIỂM THỬ TỔNG THỂ & BIÊN BẢN NGHIỆM THU CHẤT LƯỢNG PHÁT HÀNH (`MASTER TEST PLAN & QA RELEASE SIGN-OFF`): Đóng Cổng Phát Hành Thương Mại `GATE G3 — KZTEK Work OS 3.0 GA` (Toàn Bộ Làn Sóng 3 `PLAN-09` + `PLAN-10` + `PLAN-11` = `310 MD` · Tích Lũy `1.040 / 1.040 MD`)

| Thuộc tính | Giá trị |
|---|---|
| **Mã tài liệu** | `QA-SIGNOFF-wave3-gate-g3-ga-2026-12-07` |
| **Phiên bản** | `1.0` — Biên bản Thẩm định Độc lập Chất lượng `P1` & Ký Duyệt Cổng **`GATE G3 — Work OS 3.0 GA`** (`Bước 4.4/12`) |
| **Ngày ký duyệt** | `2026-12-08 00:58 (GMT+7)` |
| **Người thẩm định & ký duyệt** | **QA Lead (L3 — Lead)** — Báo cáo trực tiếp: **Engineering Manager (L2)** |
| **Kế hoạch điều phối** | `docs/plans/PLAN-wave3-ai-automation-enterprise-ga3-2026-12-07/PLAN-MASTER.md` *(Bước `4.4/12` — `WF-FEATURE`)* |
| **Hồ sơ đầu vào đã thẩm định độc lập (`Two-Eyes Principle — Rule R4`)** | 1. `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`Chương 2–8`, Bảng Tiêu chí Cổng `GATE G3` §7.3) • 2. `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (Bước 1.1) • 3. `docs/tech/REVIEW-wave3-g3-asvs-l2-stride-2026-12-07.md` (Bước 4.1 — `OWASP ASVS Level 2`, `STRIDE 7/7`, `TL-FIX-G3-01..02`, `OpenAPI 3.1.0` `88` schemas / `45` paths `0-drift`, `144/144` Zero-Trust routes) • 4. `docs/qa/UX-REFLECTION-wave3-ga-2026-12-07.md` (Bước 4.2 Vòng 2 — `28` ảnh Light/Dark + `8` ảnh tái chụp sau sửa + `21/21` Avalonia Headless, `4/4` trục R1–R4 PASS) • 5. `docs/qa/QA-REPORT-wave3-gate-g3-ga-2026-12-07.md` (Bước 4.3 Vòng 2, commit `3de9694` — `229/229` PASS toàn hệ sinh thái, `COUNT([TEST]) = 0`) |
| **Quyết định Quyền Phủ quyết (`Rule R5 — VETO Power`)** | **KHÔNG KÍCH HOẠT VETO (`P0 = 0`, `P1 = 0`, `P2 = 0`, `P3 = 0`, `Regression = 0.0%`, `COUNT([TEST]) = 0`)** |
| **Phán quyết chính thức của QA Lead** | **✅ GO / GATE G3 — WORK OS 3.0 GA QA RELEASE SIGN-OFF APPROVED — ĐỦ ĐIỀU KIỆN BÀN GIAO SANG BƯỚC 4.5 (`devops-engineer`) & BƯỚC 4.6 (`devops-lead`) ĐỂ HOÀN TẤT CI `GATE G3`, `17/17` TÀI LIỆU SDLC, `RESTORE DRILL` VÀ PHÁT HÀNH THƯƠNG MẠI `KZTEK WORK OS 3.0 GA`** |

---

## 1. Phạm Vi Nghiệm Thu Tổng Thể Cổng `GATE G3 — Work OS 3.0 GA` & Chiến Lược Kiểm Thử Đa Tầng

### 1.1. Phạm Vi Nghiệm Thu Wave 3 (`In Scope` — `310 Man-Days` = `PLAN-09` `124 MD` + `PLAN-10` `68 MD` + `PLAN-11` `118 MD` · Hoàn Thiện Tích Lũy `1.040 / 1.040 MD`)

Cổng **`GATE G3 — KZTEK Work OS 3.0 GA`** là cổng nghiệm thu phát hành thương mại cuối cùng của toàn bộ lộ trình 13 Sprints (`Wave 0 → Wave 3`, phủ đủ `1.040/1.040 MD` trên cả 5 bề mặt sản phẩm `A1..A5`):

| Bề Mặt / Gói Thực Thi | Mã Lộ Trình & Effort | Phạm Vi Cấu Phần Đã Kiểm Định Toàn Diện Tại Cổng `GATE G3` |
|---|---|---|
| **Gói `PLAN-09` — Sovereign AI Copilot (`Ollama LAN 0-Byte Egress`), Hybrid RAG `pgvector`, Voice-to-Task & AI Portal Deflection/Triage** | `A1-FEAT-07`, `A1-UX-04 (26 MD)`, `A4-FEAT-04 (10 MD)`, `A4-UI-04`, `A5-FEAT-04`, `A5-UI-04` (`124 MD`) | Migration PostgreSQL 17 hợp nhất Wave 3 (`48/48` bảng đồng bộ), `IAIProviderAdapter` (`OllamaVllmLocalAdapter` LAN `0-byte Egress` `BR-11`, `CloudLlmAdapter`, `LocalHeuristicAdapter`), `Sovereign Egress Guard` chặn SSRF Cloud Metadata (`TL-FIX-G3-01`), `Hybrid RAG` tiền lọc SQL RBAC `FieldPolicyGuard.buildAiWhereClause(user)` (`EC-05`, `0%` rò rỉ chéo dự án & `BR-16`), `Zod Output Validator` + `CircuitBreaker 8s` (`EC-08`), `AiPreviewDiffCard` (`Enter/Esc` `BR-12`), bóc tách `WBS`, tóm tắt bình luận, dự báo rủi ro Sprint, `Ctrl+K` NLP `Filter Chips`, `Faster-Whisper` Voice-to-Task (`10s`), `AI Smart Deflection` (`CLS = 0.0000`) & `AI Auto-Triage` (`≥ 85%`). |
| **Gói `PLAN-10` — No-Code Visual Automation Engine & Desktop OS Tools (`A3` Electron + WinForms `KztekComponent` R9)** | `A1-UI-06 (14 MD)`, `A3-FEAT-04`, `A3-UI-04`, `A3-UX-04` (`68 MD`) | Động cơ `No-Code Automation` (`AutomationRule` + `AutomationExecutionLog`, kiến trúc `When – If – Then`, chặn vòng lặp vô hạn `hopCount ≤ 3` trả `LOOP_ABORTED`), `Visual Automation Builder` kèm `12` mẫu tự động hóa 1 chạm, `desktop/` Electron hardened sandbox (`globalShortcut` `Ctrl+Alt+Space < 100ms` Quick-Capture với `Smart Tokens`, `Ctrl+Alt+B` `desktopCapturer` + `Screen-Clipping Annotator` + `Blur` che mật khẩu tạo Bug `≤ 3s` `US-007`, cấu hình `NSIS/MSI`), và `windows-tools/KztekWorkApp.cs` sạch `0` phụ thuộc `node_modules`/`cmd.exe` chuẩn WinForms `KztekComponent` (`Rule R9`). |
| **Gói `PLAN-11` — Executive Portfolio `100+` Dự Án, Company OKRs, Enterprise Zero-Trust Security (`OWASP ASVS L2`), Remote Wipe & `/mobile` QR Hub** | `A1-FEAT-08`, `A1-UI-06 (14 MD)`, `A1-UX-04 (20 MD)`, `A2-FEAT/UI/UX-04`, `A4-FEAT-04 (6 MD)`, `A4-UX-04`, `A5-UX-04` (`118 MD`) | Động cơ sức khỏe `100+` dự án (`BR-17` `GREEN/AMBER/RED` `API P95 < 120ms`), cây `Company OKRs` (`CompanyOkr` + `OkrKeyResult` + `OkrProjectLink`), xuất Báo cáo Giao ban 1 chạm (`DOCX/PDF/XLSX`), `Mobile Executive Digest` (`A2`), đồng bộ lịch 2 chiều `Google/Outlook` (`CalendarSyncConnection`), `FieldPolicyGuard` cắt bỏ `6` trường tài chính & che SĐT `0904***889` (`US-012`), `TOTP 2FA` (`AES-256-GCM`), `OIDC/SAML/LDAP SSO` Fail-Closed Anti-CSRF + Rate Limit (`TL-FIX-G3-02`), `SecurityAuditLog` `SHA-256 Hash Chain` bất biến (Trigger PG17 chặn `UPDATE/DELETE/TRUNCATE` mã `42501`), `Remote Wipe` (`EC-11` `HTTP 403 ACCOUNT_DEACTIVATED`), `A4` Avalonia (`AI Voice Sheet`, `RemoteWipeService`, `MobilePortfolioView`, `QrServerOnboardingView`) và Web `/mobile` QR Hub. |

### 1.2. Trạng Thái Phủ 5 Tầng Kiểm Thử (`Test Levels Coverage`)

- [x] **Tầng 1 — Production E2E & Cross-Wave Regression (`Playwright` + `Next.js 16.3.1` + `PostgreSQL 17.11`):** **`25/25` kịch bản PASS `100%`** (`58.7s` trên máy chủ Production cô lập cổng `3018` sau vòng vá `5/5` lỗi commit `3de9694`): `5/5` Wave 3 Gate G3 (`wave3-gate-g3-ga.spec.ts`), `4/4` Wave 2 Gate G2 (`wave2-gate-g2.spec.ts`), `5/5` Wave 1 Gate G1 (`wave1-gate-g1.spec.ts`), `6/6` PLAN-02 Backbone (`plan02-backbone.spec.ts`), và `5/5` Wave 0 Gate G0 (`wave0-gate-g0.spec.ts` — **`0%` hồi quy**).
- [x] **Tầng 2 — Unit, Security, Concurrency & OpenAPI Contract (`Vitest 3.2.4`):** **`27/27` test files — `183/183` tests PASS `100%`** (chạy kiểm chứng độc lập bởi QA Lead: `3.92s`, `0` fail, `0` skipped, khóa **`144/144`** API routes chuẩn Zero-Trust và `OpenAPI 3.1.0` `v3.0.0` `88` schemas / `45` paths `0-drift`).
- [x] **Tầng 3 — Native Mobile `.NET 8` Avalonia Headless (`xUnit` + `Avalonia.Headless`):** **`21/21` tests PASS `100%`** (chạy kiểm chứng độc lập bởi QA Lead: `1s`, `0` failed, `0` skipped — bao gồm B3 4h, `Field Solar 16.2:1`, `AI Voice Sheet`, `Remote Wipe EC-11`, `MobilePortfolioView`, `QrServerOnboardingView`).
- [x] **Tầng 4 — Visual & Ergonomic Audit (`UX-UI Reflection` 4 trục R1–R4):** **`4/4` trục PASS `100%`** trên trọn bộ **`28/28` ảnh chụp thực địa Light & Dark** (`docs/qa/images/wave3-g3/*.png`, bao gồm `8` ảnh tái chụp Vòng 2 sau vá `UXR-BUG-G3-01..03` & `QA-BUG-G3-02`), `0px` tràn ngang, `CLS = 0.0000`, `flexBtnAligned = 100%`, `0` lỗi console/HTTP ≥ 400.
- [x] **Tầng 5 — Enterprise Security Audit (`/security-audit-stride` — `OWASP ASVS Level 2`):** Đạt **`7/7` trục rủi ro `OWASP ASVS Level 2` / `STRIDE` PASS** (`0` lỗ hổng `Critical/High` còn mở sau 2 bản vá cứng hóa `TL-FIX-G3-01` & `TL-FIX-G3-02`).

---

## 2. Ma Trận Đối Soát 100% Tiêu Chí Cổng `GATE G3 — Work OS 3.0 GA` (`MASTER-PLAN §7.3`)

QA Lead đã đối soát độc lập từng tiêu chí định lượng cứng của Cổng **`GATE G3`** trong `MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (§7.3) trên cả 5 bề mặt `A1..A5`:

| # | Tiêu Chí Cổng `GATE G3` (`MASTER-PLAN §7.3`) | Ngưỡng Yêu Cầu Bắt Buộc | Bằng Chứng Thực Đo & Xác Minh Độc Lập | Phán Quyết |
|---|---|---|---|---|
| **1** | Chế độ `Sovereign AI Local Only` (`BR-11`) & chống SSRF (`TL-FIX-G3-01`) | **`0-byte`** rò rỉ ra Internet ngoài LAN; chặn tuyệt đối Cloud Metadata SSRF | `TC-G3-01` & `wave3-sovereign-ai.test.ts` (`18/18` PASS): `GET /api/ai/status` trả `mode = LOCAL_ONLY`, `externalBytesSent = 0`; `assertSovereignEndpointAllowed` chặn `100%` OpenAI/Anthropic/AWS (`169.254.169.254`)/GCP (`metadata.google.internal`). | **`✅ PASS`** |
| **2** | Cô lập dữ liệu `Hybrid RAG` (`EC-05`, `BR-16`) & `FieldPolicyGuard` (`US-012`) | **`0%`** rò rỉ chéo dự án & `internalNotes`; cắt bỏ `costRate`/`budgetHours`, che SĐT `0904***889` | `TC-G3-01`, `TC-G3-03` & `wave3-plan11-enterprise.test.ts`: `MEMBER` truy vấn `/api/ai/rag/query` trả `0%` dữ liệu dự án ngoài (`TSTG3B`); `/api/portal/ai-deflect` chỉ trả `isPublished = true` (`0%` lộ nội bộ); `VIEWER` trên `/api/portfolio` có `costRate = budgetHours = estimatedCost = undefined`. | **`✅ PASS`** |
| **3** | Hiệu năng `Executive Portfolio 100+` dự án (`BR-17`) & `No-Code Automation` (`hopCount ≤ 3`) | `API P95 < 120ms` trên `100+` dự án; chặn cứng vòng lặp `hopCount > 3` | `TC-G3-03` benchmark `103` dự án thực trên PG17 đạt **`P95 = 14.39ms–15.35ms`** (nhanh gấp **`7.8×`** ngưỡng `120ms`); `TC-G3-02` & `wave3-plan10-automation-desktop.test.ts` (`10/10` PASS) xác nhận `hopCount = 4` bị chặn cứng `LOOP_ABORTED`. | **`✅ PASS`** |
| **4** | Bảo mật doanh nghiệp `OWASP ASVS Level 2` / `STRIDE` (`2FA`, `SSO`, `SecurityAuditLog`, `Remote Wipe`) | `7/7` trục `ASVS L2/STRIDE` PASS; Trigger PG17 chặn `UPDATE/DELETE/TRUNCATE` (`42501`); `EC-11` trả `403 ACCOUNT_DEACTIVATED` | `REVIEW-wave3-g3-asvs-l2-stride` + `TC-G3-04` + kiểm chứng SQL độc lập của QA Lead: `trg_security_audit_no_update_delete` & `trg_security_audit_no_truncate` đều `O` (Origin Enabled), Vitest thực thi `TRUNCATE` bị PG17 chặn **`42501`**; `TOTP 2FA` `AES-256-GCM`; SSO SAML/LDAP chặn giả mạo không `state` (`TL-FIX-G3-02`); `Remote Wipe` trả `403 ACCOUNT_DEACTIVATED` & xóa sạch SQLite/ảnh đệm trên Avalonia (`21/21` PASS). | **`✅ PASS`** |
| **5** | Công cụ Desktop OS `A3` (`Ctrl+Alt+Space`, `Ctrl+Alt+B`, `NSIS/MSI`) & WinForms `KztekComponent` (Rule R9) | `Quick-Capture < 100ms`, `Bug Clip ≤ 3s`, `sandbox: true`, `KztekWorkApp.cs` `0` `node_modules` | `wave3-plan10-automation-desktop.test.ts` (`10/10` PASS) + `electron-security.test.ts` (`5/5` PASS) + kiểm đếm độc lập của QA Lead: `WINFORMS_NODE_REFS = 0` (sạch `node_modules` & `cmd.exe`), cấu hình `NSIS/MSI` đầy đủ, `buildHardenedWebPreferences()` bật đủ `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`. | **`✅ PASS`** |
| **6** | Phản biện trực quan `UX-UI Reflection` 4 trục R1–R4 & Mobile `A2`/`A4` | `4/4` trục R1–R4 PASS Light/Dark/Solar, `0px` tràn ngang, `CLS = 0.00`, vùng chạm `≥ 44px` | `UX-REFLECTION-wave3-ga` Vòng 2: `28/28` ảnh PNG hiện hữu (`8` ảnh tái chụp Vòng 2 xác nhận bằng mắt thật đã vá sạch `UXR-BUG-G3-01..03` & `QA-BUG-G3-02`), `overflowX = 0px`, `CLS = 0.0000`, `flexBtnAligned = 100%`, `Avalonia 21/21 PASS` (`Field Solar 16.2:1`). | **`✅ PASS`** |
| **7** | Hồi quy toàn hệ sinh thái (`G0 + PLAN-02 + G1 + G2 + G3`), Zero-Trust & `OpenAPI 3.1.0` | `0%` hồi quy trên mọi tầng; `144/144` Zero-Trust routes; `OpenAPI 3.1.0` `0-drift` | Toàn hệ sinh thái đạt **`229/229` (`100%`) PASS** (`25/25` Playwright E2E + `183/183` Vitest + `21/21` Avalonia Headless); `public/openapi.json` `v3.0.0` khớp `88` schemas / `45` paths `0-drift`; `144/144` routes Zero-Trust (`124` `withApiAuth` + `20` public). | **`✅ PASS`** |
| **8** | Vệ sinh dữ liệu, kỷ luật mã nguồn Wave 3 & kho lỗi mở (`Rule R5`) | `P0 = P1 = 0`, `COUNT([TEST]) = 0`, `0` `!important`, `0` file UI Wave 3 ≥ 300 dòng, `ACTIVE_TEST_PORTS = 0` | QA Lead xác minh độc lập: `COUNT([TEST]) = 0` trên `11/11` bảng PG17 (`48/48` bảng đồng bộ), `GLOBALS_CSS_IMPORTANT = 0`, `0/20` file UI Wave 3 ≥ 300 dòng (cao nhất `257` dòng), `ACTIVE_TEST_PORTS_3017_3018 = 0`, kho lỗi mở **`P0 = P1 = P2 = P3 = 0`**. | **`✅ PASS`** |
| **9** | Hoàn thiện CI `GATE G3`, `17/17` tài liệu SDLC (`/check-docs --strict`) & `Restore Drill` | Bàn giao trực tiếp sang Bước `4.5` (`devops-engineer`) & Bước `4.6` (`devops-lead`) trước khi đóng `GA 3.0` | Chất lượng mã nguồn, bảo mật, E2E & UI đã đạt `100%` ngưỡng `GATE G3`; mở khóa chính thức Bước `4.5` hoàn tất CI `GATE G3`, đồng bộ đủ `17/17` tài liệu SDLC (`docs/SDLC-INDEX.md v2.0`), `CODE-GRAPH.md v3.3` và diễn tập `Restore Drill`. | **`✅ READY FOR 4.5`** |

---

## 3. Kết Quả Kiểm Chứng Độc Lập Trực Tiếp Của QA Lead (`Independent Two-Eyes Verification`)

Thực thi nguyên tắc **Two-Eyes Principle (Rule R4)** lúc `2026-12-08 00:56–00:57 (GMT+7)`, QA Lead đã trực tiếp chạy **4 phép kiểm định độc lập** không dựa vào lời báo cáo gián tiếp:

### 3.1. Chạy Độc Lập Bộ Kiểm Thử `Vitest` & `.NET 8 Avalonia Headless`

1. **`npx vitest run`:** **`Test Files 27 passed (27) — Tests 183 passed (183)`** (`Duration 3.92s`, `Exit Code = 0`). Toàn bộ 27 tệp unit/security/concurrency/contract từ Wave 0 đến Wave 3 (`wave3-sovereign-ai` `18/18`, `wave3-plan10-automation-desktop` `10/10`, `wave3-plan11-enterprise` `10/10` kèm xác minh trực tiếp Trigger PG17 `42501`, `wave3-ui-logic` `9/9`, `wave3-mobile-hub` `5/5`, `api-auth-coverage` `144/144` routes, `openapi-contracts` `88` schemas / `45` paths `0-drift`) đều xanh `100%`.
2. **`dotnet test mobile/KztekWorkManagement.sln --no-build`:** **`Passed! — Failed: 0, Passed: 21, Skipped: 0, Total: 21, Duration: 1 s`** (`Exit Code = 0`).

### 3.2. Kiểm Đếm Tĩnh Trực Tiếp Mã Nguồn Wave 3, `globals.css`, WinForms R9, `OpenAPI`, Ảnh Thực Địa & Cổng Mạng

| Hạng Mục Kiểm Đếm Trực Tiếp | Kết Quả Đo Độc Lập Của QA Lead | Ngưỡng `GATE G3` | Đánh Giá |
|---|---|---|---|
| Số khai báo `!important` trong `src/app/globals.css` (`QAL-NOTE-G2-01`) | **`GLOBALS_CSS_IMPORTANT = 0`** | `= 0` tuyệt đối | **✅ ĐẠT CHUẨN** |
| God-Component Guard — Tổng tệp UI Wave 3 & các tệp vá Vòng 2 (`ai`, `automation`, `portfolio`, `security`, `mobile-hub`, `ai-smart-deflection-bar`, `ai-triage-banner`, `hotkey-cheatsheet-modal`, `my-work-kpi-and-filters`, `kz-virtual-task-grid`, `kz-virtual-grid-row`) | `20` tệp — **`0` tệp ≥ 300 dòng**, cao nhất **`257` dòng** (`security-center-view.tsx`) | `< 300 dòng/file` (`< 280` mục tiêu) | **✅ ĐẠT CHUẨN** |
| Tham chiếu `node_modules` / `cmd.exe` trong `windows-tools/KztekWorkApp.cs` | **`WINFORMS_NODE_REFS = 0`** (chuẩn WinForms `KztekComponent` Rule R9) | `= 0` | **✅ ĐẠT CHUẨN** |
| Hợp đồng `public/openapi.json` (`OpenAPI 3.1.0`) | **`v3.0.0`** — **`88` schemas / `45` paths** (`0-drift`) | Khớp `100%` với Zod | **✅ ĐẠT CHUẨN** |
| Số ảnh chụp thực địa Light/Dark tại `docs/qa/images/wave3-g3/` | **`28 / 28`** tệp `.png` hiện hữu đầy đủ (gồm `8` ảnh tái chụp Vòng 2) | Đủ 28 trạng thái | **✅ ĐẠT CHUẨN** |
| Cổng máy chủ kiểm thử tạm (`3017`, `3018`) | **`ACTIVE_TEST_PORTS_3017_3018 = 0`** (`0` tiến trình sót) | `= 0` | **✅ SẠCH TUYỆT ĐỐI** |

### 3.3. Kiểm Toán SQL Chỉ Đọc Trực Tiếp Trên `PostgreSQL 17.11 (WorkingManager)`

QA Lead đã kết nối chỉ đọc (`SELECT`) trực tiếp vào **`PostgreSQL 17.11 on x86_64-windows`** (`WorkingManager`) và xác nhận:

| Nhóm Kiểm Toán SQL Trực Tiếp | Kết Quả Thu Thập Độc Lập | Trạng Thái |
|---|---|---|
| **Số lượng bảng lược đồ Wave 0–3** | **`tableCount = 48`** (`37` bảng Wave 0–2 + `11` bảng mới Wave 3 đồng bộ `100%`) | **✅ TOÀN VẸN 100%** |
| **Trigger bất biến trên `SecurityAuditLog`** | `trg_security_audit_no_truncate` (`tgenabled = "O"`) & `trg_security_audit_no_update_delete` (`tgenabled = "O"` — Origin Enabled) | **✅ ĐANG KÍCH HOẠT** |
| **Quét bản ghi kiểm thử `[TEST]` / `@test.internal` / `TSTG3` trên 11/11 bảng trọng yếu** (`User`, `Project`, `Task`, `CustomerTicket`, `AiDocumentChunk`, `AutomationRule`, `CompanyOkr`, `SsoProviderConfig`, `PublicKbArticle`, `DeviceRemoteWipeToken`, `Notification`) | **`0 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 0 / 0`** → **`TOTAL_TEST_RECORDS = 0`** (`COUNT([TEST]) = 0`) | **✅ SẠCH TUYỆT ĐỐI** |

---

## 4. Đánh Giá Kho Lỗi Mở & Quyết Định Quyền Phủ Quyết (`Rule R5 — VETO Evaluation`)

| Mức Độ Lỗi | Số Lỗi Phát Hiện Trong Chu Trình Wave 3 | Đã Đóng & Xác Minh Lại | Còn Mở Tại Thời Điểm Ký Duyệt | Ngưỡng Cho Phép (`Rule R5`) |
|---|---:|---:|---:|---|
| **P0 (Blocker / Critical)** | `1` (`TL-FIX-G3-02`: SSO SAML/LDAP Anti-CSRF & Rate Limit) | `1` | **`0`** | `= 0` (Bắt buộc VETO nếu `> 0`) |
| **P1 (High / Security / UI / Regression)** | `3` (`TL-FIX-G3-01`: SSRF Cloud Metadata, `UXR-BUG-G3-01`: đè chữ `/portfolio`, `QA-BUG-G3-01`: CSP sandbox `/uploads/portal-quarantine/*`) | `3` | **`0`** | `= 0` (Bắt buộc VETO nếu `> 0`) |
| **P2 (Medium / Mobile Ergonomics)** | `2` (`UXR-BUG-G3-02`: header `/portal` mobile, `QA-BUG-G3-02`: `<select>` `/my-work` `44px`) | `2` | **`0`** | Không chặn Sign-off (đã dọn sạch) |
| **P3 (Low / Polish)** | `1` (`UXR-BUG-G3-03`: cột `Hạn chót` `/desktop` `65:35`) | `1` | **`0`** | Không chặn Sign-off (đã dọn sạch) |

> **Phán quyết Quyền Phủ Quyết (`Rule R5`):** Toàn bộ **7/7** lỗi phát hiện xuyên suốt Bước `4.1` (`TL-FIX-G3-01..02`) và Bước `4.2 ∥ 4.3` Vòng 1 (`UXR-BUG-G3-01..03`, `QA-BUG-G3-01..02`) đã được vá dứt điểm ở commit `3de9694`, tái chụp `8` ảnh thực địa xác nhận bằng mắt thật và vượt qua **`229/229` (`100%`)** bài kiểm thử tự động đa tầng (`25/25` Playwright E2E + `183/183` Vitest + `21/21` Avalonia Headless). Kho lỗi mở bằng **`0` trên mọi cấp độ (`P0 = P1 = P2 = P3 = 0`)**. **QA Lead quyết định KHÔNG KÍCH HOẠT VETO và chính thức ban hành phê duyệt `✅ GO / GATE G3 — WORK OS 3.0 GA QA RELEASE SIGN-OFF APPROVED`.**

---

## 5. Ghi Chú Sẵn Sàng Vận Hành Production & Bàn Giao Sang Khối DevOps (`Production Readiness Notes`)

QA Lead bàn giao các yêu cầu vận hành, bảo mật và hồ sơ bắt buộc sang **Bước 4.5 (`devops-engineer`)** và **Bước 4.6 (`devops-lead`)**:

1. **Biến Môi Trường Bảo Mật Fail-Closed Bắt Buộc Trên Production (`QA-OBS-G3-01`):**
   - **`ENCRYPTION_KEY`** (`>= 32` ký tự, không trùng khóa mặc định): Bắt buộc khai báo khi vận hành `next start` ở chế độ Production để bật mã hóa `AES-256-GCM` cho `/api/auth/2fa/setup` và `SsoProviderConfig`.
   - **`GIT_WEBHOOK_SECRET`** (hoặc `GITHUB_WEBHOOK_SECRET` / `GITLAB_WEBHOOK_TOKEN`): Bắt buộc khai báo cho `/api/webhooks/git/[provider]`.
   - **`AI_PROVIDER_MODE=LOCAL_ONLY`** & **`OLLAMA_BASE_URL`** (dải IP LAN nội bộ): Bắt buộc neo cứng trên môi trường Sovereign Air-Gapped để duy trì `0-byte Egress` ra Internet.
2. **Yêu Cầu Khóa Cứng Cổng CI `GATE G3 GA` & Diễn Tập `Restore Drill` Tại Bước 4.5:**
   - Cập nhật `.github/workflows/ci-gate-g0.yml` nâng cấp lên Cổng **`GATE G3 GA`** chạy đủ **`25`** kịch bản Playwright E2E (`wave0-gate-g0`, `plan02-backbone`, `wave1-gate-g1`, `wave2-gate-g2`, `wave3-gate-g3-ga`), `npx vitest run` (`183/183`), `dotnet test mobile/KztekWorkManagement.sln --no-build` (`21/21`), `npx tsc --noEmit`, `npm run build`, `OpenAPI 3.1.0` `0-drift` (`88` schemas / `45` paths).
   - Xuất bản `docs/deploy/INFRA-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}` kèm xác minh `down.sql` đối xứng `1:1` cho Migration PG17 Wave 3 (`48` bảng + Trigger `SecurityAuditLog`) và biên bản diễn tập **`Restore Drill`** thực tế.
3. **Hoàn Thiện Đủ `17/17` Tài Liệu SDLC & Code Graph Tại Bước 4.5:**
   - Đồng bộ `docs/SDLC-INDEX.{md,docx,pdf}` (`v2.0`) phủ đủ **17/17 tài liệu SDLC chuẩn KZTEK (Rule R13 & R15)** bao gồm toàn bộ hồ sơ Wave 3 (`TDD`, `REVIEW/ASVS L2`, `UX-REFLECTION`, `QA-REPORT`, `QA-SIGNOFF`, `INFRA`).
   - Đồng bộ `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v3.3`) phản ánh `48` bảng PG17, `144/144` Zero-Trust API routes, `88` OpenAPI schemas / `45` paths và toàn bộ bản vá Wave 3 (`TL-FIX-G3-01..02`, `UXR-BUG-G3-01..03`, `QA-BUG-G3-01..02`).

---

## 6. Chữ Ký Phê Duyệt Chính Thức (`Formal Release Sign-Off`)

| Vai Trò | Đơn Vị / Cấp Bậc | Trạng Thái Phê Duyệt | Thời Điểm Ký |
|---|---|---|---|
| **QA Lead** | L3 — Lead (Quyền Phủ Quyết `Rule R5`) | **✅ APPROVED — `GO / GATE G3 — WORK OS 3.0 GA QA RELEASE SIGN-OFF`** | `2026-12-08 00:58 (GMT+7)` |
