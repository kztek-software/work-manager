# BIÊN BẢN THẨM ĐỊNH PHÁT HÀNH CUỐI (`TWO-EYES RELEASE APPROVAL`) & ĐÓNG CỔNG NGHIỆM THU `GATE G2`: Hoàn Tất Toàn Bộ Làn Sóng 2 (`PLAN-06` + `PLAN-07` + `PLAN-08` = `330 MD`) & Mở Khóa Làn Sóng 3 (`PLAN-09`, `PLAN-10`, `PLAN-11` → `GA 3.0`)

- **Mã tài liệu:** `DEPLOY-wave2-gate-g2-2026-12-07`
- **Phiên bản:** `1.0` — Biên bản Thẩm định `Two-Eyes` Cuối (`Rule R4`), Xác Minh Đối Xứng Migration/Rollback PG17 Wave 2, Đóng Cổng Nghiệm Thu **`GATE G2`** & Chính Thức Mở Khóa **Wave 3 (`310 MD` → `GA 3.0`)** *(Bước `4.6/12`)*
- **Phiên bản phần mềm:** `0.4.0-wave2-gate-g2` (`Next.js 16.3.1 Standalone` • `PostgreSQL 17.11 ICU vi-VN + ltree/unaccent/pg_trgm` • `Redis 7-alpine Optional` • `.NET 8.0 Avalonia 11.0.10 KztekComponentAvalonia + SQLite WAL + SkiaSharp`)
- **Ngày thẩm định & phê duyệt:** `2026-12-07 23:16 (GMT+7)`
- **Người thẩm định & ký duyệt cuối:** **DevOps Lead (L3 — Lead)** — Báo cáo trực tiếp: **Engineering Manager (L2)** & **CTO (L1)**
- **Kế hoạch điều phối đóng sổ:** `docs/plans/PLAN-wave2-gantt-field-sla-g2-2026-12-07/PLAN-MASTER.md` (`PLAN-06: 168 MD` + `PLAN-07: 104 MD` + `PLAN-08: 58 MD` = trọn bộ **Wave 2 = `330 Man-Days`**, ưu tiên `P1`)
- **Bộ hồ sơ căn cứ thẩm định độc lập (`Two-Eyes Verification Chain`):**
  1. Lộ trình Tổng thể & Ngưỡng Đóng Cổng `GATE G2`: `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`Chương 2–8`, Bảng `GATE G2 §7.3` & Hàng đợi Chương 8) & `docs/architecture/ADR-002-market-leader-product-roadmap.md`
  2. Biên bản Phát hành Làn sóng 1 (`GATE G1`): `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.md` *(Mở khóa `PLAN-06..08`)*
  3. Thiết kế Kỹ thuật Hợp Nhất Wave 2 (`A1..A5`) & Migration PG17: `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` *(Bước `1.1` — `#f675ad6`)*
  4. Mã nguồn Thực thi `PLAN-06`, `PLAN-07`, `PLAN-08`: Bước `2.1` (`#ea18ab9`), `2.2` (`#ed5b604`), `3.1` (`#f691873`), `3.2` (`#3b20e00`), `3.3` (`#a73b7ff`)
  5. Báo cáo Code Review & Kiểm toán Bảo mật `/security-audit-stride`: `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.md` *(Bước `4.1` — `#774a471`, `OWASP 10/10`, `STRIDE 6/6`, `TL-FIX-G2-01..04`)*
  6. Báo cáo Phản biện Trực quan `UX-UI Reflection` 4 trục R1–R4: `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md` *(Bước `4.2` — `#5ee37bb`, `24` ảnh Light/Dark + `Field Solar 16.2:1`, `4/4` trục PASS)*
  7. Báo cáo Kiểm thử E2E Thực địa, Diễn tập Hầm B3 `4 giờ` & Biên bản `QA Release Sign-off`: `docs/qa/QA-REPORT-wave2-gate-g2-2026-12-07.md` (`#5ee37bb`, vá `BUG-G2-REG-01..03`) & `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.md` *(Bước `4.4` — `#7a20a4b`, `167/167 PASS`, `GO`, `P0 = P1 = P2 = 0`)*
  8. Hạ tầng CI `GATE G2`, `INFRA` Kèm SQL Rollback Đối Xứng `1:1`, `.env.example` Fail-Closed Wave 2, `docs/SDLC-INDEX.md` (`v1.5 → v1.6`) & `code-graph/CODE-GRAPH.md` (`v3.1`): `Bước 4.5` (`#8c4a31e`)
- **Phán quyết Chính thức của DevOps Lead:** **`✅ GATE G2 PASSED — APPROVED FOR PRODUCTION RELEASE & UNLOCKING WAVE 3 (PLAN-09, PLAN-10, PLAN-11 → GA 3.0)`**

---

## 1. Tóm Tắt Điều Hành & Chuỗi Phê Duyệt Chéo Đóng Cổng `GATE G2` (`Wave 2 Complete`)

Thực thi nguyên tắc kiểm soát chéo **Two-Eyes Principle (`Rule R4`)** tại chặng cuối của workflow `WF-FEATURE` *(Bước `4.6/12`)*, **DevOps Lead (L3)** đã tiến hành thẩm định độc lập toàn bộ đường ống CI/CD `GATE G2`, bảo mật container & biến môi trường Fail-Closed Wave 2, hợp đồng `OpenAPI 3.1.0`, chốt chặn chống phình mã nguồn `God-Component Guard`, **diễn tập giao dịch an toàn đối xứng `1:1` (`BEGIN → DOWN → UP → ROLLBACK`)** cho Migration PostgreSQL 17 hợp nhất Wave 2 trên `WorkingManager`, và toàn bộ **10/10 tiêu chí định lượng của Cổng Nghiệm Thu `GATE G2` (`MASTER-PLAN §7.3`)** phủ trọn **5 bề mặt sản phẩm (`A1..A5`)** của **Làn sóng 2 (`Wave 2 = 330 MD`)**.

