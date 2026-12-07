# BIÊN BẢN THẨM ĐỊNH PHÁT HÀNH THƯƠNG MẠI CUỐI (`TWO-EYES RELEASE APPROVAL`) & ĐÓNG CỔNG NGHIỆM THU `GATE G3 — KZTEK WORK OS 3.0 GA`: Hoàn Thiện `1.040 / 1.040 MD` (`100%`) Qua 4 Làn Sóng (`G0 → G3`) Trên 5 Bề Mặt Sản Phẩm (`A1..A5`)

- **Mã tài liệu:** `DEPLOY-work-os-3.0-ga-2026-12-07`
- **Phiên bản:** `1.0` — Biên bản Thẩm định `Two-Eyes` Cuối (`Rule R4`), Xác Minh Đối Xứng Migration/Rollback PG17 Wave 3 (`1:1`), Đóng Cổng Nghiệm Thu **`GATE G3`** & Chính Thức Phê Duyệt Phát Hành Thương Mại **`KZTEK Work OS 3.0 GA`** *(Bước `4.6/12` — Bước Cuối Cùng Toàn Chương Trình)*
- **Phiên bản phần mềm:** `3.0.0-ga` (`Next.js 16.3.1 Standalone` • `PostgreSQL 17.11 ICU vi-VN + ltree/unaccent/pg_trgm + 48 Bảng + 2 Trigger SecurityAuditLog` • `Sovereign AI Ollama LAN 0-Egress` • `Redis 7-alpine Optional` • `Electron NSIS/MSI + WinForms KztekComponent R9` • `.NET 8.0 Avalonia 11.0.10 KztekComponentAvalonia + SQLite WAL + SkiaSharp`)
- **Ngày thẩm định & phê duyệt:** `2026-12-08 01:10 (GMT+7)`
- **Người thẩm định & ký duyệt cuối:** **DevOps Lead (L3 — Lead)** — Báo cáo trực tiếp: **Engineering Manager (L2)** & **CTO (L1)**
- **Kế hoạch điều phối đóng sổ:** `docs/plans/PLAN-wave3-ai-automation-enterprise-ga3-2026-12-07/PLAN-MASTER.md` (`PLAN-09: 124 MD` + `PLAN-10: 68 MD` + `PLAN-11: 118 MD` = trọn bộ **Wave 3 = `310 Man-Days`**, tích lũy **`1.040 / 1.040 MD` — `100%`**)
- **Bộ hồ sơ căn cứ thẩm định độc lập (`Two-Eyes Verification Chain`):**
  1. Lộ trình Tổng thể & Ngưỡng Đóng Cổng `GATE G3`: `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`Chương 2–8`, Bảng `GATE G3 §7.3`) & `docs/architecture/ADR-002-market-leader-product-roadmap.md`
  2. Chuỗi Biên bản Phát hành Tiền nhiệm: `DEPLOY-wave0-gate-g0`, `DEPLOY-plan02-backbone`, `DEPLOY-wave1-gate-g1-2026-12-06.md`, `DEPLOY-wave2-gate-g2-2026-12-07.md` *(Mở khóa Wave 3 `PLAN-09..11`)*
  3. Thiết kế Kỹ thuật Hợp Nhất Wave 3 (`A1..A5`) & Migration PG17: `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` *(Bước `1.1` — `#63d9074`)*
  4. Mã nguồn Thực thi Song Song `PLAN-09`, `PLAN-10`, `PLAN-11`: Bước `2.1` (`#3220a36`), Bước `2.2 ∥ 2.3` (`#433cba2`), Bước `3.1 ∥ 3.2` (`#41a5e28`)
  5. Báo cáo Code Review, `OpenAPI 3.1.0` `0-Drift` & Kiểm toán Bảo mật `OWASP ASVS Level 2 / STRIDE`: `docs/tech/REVIEW-wave3-g3-asvs-l2-stride-2026-12-07.md` *(Bước `4.1` — `#6d450f4`, `144/144` Zero-Trust routes, vá `TL-FIX-G3-01..02`)*
  6. Báo cáo Phản biện Trực quan `UX-UI Reflection` 4 trục R1–R4 & Báo cáo E2E/Security/Load (`229/229` PASS): `docs/qa/UX-REFLECTION-wave3-ga-2026-12-07.md` & `docs/qa/QA-REPORT-wave3-gate-g3-ga-2026-12-07.md` *(Bước `4.2 ∥ 4.3` Vòng 2 — `#3de9694`, vá `5/5` lỗi `UXR-BUG-G3-01..03`, `QA-BUG-G3-01..02`)*
  7. Biên bản `QA Release Sign-off`: `docs/qa/QA-SIGNOFF-wave3-gate-g3-ga-2026-12-07.md` *(Bước `4.4` — `#5448dde`, `GO / APPROVED`, `229/229 PASS`, `P0 = P1 = P2 = P3 = 0`, `COUNT([TEST]) = 0`)*
  8. Hạ tầng CI `GATE G3 GA`, `INFRA` Kèm `down.sql 1:1` & `Restore Drill`, `.env.example` Fail-Closed Wave 3, `docs/SDLC-INDEX.md` (`v2.0 → v2.1` — `17/17`) & `code-graph/CODE-GRAPH.md` (`v3.3`): `Bước 4.5` (`#1f76714`)
- **Phán quyết Chính thức của DevOps Lead:** **`✅ GATE G3 PASSED — APPROVED FOR COMMERCIAL RELEASE KZTEK WORK OS 3.0 GA`**

---

## 1. Tóm Tắt Điều Hành & Chuỗi Phê Duyệt Chéo Đóng Cổng `GATE G3 — Work OS 3.0 GA`

