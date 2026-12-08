# BIÊN BẢN THẨM ĐỊNH PHÁT HÀNH CUỐI (`TWO-EYES RELEASE APPROVAL`) & ĐÓNG CỔNG NGHIỆM THU `GATE G1`: Hoàn Tất Toàn Bộ Làn Sóng 1 (`PLAN-02` + `PLAN-03` + `PLAN-04` + `PLAN-05` = `320 MD`) & Mở Khóa Làn Sóng 2 (`PLAN-06`, `PLAN-07`, `PLAN-08`)

- **Mã tài liệu:** `DEPLOY-wave1-gate-g1-2026-12-06`
- **Phiên bản:** `1.0` — Biên bản Thẩm định `Two-Eyes` Cuối (`Rule R4`), Đóng Cổng Nghiệm Thu **`GATE G1`** & Chính Thức Mở Khóa **Wave 2** (`Bước 4.6/12`)
- **Phiên bản phần mềm:** `0.3.0-wave1-gate-g1` (`Next.js 16.3.1 Standalone` • `PostgreSQL 17.11 ICU vi-VN + ltree/unaccent/pg_trgm` • `Redis 7-alpine Optional` • `.NET 8.0 Avalonia 11.0.10 KztekComponentAvalonia`)
- **Ngày thẩm định & phê duyệt:** `2026-12-07 16:36 (GMT+7)`
- **Người thẩm định & ký duyệt cuối:** **DevOps Lead (L3 — Lead)** — Báo cáo trực tiếp: **Engineering Manager (L2)** & **CTO (L1)**
- **Kế hoạch điều phối đóng sổ:** `docs/plans/PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06/PLAN-MASTER.md` (`PLAN-03 + PLAN-04 + PLAN-05 = 236 MD`, hợp nhất cùng `PLAN-02 = 84 MD` thành trọn bộ **Wave 1 = `320 Man-Days`**, ưu tiên `P0`)
- **Bộ hồ sơ căn cứ thẩm định độc lập (`Two-Eyes Verification Chain`):**
  1. Lộ trình Tổng thể & Ngưỡng Đóng Cổng `GATE G1`: `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`Chương 2–8`, Bảng `GATE G1 §7.3`) & `docs/architecture/ADR-002-market-leader-product-roadmap.md`
  2. Biên bản Phát hành Nền móng `PLAN-02`: `docs/deploy/DEPLOY-plan02-backbone-2026-12-04.md` (`#95ccd38`) & `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md` *(v1.1)*
  3. Thiết kế Kỹ thuật Đa Bề Mặt Wave 1 (`A1..A5`): `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` (`Bước 1.1` — `#f059c6f`)
  4. Mã nguồn Thực thi `PLAN-03`, `PLAN-04`, `PLAN-05`: Bước `2.1` (`#4b11d6e`), `2.2` (`#f9f34a8`), `2.3` (`#d20c2d5`), `3.1` (`#a6c378f`), `3.2` (`#89ad907`)
  5. Báo cáo Code Review & Kiểm toán Bảo mật `/security-audit-stride`: `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md` (`Bước 4.1` — `#6a65262`, `OWASP 10/10`, `STRIDE 6/6`, `TL-FIX-G1-01..04`)
  6. Báo cáo Phản biện Trực quan `UX-UI Reflection` 4 trục R1–R4: `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.md` (`Bước 4.2` — `#b08802c`, `12` ảnh Light/Dark, `UXR-FIX-01..02`)
  7. Báo cáo Kiểm thử E2E Thực địa & Biên bản `QA Release Sign-off`: `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.md` (`#5138620`) & `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.md` (`Bước 4.4` — `#8ee278b`, `125/125 PASS`, `GO`)
  8. Hạ tầng CI `GATE G1`, `.env.example` Fail-Closed, `docs/SDLC-INDEX.md` (`v1.3 → v1.4`) & `code-graph/CODE-GRAPH.md` (`v2.9`): `Bước 4.5` (`#4adc2b1`)
- **Phán quyết Chính thức của DevOps Lead:** **`✅ GATE G1 PASSED — APPROVED FOR PRODUCTION RELEASE & UNLOCKING WAVE 2 (PLAN-06, PLAN-07, PLAN-08)`**

---

## 1. Tóm Tắt Điều Hành & Chuỗi Phê Duyệt Chéo Đóng Cổng `GATE G1` (`Wave 1 Complete`)