Kết quả kiểm toán độc lập xác nhận **100% (`10/10`) tiêu chí đóng cổng `GATE G2` đạt trạng thái `PASS` tuyệt đối**, toàn bộ **`167/167`** bài kiểm thử tự động đa tầng xanh sạch (`0%` hồi quy), diễn tập đối xứng Migration/Rollback PG17 đạt **`0` mất dữ liệu, `0` tồn dư**, kho lỗi chặn phát hành **`P0 = P1 = P2 = 0`**, dữ liệu thực địa `PostgreSQL 17.11` sạch tuyệt đối (`COUNT([TEST]) = 0` trên `14/14` bảng), đủ điều kiện phê duyệt phát hành Production bản **`0.4.0-wave2-gate-g2`** và **chính thức mở khóa Làn sóng 3 (`Wave 3`: `PLAN-09`, `PLAN-10`, `PLAN-11` = `310 MD` → `GA 3.0`)**.

| Cấp Thẩm Định Trong Chuỗi `WF-FEATURE` | Vai Trò & Thẩm Quyền | Mã Hồ Sơ & Commit Đối Chứng | Kết Quả Thẩm Định Độc Lập | Trạng Thái Ký Duyệt |
|---|---|---|---|---|
| **Tech Lead** *(Thiết kế TDD)* | `L3 — Lead` *(Kiến trúc Wave 2)* | `TDD-wave2-gantt-field-sla-g2` (`#f675ad6`) | Chốt Migration PG17 hợp nhất Wave 2 (`14` bảng, `18` cột, `5` chỉ mục), File Ownership Matrix, `Gantt 60 FPS`, `Avalonia SQLite WAL + Skia G009 + Solar 16.2:1`, `SLA + CSAT + Git Webhook`. | **`✅ APPROVED`** |
| **Tech Lead** *(Review & STRIDE)* | `L3 — Lead` *(Bảo mật & Mã nguồn)* | `REVIEW-wave2-g2-stride-audit` (`#774a471`) | `/verify-pr` xanh `100%` (`tsc = 0`, `build = 0`, `131/131` Vitest, `16/16` Headless); `OWASP 10/10 PASS`, `STRIDE 6/6 MITIGATED`; đóng dứt điểm `TL-FIX-G2-01..04`. | **`✅ APPROVED`** |
| **UX/UI Reflection** *(Trực quan 4 trục)* | `L5 — Specialist` *(Light, Dark, Solar)* | `UX-REFLECTION-wave2-gate-g2` (`#5ee37bb`) | Chụp & thẩm định `24/24` ảnh thực địa Light/Dark (`A1`, `A2`, `A3`, `A5`) + `16/16` Avalonia Headless (`Field Solar 16.2:1`, `G008`); `4/4` trục R1–R4 PASS, `0px` tràn ngang. | **`✅ PASS 4/4`** |
| **QA Engineer** *(E2E & B3 Drill)* | `L5 — Junior IC` *(Thực địa PG17)* | `QA-REPORT-wave2-gate-g2` (`#5ee37bb`) | Đóng `BUG-G2-REG-01..03`; **`167/167` PASS** (`20` Playwright + `131` Vitest + `16` Avalonia Hầm B3 `4 giờ`); `TimeLog 50` concurrent `0%` trùng; `CSAT ≤ 2` `REOPEN 19–50ms`; `Git PR 17–37ms`. | **`✅ VERIFIED`** |
| **QA Lead** *(Sign-off & VETO)* | `L3 — Lead` *(Quyền `VETO` Rule R5)* | `QA-SIGNOFF-wave2-gate-g2` (`#7a20a4b`) | Kiểm chứng trực tiếp `131/131` Vitest + `16/16` Headless + SQL `COUNT([TEST]) = 0` trên `14/14` bảng (`37/37` bảng đồng bộ); `10/10` tiêu chí `GATE G2` PASS; `P0=P1=P2=0`; **không VETO**. | **`✅ GO / SIGN-OFF`** |
| **DevOps Engineer** *(CI G2 & INFRA)* | `L5 — Junior IC` *(IaC & Governance)* | `INFRA-wave2-gate-g2` (`#8c4a31e`) • `ci-gate-g0.yml` • `SDLC-INDEX` v1.5 | Khóa CI `GATE G2` `167` tests + kiểm toán PG17 (`14` bảng, `11` chỉ mục) + Guard `83` files `< 300` dòng + `.env.example` Fail-Closed Wave 2 + `down.sql` `1:1` & `CODE-GRAPH` v3.1. | **`✅ READY`** |
| **DevOps Lead** *(Phát hành Cuối)* | `L3 — Lead` *(Two-Eyes Gate G2)* | `DEPLOY-wave2-gate-g2-2026-12-07` *(Biên bản này)* | Dry-run giao dịch `BEGIN → DOWN → UP → ROLLBACK` trên PG17 xác nhận đối xứng `1:1` (`0` mất dữ liệu, `0` tồn dư), xác minh YAML/OpenAPI/Guard/Dockerfile; phê duyệt phát hành & mở khóa Wave 3. | **`✅ APPROVED`** |

---