Thực thi nguyên tắc kiểm soát chéo **Two-Eyes Principle (`Rule R4`)** tại bước cuối cùng của workflow `WF-FEATURE` *(Bước `4.6/12`)*, **DevOps Lead (L3)** đã tiến hành thẩm định độc lập toàn bộ đường ống CI/CD 3 tầng `GATE G3 GA` (`229` tests), bảo mật container & biến môi trường Fail-Closed Wave 3, hợp đồng `OpenAPI 3.1.0` (`88` schemas / `45` paths `0-drift`), chốt chặn chống phình mã nguồn `God-Component Guard` (`101` files `< 300` dòng) và vệ sinh CSS tuyệt đối (`0` `!important`), **diễn tập giao dịch nguyên tử cô lập đối xứng `1:1` (`BEGIN → down.sql → migration.sql → ROLLBACK`)** cho Migration PostgreSQL 17 hợp nhất Wave 3 trên `WorkingManager`, cùng toàn bộ **`17/17` tài liệu SDLC** và **100% tiêu chí định lượng của Cổng Nghiệm Thu Thương Mại `GATE G3` (`MASTER-PLAN §7.3`)**.

Kết quả kiểm toán độc lập xác nhận **100% tiêu chí đóng cổng `GATE G3` đạt trạng thái `PASS` tuyệt đối**, toàn bộ **`229/229`** bài kiểm thử tự động đa tầng (`183` Vitest + `25` Playwright PG17 + `21` Avalonia Headless) xanh sạch (`0%` hồi quy), diễn tập đối xứng Migration/Rollback PG17 đạt **`0` mất dữ liệu, `0` tồn dư**, kho lỗi mở **`P0 = P1 = P2 = P3 = 0`**, dữ liệu thực địa `PostgreSQL 17.11` sạch tuyệt đối (`COUNT([TEST]) = 0` trên `11/11` bảng trọng yếu), hoàn thiện trọn vẹn **`1.040 / 1.040 MD` (`100%`)** toàn chương trình — đủ điều kiện **phê duyệt phát hành thương mại chính thức `KZTEK Work OS 3.0 GA` (`3.0.0-ga`)**.

| Cấp Thẩm Định Trong Chuỗi `WF-FEATURE` | Vai Trò & Thẩm Quyền | Mã Hồ Sơ & Commit Đối Chứng | Kết Quả Thẩm Định Độc Lập | Trạng Thái Ký Duyệt |
|---|---|---|---|---|
| **Tech Lead** *(Thiết kế TDD)* | `L3 — Lead` *(Kiến trúc Wave 3)* | `TDD-wave3-ai-automation-enterprise-ga3` (`#63d9074`) | Chốt Migration PG17 hợp nhất Wave 3 (`11` bảng mới, `5` cột nullable, `10` chỉ mục, `2` Trigger `SecurityAuditLog`, `down.sql 1:1`), kiến trúc `Sovereign AI`, `Automation`, `Portfolio/OKRs`, `ASVS L2` & File Ownership Matrix. | **`✅ APPROVED`** |
| **Tech Lead** *(Review & ASVS L2)* | `L3 — Lead` *(Bảo mật & Hợp đồng)* | `REVIEW-wave3-g3-asvs-l2-stride` (`#6d450f4`) | Hợp nhất `OpenAPI 3.1.0` (`88` schemas / `45` paths `0-drift`), `144/144` Zero-Trust routes (`124` `withApiAuth` + `20` public), `OWASP ASVS L2 / STRIDE 7/7 PASS`, vá `TL-FIX-G3-01` (SSRF) & `TL-FIX-G3-02` (SSO Anti-CSRF). | **`✅ APPROVED`** |
| **UX/UI Reflection** *(Trực quan 4 trục)* | `L5 — Specialist` *(Light, Dark, Solar)* | `UX-REFLECTION-wave3-ga` (`#3de9694`) | Chụp & thẩm định `28/28` ảnh thực địa Light/Dark (gồm `8` ảnh tái chụp sau vá `UXR-BUG-G3-01..03`, `QA-BUG-G3-02`) + `21/21` Avalonia Headless (`Field Solar 16.2:1`); `4/4` trục R1–R4 PASS, `0px` tràn ngang, `CLS = 0.0000`. | **`✅ PASS 4/4`** |
| **QA Engineer** *(E2E, Security & Load)* | `L5 — Junior IC` *(Thực địa PG17)* | `QA-REPORT-wave3-gate-g3-ga` (`#3de9694`) | Vá đủ `5/5` lỗi Vòng 1; **`229/229` PASS** (`25` Playwright `G0..G3` + `183` Vitest + `21` Avalonia); Portfolio `103` dự án `P95 = 14.39ms < 120ms`; `0-byte` Egress; `0%` rò rỉ RAG/FieldPolicy; `COUNT([TEST]) = 0`. | **`✅ VERIFIED`** |
| **QA Lead** *(Sign-off & VETO)* | `L3 — Lead` *(Quyền `VETO` Rule R5)* | `QA-SIGNOFF-wave3-gate-g3-ga` (`#5448dde`) | Kiểm chứng độc lập `183/183` Vitest + `21/21` Avalonia + PG17 `48` bảng & 2 Trigger `O` + `COUNT([TEST]) = 0` + `0` `!important` + `WINFORMS_NODE_REFS = 0`; `P0 = P1 = P2 = P3 = 0`; **không VETO**. | **`✅ GO / SIGN-OFF`** |
| **DevOps Engineer** *(CI G3 & SDLC 17)* | `L5 — Junior IC` *(IaC & Governance)* | `INFRA-wave3-gate-g3-ga` (`#1f76714`) • `ci-gate-g0.yml` • `SDLC-INDEX` v2.0 | Khóa CI `GATE G3 GA` (`229` tests, `101` files `< 300` dòng, `0` `!important`, PG17 `48` bảng / `21` chỉ mục / `2` Trigger), `.env.example` Fail-Closed Wave 3, `Restore Drill` (`497.4 ms`, `48/48` bảng), `SDLC-INDEX` (`17/17`) & `CODE-GRAPH` v3.3. | **`✅ READY`** |
| **DevOps Lead** *(Phát hành GA 3.0)* | `L3 — Lead` *(Two-Eyes Gate G3 GA)* | `DEPLOY-work-os-3.0-ga-2026-12-07` *(Biên bản này)* | Thực thi 6 phép kiểm toán độc lập (dry-run đối xứng `BEGIN → DOWN → UP → ROLLBACK` PG17 đạt `1:1`, `0` mất dữ liệu, `0` tồn dư; YAML/OpenAPI/Guard/Dockerfile/Env/17 SDLC PASS); ký phát hành **`KZTEK Work OS 3.0 GA`**. | **`✅ APPROVED`** |