Thực thi nguyên tắc kiểm soát chéo **Two-Eyes Principle (`Rule R4`)** ở chặng cuối của workflow `WF-FEATURE` (`Bước 4.6/12`), **DevOps Lead (L3)** đã tiến hành thẩm định độc lập toàn bộ đường ống CI/CD, bảo mật container & biến môi trường Fail-Closed, hợp đồng `OpenAPI 3.1.0`, chốt chặn chống phình mã nguồn `God-Component Guard`, tính sẵn sàng vận hành Production (`Runbook & Rollback Plan — Rule R6 & R15`) và toàn bộ **10/10 tiêu chí định lượng của Cổng Nghiệm Thu `GATE G1` (`MASTER-PLAN §7.3`)** phủ trọn **5 bề mặt sản phẩm (`A1..A5`)** của **Làn sóng 1 (`Wave 1 = 320 MD`)**.

Kết quả kiểm toán độc lập xác nhận **100% (`10/10`) chỉ tiêu đóng cổng `GATE G1` đạt trạng thái `PASS` tuyệt đối**, toàn bộ **`125/125`** bài kiểm thử tự động đa tầng xanh sạch (`0%` hồi quy), kho lỗi mở **`P0 = P1 = P2 = P3 = 0`**, dữ liệu thực địa `PostgreSQL 17.11` bảo toàn `100%` (`COUNT([TEST]) = 0`), đủ điều kiện phê duyệt phát hành Production bản `0.3.0-wave1-gate-g1` và **chính thức mở khóa Làn sóng 2 (`Wave 2`: `PLAN-06`, `PLAN-07`, `PLAN-08` = `330 MD`)**.

| Cấp Thẩm Định Trong Chuỗi `WF-FEATURE` | Vai Trò & Thẩm Quyền | Mã Hồ Sơ & Commit Đối Chứng | Kết Quả Thẩm Định Độc Lập | Trạng Thái Ký Duyệt |
|---|---|---|---|---|
| **Tech Lead** *(Thiết kế TDD)* | `L3 — Lead` *(Kiến trúc Wave 1)* | `TDD-wave1-ui-web-desktop-avalonia-2026-12-06` (`#f059c6f`) | Phủ trọn kiến trúc `A1..A5`, File Ownership Matrix, Normalized Store + IDB, 5 God-Components `< 280` dòng, `A4` 4 projects `.NET 8` R9 & `A5` Ticket Sync. | **`✅ APPROVED`** |
| **Tech Lead** *(Review & STRIDE)* | `L3 — Lead` *(Bảo mật & Mã nguồn)* | `REVIEW-wave1-g1-stride-audit-2026-12-06` (`#6a65262`) | `/verify-pr` xanh `100%` (`tsc = 0`, `build = 0`, `98/98` Vitest, `11/11` Headless); `OWASP 10/10 PASS`, `STRIDE 6/6 MITIGATED`; đóng `TL-FIX-G1-01..04`. | **`✅ APPROVED`** |
| **UX/UI Reflection** *(Trực quan 4 trục)* | `L5 — Specialist` *(Light & Dark)* | `UX-REFLECTION-wave1-gate-g1-2026-12-06` (`#b08802c`) | Chụp & thẩm định `12` ảnh thực địa Light/Dark (`A1`, `A2`, `A3`, `A5`) + `11/11` Avalonia Headless (`A4`); đóng `UXR-FIX-01..02`; `4/4` trục R1–R4 PASS. | **`✅ PASS 4/4`** |
| **QA Engineer** *(E2E & Benchmark)* | `L5 — Junior IC` *(Thực địa PG17)* | `QA-REPORT-wave1-gate-g1-2026-12-06` (`#5138620`) | **`125/125` PASS** (`16` Playwright + `98` Vitest + `11` Avalonia Headless); `Kanban+ → List Grid P95 = 19.8ms`; `60 FPS`; `0%` lệch `A1 ↔ A3`; `Ticket ↔ Task < 52ms`. | **`✅ VERIFIED`** |
| **QA Lead** *(Sign-off & VETO)* | `L3 — Lead` *(Quyền `VETO` Rule R5)* | `QA-SIGNOFF-wave1-gate-g1-2026-12-06` (`#8ee278b`) | Kiểm chứng trực tiếp `98/98` Vitest + `11/11` Headless + SQL `COUNT([TEST]) = 0` trên `11/11` bảng; `10/10` tiêu chí `GATE G1` PASS; `P0=P1=P2=0`; **không VETO**. | **`✅ GO / SIGN-OFF`** |
| **DevOps Engineer** *(CI G1 & SDLC)* | `L5 — Junior IC` *(IaC & Governance)* | `STEP-4.5` (`#4adc2b1`) • `ci-gate-g0.yml` • `SDLC-INDEX` v1.3 | Khóa CI `GATE G1` `125` tests + God-Component Guard (`49` files `< 300` dòng) + `0` `!important` + `OpenAPI 3.1.0` `0-drift`; cập nhật `.env.example` Fail-Closed & `CODE-GRAPH` v2.9. | **`✅ READY`** |
| **DevOps Lead** *(Phát hành Cuối)* | `L3 — Lead` *(Two-Eyes Gate G1)* | `DEPLOY-wave1-gate-g1-2026-12-06` *(Biên bản này)* | Kiểm chứng độc lập YAML, OpenAPI `29/12`, Guard `49/49`, Dockerfile non-root/healthcheck, biến Fail-Closed & Rollback Plan; phê duyệt phát hành & mở khóa Wave 2. | **`✅ APPROVED`** |