## 2. Kết Quả Kiểm Toán Độc Lập `Two-Eyes` Của DevOps Lead (`Migration Symmetry, CI/CD & Security Audit`)

Thực thi kiểm định trực tiếp trên kho mã nguồn và CSDL `PostgreSQL 17.11 (WorkingManager)` lúc `2026-12-07 23:14–23:15 (GMT+7)`, DevOps Lead đã tự chạy **6 phép kiểm toán độc lập**:

| Hạng Mục Kiểm Toán Trực Tiếp | Lệnh / Phép Kiểm Chứng Thực Thi Độc Lập | Kết Quả Thu Được Thực Tế (`Exit Code = 0`) | Đánh Giá |
|---|---|---|---|
| **1. Diễn Tập Đối Xứng `1:1` Migration/Rollback PG17 Wave 2 (`Safe Dry-Run`)** | Chạy giao dịch nguyên tử cô lập `BEGIN → down.sql → kiểm đếm bảng/chỉ mục/cột/bản ghi gốc → migration.sql → kiểm đếm tái tạo → ROLLBACK` trên `WorkingManager` (không làm thay đổi dữ liệu thật). | `DRY_RUN_SYMMETRY_OK`: Trước dry-run có `1` Project, `2` Tasks, `0` Tickets, `18` cột Wave 2. Sau `down.sql`: **`0` bảng Wave 2, `0` chỉ mục Wave 2, `0` cột Wave 2**, bảo toàn nguyên vẹn `1` Project / `2` Tasks (`0` mất dữ liệu). Sau chạy lại `migration.sql`: khôi phục đủ **`14/14` bảng, `5/5` chỉ mục PG17, `18/18` cột**. Sau `ROLLBACK`: dữ liệu thực địa nguyên vẹn `100%`. | **`✅ PASS (1:1)`** |
| **2. Hợp Lệ Hóa Đường Ống CI `GATE G2` & Dual-Mode Compose** | Kiểm định cú pháp YAML bằng Python `yaml.safe_load` trên `.github/workflows/ci-gate-g0.yml` (`355` dòng) và `docker-compose.yml`. | • `CI_YAML_OK`: Đủ 3 tầng job (`web-security-and-typecheck`, `playwright-e2e-gate-g0`, `avalonia-mobile-headless`), tích hợp trọn **`167` tests** (`131` Vitest + `20` Playwright gồm `wave2-gate-g2.spec.ts` + `16` `.NET 8` Avalonia Hầm B3). — • `COMPOSE_YAML_OK`: Đủ 4 services (`db`, `redis`, `migrate`, `app`) tương thích Dual-Mode `On-Premise` ↔ `Cloud HA`. | **`✅ PASS`** |
| **3. Khóa Hợp Đồng `OpenAPI 3.1.0` (`0-Drift`)** | Đọc trực tiếp `public/openapi.json` và chạy `git diff --exit-code public/openapi.json`. | `OPENAPI_OK`: `openapi = 3.1.0`, `version = 2.8.0`, **`26` paths**, **`45` schemas**; `OPENAPI_DIFF_EXIT = 0` (`0-drift`). | **`✅ PASS`** |
| **4. Chốt Chặn `God-Component Guard` & Vệ Sinh CSS** | Quét trực tiếp `18` gốc thư mục/tệp bảo vệ Wave 1 + Wave 2 và kiểm đếm `!important` trong `src/app/globals.css`. | `GUARD_OK`: **`83` files** được kiểm toán, **`0` vi phạm `≥ 300` dòng** (tệp dài nhất **`297` dòng** tại `src/app/board/board-view.tsx`); `0` `!important` phát sinh mới từ Wave 2 (ghi nhận `1` dòng kế thừa `origin/main` là `QAL-NOTE-G2-01` dòng `734`: `max-height: 280px !important;` — đưa vào backlog dọn đầu Wave 3). | **`✅ PASS`** |
| **5. Cứng Hóa Container `Dockerfile` (`Non-Root & Healthcheck`)** | Đối soát trực tiếp tệp `Dockerfile` (`94` dòng). | `DOCKERFILE_OK`: Chạy tiến trình chuẩn **`USER nextjs`** (`nonRoot = True`), tích hợp **`HEALTHCHECK`** kiểm tra `/api/health` (`healthcheck = True`) bằng Node built-in `fetch`; lưu ý trong Runbook tạo sẵn thư mục `/app/public/uploads/.chunk-sessions` trên persistent volume `uploads-data` trước khi bật container `app`. | **`✅ PASS`** |
| **6. Biến Môi Trường Bảo Mật Production `Fail-Closed` Wave 2** | Kiểm toán trực tiếp `.env.example` (`102` dòng) đối chiếu yêu cầu `QA-SIGNOFF §5` & `REVIEW-STRIDE`. | Đầy đủ các khóa bắt buộc **Fail-Closed**: `AUTH_SECRET ≥ 32` ký tự, `ENCRYPTION_KEY = 64` hex (`AES-256-GCM`), `ZALO_WEBHOOK_SECRET`, `ZALO_ZNS_ENABLED` / `ZALO_ZNS_API_KEY` / `ZALO_ZNS_OA_ID` / `ZALO_ZNS_TEMPLATE_ID`, `GIT_WEBHOOK_SECRET` / `GITHUB_WEBHOOK_SECRET` / `GITLAB_WEBHOOK_TOKEN` (`HTTP 403` Fail-Closed + Replay `409`), và `UPLOAD_CHUNK_MAX_MB="100"`. | **`✅ PASS`** |

---

