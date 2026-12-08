# BÁO CÁO CODE REVIEW TOÀN DIỆN & KIỂM TOÁN BẢO MẬT `OWASP ASVS LEVEL 2` / `STRIDE` — LÀN SÓNG 3 (`GATE G3 — WORK OS 3.0 GA`)

- **Mã tài liệu:** `REVIEW-wave3-g3-asvs-l2-stride-2026-12-07`
- **Phiên bản:** `1.0` — Kiểm duyệt Chéo Two-Eyes (`Bước 4.1/12` — Workflow `WF-FEATURE`)
- **Người kiểm duyệt:** **Tech Lead (L3 — Lead)** — Báo cáo trực tiếp: **Engineering Manager (L2)**
- **Ngày hoàn tất:** `2026-12-07`
- **Phạm vi kiểm duyệt:** Toàn bộ mã nguồn Wave 3 (`PLAN-09` Sovereign AI Copilot & Hybrid RAG, `PLAN-10` No-Code Visual Automation & Electron/WinForms OS Tools, `PLAN-11` Executive Portfolio/OKRs & Enterprise Zero-Trust ASVS L2, Web/A2/Portal UI, Avalonia `.NET 8` Voice/RemoteWipe & `/mobile` QR Hub) — các commit tiền đề `3220a36`, `433cba2`, `41a5e28`.
- **Phán quyết Cổng `4.1` → `4.2 ∥ 4.3`:** **`APPROVE — ĐẠT CHUẨN MỞ KHÓA CẶP SONG SONG 4.2 (UX/UI REFLECTION :3017) ∥ 4.3 (QA E2E GATE G3 :3018)`** (sau khi áp dụng dứt điểm 2 bản vá cứng hóa `TL-FIX-G3-01` & `TL-FIX-G3-02`, hợp nhất `OpenAPI 3.1.0` `0-drift` và phủ `144/144` Zero-Trust routes).

---

## 1. Kết Quả Hợp Nhất Hợp Đồng `OpenAPI 3.1.0`, Zero-Trust `KS-02` & Điều Hướng Hệ Thống

Theo Ma trận Sở hữu Tệp (§5 `TDD-wave3-ai-automation-enterprise-ga3-2026-12-07`), Bước `4.1` đã thực hiện hợp nhất duy nhất 1 lần toàn bộ hợp đồng và chốt chặn bảo mật biên của Wave 3:

| Hạng Mục Hợp Nhất | Trước Bước `4.1` (`Gate G2`) | Sau Bước `4.1` (`Gate G3`) | Trạng Thái |
|---|---|---|---|
| **Đặc tả `OpenAPI 3.1.0` (`public/openapi.json`)** | `45` schemas / `26` paths (`v2.8.0`) | **`88` schemas / `45` paths (`v3.0.0`)** — đăng ký đầy đủ `wave3-plan09-ai`, `wave3-plan10-automation`, `wave3-plan11-enterprise` (`0-drift` kiểm định bởi `openapi-contracts.test.ts`) | **PASS (`0-drift`)** |
| **Bao phủ Zero-Trust `KS-02` (`api-auth-coverage.test.ts`)** | `111/111` routes (`94` `withApiAuth` + `17` public) | **`144/144` routes (`124` `withApiAuth` + `20` public allowlist)**; bổ sung 3 public routes hợp lệ có bảo vệ riêng: `/api/portal/ai-deflect` (rate-limit `15/phút/IP`, khóa cứng `PublicKbArticle.isPublished = true`), `/api/auth/sso/[providerId]` (HMAC-SHA256 `state`/`nonce` + rate-limit `10/phút/IP`), `/api/calendar/ical` (xác thực `icalFeedTokenHash` + `user.isActive`) | **PASS (`100%`)** |
| **Middleware Biên (`src/middleware.ts`)** | `17` allowlist | Đồng bộ `100%` với `20` allowlist; toàn bộ API nội bộ Wave 3 (`/api/ai/*`, `/api/portfolio/*`, `/api/okrs/*`, `/api/automations/*`, `/api/security/*`, `/api/auth/2fa/*`) bị chặn `401 UNAUTHENTICATED` khi thiếu JWT/Session | **PASS** |
| **Điều hướng `AppShell` (`src/components/app-shell.tsx`)** | Có `/portfolio`, `/automations`, `/security` | Bổ sung liên kết 1 chạm tới **`/projects/[projectId]/docs`**, **`/timesheet`**, **`/mobile`** (`Mobile & QR Hub`) bên cạnh `/portfolio`, `/automations`, `/security` | **PASS** |

---

## 2. Kết Quả Kiểm Toán Bảo Mật `OWASP ASVS Level 2` & `STRIDE` (7 Trục Rủi Ro Wave 3)