---

## 2. Kết Quả Kiểm Toán Độc Lập `Two-Eyes` Của DevOps Lead (`Infrastructure, CI/CD & Security Audit`)

Thực thi kiểm định trực tiếp trên kho mã nguồn hiện hành tại thời điểm `2026-12-07 16:35 (GMT+7)`, DevOps Lead đã tự chạy các phép kiểm toán độc lập sau:

| Hạng Mục Kiểm Toán Trực Tiếp | Lệnh / Phép Kiểm Chứng Thực Thi Độc Lập | Kết Quả Thu Được Thực Tế (`Exit Code = 0`) | Đánh Giá |
|---|---|---|---|
| **1. Hợp lệ hóa Đường ống CI `GATE G1` & Dual-Mode Compose** | Kiểm định cú pháp YAML bằng `yaml.safe_load` trên `.github/workflows/ci-gate-g0.yml` (`324` dòng) và `docker-compose.yml`. | • `CI_YAML_OK`: Đủ 3 tầng job độc lập (`web-security-and-typecheck`, `playwright-e2e-gate-g0`, `avalonia-mobile-headless`), tích hợp trọn `125` tests (`98` Vitest + `16` Playwright gồm `wave1-gate-g1.spec.ts` + `11` `.NET 8` Avalonia). — • `COMPOSE_YAML_OK`: Đủ 4 services (`db`, `redis`, `migrate`, `app`) tương thích `On-Premise` mặc định và `--profile cloud-ha`. | **`✅ PASS`** |
| **2. Khóa Hợp Đồng `OpenAPI 3.1.0` (`0-Drift`)** | Đọc trực tiếp `public/openapi.json` kiểm tra phiên bản đặc tả, số lượng `paths` và `components.schemas`. | `OPENAPI_OK`: `openapi = 3.1.0`, `version = 2.6.0`, **`12` paths**, **`29` schemas**; cổng CI khóa cứng `git diff --exit-code public/openapi.json`. | **`✅ PASS`** |
| **3. Chốt Chặn `God-Component Guard` & Vệ Sinh CSS** | Quét trực tiếp toàn bộ `12` gốc thư mục/tệp thuộc 5 cụm God-Components đã giải phẫu + `ticket-drawer` và đếm `!important` trong `src/app/globals.css`. | `GUARD_OK`: **`49` files** được kiểm toán, **`0` vi phạm `≥ 300` dòng** (tệp dài nhất **`279` dòng** tại `src/components/shell/sidebar-nav.tsx`), **`0` khai báo `!important`** trong `src/app/globals.css`. | **`✅ PASS`** |
| **4. Cứng Hóa Container `Dockerfile` (`Non-Root & Healthcheck`)** | Đối soát trực tiếp tệp `Dockerfile` về tiến trình thực thi không dùng quyền `root` và điểm kiểm tra sức khỏe container. | `DOCKERFILE_OK`: Xác nhận chạy tiến trình chuẩn **`USER nextjs`** (`nonRoot = True`) và tích hợp **`HEALTHCHECK`** kiểm tra `/api/health` (`healthcheck = True`) đồng bộ với kiểm chứng trên CI. | **`✅ PASS`** |
| **5. Biến Môi Trường Bảo Mật Production `Fail-Closed`** | Kiểm toán trực tiếp `.env.example` (`92` dòng) và đối chiếu yêu cầu cứng từ `REVIEW-STRIDE` (`Bước 4.1`) & `QA-SIGNOFF` (`Bước 4.4`). | Đã chuẩn hóa tường minh cả 3 khóa bắt buộc chế độ **Fail-Closed**: `AUTH_SECRET ≥ 32` ký tự, `ENCRYPTION_KEY = 64` ký tự hex (`32 bytes` AES-256-GCM cho cấu hình & Web Push `/api/push/web-subscribe`), và `ZALO_WEBHOOK_SECRET` / `ZALO_OA_SECRET_KEY` (`HTTP 403` Fail-Closed trên `/api/integrations/zalo/webhook`). | **`✅ PASS`** |
| **6. Đồng Bộ Hồ Sơ `SDLC-INDEX` & `CODE-GRAPH`** | Kiểm tra hiện hữu trọn bộ 11 hồ sơ bằng chứng Wave 1, `docs/SDLC-INDEX.md` (`01_VS → 17_Admin_Guide`) và `code-graph/CODE-GRAPH.md` (`v2.9`). | `11/11` hồ sơ bằng chứng hiện hữu đầy đủ trên đĩa; `SDLC-INDEX` nâng lên **`v1.4`** ghi nhận chính thức biên bản phát hành này (giữ nguyên thứ tự `01..17` theo `Rule R13`); `CODE-GRAPH` đồng bộ **`v2.9`** (`Rule R3`). | **`✅ PASS`** |