## 3. Ma Trận Đối Soát 100% Tiêu Chí Đóng Cổng `GATE G2` (`MASTER-PLAN §7.3` — Trọn Bộ Wave 2 `330 MD`)

Toàn bộ **10 tiêu chí nghiệm thu định lượng** của Cổng **`GATE G2 (Field Moat & Omnichannel)`** trên cả 5 bề mặt (`A1..A5`) đã được thẩm định chéo độc lập và xác nhận đạt `100%`:

| # | Tiêu Chí Cổng `GATE G2` (`MASTER-PLAN §7.3`) | Ngưỡng Cứng Bắt Buộc | Kết Quả Đã Kiểm Chứng & Phê Duyệt | Phán Quyết |
|---|---|---|---|---|
| **1** | Diễn tập mất sóng hầm B3 `4 giờ` (`PLAN-07` `A4`) | `20` cập nhật + `10` ảnh GPS + `2` chữ ký đồng bộ `100%` không nhân bản trên `SQLite WAL` | `LocalSqliteStore` bật `PRAGMA journal_mode=WAL`, đủ `5` bảng cục bộ, vượt trọn bài diễn tập hầm B3 `4 giờ` (`204 ms`, `0` nhân bản); `16/16` Avalonia Headless PASS. | **`✅ PASS`** |
| **2** | Chống rác bộ nhớ LOH `Skia` (`G009`) & chống chỉnh lùi giờ (`BR-14`/`EC-10`) | `0` rác LOH sinh thêm (`BitmapAllocationCount == 1`); bắt `100%` chỉnh lùi đồng hồ `> 5 phút` | `SkiaWatermarkProcessor` tái sử dụng đúng `1` `SKBitmap`; `ClockTamperGuard` neo `Environment.TickCount64` bắt chính xác chỉnh lùi `> 5 phút` (`88 ms`). | **`✅ PASS`** |
| **3** | Chế độ ngoài nắng `Field Solar`, `G008` & `UX-UI Reflection` 4 trục | Tương phản `Field Solar 16.2:1`, `ClipToBounds="True"` (`G008`), `Rule R9`, `4/4` trục R1–R4 PASS Light/Dark | `FieldSolarTheme` đạt `16.2:1`, `60` lượt `<kz:*>` (`Rule R9`), `ClipToBounds="True"` (`G008`); `UX-REFLECTION` đạt `4/4` trục trên `24/24` ảnh Light (`14.6:1`) & Dark (`17.5:1`), `0px` tràn ngang. | **`✅ PASS`** |
| **4** | Đồng hồ `TimeLog` đơn phiên (`BR-06`) & khóa sổ `Timesheet` (`BR-07`) | Sai số `0%` dưới `50` requests đồng thời; khóa sổ chặn sửa `100%` (`HTTP 423`) | `50` concurrent `POST /api/time-logs/start` → PG17 `uq_timelog_single_active_per_user` khóa cứng `COUNT(endedAt IS NULL) = 1` (`0%` trùng); khóa sổ trả `423 TIMESHEET_LOCKED`. | **`✅ PASS`** |
| **5** | `Gantt Canvas 60 FPS`, `Calendar`, `Workload`, `Project Docs` & `Custom Fields` | Gantt `60 FPS`, chặn vòng lặp `DAG 422`, `DocTaskLink` 2 chiều (`BR-10`), cấm xóa vật lý (`EC-12`) | `<canvas>` đạt **`60 FPS`** (`avgFrameMs = 6.95–7.61 ms`); vòng lặp `DAG` bị chặn `422 CYCLE_DETECTED`; `DocTaskLink` khớp 2 chiều; `DELETE` Custom Field chỉ đặt `isArchived = true`. | **`✅ PASS`** |
| **6** | `Chunked Resumable Upload 1MB` + `Idempotency-Key 72h` (`EC-01`) | Đứt mạng `60%` nối tiếp `40%` khớp `SHA-256`, `0` nhân bản, khóa `TL-FIX-G2-01..02` | `HEAD` trả `X-Upload-Progress: 60`, tái gửi `Idempotency-Key` trả `200 idempotentReplay: true`, ghép khớp `SHA-256`; chặn chiếm phiên `403`, chặn `VIEWER 403` & quá cỡ `413`. | **`✅ PASS`** |
| **7** | `Customer Portal v2`, `SLA` nghỉ lễ VN, Biên bản PDF + `Zalo ZNS` & `CSAT ≤ 2 sao` | `Visual SLA Stepper 5 Bước`, nghiệm thu `< 15s`, `CSAT ≤ 2 sao` tự `REOPEN < 2s` (`BR-15`), `0%` lộ `internalNotes` (`BR-16`) | Stepper 5 bước + đồng hồ `SLA` kép hiển thị sắc nét Desktop/Mobile; B2B cô lập `100%`; thiếu `magicToken` chặn `403` (`TL-FIX-G2-04`); `CSAT = 2 sao` tự mở lại Ticket + Task `URGENT` trong **`19–50 ms`**. | **`✅ PASS`** |
| **8** | `Git PR Webhook HMAC` (`US-011`) & chống Replay (`TL-FIX-G2-03`) | Đóng Task `[Closes KZ-xxx]` trong **`< 3s`**, Fail-Closed `403`, chặn Replay `409` | `POST /api/webhooks/git/github` xác thực HMAC đóng Task → `DONE` trong **`17–37 ms`** (`< 3.000 ms`); phát lại cùng `X-GitHub-Delivery` bị chặn **`409 REPLAY_DUPLICATE`**. | **`✅ PASS`** |
| **9** | Hồi quy đa tầng `G0`/`PLAN-02`/`G1`, Zero-Trust, `OpenAPI 3.1.0` & `OWASP`/`STRIDE` | `0%` hồi quy, `100%` API routes Zero-Trust, `0-drift` OpenAPI, `0` lỗ hổng Critical/High | **`20/20` Playwright E2E PASS (`48.3s`)** (`FTS HTTP p95 = 10.83 ms ≤ 15 ms`); `111/111` Zero-Trust API routes; OpenAPI `45` schemas / `26` paths `0-drift`; `10/10` OWASP & `6/6` STRIDE PASS. | **`✅ PASS`** |
| **10** | Vệ sinh dữ liệu, kỷ luật mã nguồn, đối xứng Rollback PG17 & kho lỗi mở | `P0 = P1 = 0`, `COUNT([TEST]) = 0`, `0` file ≥ 300 dòng, đối xứng `UP ↔ DOWN 1:1` | `COUNT([TEST]) = 0` trên `14/14` bảng (`37/37` bảng PG17 đồng bộ); `0/83` file UI ≥ 300 dòng (max `297`); dry-run `BEGIN → DOWN → UP → ROLLBACK` PASS `1:1`; **`P0 = P1 = P2 = 0`**. | **`✅ PASS`** |