| # | Trục Kiểm Toán (`STRIDE` / `ASVS L2`) | Phát Hiện Khi Đọc Mã Nguồn | Bản Vá Cứng Hóa (`TL-FIX-G3-*`) & Bằng Chứng Kiểm Chứng | Phán Quyết |
|---|---|---|---|---|
| **1** | **`Sovereign Egress Guard` (`BR-11` — Information Disclosure / SSRF `ASVS V12.6`)** | `src/lib/ai/egress-guard.ts` chặn tốt Internet công cộng ở `LOCAL_ONLY`, nhưng cho phép dải `169.254.0.0/16` và hậu tố `.internal`, có nguy cơ SSRF tới Cloud Metadata (`169.254.169.254`, `metadata.google.internal`) khi cấu hình nhầm URL AI nội bộ. | **`TL-FIX-G3-01` (HIGH — ĐÃ VÁ):** Bổ sung danh sách chặn cứng `BLOCKED_CLOUD_METADATA_HOSTS` (`169.254.169.254`, `169.254.170.2`, `169.254.169.253`, `100.100.100.200`, `metadata.google.internal`, `metadata.goog`, `fd00:ec2::254`) trước mọi kiểm tra LAN; xác minh `0-byte` egress & SSRF chặn cứng trong `wave3-sovereign-ai.test.ts` (`18/18 PASS`). | **PASS** |
| **2** | **`Hybrid RAG` Tiền Lọc SQL RBAC (`EC-05` & `BR-16` — Elevation of Privilege)** | `src/lib/ai/hybrid-rag.ts` thực thi tiền lọc `FieldPolicyGuard.buildAiWhereClause(user, opts)` trực tiếp trong mệnh đề SQL `WHERE` trước `LIMIT 60` và lọc kép trong `rankChunksWithRbacGuard()`. Cổng Portal Public khóa cứng `visibilityScope = 'PUBLIC_KB' AND isInternalOnly = false`. | Không phát hiện lỗ hổng. `0%` rò rỉ dữ liệu chéo dự án và `0%` rò rỉ `internalNotes` trên cả SQL & in-memory ranking. | **PASS** |
| **3** | **`FieldPolicyGuard` Masking (`US-012` — Information Disclosure)** | `src/lib/security/field-policy-guard.ts` cắt bỏ hoàn toàn 6 trường tài chính (`costRate`, `budgetHours`, `hourlyCostRate`, `estimatedCost`, `budgetSpent`, `actualCost`) khỏi JSON cho mọi vai trò ngoài `ADMIN`/`OWNER`, và che SĐT chuẩn `0904***889`. | Không phát hiện lỗ hổng. Xác nhận `"costRate" in item === false` cho `MEMBER`/`VIEWER` trong `wave3-plan11-enterprise.test.ts`. | **PASS** |
| **4** | **`SecurityAuditLog` Bất Biến (`ASVS V7` — Tampering & Repudiation)** | `src/lib/security/audit-log.ts` dùng `pg_advisory_xact_lock` chống tranh chấp chuỗi băm, chuẩn hóa Canonical JSON và nối `SHA-256 Hash Chain` từ `GENESIS_AUDIT_HASH`. PG17 cài Trigger `trg_security_audit_no_update_delete` & `trg_security_audit_no_truncate` ném `SQLSTATE 42501`. | Không phát hiện lỗ hổng. Kiểm thử trực tiếp trên PG17 (`WorkingManager`) xác nhận `UPDATE`, `DELETE`, `TRUNCATE` đều bị từ chối với mã `42501`. | **PASS** |
| **5** | **`TOTP 2FA` AES-256-GCM & `SSO` Fail-Closed Anti-CSRF (`ASVS V2` — Spoofing)** | **LỖ HỔNG CRITICAL PHÁT HIỆN:** Trong `src/lib/security/sso-service.ts`, nhánh `SAML` và `LDAP` không kiểm tra mã `state` ký HMAC-SHA256, và nhánh `SAML` dùng điều kiện `if (!payload.samlAssertion && !payload.email)` cho phép gửi email trần để chiếm phiên. Ngoài ra `POST /api/auth/sso/[providerId]` thiếu IP Rate-Limiting. | **`TL-FIX-G3-02` (CRITICAL — ĐÃ VÁ):** (1) Cưỡng chế xác thực `verifySsoStateNonce(payload.state, provider.slug)` trên cả `OIDC`, `SAML` và `LDAP`; (2) Bắt buộc `samlAssertion` (≥ 16 ký tự) cho `SAML`; (3) Gắn `checkRateLimit("sso-callback:" + ip, 10/phút)` trên `POST /api/auth/sso/[providerId]`; (4) Bổ sung bộ test chặn giả mạo SAML/LDAP không có `state` trong `wave3-plan11-enterprise.test.ts` (`10/10 PASS`). `TOTP 2FA` RFC 6238 dùng `timingSafeEqual`, lưu `AES-256-GCM` và 8 backup codes `SHA-256`. | **PASS** |
| **6** | **`Remote Wipe` (`EC-11` — Lost/Stolen Mobile Device)** | `withApiAuth` (`src/lib/api-guard.ts`) + `checkRemoteWipeOrDeactivated` trả `HTTP 403` với `code: "ACCOUNT_DEACTIVATED"`, `remoteWipe: true` ngay cả khi tài khoản đã tăng `tokenVersion` hoặc đặt `isActive = false`. Avalonia `RemoteWipeService.cs` xóa sạch `SQLite WAL`, ảnh đệm GPS và `ISecureTokenStore`. | Không phát hiện lỗ hổng. Xác nhận qua `wave3-plan11-enterprise.test.ts` & `MobileWave3HeadlessTests.cs` (`21/21 PASS`). | **PASS** |
| **7** | **`Automation Loop Guard` (`hopCount ≤ 3`) & Electron Sandbox (`A3` / `WinForms R9`)** | `src/lib/automation/engine.ts` chặn cứng `hopCount > effectiveMaxHops` (`max = 3`) trả `LOOP_ABORTED`. `desktop/quick-capture.js` & `desktop/screen-clipper.js` đều gọi `buildHardenedWebPreferences()` (`sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`) + kiểm định `PNG Magic Bytes`. `windows-tools/KztekWorkApp.cs` sạch `0` tham chiếu `node_modules`/`cmd.exe`, chuẩn WinForms `KztekComponent` (Rule R9). | Không phát hiện lỗ hổng. Xác nhận qua `wave3-plan10-automation-desktop.test.ts` (`10/10 PASS`) & `electron-security.test.ts` (`5/5 PASS`). | **PASS** |