---

## 3. Ma Trận Đối Soát 100% Tiêu Chí Đóng Cổng `GATE G1` (`MASTER-PLAN §7.3` — Trọn Bộ Wave 1 `320 MD`)

Toàn bộ **10 tiêu chí nghiệm thu định lượng** của Cổng **`GATE G1 (Core Parity & Rule R9)`** trên cả 5 bề mặt (`A1..A5`) đã được thẩm định chéo và xác nhận đạt `100%`:

| # | Tiêu Chí Cổng `GATE G1` (`MASTER-PLAN §7.3`) | Ngưỡng Cứng Bắt Buộc | Kết Quả Đã Kiểm Chứng & Phê Duyệt | Phán Quyết |
|---|---|---|---|---|
| **1** | Chuyển góc nhìn ấm (`Kanban+ ↔ List Grid`) | `P95 ≤ 35 ms` (`< 50 ms`) | `Kanban+ → List Grid`: **`P50 = 14.7 ms` • `P95 = 19.8 ms`** (`≤ 35 ms`); tổng hợp 2 chiều: **`P95 = 43.7 ms`** (`< 50 ms`). | **`✅ PASS`** |
| **2** | Bảng lưới ảo hóa `KzVirtualTaskGrid Auto-Size *` | `60 FPS` (`≤ 16.67 ms/frame`), chuẩn R14.3 | Giữ tối đa **`38` DOM rows** (`≤ 45`), **`60 FPS`** (`avgFrameMs = 11.11 ms`), cột `Auto-Size *` rộng `456 px`, **`0 px`** tràn ngang. | **`✅ PASS`** |
| **3** | Chặn chu trình `DAG` & FTS tiếng Việt không dấu (`PLAN-02`) | `DAG < 15 ms` • `FTS P95 ≤ 15 ms` | Hồi quy `plan02-backbone.spec.ts` (`6/6` PASS): `DAG PG17 DFS` **`P95 = 1.04 ms`**; `FTS` **SQL `P95 = 2.97 ms` • HTTP `12.92 ms`**. | **`✅ PASS`** |
| **4** | Độ lệch dữ liệu `A1 (/board) ↔ A3 (/desktop)` (`PLAN-04`) | **`= 0%`** lệch trạng thái & trường | Khớp tuyệt đối 5 cột (`BACKLOG..DONE`), mã `${projectKey}-${number}`, `st.done`, 9 trường chi tiết & đa tab `3-Pane IDE`. | **`✅ PASS`** |
| **5** | Đồng bộ tự động 2 chiều `CustomerTicket ↔ Task` (`PLAN-05`) | **`< 1.000 ms`**, `0%` rò rỉ `BR-16`, chống Replay `± 300s` | Thực đo **`51.03 ms`** (`IN_PROGRESS`), **`41.41 ms`** (`DONE → RESOLVED`); sạch `internalNotes`; xác thực HMAC trước Nonce Cache (`TL-FIX-G1-03`). | **`✅ PASS`** |
| **6** | Giải phẫu 5 cụm God-Components & Vệ sinh `globals.css` | **`< 300 dòng/file`**, **`0` `!important`** | **`49/49` files** đạt `< 300` dòng (max **`279`** dòng), khóa tự động bằng CI Guard; `globals.css` = **`0` `!important`**. | **`✅ PASS`** |
| **7** | Native Mobile `A4` `.NET 8` Avalonia (`Rule R9` & `G012`) | 4 projects `.NET 8`, `100% KztekComponentAvalonia`, 6 `UserControl`, Header ngoài `ScrollViewer`, `0` Emoji/HTML thô | `dotnet build -c Release` (`0` warning, `0` error), **`11/11` Headless PASS**, `71` điểm `kz:Kz*`, `PART_TopBar` ngoài `ScrollViewer` (`G012`), `5` `PathIcon` vector, `KzRichMarkdownViewer` sạch HTML thô. | **`✅ PASS`** |
| **8** | Phản biện Trực quan `UX-UI Reflection` 4 trục R1–R4 & R14 | `4/4` trục PASS Light & Dark, WCAG AA `≥ 4.5:1`, chạm `≥ 44×44px` | `12/12` ảnh Light/Dark đạt `4/4` trục sau `UXR-FIX-01..02`; `0px` tràn ngang; Mobile Bottom Bar `76×51px` & `48×48px` (`≥ 44×44px`). | **`✅ PASS`** |
| **9** | An ninh `OWASP 10/10` + `STRIDE 6/6` + `OpenAPI 3.1.0` | `0` lỗ hổng High/Critical, `0` OpenAPI drift, `75/75` routes Zero-Trust | `10/10` OWASP `PASS`, `6/6` STRIDE `MITIGATED` (`TL-FIX-G1-01..04`); `public/openapi.json` (`29` schemas / `12` paths) `0-drift`; `75/75` routes phủ `withApiAuth`. | **`✅ PASS`** |
| **10** | Vệ sinh dữ liệu & Kho lỗi mở (`Rule R5`) | `P0 = P1 = 0`, `COUNT([TEST]) = 0`, dữ liệu gốc toàn vẹn | `COUNT([TEST]) = 0` trên `11/11` bảng `PG 17.11`; `108/108` tasks gốc toàn vẹn `100%`; `ACTIVE_TEST_PORTS = 0`; `P0 = P1 = P2 = P3 = 0`. | **`✅ PASS`** |