---

## 4. Runbook Triển Khai Production Chuẩn `0.4.0-wave2-gate-g2` (`Cutover Có Migration PG17 — Rule R15`)

Quy trình dưới đây dành cho kỹ sư vận hành thực hiện nâng cấp máy chủ Production từ bản `0.3.0-wave1-gate-g1` lên bản **`0.4.0-wave2-gate-g2`** có áp dụng **Migration PostgreSQL 17 hợp nhất Wave 2 (`14` bảng, `18` cột, `5` chỉ mục — `100%` bổ sung, không khóa bảng lâu)**.

### 4.1. Danh Mục Kiểm Tra Biến Môi Trường Production `Fail-Closed` (Bắt Buộc Trước Cắt Chuyển)

Kỹ sư vận hành bắt buộc xác nhận tệp `.env` trên máy chủ Production (`chmod 600 .env`) đã cấu hình đầy đủ các khóa bảo mật sau trước khi nâng cấp:

| Biến Môi Trường | Yêu Cầu Định Dạng Bắt Buộc Trên Production | Hành Vi Bảo Vệ `Fail-Closed` Khi Thiếu / Sai |
|---|---|---|
| **`AUTH_SECRET`** | Chuỗi ngẫu nhiên **`≥ 32` ký tự** (`openssl rand -base64 32`) | Runtime từ chối khởi động (`fail-fast`) để chặn giả mạo phiên đăng nhập JWT/Session. |
| **`ENCRYPTION_KEY`** | Chuỗi **`64` ký tự hex (`32 bytes`)** (`openssl rand -hex 32`) | **AES-256-GCM Fail-Closed**: mã hóa mật khẩu SMTP/Zalo và khóa thuê bao Web Push (`/api/push/web-subscribe`). |
| **`GIT_WEBHOOK_SECRET`** *(hoặc `GITHUB_WEBHOOK_SECRET` / `GITLAB_WEBHOOK_TOKEN`)* | Khóa bí mật **`≥ 32` ký tự** (`openssl rand -hex 32`) khớp cấu hình Webhook trên GitHub/GitLab | `POST /api/webhooks/git/[provider]` chủ động chặn **`HTTP 403 Forbidden`** (Fail-Closed); kết hợp bộ nhớ chống Replay trả **`409 REPLAY_DUPLICATE`** (`TL-FIX-G2-03`). |
| **`ZALO_WEBHOOK_SECRET`** | Khóa bí mật Webhook cấp từ Zalo Official Account | `/api/integrations/zalo/webhook` chặn **`HTTP 403`** nếu thiếu khóa hoặc chữ ký không hợp lệ (`± 300s`). |
| **`ZALO_ZNS_ENABLED` / `ZALO_ZNS_API_KEY` / `ZALO_ZNS_OA_ID` / `ZALO_ZNS_TEMPLATE_ID`** | Đặt `ZALO_ZNS_ENABLED="true"` kèm đủ `API_KEY`, `OA_ID`, `TEMPLATE_ID` đã được Zalo OA phê duyệt *(đặt `"false"` chỉ dùng ở Staging/Sandbox `MockZnsProvider`)* | Bật gửi Biên bản Nghiệm thu PDF thật qua Zalo Business ZNS tuân thủ trần tần suất `BR-08`. |
| **`UPLOAD_CHUNK_MAX_MB`** | Mặc định **`"100"`** (trần `100` MB, mỗi chunk `1` MB) | Kiểm tra sớm `Content-Length` trả **`413 Payload Too Large`** chống OOM (`TL-FIX-G2-02`). |
| **`COOKIE_SECURE` & `INFRA_PROFILE`** | `COOKIE_SECURE="true"` sau HTTPS; On-Premise: `ONPREM / postgres / postgres / local` — Cloud HA: `CLUSTER / redis / redis / s3` | Bảo toàn kiến trúc Dual-Mode `0-Redis` cho On-Premise và đồng bộ đa bản sao cho Cloud HA. |

### 4.2. Giai Đoạn 1 — Tiền Kiểm Tra, Sao Lưu Nén `pg_dump -Fc` & Áp Migration PG17 Wave 2