---

## 2. Kết Quả 6 Phép Kiểm Toán Độc Lập `Two-Eyes` Của DevOps Lead (`Migration Symmetry, CI/CD & Security Audit`)

Thực thi kiểm định trực tiếp trên kho mã nguồn và CSDL `PostgreSQL 17.11 (WorkingManager)` lúc **`2026-12-08 01:08–01:09 (GMT+7)`**, DevOps Lead đã chạy **6 phép kiểm toán độc lập** (`100% Exit Code = 0`):

| Hạng Mục Kiểm Toán Trực Tiếp | Lệnh / Phép Kiểm Chứng Thực Thi Độc Lập | Kết Quả Thu Được Thực Tế (`Exit Code = 0`) | Đánh Giá |
|---|---|---|---|
| **1. Diễn Tập Đối Xứng `1:1` Migration/Rollback PG17 Wave 3 (`Safe Transactional Dry-Run`)** | Chạy giao dịch nguyên tử cô lập `BEGIN → down.sql → kiểm đếm bảng/cột/chỉ mục/trigger/hàm/dữ liệu gốc → migration.sql → kiểm đếm tái tạo → ROLLBACK` trực tiếp trên `WorkingManager` (`0` thay đổi dữ liệu thật). | `DRY_RUN_SYMMETRY_OK = true`: Trước dry-run có `48` bảng (`11` Wave 3), `5` cột, `10` chỉ mục Wave 3, `2` Trigger `O`, `1` hàm, `2` Users / `1` Project / `2` Tasks / `0` Tickets. Sau `down.sql`: **`37` bảng (`0` Wave 3), `0` cột, `0` chỉ mục, `0` Trigger, `0` hàm**, bảo toàn nguyên vẹn `2/1/2/0` (`0` mất dữ liệu, `0` tồn dư). Sau `migration.sql`: khôi phục chính xác **`48` bảng (`11/11` Wave 3), `5/5` cột, `10/10` chỉ mục, `2/2` Trigger `O`, `1/1` hàm**. Sau `ROLLBACK`: khớp `100%` trạng thái gốc. | **`✅ PASS (1:1)`** |
| **2. Hợp Lệ Hóa Đường Ống CI `GATE G3 GA` & Dual-Mode Compose** | Kiểm định cú pháp YAML bằng Python `yaml.safe_load` trên `.github/workflows/ci-gate-g0.yml` (`386` dòng) và `docker-compose.yml`. | `CI_YAML_OK`: Đủ 3 tầng job (`web-security-and-typecheck`, `playwright-e2e-gate-g0`, `avalonia-mobile-headless`), khóa đủ **`229` tests** (`183` Vitest + `25` Playwright `G0..G3` + `21` Avalonia). `COMPOSE_YAML_OK`: Đủ 4 services (`db`, `redis`, `migrate`, `app`) hỗ trợ Dual-Mode `On-Premise` ↔ `Cloud HA`. | **`✅ PASS`** |
| **3. Khóa Hợp Đồng `OpenAPI 3.1.0` (`0-Drift`)** | Đọc trực tiếp `public/openapi.json` và chạy `git diff --exit-code public/openapi.json`. | `OPENAPI_OK`: `openapi = 3.1.0`, `version = 3.0.0`, **`45` paths**, **`88` schemas**; `OPENAPI_DIFF_EXIT = 0` (`0-drift`). | **`✅ PASS`** |
| **4. Chốt Chặn `God-Component Guard` & Vệ Sinh CSS Tuyệt Đối** | Quét trực tiếp `23` gốc thư mục/tệp bảo vệ Wave 1–3 và kiểm đếm `!important` trong `src/app/globals.css`. | `GUARD_OK = true`: **`101` files** được kiểm toán, **`0` vi phạm `≥ 300` dòng** (tệp dài nhất **`297` dòng** tại `src/app/board/board-view.tsx`); **`importantCount = 0`** (`0` `!important` toàn dự án — đã dọn sạch `QAL-NOTE-G2-01`). | **`✅ PASS`** |
| **5. Cứng Hóa Container `Dockerfile` & `.env.example` Fail-Closed Wave 3** | Đối soát trực tiếp `Dockerfile` (`94` dòng) và `.env.example` (`117` dòng). | `DOCKERFILE_OK`: `nonRoot = True` (`USER nextjs`), `healthcheck = True` (`HEALTHCHECK /api/health` bằng Node built-in `fetch`). `ENV_EXAMPLE_OK`: `missing = []` — đủ `11/11` khóa Fail-Closed Wave 0–3 (`AUTH_SECRET`, `ENCRYPTION_KEY 64 hex`, `GIT_WEBHOOK_SECRET`, `AI_PROVIDER_MODE=LOCAL_ONLY`, `AI_SOVEREIGN_MODE`, `AI_ALLOW_CLOUD_EGRESS=false`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `SSO_STATE_SECRET`, `TOTP_ISSUER`, `CALENDAR_SYNC_ENABLED`). | **`✅ PASS`** |
| **6. Xác Minh Đủ `17/17` Tài Liệu SDLC (`v2.0 → v2.1`) & `CODE-GRAPH` (`v3.3`)** | Kiểm đếm trực tiếp đủ `17/17` mã chuẩn `01_VS → 17_Admin_Guide` trong `docs/SDLC-INDEX.md` và đối chiếu `code-graph/CODE-GRAPH.md`. | `SDLC_17_OK`: **`count = 17`**, `missing = []` (phủ đủ `17/17` đầu mục `Rule R13 & R15`, không thiếu mục). `CODE_GRAPH_OK = True` (đồng bộ `v3.3`, `144/144` Zero-Trust routes, `48` bảng PG17, `A1..A5` GA 3.0). | **`✅ PASS`** |