---

## 4. Runbook Triển Khai Production Chuẩn `0.3.0-wave1-gate-g1` (`Zero-Downtime Cutover — Rule R15`)

Quy trình dưới đây dành cho kỹ sư vận hành thực hiện nâng cấp máy chủ Production từ bản `0.2.0-wave1-backbone` lên bản **`0.3.0-wave1-gate-g1`** (không thay đổi lược đồ CSDL phá vỡ tương thích so với `PLAN-02`, chỉ cập nhật tầng ứng dụng Web/API/PWA/Desktop/Ticket Sync và bộ cài `.NET 8` Avalonia).

### 4.1. Danh Mục Kiểm Tra Biến Môi Trường Production `Fail-Closed` (Bắt Buộc Trước Cắt Chuyển)

Kỹ sư vận hành bắt buộc xác nhận tệp `.env` trên máy chủ Production (`chmod 600 .env`) đã cấu hình đầy đủ các khóa bảo mật sau:

| Biến Môi Trường | Yêu Cầu Định Dạng Bắt Buộc Trên Production | Hành Vi Bảo Vệ `Fail-Closed` Khi Thiếu / Sai |
|---|---|---|
| **`AUTH_SECRET`** | Chuỗi ngẫu nhiên **`≥ 32` ký tự** (`openssl rand -base64 32`) | Runtime từ chối khởi động (`fail-fast`) để chặn giả mạo phiên đăng nhập JWT/Session. |
| **`ENCRYPTION_KEY`** | Chuỗi **`64` ký tự hex (`32 bytes`)** (`openssl rand -hex 32`) | **AES-256-GCM Fail-Closed**: từ chối lưu khóa bí mật cấu hình và từ chối đăng ký Web Push (`/api/push/web-subscribe`) thay vì lưu bản rõ. |
| **`ZALO_WEBHOOK_SECRET`** *(hoặc `ZALO_OA_SECRET_KEY` / `SystemSetting.oaSecretKey`)* | Khóa bí mật Webhook cấp từ Zalo Official Account | `/api/integrations/zalo/webhook` chủ động chặn **`HTTP 403 Forbidden`** (xác thực HMAC trước Nonce Cache `± 300s`, trần `10.000` entries). |
| **`COOKIE_SECURE`** | Đặt **`"true"`** sau Reverse Proxy HTTPS (Nginx/Cloudflare) | Cưỡng bức cờ `Secure` trên cookie xác thực, chống rò rỉ phiên qua HTTP thuần. |
| **`INFRA_PROFILE` / `REALTIME_ADAPTER` / `OUTBOX_ADAPTER`** | Chế độ A On-Premise: `ONPREM` / `postgres` / `postgres` — Chế độ B Cloud HA: `CLUSTER` / `redis` / `redis` | Đảm bảo SSE + `TransactionalOutbox` + `DigestCoalescer 180s` vận hành đồng bộ đúng mô hình hạ tầng. |