```bash
# 1. Xác nhận dung lượng đĩa trống (>= 25%), quyền .env và lưu vết IMAGE_TAG cũ
df -h /opt/kztek-work-manager /var/lib/docker
chmod 600 .env
mkdir -p /opt/kztek-backups public/uploads/.chunk-sessions
grep '^IMAGE_TAG=' .env > /opt/kztek-backups/previous_image_tag_g2.env

# 2. Kiểm tra đủ tên biến Fail-Closed bắt buộc (KHÔNG in giá trị khóa ra màn hình)
grep -E '^(IMAGE_TAG|DATABASE_URL|AUTH_SECRET|ENCRYPTION_KEY|GIT_WEBHOOK_SECRET|ZALO_WEBHOOK_SECRET|ZALO_ZNS_ENABLED|UPLOAD_CHUNK_MAX_MB|COOKIE_SECURE)=' .env | cut -d= -f1

# 3. Tạo bản sao lưu nhị phân nén PostgreSQL 17 (-Fc) và xác minh mục lục trước khi chạy DDL
BACKUP_FILE="/opt/kztek-backups/WorkingManager_pre_wave2_g2_$(date +%Y%m%d_%H%M%S).dump"
docker exec kztek-work-management-db sh -c \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner --no-acl' > "${BACKUP_FILE}"
docker exec -i kztek-work-management-db pg_restore --list < "${BACKUP_FILE}" | head -n 15

# 4. Áp Migration PostgreSQL 17 hợp nhất Wave 2 (100% additive & idempotent, < 1 giây)
docker exec -i kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1' \
  < prisma/migrations/20261207_wave2_gantt_field_sla_g2/migration.sql

# 5. Kiểm toán nhanh đủ 5/5 chỉ mục chuyên dụng PG17 của Wave 2
docker exec kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT indexname FROM pg_indexes WHERE schemaname='\''public'\'' AND indexname IN ('\''uq_timelog_single_active_per_user'\'','\''idx_task_custom_fields_gin'\'','\''idx_ticket_sla_active_due'\'','\''uq_ticket_magic_token_hash'\'','\''idx_public_kb_title_unaccent_trgm_gin'\'') ORDER BY indexname;"'
```

### 4.3. Giai Đoạn 2 — Cắt Chuyển Container & 6 Phép Kiểm Tra Khói Sau Triển Khai (`Post-Deploy Smoke ≤ 5 Phút`)

```bash
# 1. Cập nhật IMAGE_TAG lên 0.4.0-wave2-gate-g2 (hoặc stable) và cắt chuyển:
# Chế độ A (On-Premise Single-Server — Mặc định, 0 phụ thuộc Redis):
docker compose config --quiet
docker compose pull migrate app
docker compose up -d

# Hoặc Chế độ B (Cloud HA Multi-Replica — Bật kèm Redis 7 + S3/MinIO):
# docker compose --profile cloud-ha config --quiet
# docker compose --profile cloud-ha pull redis migrate app
# docker compose --profile cloud-ha up -d

# 2. Thực thi 6 phép kiểm tra khói bắt buộc (tất cả phải trả HTTP 200 / healthy / mã bảo mật chuẩn):
# Smoke 1: Container app đạt "healthy" & migrate thoát Exit 0
docker compose ps
docker inspect --format='{{.State.Health.Status}}' kztek-work-management

# Smoke 2: Kiểm tra /api/health kết nối thông suốt PG17
curl -fsS http://127.0.0.1:3000/api/health

# Smoke 3: Kiểm tra hợp đồng OpenAPI 3.1.0 Wave 2 (26 paths / 45 schemas)
curl -fsS http://127.0.0.1:3000/api/openapi | grep -q '"openapi":"3.1.0"' && echo "OPENAPI_3_1_G2_OK"

# Smoke 4: Xác nhận cổng Zero-Trust chặn truy cập không phiên vào TimeLog & Upload Sessions (HTTP 401)
test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/api/time-logs)" = "401" && echo "ZERO_TRUST_TIMELOG_OK"

# Smoke 5: Xác nhận Git PR Webhook vận hành Fail-Closed khi thiếu chữ ký HMAC (HTTP 401/403)
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{}' http://127.0.0.1:3000/api/webhooks/git/github)
test "$CODE" = "401" -o "$CODE" = "403" && echo "GIT_WEBHOOK_FAIL_CLOSED_OK ($CODE)"

# Smoke 6: Xác nhận Public FAQ API hoạt động & logs 60s đầu sạch lỗi Unhandled Rejection
curl -fsS http://127.0.0.1:3000/api/portal/faq | head -c 120 && echo ""
docker logs --tail 50 kztek-work-management
```

---

## 5. Kế Hoạch Khôi Phục Khẩn Cấp 2 Tầng & Ngưỡng Kích Hoạt Rollback (`Mandatory Rollback Plan — Rule R6`)

### 5.1. Ngưỡng Định Lượng Kích Hoạt Rollback Tức Thì (`Auto-Trigger Criteria`)

DevOps Lead hoặc Kỹ sư trực ca **BẮT BUỘC** kích hoạt Rollback ngay lập tức *(mitigate trước, phân tích root cause sau — `Rule R6`)* nếu xuất hiện bất kỳ dấu hiệu nào trong vòng `15` phút sau cắt chuyển:
1. Tỷ lệ lỗi máy chủ **`HTTP 5xx > 1.0%`** kéo dài quá `2` phút liên tục.
2. Độ trễ phản hồi API lõi (`/api/board`, `/api/time-logs`, `/api/uploads/sessions`, `/api/portal/*`) vượt **`P95 > 500 ms`** kéo dài quá `3` phút.
3. Container `kztek-work-management` chuyển trạng thái **`unhealthy`** (`3` chu kỳ healthcheck liên tiếp thất bại) hoặc vòng lặp khởi động lại do thiếu biến `Fail-Closed`.
4. Phát hiện hỏng luồng đồng bộ `CustomerTicket ↔ Task`, lỗi khóa phiên `TimeLog`, hoặc rò rỉ dữ liệu ngoài quyền RBAC / B2B Tenant Isolation.