### 2.1. Bảng Đối Chiếu Trực Tiếp Số Liệu Diễn Tập Đối Xứng `1:1` PG17 Wave 3 (`Safe Transactional Dry-Run`)

| Giai Đoạn Giao Dịch Nguyên Tử (`WorkingManager`) | Tổng Bảng | Bảng Wave 3 | Cột Wave 3 | Chỉ Mục Wave 3 | Trigger `SecurityAuditLog` | Hàm PG17 | Users / Projects / Tasks / Tickets |
|---|---:|---:|---:|---:|---:|---:|---|
| **1. Trước Dry-Run (`before`)** | `48` | `11` | `5` | `10` | `2` (`O`) | `1` | `2` / `1` / `2` / `0` |
| **2. Sau `down.sql` (`afterDown`)** | **`37`** | **`0`** | **`0`** | **`0`** | **`0`** | **`0`** | **`2` / `1` / `2` / `0`** *(0 mất dữ liệu)* |
| **3. Sau `migration.sql` (`afterUp`)** | **`48`** | **`11`** | **`5`** | **`10`** | **`2` (`O`)** | **`1`** | **`2` / `1` / `2` / `0`** *(Tái tạo 1:1)* |
| **4. Sau `ROLLBACK` (`afterRollback`)** | **`48`** | **`11`** | **`5`** | **`10`** | **`2` (`O`)** | **`1`** | **`2` / `1` / `2` / `0`** *(Nguyên vẹn 100%)* |

---

## 3. Ma Trận Đối Soát 100% Tiêu Chí Đóng Cổng `GATE G3 — Work OS 3.0 GA` (`MASTER-PLAN §7.3`)

Toàn bộ **9 nhóm tiêu chí nghiệm thu định lượng** của Cổng **`GATE G3 — KZTEK Work OS 3.0 GA`** trên cả 5 bề mặt (`A1..A5`) đã được thẩm định chéo độc lập và xác nhận đạt `100%`:

| # | Tiêu Chí Cổng `GATE G3` (`MASTER-PLAN §7.3`) | Ngưỡng Cứng Bắt Buộc | Kết Quả Đã Kiểm Chứng & Phê Duyệt | Phán Quyết |
|---|---|---|---|---|
| **1** | `Sovereign AI Local Only` (`BR-11`) & chống SSRF Cloud Metadata (`TL-FIX-G3-01`) | **`0-byte`** rò rỉ ra Internet ngoài LAN; chặn tuyệt đối `169.254.169.254` / `metadata.google.internal` | `TC-G3-01` & `wave3-sovereign-ai.test.ts` (`18/18` PASS): `mode = LOCAL_ONLY`, `externalBytesSent = 0`; `assertSovereignEndpointAllowed` chặn `100%` Cloud LLM & Cloud Metadata SSRF. | **`✅ PASS`** |
| **2** | Cô lập `Hybrid RAG` (`EC-05`, `BR-16`) & `FieldPolicyGuard` (`US-012`) | **`0%`** rò rỉ chéo dự án & `internalNotes`; cắt bỏ `costRate`/`budgetHours`, che SĐT `0904***889` | `TC-G3-01`, `TC-G3-03` & `wave3-plan11-enterprise.test.ts`: `MEMBER` truy vấn RAG `0%` lộ dự án ngoài; `/api/portal/ai-deflect` chỉ trả `isPublished = true`; `VIEWER` trên `/api/portfolio` bị cắt sạch trường tài chính. | **`✅ PASS`** |
| **3** | Hiệu năng `Executive Portfolio 100+` dự án (`BR-17`) & `No-Code Automation` (`hopCount ≤ 3`) | `API P95 < 120ms` trên `100+` dự án; chặn vòng lặp `hopCount > 3` (`LOOP_ABORTED`) | Benchmark thực địa `103` dự án trên PG17 đạt **`P95 = 14.39ms–15.35ms`** (nhanh gấp **`7.8×`** ngưỡng `120ms`); `hopCount = 4` bị chặn cứng `LOOP_ABORTED` (`10/10` Vitest PASS). | **`✅ PASS`** |
| **4** | Bảo mật doanh nghiệp `OWASP ASVS Level 2` / `STRIDE` (`2FA`, `SSO`, `AuditLog`, `Remote Wipe`) | `7/7` trục `ASVS L2/STRIDE` PASS; Trigger PG17 chặn `UPDATE/DELETE/TRUNCATE` (`42501`); `EC-11` `403 ACCOUNT_DEACTIVATED` | `REVIEW-wave3-g3-asvs-l2-stride` PASS `7/7`; `SecurityAuditLog` khóa cứng bởi 2 Trigger `tgenabled = 'O'` (chặn `TRUNCATE` mã `42501`); `TOTP 2FA` `AES-256-GCM`; `SSO` Fail-Closed Anti-CSRF + Rate Limit (`TL-FIX-G3-02`); `Remote Wipe` xóa sạch SQLite/ảnh đệm trên Avalonia (`21/21` PASS). | **`✅ PASS`** |
| **5** | Công cụ Desktop OS `A3` (`Ctrl+Alt+Space`, `Ctrl+Alt+B`, `NSIS/MSI`) & WinForms `KztekComponent` (`Rule R9`) | `Quick-Capture < 100ms`, `Bug Clip ≤ 3s`, Electron hardened `sandbox: true`, `KztekWorkApp.cs` `0` `node_modules` | `wave3-plan10-automation-desktop` (`10/10` PASS) + `electron-security` (`5/5` PASS) + `WINFORMS_NODE_REFS = 0` chuẩn WinForms `KztekComponent` (`Rule R9`), cấu hình `NSIS/MSI` đầy đủ. | **`✅ PASS`** |
| **6** | Phản biện trực quan `UX-UI Reflection` 4 trục R1–R4 & Mobile `A2`/`A4` | `4/4` trục R1–R4 PASS Light/Dark/Solar, `0px` tràn ngang, `CLS = 0.00`, vùng chạm `≥ 44px` | `UX-REFLECTION-wave3-ga` Vòng 2: `28/28` ảnh Light/Dark đạt `4/4` trục R1–R4 PASS, `overflowX = 0px`, `CLS = 0.0000`, `flexBtnAligned = 100%`, `Avalonia 21/21 PASS` (`Field Solar 16.2:1`). | **`✅ PASS`** |
| **7** | Hồi quy toàn hệ sinh thái (`G0..G3`), Zero-Trust & `OpenAPI 3.1.0` | `0%` hồi quy đa tầng; `144/144` Zero-Trust routes; `OpenAPI 3.1.0` `0-drift` | **`229/229` (`100%`) PASS** (`25` Playwright E2E + `183` Vitest + `21` Avalonia Headless); `144/144` Zero-Trust routes (`124` `withApiAuth` + `20` public); `OpenAPI 3.1.0` `v3.0.0` (`88` schemas / `45` paths `0-drift`). | **`✅ PASS`** |
| **8** | Vệ sinh dữ liệu, kỷ luật mã nguồn, đối xứng Rollback PG17 & kho lỗi mở | `P0 = P1 = 0`, `COUNT([TEST]) = 0`, `0` `!important`, `0` file ≥ 300 dòng, đối xứng `UP ↔ DOWN 1:1` | `COUNT([TEST]) = 0` trên `11/11` bảng; `0` `!important`; `0/101` file UI ≥ `300` dòng (max `297`); dry-run `BEGIN → DOWN → UP → ROLLBACK` PASS `1:1`; **`P0 = P1 = P2 = P3 = 0`**. | **`✅ PASS`** |
| **9** | Cổng CI `GATE G3 GA`, `Restore Drill` & Đủ `17/17` Tài Liệu SDLC (`Rule R13 & R15`) | CI `229` tests `yaml.safe_load` Exit `0`; `Restore Drill` `48/48` bảng + `2/2` Trigger; đủ `17/17` SDLC & `CODE-GRAPH v3.3` | `.github/workflows/ci-gate-g0.yml` Exit `0`; `Restore Drill` `pg_dump -Fc` (`497.4 ms` / `158.389 bytes`) & `pg_restore --list` (`357` TOC entries / `48/48` bảng / `2/2` Trigger); `SDLC-INDEX v2.1` đủ **`17/17`** đầu mục; `CODE-GRAPH v3.3`. | **`✅ PASS`** |

---

## 4. Tổng Kết Hoàn Thành Toàn Chương Trình `KZTEK Work OS 3.0 GA` (`1.040 / 1.040 MD` — `100%`)

Chương trình nâng cấp toàn diện **KZTEK Work Management → KZTEK Work OS 3.0 GA** phủ trọn **5 bề mặt sản phẩm (`A1` Web Core, `A2` Mobile Web PWA, `A3` Desktop Electron & WinForms R9, `A4` Native Mobile `.NET 8` Avalonia, `A5` Customer Portal)** đã hoàn thành **`100%`** xuyên suốt **4 Làn sóng (`Wave 0 → Wave 3`)**, **11 Gói thực thi (`PLAN-01 → PLAN-11`)** và **4 Cổng kiểm duyệt chất lượng (`GATE G0 → GATE G3`)**:

| Làn Sóng & Cổng Kiểm Duyệt | Các Gói Thực Thi | Khối Lượng (`MD`) | Tích Lũy (`%`) | Biên Bản Phát Hành & Cột Mốc Kỹ Thuật Đã Khóa Cứng | Trạng Thái |
|---|---|---:|---:|---|---|
| **Wave 0 — `GATE G0`** *(An Ninh & Nền Móng)* | `PLAN-01` | `80 MD` | `80 / 1.040` (`7.7%`) | `DEPLOY-wave0-gate-g0`: Zero-Trust Middleware + `withApiAuth`, Fail-Closed `AUTH_SECRET`/`ENCRYPTION_KEY`, Container Non-Root, CI 3 tầng khởi thủy & `SDLC-INDEX v1.0`. | **`✅ CLOSED`** |
| **Wave 1 — `GATE G1`** *(Backbone & Multi-App UI)* | `PLAN-02`, `PLAN-03`, `PLAN-04`, `PLAN-05` | `320 MD` | `400 / 1.040` (`38.5%`) | `DEPLOY-plan02-backbone` & `DEPLOY-wave1-gate-g1-2026-12-06`: PG17 `ltree`/`unaccent`/`pg_trgm`, WBS 4 tầng, DAG, Field-Level Merge, `OpenAPI 3.1.0`, Dual-Mode Bus/Outbox, KzUI `< 280` dòng, `A3` IDE 3-Pane, `A4` Avalonia R9, `A5` Ticket ↔ Task `< 1s` (`125/125` tests). | **`✅ CLOSED`** |
| **Wave 2 — `GATE G2`** *(Field Moat & Omnichannel)* | `PLAN-06`, `PLAN-07`, `PLAN-08` | `330 MD` | `730 / 1.040` (`70.2%`) | `DEPLOY-wave2-gate-g2-2026-12-07`: Interactive Gantt `60 FPS`, TimeLog đơn phiên & Timesheet Lock, Project Docs `@Task`, Custom Fields GIN, Avalonia `SQLite WAL` Hầm B3 `4h` + `Field Solar 16.2:1` + Skia `G009`, Chunked Upload `1MB`, SLA nghỉ lễ VN, Zalo ZNS, CSAT `≤ 2` Reopen & Git PR Webhook (`167/167` tests). | **`✅ CLOSED`** |
| **Wave 3 — `GATE G3 GA`** *(Sovereign AI, Automation & Enterprise)* | `PLAN-09`, `PLAN-10`, `PLAN-11` | `310 MD` | **`1.040 / 1.040` (`100.0%`)** | **`DEPLOY-work-os-3.0-ga-2026-12-07`** *(Biên bản này)*: `Sovereign AI Ollama LAN 0-Egress`, Hybrid RAG tiền lọc RBAC, `No-Code Automation` (`hopCount ≤ 3`), Desktop OS Tools (`Ctrl+Alt+Space < 100ms`, `Ctrl+Alt+B ≤ 3s`, `NSIS/MSI`, WinForms `KztekComponent` R9), `Executive Portfolio 100+` (`P95 = 14.39ms`), `Company OKRs`, `OWASP ASVS L2` (`2FA/SSO/AuditLog SHA-256 + 2 Trigger PG17/Remote Wipe EC-11`), `/mobile` QR Hub, `Restore Drill`, `17/17` SDLC (`229/229` tests). | **`✅ GA 3.0 APPROVED`** |
| **TỔNG CHƯƠNG TRÌNH** | **`PLAN-01 → PLAN-11`** | **`1.040 MD`** | **`100.0%`** | **`4/4` Cổng `G0..G3` Đóng Sổ • `5/5` Bề Mặt `A1..A5` Hoàn Thiện • `229/229` Tests Xanh • `17/17` Tài Liệu SDLC** | **`🏆 100% COMPLETE`** |

---

## 5. Runbook Cắt Chuyển Production Thương Mại `3.0.0-ga` (`Cutover Có Migration PG17 Wave 3 — Rule R15`)

Quy trình dưới đây dành cho kỹ sư vận hành thực hiện nâng cấp máy chủ Production từ `0.4.0-wave2-gate-g2` lên bản phát hành thương mại **`3.0.0-ga`** (áp dụng Migration PG17 hợp nhất Wave 3 `100%` bổ sung, không khóa bảng lâu).

### 5.1. Danh Mục Kiểm Tra Biến Môi Trường Production `Fail-Closed` (Bắt Buộc Trước Cắt Chuyển)

Xác nhận tệp `.env` trên máy chủ Production (`chmod 600 .env`) đã cấu hình đầy đủ các khóa bảo mật Fail-Closed (`QA-OBS-G3-01`):