---

## 3. Kiểm Định Chất Lượng Mã Nguồn & Báo Cáo `/verify-pr` Toàn Hệ Sinh Thái

| Cổng Kiểm Định (`/verify-pr`) | Lệnh Thực Thi | Kết Quả Đo Đạc Thực Tế | Trạng Thái |
|---|---|---|---|
| **TypeScript Strict Check** | `npx tsc --noEmit` | **`Exit 0`** (`0` lỗi biên dịch) | **PASS** |
| **Next.js Production Build** | `npm run build` | **`Exit 0`** (biên dịch sạch toàn bộ App Router, API routes & Wave 3 pages) | **PASS** |
| **Vitest Unit & Security Suites** | `npx vitest run` | **`27/27` suites — `183/183` tests PASS (`100%`)** (gồm `144/144` Zero-Trust API coverage, `OpenAPI 3.1.0` `0-drift`, `TL-FIX-G3-01/02`, PG17 Trigger `42501`) | **PASS** |
| **.NET 8 Avalonia Strict Build** | `dotnet build mobile/KztekWorkManagement.sln -warnaserror` | **`0 Warning(s), 0 Error(s)` (`Exit 0`)** | **PASS** |
| **.NET 8 Avalonia Headless XUnit** | `dotnet test mobile/KztekWorkManagement.sln --no-build` | **`21/21` tests PASS (`0` Failed, `0` Skipped)** | **PASS** |
| **CSS Hygiene Guard (`QAL-NOTE-G2-01`)** | Kiểm đếm `!important` trong `src/app/globals.css` | **`0` `!important` tuyệt đối** | **PASS** |
| **God-Component & Native Dialog Guard** | Quét toàn bộ file UI Wave 3 (`ai`, `automation`, `portfolio`, `security`, `mobile-hub`, `portal/ai-smart-deflection-bar`, `tickets/ai-triage-banner`, `shell/hotkey-cheatsheet-modal`) | **`0` file ≥ 300 dòng** (tối đa `272` dòng tại `security-center-view.tsx`); **`0`** lời gọi `window.confirm/alert/prompt` | **PASS** |
| **OpenAPI 3.1.0 `0-Drift` Check** | `npm run openapi:generate` + `openapi-contracts.test.ts` | **`88` schemas / `45` paths** khớp `100%` `public/openapi.json` | **PASS** |

---

## 4. Kết Luận & Chuyển Giao Cho Cặp Song Song `4.2 ∥ 4.3`

- Toàn bộ **7 trục rủi ro `OWASP ASVS Level 2` / `STRIDE`** đều đạt **PASS** (`0` lỗ hổng `Critical/High` còn mở sau 2 bản vá `TL-FIX-G3-01` & `TL-FIX-G3-02`).
- Toàn bộ cổng `/verify-pr` trên Next.js 16, PostgreSQL 17, Vitest (`183/183`) và `.NET 8` Avalonia (`21/21`) đạt **`100% PASS`**.
- **Tech Lead phê duyệt mở khóa cặp song song:**
  - **Bước `4.2` (`ux-ui-reflection`):** Chạy server độc lập trên cổng **`:3017`**, kiểm định trực quan Light/Dark/Solar & chụp ảnh bằng chứng cho `/portfolio`, `/automations`, `/security`, `/mobile`, `/portal` (AI Deflection `CLS=0`), `/board` (`Ctrl+K` NLP Chips & `Sovereign Shield Badge`).
  - **Bước `4.3` (`qa-engineer`):** Chạy server độc lập trên cổng **`:3018`**, thực thi kiểm thử E2E PG17 `tests/e2e/wave3-gate-g3-ga.spec.ts` (tiền tố `[TEST]`, dọn sạch `COUNT([TEST]) = 0`) phủ toàn bộ `BR-11..18`, `EC-05/08/11` và `TL-FIX-G3-01/02`.