### 5.2. Tầng 1 — Rollback Ứng Dụng Không Chạm CSDL Trong `< 90 Giây` (`Zero Data Loss`)

Do toàn bộ `18` cột mở rộng trên `Project`, `Task`, `CustomerTicket` đều có giá trị mặc định hoặc `NULL` và `14` bảng Wave 2 hoàn toàn độc lập, bản phát hành `0.3.0-wave1-gate-g1` vẫn chạy an toàn trên lược đồ đã nâng cấp:

```bash
# 1. Khôi phục thẻ IMAGE_TAG ổn định trước đó (0.3.0-wave1-gate-g1) từ tệp đã lưu vết
PREV_TAG=$(cut -d= -f2 /opt/kztek-backups/previous_image_tag_g2.env | tr -d '"')
sed -i "s|^IMAGE_TAG=.*|IMAGE_TAG=\"${PREV_TAG}\"|" .env

# 2. Cắt chuyển ngược container app về ảnh cũ và xác minh trạng thái healthy (< 90 giây)
docker compose up -d --no-deps app
docker inspect --format='{{.State.Health.Status}}' kztek-work-management
curl -fsS http://127.0.0.1:3000/api/health
```

### 5.3. Tầng 2 — `Safe Transactional DOWN Migration` Đối Xứng `1:1` (`Chỉ Dùng Khi Cần Hoàn Trả Lược Đồ`)

Khi cần hoàn trả tuyệt đối lược đồ CSDL về trạng thái `0.3.0-wave1-gate-g1` *(đã được DevOps Lead kiểm chứng dry-run `BEGIN → DOWN → UP → ROLLBACK` đạt `0` mất dữ liệu, `0` tồn dư)*:

```bash
# Chạy kịch bản DOWN Migration nguyên tử (BEGIN ... COMMIT) — bảo toàn 100% bảng/dữ liệu Wave 0 & Wave 1
docker exec -i kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1' \
  < prisma/migrations/20261207_wave2_gantt_field_sla_g2/down.sql
```

> **Ghi chú dự phòng thảm họa (`Disaster Recovery`):** Trong kịch bản cực đoan cần phục hồi toàn vẹn trạng thái trước thời điểm cắt chuyển, sử dụng bản sao lưu nén `pg_restore -Fc` (`${BACKUP_FILE}`) đã tạo tại Bước 3 của Giai đoạn 1.

---

## 6. Bảng Bàn Giao Chính Thức Mở Khóa Làn Sóng 3 (`Wave 3 Unlock Handoff Payload — PLAN-09, PLAN-10, PLAN-11 → GA 3.0`)

Với phán quyết **`✅ GATE G2 PASSED`** được ký ban hành trong biên bản này, toàn bộ **Làn sóng 2 (`Wave 2`: `PLAN-06 + PLAN-07 + PLAN-08 = 330 MD`)** chính thức đóng sổ hoàn tất. **DevOps Lead** bàn giao trạng thái ổn định và chính thức mở khóa **3 gói cuối cùng của Làn sóng 3 (`Wave 3 = 310 Man-Days`, hướng tới Cổng Phát Hành Thương Mại `GATE G3 — Work OS 3.0 GA`)**:

| Mã Gói Wave 3 | Tên Kế Hoạch & Phạm Vi Chính (`MASTER-PLAN Chương 8`) | Effort | Trạng Thái Mở Khóa | Tiền Đề Đã Khóa Cứng Từ `GATE G2` |
|---|---|---:|---|---|
| **`PLAN-09`** | **`PLAN-sovereign-ai-ollama-and-hybrid-rag`** — `IAIProviderAdapter` (`Ollama Qwen2.5 + BGE-M3` LAN `0-byte Egress` + Cloud tùy chọn), `pgvector HNSW` tiền lọc SQL `FieldPolicyGuard` (`EC-05`), lọc tự nhiên `Ctrl+K`, bóc tách `WBS`, `Whisper Voice-to-Task`, `AI Smart Deflection/Triage` (`≥ 85%`) & `AiPreviewDiffCard` (`Human-in-the-Loop`) | **`124 MD`** | **🔓 ĐÃ MỞ KHÓA** | `ProjectDoc` + `PublicKbArticle` (`unaccent/pg_trgm`), `OpenAPI 3.1.0` (`45/26`), `Dual-Mode` & `Customer Portal v2` (`/portal/faq`). *(Lưu ý `DEP-05`: chuẩn bị máy chủ GPU Lab `Ollama ≥ 16 GB VRAM`)* |
| **`PLAN-10`** | **`PLAN-visual-automation-and-desktop-os-tools`** — Trình dựng `No-Code Visual Automation Builder` (`When – If – Then`, `hopCount ≤ 3`), phím tắt toàn cục `Ctrl+Alt+Space` (`Quick-Capture < 100ms`), `Ctrl+Alt+B` (`Screen-Clipping Annotator ≤ 3s`), bộ cài ký số `NSIS/MSI` & hộp thoại cấu hình WinForms `KztekComponent` (`Rule R9`) | **`68 MD`** | **🔓 ĐÃ MỞ KHÓA** | `A3 Desktop` Electron Sandbox + `Floating Mini-Timer Pill` (`Snap-to-Edge` / `No Focus Steal`) + `Offline SOP Cache` + `WorkflowTemplate`/`CustomFieldDefinition` (`PLAN-06`). |
| **`PLAN-11`** | **`PLAN-executive-portfolio-sso-and-ga-release`** — Trung tâm chỉ huy `Executive Portfolio` `100+` dự án (`BR-17`) + cây `Company OKRs` + Báo cáo Giao ban 1 chạm, `FieldPolicyGuard`, `TOTP 2FA`, `OIDC/SAML/LDAP SSO`, `SecurityAuditLog`, `Remote Wipe` (`EC-11`), chịu tải `k6 1.000 CCU`, `OWASP ASVS L2` & chuẩn hóa trọn bộ **`17/17` tài liệu SDLC** (`GATE G3 GA`) | **`118 MD`** | **🔓 ĐÃ MỞ KHÓA** | `TimeLog` + `TimesheetApproval` khóa sổ, `SLA Calendar` + `CSAT`, `B2B Portal`, `111/111` Zero-Trust routes, `SDLC-INDEX` v1.6 & `167` tests CI `GATE G2`. |
| **TỔNG WAVE 3** | **3 Gói Chốt Hạ Thương Mại `Work OS 3.0 GA` (`GATE G3`)** | **`310 MD`** | **🔓 MỞ KHÓA TOÀN BỘ** | **Tích lũy đã hoàn tất: `W0 (80) + W1 (320) + W2 (330) = 730 / 1.040 MD` (`70.2%`)** |