| Biến Môi Trường | Yêu Cầu Định Dạng Bắt Buộc Trên Production | Hành Vi Bảo Vệ `Fail-Closed` Khi Thiếu / Sai |
|---|---|---|
| **`AUTH_SECRET`** | Chuỗi ngẫu nhiên **`≥ 32` ký tự** (`openssl rand -base64 32`) | Runtime từ chối khởi động (`fail-fast`), chặn giả mạo JWT/Session. |
| **`ENCRYPTION_KEY`** | Chuỗi **`64` ký tự hex (`32 bytes`)** (`openssl rand -hex 32`) | **AES-256-GCM Fail-Closed**: mã hóa SMTP, Zalo, Web Push, **TOTP 2FA** (`/api/auth/2fa/setup`) và **SSO** (`SsoProviderConfig`). |
| **`SSO_STATE_SECRET`** | Chuỗi ngẫu nhiên **`≥ 32` ký tự** (`openssl rand -base64 32`) | Khóa ký Anti-CSRF `state` cho luồng đăng nhập `OIDC / SAML / LDAP` kết hợp Rate Limit (`TL-FIX-G3-02`). |
| **`AI_PROVIDER_MODE`** / **`AI_SOVEREIGN_MODE`** / **`AI_ALLOW_CLOUD_EGRESS`** | Neo cứng **`"LOCAL_ONLY"`** / **`"LOCAL_ONLY"`** / **`"false"`** | Đảm bảo **`0-byte`** rò rỉ dữ liệu ra Internet công cộng (`BR-11`); chỉ cho phép gọi `OLLAMA_BASE_URL` trong LAN nội bộ (chặn tuyệt đối SSRF Cloud Metadata `TL-FIX-G3-01`). |
| **`OLLAMA_BASE_URL`** / **`OLLAMA_MODEL`** / **`OLLAMA_EMBED_MODEL`** / **`AI_CIRCUIT_BREAKER_MS`** | `http://<lan-gpu-ip>:11434`, `qwen2.5:7b-instruct`, `bge-m3`, `8000` | Kết nối máy chủ AI nội bộ LAN; tự động ngắt mạch sau `8.000 ms` sang `LocalHeuristicAdapter` (`EC-08`). |
| **`GIT_WEBHOOK_SECRET`** & **`ZALO_WEBHOOK_SECRET`** | Khóa bí mật **`≥ 32` ký tự** (`openssl rand -hex 32`) | Fail-Closed **`HTTP 403`** nếu thiếu khóa + chống Replay **`409 REPLAY_DUPLICATE`** / `± 300s`. |
| **`COOKIE_SECURE`** & **`INFRA_PROFILE`** | `COOKIE_SECURE="true"` sau HTTPS; On-Premise: `ONPREM / postgres / postgres / local` — Cloud HA: `CLUSTER / redis / redis / s3` | Giữ nguyên kiến trúc Dual-Mode `0-Redis` cho On-Premise và đa bản sao cho Cloud HA. |

### 5.2. Giai Đoạn 1 — Tiền Kiểm Tra, Sao Lưu Nén `pg_dump -Fc` & Áp Migration PG17 Wave 3

```bash
# 1. Kiểm tra đĩa trống (>= 25%), khóa quyền .env và lưu vết IMAGE_TAG cũ
df -h /opt/kztek-work-manager /var/lib/docker
chmod 600 .env
mkdir -p /opt/kztek-backups public/uploads/portal-quarantine public/uploads/.chunk-sessions
grep '^IMAGE_TAG=' .env > /opt/kztek-backups/previous_image_tag_ga3.env

# 2. Kiểm tra đủ tên biến Fail-Closed Wave 3 (KHÔNG in giá trị bí mật ra màn hình)
grep -E '^(IMAGE_TAG|DATABASE_URL|AUTH_SECRET|ENCRYPTION_KEY|SSO_STATE_SECRET|GIT_WEBHOOK_SECRET|AI_PROVIDER_MODE|AI_SOVEREIGN_MODE|AI_ALLOW_CLOUD_EGRESS|OLLAMA_BASE_URL|COOKIE_SECURE)=' .env | cut -d= -f1

# 3. Sao lưu nén PG17 (-Fc) và xác minh mục lục TOC trước khi áp Migration
BACKUP_FILE="/opt/kztek-backups/WorkingManager_pre_ga3_$(date +%Y%m%d_%H%M%S).dump"
docker exec kztek-work-management-db sh -c \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner --no-acl' > "${BACKUP_FILE}"
docker exec -i kztek-work-management-db pg_restore --list < "${BACKUP_FILE}" | head -n 15

# 4. Áp Migration PostgreSQL 17 hợp nhất Wave 3 (100% additive & idempotent, < 1 giây)
docker exec -i kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1' \
  < prisma/migrations/20261207_wave3_ai_automation_enterprise_ga3/migration.sql

# 5. Xác minh đủ 48 bảng và 2 Trigger bất biến SecurityAuditLog đang kích hoạt ('O')
docker exec kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT count(*) AS total_tables FROM pg_tables WHERE schemaname='\''public'\''; SELECT tgname, tgenabled FROM pg_trigger WHERE NOT tgisinternal AND tgrelid='\''\"SecurityAuditLog\"'\''::regclass ORDER BY tgname;"'
```

### 5.3. Giai Đoạn 2 — Cắt Chuyển Container `3.0.0-ga` & 6 Phép Kiểm Tra Khói (`Post-Deploy Smoke ≤ 5 Phút`)

```bash
# 1. Cập nhật IMAGE_TAG="3.0.0-ga" (hoặc "stable") và cắt chuyển:
# Chế độ A — On-Premise Single-Server + Ollama LAN (Mặc định, 0 Redis):
docker compose config --quiet
docker compose pull migrate app
docker compose up -d

# Hoặc Chế độ B — Cloud HA Multi-Replica (--profile cloud-ha):
# docker compose --profile cloud-ha config --quiet
# docker compose --profile cloud-ha pull redis migrate app
# docker compose --profile cloud-ha up -d

# 2. Thực thi 6 phép kiểm tra khói bắt buộc (tất cả phải trả HTTP 200 / healthy / mã bảo mật chuẩn):
# Smoke 1: Container app đạt "healthy" & migrate thoát Exit 0
docker compose ps
docker inspect --format='{{.State.Health.Status}}' kztek-work-management

# Smoke 2: Kiểm tra /api/health kết nối thông suốt PG17
curl -fsS http://127.0.0.1:3000/api/health

# Smoke 3: Kiểm tra hợp đồng OpenAPI 3.1.0 GA 3.0 (45 paths / 88 schemas)
curl -fsS http://127.0.0.1:3000/api/openapi | grep -q '"version":"3.0.0"' && echo "OPENAPI_3_1_GA3_OK"

# Smoke 4: Xác nhận Zero-Trust chặn truy cập không phiên vào Sovereign AI, Portfolio & Security Audit (HTTP 401)
test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/api/portfolio)" = "401" && echo "ZERO_TRUST_PORTFOLIO_OK"
test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/api/security/audit-logs)" = "401" && echo "ZERO_TRUST_AUDITLOG_OK"

# Smoke 5: Xác nhận cổng /mobile QR Hub & /portal/faq hoạt động bình thường
test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/mobile)" = "200" && echo "MOBILE_QR_HUB_OK"

# Smoke 6: Kiểm tra logs 60s đầu sạch lỗi Unhandled Rejection & thiếu biến Fail-Closed
docker logs --tail 50 kztek-work-management
```