### 4.2. Giai Đoạn 1 — Tiền Kiểm Tra & Sao Lưu An Toàn (`Pre-Flight & Snapshot`)

```bash
# 1. Xác nhận dung lượng đĩa trống (>= 25%) & phân quyền an toàn tệp .env
df -h /opt/kztek-work-manager /var/lib/docker
chmod 600 .env

# 2. Kiểm tra đủ biến Fail-Closed bắt buộc (không in giá trị khóa ra màn hình)
grep -E '^(IMAGE_TAG|DATABASE_URL|AUTH_SECRET|ENCRYPTION_KEY|COOKIE_SECURE|INFRA_PROFILE|REALTIME_ADAPTER|OUTBOX_ADAPTER|STORAGE_DRIVER)=' .env | cut -d= -f1

# 3. Lưu vết thẻ image hiện hành để phục vụ Rollback < 90 giây nếu cần
mkdir -p /opt/kztek-backups
grep '^IMAGE_TAG=' .env > /opt/kztek-backups/previous_image_tag_g1.env

# 4. Tạo bản sao lưu nhị phân nén PostgreSQL 17 (-Fc) và xác minh mục lục
BACKUP_FILE="/opt/kztek-backups/WorkingManager_pre_wave1_g1_$(date +%Y%m%d_%H%M%S).dump"
docker exec kztek-work-management-db sh -c \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner --no-acl' > "${BACKUP_FILE}"
docker exec -i kztek-work-management-db pg_restore --list < "${BACKUP_FILE}" | head -n 15
```

### 4.3. Giai Đoạn 2 — Cắt Chuyển Container & Kiểm Tra Khói Sau Triển Khai (`Post-Deploy Smoke ≤ 5 Phút`)

```bash
# 1. Cập nhật IMAGE_TAG lên bản phát hành 0.3.0-wave1-gate-g1 (hoặc stable) và cắt chuyển:
# Chế độ A (On-Premise Single-Server — Mặc định, 0 phụ thuộc Redis):
docker compose config --quiet
docker compose pull migrate app
docker compose up -d

# Hoặc Chế độ B (Cloud HA Multi-Replica — Bật kèm Redis 7 + S3/MinIO):
# docker compose --profile cloud-ha config --quiet
# docker compose --profile cloud-ha pull redis migrate app
# docker compose --profile cloud-ha up -d

# 2. Thực thi 6 phép kiểm tra khói bắt buộc (tất cả phải trả HTTP 200 / healthy):
# Smoke 1: Container app đạt "healthy" & migrate thoát Exit 0
docker compose ps
docker inspect --format='{{.State.Health.Status}}' kztek-work-management

# Smoke 2: Kiểm tra /api/health kết nối thông suốt PG17
curl -fsS http://127.0.0.1:3000/api/health

# Smoke 3: Kiểm tra hợp đồng OpenAPI 3.1.0 (12 paths / 29 schemas)
curl -fsS http://127.0.0.1:3000/api/openapi | grep -q '"openapi":"3.1.0"' && echo "OPENAPI_3_1_OK"

# Smoke 4: Xác nhận cổng Zero-Trust chặn truy cập không phiên (bắt buộc HTTP 401)
test "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/api/sync/delta)" = "401" && echo "ZERO_TRUST_OK"

# Smoke 5: Xác nhận PWA Service Worker & Web Manifest phục vụ sạch (HTTP 200)
curl -fsSI http://127.0.0.1:3000/sw.js | head -n 1
curl -fsSI http://127.0.0.1:3000/manifest.json | head -n 1

# Smoke 6: Xác nhận logs ứng dụng 60s đầu sạch lỗi Fail-Fast / Unhandled Rejection
docker logs --tail 50 kztek-work-management
```

---

## 5. Kế Hoạch Khôi Phục Khẩn Cấp & Ngưỡng Kích Hoạt Rollback (`Mandatory Rollback Plan — Rule R6`)

### 5.1. Ngưỡng Định Lượng Kích Hoạt Rollback Tức Thì (`Auto-Trigger Criteria`)