### Tóm Tắt Handoff Payload Chuyển Tiếp Sang `Wave 3` (`Task Planner`, `Tech Lead` & `Squad 1–4`):
- **`do_not_redo`:** Toàn bộ Wave 0 (`80 MD`), Wave 1 (`320 MD`) và Wave 2 (`330 MD`) đã hoàn tất và khóa cứng trên cổng CI `GATE G2` (`167` tests: `131` Vitest + `20` Playwright PG17 + `16` Avalonia Hầm B3 `4 giờ`; `111/111` Zero-Trust API routes; `OpenAPI 3.1.0` `45` schemas / `26` paths `0-drift`; `83/83` files `< 300` dòng; `10/10` OWASP; `6/6` STRIDE; đối xứng Migration/Rollback PG17 `1:1`; `SDLC-INDEX` v1.6; `CODE-GRAPH` v3.1). Không xây dựng lại các nền tảng này trong Wave 3.
- **`watch_out`:**
  1. **Dọn dẹp `QAL-NOTE-G2-01` & `UXR-NOTE-G2-01..03` đầu Wave 3:** Gỡ nốt dòng `max-height: 280px !important;` tại `src/app/globals.css:734` (kế thừa từ `origin/main` `#7ff1269`) bằng prop `scrollHeight` của PrimeReact để siết lại CSS Hygiene Guard về `0` tuyệt đối, đồng thời xử lý 3 ghi chú polish P3 của UX Reflection.
  2. **Biến môi trường Fail-Closed Production:** Bắt buộc nạp đủ `GIT_WEBHOOK_SECRET` / `GITHUB_WEBHOOK_SECRET` / `GITLAB_WEBHOOK_TOKEN`, `ZALO_WEBHOOK_SECRET`, `ZALO_ZNS_ENABLED="true"` + `ZALO_ZNS_API_KEY` / `OA_ID` / `TEMPLATE_ID`, và `ENCRYPTION_KEY` (`64` hex) trước khi mở lưu lượng thực tế.
  3. **Hạ tầng Wave 3 (`GATE G3`):** Chuẩn bị sớm máy chủ GPU Lab nội bộ cho `Ollama` (`DEP-05`) để kiểm chứng `tcpdump 0-byte Egress`, bổ sung extension `pgvector` vào PG17 Migration Wave 3 kèm kịch bản `down.sql` đối xứng `1:1`, và chuẩn hóa đủ `17/17` tài liệu vào `docs/sdlc/01_VS..17_Admin_Guide` đạt `check-sdlc-docs.py --strict` `100%`.
- **`next_inputs`:** Sử dụng `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`Chương 7–8`), `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.md`, `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.md`, `public/openapi.json` (`OpenAPI 3.1.0` v2.8.0), `docs/SDLC-INDEX.md` (`v1.6`) và `code-graph/CODE-GRAPH.md` (`v3.1`) làm đầu vào khởi tạo kế hoạch **Wave 3 (`PLAN-09`, `PLAN-10`, `PLAN-11`)**.

---

## 7. Chữ Ký Phê Duyệt Phát Hành Chính Thức (`Formal Production Release Approval`)

| Vai Trò | Cấp Bậc & Trách Nhiệm | Phán Quyết Chính Thức | Thời Điểm Ký Duyệt |
|---|---|---|---|
| **DevOps Lead** | `L3 — Lead` *(Two-Eyes Release Authority)* | **`✅ GATE G2 PASSED — APPROVED FOR PRODUCTION RELEASE & UNLOCKING WAVE 3 (PLAN-09, PLAN-10, PLAN-11 → GA 3.0)`** | `2026-12-07 23:16 (GMT+7)` |
| **Báo cáo & Bàn giao** | **Engineering Manager (L2)** & **CTO (L1)** | Đóng sổ `PLAN-wave2-gantt-field-sla-g2-2026-12-07` (`status: done`) • Mở khóa chính thức Wave 3 (`310 MD` → `GA 3.0`) | `2026-12-07` |