---

## 6. Kế Hoạch Khôi Phục Khẩn Cấp 2 Tầng & Ngưỡng Kích Hoạt Rollback (`Mandatory Rollback Plan — Rule R6`)

### 6.1. Ngưỡng Định Lượng Kích Hoạt Rollback Tức Thì (`Auto-Trigger Criteria`)

DevOps Lead hoặc Kỹ sư trực ca **BẮT BUỘC** kích hoạt Rollback ngay lập tức *(mitigate trước, phân tích root cause sau — `Rule R6`)* nếu xuất hiện bất kỳ dấu hiệu nào trong vòng `15` phút sau cắt chuyển:
1. Tỷ lệ lỗi máy chủ **`HTTP 5xx > 1.0%`** kéo dài quá `2` phút liên tục.
2. Độ trễ phản hồi API lõi (`/api/board`, `/api/portfolio`, `/api/ai/*`, `/api/portal/*`) vượt **`P95 > 500 ms`** kéo dài quá `3` phút.
3. Container `kztek-work-management` chuyển trạng thái **`unhealthy`** (`3` chu kỳ healthcheck liên tiếp thất bại) hoặc vòng lặp khởi động lại do thiếu biến `Fail-Closed`.
4. Phát hiện bất kỳ rò rỉ dữ liệu ngoài LAN ở chế độ `LOCAL_ONLY`, rò rỉ chéo quyền `RAG` / `FieldPolicyGuard`, hoặc sự cố xác thực `2FA/SSO`.

### 6.2. Tầng 1 — Rollback Ứng Dụng Không Chạm CSDL Trong `< 90 Giây` (`Zero Data Loss`)

Do toàn bộ `5` cột mở rộng trên `Project`/`User` đều `NULLABLE` và `11` bảng Wave 3 hoàn toàn độc lập, bản phát hành `0.4.0-wave2-gate-g2` vẫn vận hành bình thường trên lược đồ `48` bảng mà không mất dữ liệu Wave 3 đã phát sinh:

```bash
# 1. Khôi phục thẻ IMAGE_TAG ổn định trước đó (0.4.0-wave2-gate-g2) từ tệp đã lưu vết
PREV_TAG=$(cut -d= -f2 /opt/kztek-backups/previous_image_tag_ga3.env | tr -d '"')
sed -i "s|^IMAGE_TAG=.*|IMAGE_TAG=\"${PREV_TAG}\"|" .env

# 2. Cắt chuyển ngược container app về ảnh cũ và xác minh trạng thái healthy (< 90 giây)
docker compose up -d --no-deps app
docker inspect --format='{{.State.Health.Status}}' kztek-work-management
curl -fsS http://127.0.0.1:3000/api/health
```

### 6.3. Tầng 2 — `Safe Transactional DOWN Migration` Đối Xứng `1:1` (`Chỉ Dùng Khi Cần Hoàn Trả Lược Đồ`)

Khi cần hoàn trả tuyệt đối lược đồ CSDL về trạng thái `37` bảng của `0.4.0-wave2-gate-g2` *(đã được DevOps Lead kiểm chứng dry-run `BEGIN → DOWN → UP → ROLLBACK` đạt `0` mất dữ liệu, `0` tồn dư)*:

```bash
# Chạy kịch bản DOWN Migration nguyên tử (BEGIN ... COMMIT) — bảo toàn 100% 37 bảng & dữ liệu Wave 0–2
docker exec -i kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1' \
  < prisma/migrations/20261207_wave3_ai_automation_enterprise_ga3/down.sql
```

> **Khôi phục thảm họa (`Disaster Recovery`):** Trong kịch bản cực đoan cần phục hồi toàn vẹn trạng thái trước thời điểm cắt chuyển, chạy `pg_restore --clean --if-exists --no-owner --no-acl` từ bản sao lưu nén `${BACKUP_FILE}` đã tạo ở Giai đoạn 1 (RTO mục tiêu `< 15 phút`, đã diễn tập xác minh `Restore Drill` tại Bước `4.5`).

---

## 7. Chữ Ký Phê Duyệt Phát Hành Thương Mại Chính Thức (`Formal Commercial Release Approval — Work OS 3.0 GA`)

| Vai Trò | Cấp Bậc & Trách Nhiệm | Phán Quyết Chính Thức | Thời Điểm Ký Duyệt |
|---|---|---|---|
| **DevOps Lead** | `L3 — Lead` *(Two-Eyes Release Authority)* | **`✅ GATE G3 PASSED — APPROVED FOR COMMERCIAL RELEASE KZTEK WORK OS 3.0 GA`** | `2026-12-08 01:10 (GMT+7)` |
| **Báo cáo & Bàn giao** | **Engineering Manager (L2)** & **CTO (L1)** | Đóng sổ **`PLAN-wave3-ai-automation-enterprise-ga3-2026-12-07`** (`status: done`, `12/12` bước ✅) • Hoàn thành trọn vẹn **`1.040 / 1.040 MD` (`100%`)** toàn chương trình **`KZTEK Work OS 3.0 GA`** | `2026-12-08` |