DevOps Lead hoặc Kỹ sư trực ca **BẮT BUỘC** kích hoạt Rollback ngay lập tức (không chờ họp hội đồng) nếu xuất hiện bất kỳ dấu hiệu nào trong vòng `15` phút sau cắt chuyển:
1. Tỷ lệ lỗi máy chủ **`HTTP 5xx > 1.0%`** kéo dài quá `2` phút liên tục.
2. Độ trễ phản hồi API lõi (`/api/board`, `/api/sync/delta`, `/api/tickets`) vượt **`P95 > 500 ms`** kéo dài quá `3` phút.
3. Container `kztek-work-management` chuyển trạng thái **`unhealthy`** (`3` chu kỳ healthcheck liên tiếp thất bại) hoặc vòng lặp khởi động lại do thiếu biến `Fail-Closed`.
4. Phát hiện mất đồng bộ sự kiện SSE / hỏng luồng `CustomerTicket ↔ Task` hoặc rò rỉ dữ liệu ngoài quyền RBAC.

### 5.2. Quy Trình Rollback Ứng Dụng Trong `< 90 Giây` (`Zero Data Loss`)

Do bản phát hành `0.3.0-wave1-gate-g1` sử dụng chung lược đồ PostgreSQL 17 của `PLAN-02` (`0` migration phá vỡ), thao tác Rollback về phiên bản `0.2.0-wave1-backbone` diễn ra tức thì mà không mất bất kỳ giao dịch nào của người dùng:

```bash
# 1. Khôi phục thẻ IMAGE_TAG ổn định trước đó từ tệp đã lưu vết
PREV_TAG=$(cut -d= -f2 /opt/kztek-backups/previous_image_tag_g1.env | tr -d '"')
sed -i "s|^IMAGE_TAG=.*|IMAGE_TAG=\"${PREV_TAG}\"|" .env

# 2. Cắt chuyển ngược container app về ảnh cũ và xác minh trạng thái healthy (< 90s)
docker compose up -d --no-deps app
docker inspect --format='{{.State.Health.Status}}' kztek-work-management
curl -fsS http://127.0.0.1:3000/api/health
```

> **Ghi chú dự phòng CSDL (`Disaster Recovery`):** Trong kịch bản cực đoan cần hạ cấp ngược toàn bộ lược đồ về trước `PLAN-02`, áp dụng kịch bản **Safe Transactional DOWN Migration** đã kiểm toán đối xứng `1:1` (`0` mất dữ liệu) tại Mục 5.2 tài liệu `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md` *(v1.1)* hoặc khôi phục từ bản nén `pg_restore -Fc` đã chụp tại Giai đoạn 1.

---

## 6. Bảng Bàn Giao Chính Thức Mở Khóa Làn Sóng 2 (`Wave 2 Unlock Handoff Payload — PLAN-06, PLAN-07, PLAN-08`)

Với phán quyết **`✅ GATE G1 PASSED`** được ký ban hành trong biên bản này, toàn bộ **Làn sóng 1 (`Wave 1`: `PLAN-02 + PLAN-03 + PLAN-04 + PLAN-05 = 320 MD`)** chính thức đóng sổ hoàn tất. **DevOps Lead** bàn giao trạng thái ổn định và mở khóa đầy đủ 3 gói tính năng của **Làn sóng 2 (`Wave 2 — Differentiation & Field Operations = 330 Man-Days`, hướng tới Cổng `GATE G2`)**:

| Mã Gói Wave 2 | Tên Kế Hoạch & Phạm Vi Chính (`MASTER-PLAN §7.4`) | Effort | Trạng Thái Mở Khóa | Tiền Đề Đã Khóa Cứng Từ `GATE G1` |
|---|---|---:|---|---|
| **`PLAN-06`** | **`PLAN-gantt-timesheet-docs-and-custom-wf`** — Biểu đồ `Gantt Chart` kéo-thả kèm `Critical Path`, Chấm công `Timesheet` & Báo cáo tải nguồn lực, Hệ thống Tài liệu `Docs/Wiki` nội bộ & Quy trình Trạng thái Tùy biến (`Custom Workflows`) | **`168 MD`** | **🔓 ĐÃ MỞ KHÓA** | WBS 4 tầng `ltree`, `DAG Critical Path`, `KzVirtualTaskGrid`, `Normalized Store + SSE`, `UnifiedViewSwitcher`. |
| **`PLAN-07`** | **`PLAN-avalonia-offline-gps-and-desktop-timer`** — Mobile `.NET 8` Avalonia Chế độ Hiện trường `Offline-First` (`SQLite + Delta Sync Queue`), Chấm vị trí `GPS Check-in`, Tải ảnh phân mảnh `Chunked Upload`, Chủ đề `Field Solar` & Bộ đếm giờ `Desktop Timer` trên Electron/Workstation | **`104 MD`** | **🔓 ĐÃ MỞ KHÓA** | Solution `.NET 8` 4 projects sạch chuẩn `Rule R9` (`KztekComponentAvalonia`), `GET /api/sync/delta`, `Field-Level Merge`, `OpenAPI 3.1.0` (`29/12`), Desktop `3-Pane IDE`. |
| **`PLAN-08`** | **`PLAN-portal-v2-sla-zalo-zns-and-csat`** — Cổng Khách hàng `Portal v2`, Động cơ đếm ngược `SLA` & Cảnh báo vi phạm tự động, Tích hợp thật `Zalo ZNS` (tuân thủ trần `≤ 1 tin / 15 phút` `BR-08`), và Khảo sát hài lòng `CSAT` sau đóng Ticket | **`58 MD`** | **🔓 ĐÃ MỞ KHÓA** | Đồng bộ 2 chiều `CustomerTicket ↔ Task (< 1s)`, `TransactionalOutbox` + `DigestCoalescer 180s`, chống Replay Zalo `± 300s`, `TicketSlideOverDrawer (620px)` & lọc `BR-16`. |

### Tóm Tắt Handoff Payload Chuyển Tiếp Sang `Wave 2` (`Task Planner` & `Tech Lead`):
- **`do_not_redo`:** Toàn bộ Wave 1 (`PLAN-02..05 = 320 MD`) đã hoàn tất và khóa cứng trên CI `GATE G1` (`125` tests PASS, `49/49` files `< 300` dòng, `0` `!important`, `OpenAPI 3.1.0` `29` schemas / `12` paths `0-drift`, `10/10` OWASP, `6/6` STRIDE, `100%` `Rule R9` Avalonia, `QA Sign-off GO`, `SDLC-INDEX` v1.4, `CODE-GRAPH` v2.9). Không viết lại các nền tảng này trong Wave 2.
- **`watch_out`:**
  1. Mọi PR thuộc `PLAN-06..08` phải tiếp tục vượt qua cổng CI `.github/workflows/ci-gate-g0.yml` (`125+` tests, God-Component Guard `< 300` dòng/file, `0` `!important` trong `globals.css`, `0-drift` cho `public/openapi.json`).
  2. Bảo toàn tuyệt đối chế độ **Dual-Mode** (`On-Premise 0-Redis` ↔ `Cloud HA Redis + S3/MinIO`), quy tắc **Fail-Closed** (`AUTH_SECRET`, `ENCRYPTION_KEY 64 hex`, `ZALO_WEBHOOK_SECRET`), và chuẩn **100% `KztekComponentAvalonia` (`Rule R9`)** + `G012` trên ứng dụng Mobile `A4`.
  3. Tại chặng **`Gate G1 → Gate G2`**, bắt đầu tách chuẩn hóa các tài liệu nền tảng vào thư mục `docs/sdlc/01_VS..17_Admin_Guide` theo lộ trình trong `docs/SDLC-INDEX.md` v1.4 để tránh dồn tải cuối `Gate G3`.
- **`next_inputs`:** Sử dụng `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md`, `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.md`, `public/openapi.json` (`OpenAPI 3.1.0`), `docs/SDLC-INDEX.md` v1.4 và `code-graph/CODE-GRAPH.md` v2.9 làm đầu vào khởi tạo kế hoạch `PLAN-06`, `PLAN-07`, `PLAN-08`.

---

## 7. Chữ Ký Phê Duyệt Phát Hành Chính Thức (`Formal Production Release Approval`)

| Vai Trò | Cấp Bậc & Trách Nhiệm | Phán Quyết Chính Thức | Thời Điểm Ký Duyệt |
|---|---|---|---|
| **DevOps Lead** | `L3 — Lead` *(Two-Eyes Release Authority)* | **`✅ GATE G1 PASSED — APPROVED FOR PRODUCTION RELEASE & UNLOCKING WAVE 2 (PLAN-06, PLAN-07, PLAN-08)`** | `2026-12-07 16:36 (GMT+7)` |
| **Báo cáo & Bàn giao** | **Engineering Manager (L2)** & **CTO (L1)** | Đóng sổ `PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06` (`status: done`) • Mở khóa chính thức Wave 2 (`330 MD`) | `2026-12-07` |
