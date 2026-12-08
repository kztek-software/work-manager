# QUYẾT ĐỊNH THẨM ĐỊNH HẠ TẦNG CUỐI, BIÊN BẢN ĐỐI SOÁT ĐỊNH LƯỢNG CỔNG GATE G0 & LỆNH PHÊ DUYỆT MỞ KHÓA WAVE 1: Gói PLAN-01 (KZTEK Work OS 3.0)

- **Mã tài liệu:** `DEPLOY-wave0-gate-g0-2026-12-04`
- **Phiên bản:** `1.0` — Biên bản Nghiệm thu Hạ tầng Sản xuất, Đóng sổ Cổng Kiểm duyệt `Gate G0` & Cấp phép Giải ngân `Wave 1` (`Bước 3.6`)
- **Phiên bản phần mềm:** `0.1.0` (`Next.js 16.3.1 Standalone` • `PostgreSQL 17 ICU vi-VN` • `Electron 43.4 Sandbox` • `.NET 8.0 Avalonia 11.0.10`)
- **Ngày thẩm định & ký duyệt:** `2026-12-04`
- **Người thẩm định & phê duyệt cuối:** `DevOps Lead (L3 — Lead)` — Báo cáo trực tiếp: `Engineering Manager (L2)` & `CTO (L1)`
- **Kế hoạch điều phối đóng sổ:** `docs/plans/PLAN-wave0-security-portal-and-ui-tokens-2026-12-04/PLAN-MASTER.md` (`PLAN-01` — `80 Man-Days`, mức ưu tiên `P0`)
- **Bộ hồ sơ căn cứ thẩm định độc lập (`Two-Eyes Verification Chain`):**
  1. Quyết định Kiến trúc & Cổng Giải ngân của CTO: `docs/architecture/ADR-002-market-leader-product-roadmap.md` (`Mục 6.1 & 6.2`)
  2. Kế hoạch Thực thi Tổng thể 13 Sprints: `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`Mục 7.3 & 8.1`)
  3. Đặc tả Thiết kế Kỹ thuật Wave 0: `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` (`Bước 1.1` — `#40981c3`)
  4. Báo cáo Code Review & Kiểm toán OWASP/STRIDE: `docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md` (`Bước 3.1` — `#0f78bbe`)
  5. Báo cáo Phản biện Trực quan Ứng dụng Thật: `docs/ux-review/UXR-wave0-gate-g0-2026-12-04.md` (`Bước 3.2` — `#9a5bee9`)
  6. Báo cáo Kiểm thử Tự động E2E & Biên bản QA Sign-off: `docs/qa/QA-REPORT-wave0-gate-g0-2026-12-04.md` (`#461c42d`) & `docs/qa/QA-SIGNOFF-wave0-gate-g0-2026-12-04.md` (`Bước 3.4` — `#d25ea8e`)
  7. Báo cáo Cứng hóa Hạ tầng Container, Nginx & CI 3 Tầng: `docs/deploy/INFRA-wave0-docker-and-ci-2026-12-04.md` & `docs/SDLC-INDEX.md` (`Bước 3.5` — `#7e7c2f2`)
- **Phán quyết Chính thức của DevOps Lead:** **`✅ GATE G0 PASSED (100% PASS) — PHÊ DUYỆT TRIỂN KHAI STAGING/PRODUCTION & CHÍNH THỨC MỞ KHÓA WAVE 1 (PLAN-02..05)`**

---

## 1. Tóm Tắt Điều Hành & Quyết Định Cấp Phép Cổng `GATE G0`

Thực hiện nguyên tắc kiểm soát chéo **Two-Eyes Principle (`Rule R4`)** và quy chế giải ngân theo chặng tại **Mục 6.1 `ADR-002`**, `DevOps Lead (L3)` đã tiến hành rà soát độc lập toàn bộ mã nguồn cấu hình hạ tầng (`IaC`), đường ống tích hợp – triển khai liên tục (`CI/CD`), cơ chế cô lập tệp tải động trên máy chủ trung gian `Nginx`, kịch bản khôi phục sự cố khẩn cấp (`Rollback Plan < 3 phút`) và đối chiếu định lượng từng chỉ tiêu bắt buộc của **Gói `PLAN-01` (`Wave 0 / Sprint 0`)** trên cả **5 bề mặt sản phẩm (`A1 → A5`)**.

Kết quả thẩm định xác nhận **100% (`16/16`) chỉ tiêu cứng của Cổng `GATE G0` đều đạt trạng thái `PASS` tuyệt đối**, không còn bất kỳ lỗ hổng bảo mật mức `Critical / High`, không còn lỗi nghiệp vụ mở mức `P0 / P1 / P2`, và điều kiện bàn giao hạ tầng duy nhất từ `QA Sign-off` (`RISK-G0-01` về phục vụ tệp tĩnh động `/uploads/` trên chế độ `standalone`) đã được khép kín triệt để.

| Thành Viên Hội Đồng Nghiệm Thu | Cấp Bậc & Vai Trò | Mã Hồ Sơ Ký Duyệt | Kết Luận Thẩm Định Độc Lập | Trạng Thái Chữ Ký |
|---|---|---|---|---|
| **Tech Lead** | `L3 — Lead` | `REVIEW-wave0-stride-audit-2026-12-04` (`#0f78bbe`) | `/verify-pr` toàn `PASS`; `OWASP Top 10` đạt `10/10 Pass`; khóa chặt `5/5` ranh giới tin cậy `STRIDE (TB-01..05)`. | **`✅ APPROVED`** |
| **UX-UI Reflection** | `L4 — Senior IC` | `UXR-wave0-gate-g0-2026-12-04` (`#9a5bee9`) | Đo đạc DOM & thẩm định `30/30` ảnh thật Light/Obsidian Dark đạt `9.48/10`; chuẩn WCAG AA `≥ 4.5:1` & `Rule R14` đạt `100%`. | **`✅ APPROVED`** |
| **QA Lead** | `L3 — Lead` *(Nắm quyền `VETO` R5)* | `QA-SIGNOFF-wave0-gate-g0-2026-12-04` (`#d25ea8e`) | `46/46` bài test tự động 3 tầng `PASS 100%`; `P0 = 0`, `P1 = 0`, `COUNT([TEST]) = 0`; **không kích hoạt `VETO`**. | **`✅ APPROVED`** |
| **DevOps Lead** | `L3 — Lead` *(Chốt cổng cuối Bước 3.6)* | `DEPLOY-wave0-gate-g0-2026-12-04` *(Văn bản này)* | Docker Non-Root + Node 20 `fetch` `Exit 0`, Nginx cô lập `/uploads/` 3 headers, CI 3 tầng & Rollback `< 3 phút` đạt chuẩn. | **`✅ APPROVED`** |
| **Engineering Manager & CTO** | `L2 / L1` *(Nhận báo cáo mở Wave 1)* | `ADR-002` & `MASTER-PLAN` | Hoàn tất `80 MD` của `Sprint 0`; đủ điều kiện giải ngân `320 MD + 48 MD` dự phòng cho `Wave 1 (PLAN-02..05)`. | **`🔓 UNLOCK WAVE 1`** |

![Hình 1: Chu trình hội tụ bằng chứng 5 trụ cột qua Cổng kiểm duyệt cứng Gate G0, vận hành Rollback dưới 3 phút và mở khóa giải ngân Wave 1](images/deploy-wave0-gate-g0-signoff-flow.png)
*Hình 1: Sơ đồ tổng thể hội tụ bằng chứng kiểm định 5 trụ cột (Bước 3.1 → 3.5), quy trình cắt chuyển kèm Rollback khẩn cấp dưới 3 phút và mở khóa 4 gói thực thi Wave 1 (PLAN-02..05).*

---

## 2. Thẩm Định Độc Lập Two-Eyes Của DevOps Lead Trên Hạ Tầng IaC, Nginx & CI/CD

DevOps Lead đã trực tiếp mở đọc từng dòng cấu hình gốc của 6 hạng mục hạ tầng được bàn giao từ Bước 3.5 (`#7e7c2f2`) kết hợp đối chiếu chéo với đường ống triển khai hiện hữu (`.github/workflows/deploy.yml`, `.dockerignore`, `.env.example`, `scripts/backup-postgres.*`):

### 2.1. Bảng Kết Quả Kiểm Toán Kỹ Thuật Hạ Tầng (`IaC & Pipeline Audit Matrix`)

| Tệp Cấu Hình Thẩm Định | Các Chốt An Toàn & Vận Hành Đã Kiểm Chứng Trực Tiếp Trên Mã Nguồn | Đánh Giá Rủi Ro & Độ Tin Cậy | Phán Quyết |
|---|---|---|---|
| **`Dockerfile`** *(87 dòng)* | • Kiến trúc 4 tầng (`deps` → `builder` → `migrate` → `runner`) trên `node:20-bookworm-slim` loại bỏ sạch trình biên dịch khỏi ảnh chạy thật. • Dòng `66–67, 77–80`: tạo tài khoản hệ thống không đặc quyền `nextjs:nodejs` (`uid/gid 1001`), thực thi `mkdir -p /app/data /app/public/uploads/portal-quarantine && chown -R nextjs:nodejs /app/data /app/public/uploads` trước `USER nextjs`. • Dòng `55`: tầng `migrate` chạy `npx prisma db push` **không dùng** `--accept-data-loss`, bảo vệ cứng dữ liệu CSDL. • Dòng `84–85`: `HEALTHCHECK` dùng mảng thực thi `CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health')..."]` không phụ thuộc `wget`/`curl` hay `/bin/sh`. | Khắc phục dứt điểm `100%` lỗi container báo `unhealthy` do thiếu `wget` và lỗi `EACCES` khi ghi cấu hình/tệp cách ly dưới quyền `uid 1001`. | **`✅ PASS`** |
| **`docker-compose.yml`** *(78 dòng)* | • Dịch vụ `db` (`postgres:17-alpine`): khởi tạo collation tiếng Việt `--locale-provider=icu --icu-locale=vi-VN`, khóa cứng cổng vào loopback `127.0.0.1:${POSTGRES_PORT:-5432}:5432` chống phơi CSDL ra mạng ngoài. • Dịch vụ `app`: phụ thuộc tuần tự vào `db` (`service_healthy`) và `migrate` (`service_completed_successfully`); cưỡng chế biến bắt buộc `${DATABASE_URL:?...}` và `${AUTH_SECRET:?...}`; gắn đủ 2 persistent volumes `uploads-data:/app/public/uploads` và `app-data:/app/data`; đồng bộ healthcheck Node `fetch` mỗi `15s` (`start_period: 20s`, `retries: 3`). | Đã kiểm chứng `docker compose config --quiet` trả `Exit Code = 0`; bảo toàn tuyệt đối dữ liệu CSDL, cấu hình hệ thống và tệp đính kèm qua mọi đợt redeploy. | **`✅ PASS`** |
| **`infra/nginx/kztek-work-standalone.conf`** *(127 dòng)* | • Dòng `26, 29`: tắt `server_tokens off`, giới hạn `client_max_body_size 25m`. • Dòng `38–59`: định tuyến trực tiếp `location /uploads/` vào thư mục volume lưu trữ, khóa `autoindex off` và `limit_except GET HEAD { deny all; }`, gắn cứng `always` đủ **3 Header cô lập bắt buộc** (`X-Content-Type-Options: "nosniff"`, `X-Frame-Options: "DENY"`, `Content-Security-Policy: "default-src 'none'; sandbox"`). • Dòng `78–96`: tắt toàn bộ `proxy_buffering off`, `gzip off`, gắn `X-Accel-Buffering: "no"` cho cả 2 tuyến SSE (`/api/board/stream` và `/api/projects/[^/]+/stream`). • Dòng `83–84, 117–118`: chuyển tiếp `X-Real-IP` và `X-Forwarded-For` phục vụ Rate-Limit và khớp băm `ipHash` của `Scoped Public Upload Token`. | **Khép kín hoàn toàn điều kiện `RISK-G0-01` (`UI-W0-01`)** của `QA Sign-off` Bước 3.4: ảnh đính kèm sinh sau lúc build hiển thị tức thì mà không thể thực thi mã độc HTML/SVG/JS cùng nguồn gốc. | **`✅ PASS`** |
| **`.github/workflows/ci-gate-g0.yml`** *(190 dòng)* | • Quyền tối thiểu `permissions: contents: read`, tự hủy phiên chạy thừa trên PR (`cancel-in-progress`), sử dụng khóa kiểm thử tạm thời `≥ 32` ký tự (`0` lộ khóa thật). • Chạy song song 3 tầng kiểm định độc lập: **(1)** `web-security-and-typecheck` (`npm ci` → `prisma generate` → `next typegen` → `tsc --noEmit` → `vitest run` `36` bài → `npm run build`); **(2)** `playwright-e2e-gate-g0` (dịch vụ `postgres:17-alpine` `ICU vi-VN` → `prisma db push` → `playwright test` `5` kịch bản E2E + kiểm tra sống lệnh Node `fetch` healthcheck trên cổng `3012` + tự lưu trace khi lỗi); **(3)** `avalonia-mobile-headless` (cài `libfontconfig1 / X11` → `.NET 8.0 SDK` → `dotnet build & test -c Release` `5` bài `Avalonia.Headless`). | Hiện thực hóa trực tiếp các chốt ngắt mạch tự động **`KS-02`** và **`KS-03`** của `ADR-002` ngay trước mọi PR tiến vào `Wave 1`. | **`✅ PASS`** |
| **`.github/workflows/deploy.yml`** *(130 dòng)* | • Chỉ cho phép phát hành từ thẻ `staging-*` (`:latest`) hoặc `release-*` (`:stable`) khi commit nằm trên nhánh `main` (`git merge-base --is-ancestor`). • Giữ `cancel-in-progress: false` cho môi trường `production` chống đứt gãy giữa chừng. • Đẩy song song cả thẻ kênh (`:stable`) lẫn thẻ phiên bản bất biến (`:release-YYYY.MM.DD`) cho cả 2 ảnh `work-management` và `work-management-migrate` trước khi kích hoạt webhook triển khai. | Đảm bảo khả năng quay lui tức thì (`< 90 giây`) về bất kỳ bản phát hành ổn định nào trước đó bằng cách đổi `IMAGE_TAG` mà không cần chờ biên dịch lại. | **`✅ PASS`** |
| **`docs/SDLC-INDEX.md` & `CODE-GRAPH.md`** | • `docs/SDLC-INDEX.md` thiết lập đầy đủ thứ tự bất biến `01_VS → 17_Admin_Guide` theo `Rule R13 & R15`, ánh xạ minh bạch toàn bộ hồ sơ `Wave 0` và khóa lộ trình nghiệm thu `Gate G1 / G2 / G3` (`KS-06`). • `code-graph/CODE-GRAPH.md` đã đồng bộ lên phiên bản `v2.5.2` kèm bản xuất `.docx` và `.pdf` (`Rule R1 & R3`). | Tuân thủ nghiêm ngặt quy chuẩn quản trị tài liệu và đồ thị mã nguồn của KZTEK; đạt `0 ERROR / 0 WARN` trên `lint-doc-quality.py --strict`. | **`✅ PASS`** |

### 2.2. Ghi Nhận Rà Soát Chéo Thực Chiến Của DevOps Lead (`Two-Eyes Operational Notes`)

Qua đối chiếu chéo giữa `Dockerfile`, `.env.example` và cơ chế fail-fast khóa bí mật của Bước 2.1 (`src/lib/crypto-secrets.ts`), DevOps Lead ghi nhận **2 lưu ý vận hành thực tế** (không ảnh hưởng tính hợp lệ của `Gate G0`, đã đưa thẳng vào Quy trình Cắt chuyển Mục 4.1 bên dưới và Backlog hạ tầng `PLAN-02` đầu `Wave 1`):
1. **Cưỡng chế khai báo đủ cặp khóa `AUTH_SECRET` và `ENCRYPTION_KEY` (`≥ 32` ký tự) trong tệp `.env` máy chủ Production:** Ở runtime `NODE_ENV=production`, ngoài `AUTH_SECRET` được kiểm tra ngay bởi cú pháp `${AUTH_SECRET:?...}` của `docker-compose.yml`, mô-đun mã hóa `AES-256-GCM` (`src/lib/crypto-secrets.ts:27-61`) cũng thực thi kiểm tra fail-fast `[FATAL_SECURITY_CONFIG]` đối với biến `ENCRYPTION_KEY` (nạp qua `env_file: .env`). Do tệp mẫu `.env.example` cũ từ trước Wave 0 chưa in sẵn dòng gợi ý `ENCRYPTION_KEY=""`, quy trình triển khai tại Mục 4.1 dưới đây quy định **bắt buộc sinh và điền đủ cả 2 khóa độc lập `≥ 32` byte** trước khi chạy `docker compose up -d`; đồng thời giao `devops-engineer` bổ sung dòng mẫu `ENCRYPTION_KEY=""` vào `.env.example` trong PR đầu tiên của `PLAN-02`.
2. **Tăng cường tính tự thân khi gọi `docker build` độc lập không qua `npm ci` trên máy chủ:** Trong `.github/workflows/deploy.yml`, lệnh `npm ci` chạy trước trên runner nên thư mục `src/generated` luôn có sẵn khi thực thi `COPY . .` ở tầng `builder`. Khi nâng cấp Dockerfile cho cấu hình `Dual-Mode Appliance` tại `PLAN-02 (Sprint 1)`, khuyến nghị thêm dòng tường minh `COPY --from=deps /app/src/generated ./src/generated` ngay sau `COPY . .` ở tầng `builder` (tương tự tầng `migrate` dòng `48`) để lệnh `docker compose build` chạy trực tiếp trên kho mã mới clone sạch cũng luôn có sẵn Prisma Client từ tầng `deps`.

---

## 3. Bảng Đối Soát Định Lượng `100%` Chỉ Tiêu Cổng `GATE G0` (`ADR-002` & `MASTER-PLAN` Mục 7.3)

Bảng dưới đây đối chiếu toàn diện **16 chỉ tiêu định lượng bắt buộc** của Cổng `GATE G0` được CTO ban hành tại **Mục 6.1 & 6.2 `ADR-002`** và **Mục 7.3 `MASTER-PLAN`** — mỗi chỉ tiêu đều gắn với mã commit thực tế, phép đo định lượng và hồ sơ kiểm chứng độc lập:

| Mã Chỉ Tiêu | Yêu Cầu Định Lượng Bắt Buộc Tại Cổng `GATE G0` (`ADR-002`) | Kết Quả Thực Tế Đạt Được | Bằng Chứng Mã Nguồn, Commit & Kiểm Thử Đối Chứng | Trạng Thái |
|---|---|---|---|---|
| **`G0-SEC-01`** *(Critical #1)* | Khóa xác thực & kiểm tra tư cách thành viên trên cả 3 nhánh (`taskId`, `projectId`, `ticketId`) của `POST /api/attachments`; chặn `VIEWER` sửa Ticket (`403`). | **`100%` khóa chặt** (`401` ẩn danh, `403 FORBIDDEN_VIEWER`). | `src/app/api/attachments/route.ts` & `tickets/[ticketId]/route.ts` (`#1c26972`); kiểm chứng sống tại `TC-G0-01` & `TC-G0-02` (`QA-REPORT`). | **`✅ PASS`** |
| **`G0-SEC-02`** *(Critical #2)* | Khôi phục tính năng khách hàng đính kèm ảnh/video/PDF trên `/portal` qua `Scoped Public Upload Token` + vùng cách ly an toàn, thời gian gửi phiếu `< 30s`, `0%` lộ dữ liệu nội bộ (`BR-16`). | **`100% PASS`** — gửi phiếu hoàn tất trong **`1.4s`** (`< 30s`), `0%` lộ `internalNotes` / email kỹ sư. | `public-upload-token.ts` (`HKDF-SHA256`, `15m`, `maxFiles: 5`, `ipHash`, `Magic Bytes` 7 định dạng) + `/api/upload/public` + `/api/tickets/track/[code]` (`#1c26972`); `TC-G0-02` & `public-upload-security.test.ts` (`4/4 PASS`). | **`✅ PASS`** |
| **`G0-SEC-03`** *(Critical #3)* | Khử triệt để lỗ hổng Stored XSS qua liên kết Markdown `[nhãn](javascript:...)` (kể cả mã hóa HTML Character Entities) tại `rich-markdown.tsx`. | **`0` lỗ hổng XSS** — chỉ cho phép `http:`, `https:`, `mailto:`, `tel:`, `/path`. | `sanitizeMarkdownLinkHref` trong `src/components/ui/rich-markdown.tsx` (`#1c26972`); `rich-markdown-xss.test.ts` (`3/3 PASS`) & `OWASP A03 Pass`. | **`✅ PASS`** |
| **`G0-SEC-04`** *(Critical #4)* | Cứng hóa Native Electron Desktop (`A3`): bật `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, lọc giao thức `safeOpenExternal`, khóa `will-navigate` & Single-Instance Tray. | **`100%` cô lập Sandbox** — chặn sạch `file:`, `javascript:`, `ms-msdt:`, `smb:`. | `desktop/main.js`, `preload.js` (`Object.freeze`), `security-policy.js` (`#aba669a`); `electron-security.test.ts` (`5/5 PASS`) & `STRIDE TB-04 Pass`. | **`✅ PASS`** |
| **`G0-SEC-05`** *(Zero-Trust API & `KS-02`)* | Dựng `src/middleware.ts` gắn OWASP Security Headers & cưỡng chế `mustChangePassword`; phủ `withApiAuth` trên `100%` API nội bộ (`61+` routes); fail-fast `AUTH_SECRET` & `ENCRYPTION_KEY`. | **`65/65` routes được bảo vệ** (`56` nội bộ bọc `withApiAuth` + `9` công khai kiểm soát chặt); gỡ sạch `src/proxy.ts` xung đột. | `src/middleware.ts`, `src/lib/api-guard.ts`, `auth-edge.ts`, `crypto-secrets.ts` (`#1c26972`, `#0f78bbe`); `api-auth-coverage.test.ts` (`6/6 PASS`) & `env-failfast.test.ts` (`3/3 PASS`). | **`✅ PASS`** |
| **`G0-SEC-06`** *(OWASP & STRIDE)* | Đạt `10/10` hạng mục `OWASP Top 10` và `0` rủi ro mở mức `Critical / High` trên mô hình đe dọa `STRIDE` đa nền tảng. | **`10/10` OWASP `Pass`**; **`5/5` ranh giới `TB-01..05` an toàn**; `P0 = 0`, `P1 = 0`. | Biên bản kiểm toán độc lập `REVIEW-wave0-stride-audit-2026-12-04.md` (`#0f78bbe`) & `QA-SIGNOFF` (`#d25ea8e`). | **`✅ PASS`** |
| **`G0-API-07`** *(Mobile Parity & Type Safety)* | Sửa dứt điểm 2 API Mobile bị gãy (`GET .../tasks/[taskId]` `405 → 200 OK`, `PATCH .../notifications/[id]` `404 → 200 OK`); gỡ `ignoreBuildErrors: true`, đạt `tsc --noEmit = 0` & `next build` xanh. | **`200 OK` toàn trình CRUD Bearer JWT**; `tsc --noEmit = 0` lỗi; `npm run build` kết xuất **`39/39` trang** (`1.93s`). | `tasks/[taskId]/route.ts`, `notifications/[notificationId]/route.ts`, `next.config.ts` (`#1c26972`, `#0f78bbe`); kiểm chứng sống tại `TC-G0-05` (`140ms`). | **`✅ PASS`** |
| **`G0-UI-08`** *(WCAG 2.1 AA & `.dark` Sync)* | Đồng bộ kép lớp `.dark` + `data-theme`; nâng tương phản nút cam Light Mode & sửa chữ trắng tàng hình trên `TicketDrawer` đạt chuẩn **WCAG 2.1 AA (`≥ 4.5:1`)**; tách nút nguy hiểm `--danger: #DC2626`. | **Đồng bộ `.dark` `100%`**; nút CTA `#D14412` đạt **`4.62:1`**; `--danger` đạt **`4.83:1`**; tiêu đề `TicketDrawer` đạt **`15.33:1`**. | `theme-context.tsx`, `globals.css`, `button.tsx`, `ticket-drawer.tsx` (`#fc0fc1e`); đo DOM thật trên `30` ảnh tại `UXR-wave0-gate-g0-2026-12-04.md` (`#9a5bee9`). | **`✅ PASS`** |
| **`G0-UX-09`** *(Zero `confirm` & Rule R14.1–R14.2)* | Xóa sạch `100%` lời gọi `window.confirm()` / `alert()` chặn luồng; căn giữa dọc mọi nút/nhãn (`Rule R14.1`) và gắn đủ phím tắt `<kbd>` / `Tooltip` cho thao tác lặp lại (`Rule R14.2`). | **`0 / 35` lệnh `confirm/alert`** còn lại (thay bằng `KzConfirmDialogProvider`); `Rule R14.1` & `R14.2` đạt **`100% PASS`**. | `kz-confirm-dialog.tsx` & `35` điểm gọi (`#fc0fc1e`); `wave0-ui-tokens-and-confirm.test.ts` (`5/5 PASS`) & Mục 3.2 `QA-SIGNOFF`. | **`✅ PASS`** |
| **`G0-UI-10`** *(Rule R14.3 `Auto-Size *`)* | Bảng Quản trị Nhân sự (`users/page.tsx`) tuân thủ chuẩn `100% Auto-Size *` (`Rule R14.3`), lấp đầy khung hình và không sinh thanh cuộn ngang. | `tableLayout = "fixed"`, `wrapperWidth = 1130px === scrollWidth = 1130px` (**tràn ngang `0px`**), cột `Nhân sự` tự giãn `274px` (`*`). | `src/app/projects/[projectId]/users/page.tsx` (`#fc0fc1e`); xác minh độc lập tại `TC-G0-04` và ảnh `a1-users-table-light-1440x900.png`. | **`✅ PASS`** |
| **`G0-MOB-11`** *(Mobile PWA `A2 ≥ 44px`)* | Nâng kích thước vùng chạm trên Mobile Responsive Web (`390×844` & `360×800`) đạt **`≥ 44×44px`**, không tràn ngang; chuẩn hóa `public/manifest.json` (`standalone`, maskable icons, shortcuts). | Hamburger **`44×44px`**, Theme **`44×44px`**, Lọc **`44×44px`**, Chip cột cao **`44px`**, **`0px` tràn ngang** trên cả `390px` & `360px`. | `app-shell.tsx`, `board-view.tsx`, `my-work-view.tsx`, `public/manifest.json` (`#fc0fc1e`); kiểm chứng tự động tại `TC-G0-03` (`#461c42d`). | **`✅ PASS`** |
| **`G0-DSK-12`** *(Desktop `/desktop` Parity)* | Xóa mã màu tối gán cứng `#1A1438` trên `/desktop`, đồng bộ biến ngữ nghĩa Light/Obsidian Dark, sửa enum `IN_REVIEW` và bắt buộc nhập `cancelReason` (`3–1.000` ký tự) khi hủy việc. | `hasLegacyHardcoded1A1438 = false`; hộp thoại hủy việc chặn chuỗi `< 3` ký tự, hỗ trợ 4 gợi ý nhanh & phím `Ctrl+Enter` / `Esc`. | `src/app/desktop/page.tsx` & components (`#fc0fc1e`); kiểm chứng tự động tại `TC-G0-04` và ảnh `a3-desktop-cancel-modal-dark-1440x900.png`. | **`✅ PASS`** |
| **`G0-AVA-13`** *(Avalonia C# `A4` Clean & Headless)* | Xóa sạch `100%` tài khoản/mật khẩu ghi cứng trên `LoginView.axaml` & `LoginViewModel.cs`; chuyển toàn bộ màu HEX cứng trên 9 Views sang `DynamicResource`; sửa `GOTCHAS G012` & `G018`; dựng `Avalonia.Headless` tests. | **`0` mật khẩu cứng**, **`0` mã HEX cứng** trên Views, Header cố định ngoài `ScrollViewer`, `MobileWave0HeadlessTests` đạt **`5/5 PASS`** (`730ms`). | `mobile/KztekWorkManagement.Mobile/*` & `HeadlessTests` (`#aba669a`); đối chứng trên ảnh kết xuất thật `composite-a4-avalonia-light-dark.png`. | **`✅ PASS`** |
| **`G0-INF-14`** *(Critical #5: Docker & Nginx)* | Sửa `Dockerfile` (`mkdir + chown` cho `/app/data` & `/app/public/uploads`) và thay `wget` bằng Node 20 `fetch` healthcheck đạt `healthy`; cấu hình Nginx cô lập `/uploads/` khép kín `RISK-G0-01`. | `docker compose config` **`Exit 0`**; Node `fetch` trả **`Exit 0`** khi sống (`database: connected`) & **`Exit 1`** khi đóng cổng; Nginx gắn cứng 3 header cô lập. | `Dockerfile`, `docker-compose.yml`, `infra/nginx/kztek-work-standalone.conf` (`#7e7c2f2`); báo cáo thực nghiệm Mục 5 `INFRA-wave0-docker-and-ci-2026-12-04.md`. | **`✅ PASS`** |
| **`G0-CI-15`** *(3-Tier Automated CI Gate)* | Dựng đường ống GitHub Actions CI chạy tự động kiểm tra kiểu tĩnh `tsc --noEmit`, `Vitest`, `Playwright E2E` (trên PostgreSQL 17 `ICU vi-VN`) và `.NET 8 Avalonia.Headless` chặn trước mọi PR. | Tổng cộng **`46/46` bài test tự động 3 tầng `PASS 100%`** (`Vitest 36` + `Playwright 5` + `Avalonia 5`), đóng gói thành `.github/workflows/ci-gate-g0.yml`. | `.github/workflows/ci-gate-g0.yml` (`#7e7c2f2`) & `QA-REPORT-wave0-gate-g0-2026-12-04.md` (`#461c42d`). | **`✅ PASS`** |
| **`G0-DOC-16`** *(Rule R1, R3, R13, R15 & `KS-06`)* | Khởi tạo sổ cái chỉ mục **17 tài liệu SDLC chuẩn KZTEK (`01_VS → 17_Admin_Guide`)**, cập nhật `CODE-GRAPH.md` và xuất đầy đủ `.docx` + `.pdf` sạch lỗi cho toàn bộ hồ sơ `Wave 0`. | Khởi tạo `docs/SDLC-INDEX.md`, nâng cấp `CODE-GRAPH.md` lên `v2.5.2`, `100%` tài liệu `PLAN-01` có đủ `.docx`/`.pdf` đạt chuẩn `lint-doc-quality.py`. | `docs/SDLC-INDEX.md`, `code-graph/CODE-GRAPH.md` (`#7e7c2f2`) và trọn bộ hồ sơ Bước 1.1 → 3.6. | **`✅ PASS`** |

---

## 4. Quy Trình Cắt Chuyển Production Toàn Trình (`Step-by-Step Cutover Runbook`) & Checklist Phê Duyệt Cuối

Phần này được biên soạn theo tiêu chuẩn **Recipient Persona (`Rule R15.3 & R15.11`)** để bất kỳ kỹ sư vận hành hoặc quản trị viên hệ thống mới tiếp nhận nào cũng có thể tự thực thi đợt phát hành bản chuẩn `Wave 0 / Gate G0` lên máy chủ Staging hoặc Production một cách an toàn tuyệt đối.

### 4.1. Chuẩn Bị Môi Trường Máy Chủ, Khóa Bí Mật & Sao Lưu Trước Phát Hành (`Pre-Flight Steps`)

1. **Bước 1 — Thiết lập biến môi trường bắt buộc trong tệp `.env` trên máy chủ Production:**
   Đảm bảo tệp `.env` tại thư mục gốc triển khai (`/srv/kztek-work/.env`) khai báo đầy đủ cả **`AUTH_SECRET`** lẫn **`ENCRYPTION_KEY`** có độ dài tối thiểu `32` ký tự ngẫu nhiên độc lập (nếu thiếu một trong hai khóa này, runtime `NODE_ENV=production` sẽ chủ động từ chối phục vụ theo thiết kế fail-fast của `Wave 0`):

```bash
# Sinh 2 khóa mật mã độc lập >= 32 bytes trên máy chủ Linux
openssl rand -base64 32
openssl rand -base64 32

# Kiểm tra các khóa bắt buộc trong /srv/kztek-work/.env (không in giá trị mật khẩu ra nhật ký chung)
grep -E '^(IMAGE_TAG|POSTGRES_DB|POSTGRES_USER|DATABASE_URL|AUTH_SECRET|ENCRYPTION_KEY|NEXT_PUBLIC_APP_URL|COOKIE_SECURE)=' /srv/kztek-work/.env | cut -d= -f1
```

2. **Bước 2 — Chuẩn bị thư mục lưu trữ bền vững và cài đặt cấu hình Nginx cô lập `/uploads/`:**
   Sao lưu cấu hình Nginx hiện hành (để dự phòng Rollback), tạo liên kết thư mục volume tệp tải lên cho quyền `uid:gid = 1001:1001` (`nextjs:nodejs`) và nạp cấu hình chuẩn `infra/nginx/kztek-work-standalone.conf`:

```bash
# Tạo thư mục lưu trữ bền vững khớp người dùng không đặc quyền uid 1001 trong container
sudo mkdir -p /srv/kztek-work/uploads/portal-quarantine /srv/kztek-work/data
sudo chown -R 1001:1001 /srv/kztek-work/uploads /srv/kztek-work/data

# Sao lưu cấu hình Nginx cũ (nếu có) và áp dụng cấu hình chuẩn Gate G0
sudo cp -f /etc/nginx/conf.d/kztek-work-standalone.conf /etc/nginx/conf.d/kztek-work-standalone.conf.bak 2>/dev/null || true
sudo cp infra/nginx/kztek-work-standalone.conf /etc/nginx/conf.d/kztek-work-standalone.conf
sudo nginx -t && sudo systemctl reload nginx
```

3. **Bước 3 — Sao lưu nguyên vẹn Cơ sở dữ liệu PostgreSQL 17 trước khi cắt chuyển (`Mandatory DB Backup`):**
   Ghi nhận tên thẻ ảnh Docker đang chạy ổn định (`PREVIOUS_RELEASE_TAG`) và trích xuất bản sao lưu nén `.sql.gz` kiểm chứng dung lượng `> 0 bytes`:

```bash
# Thực thi kịch bản sao lưu chuẩn trên máy chủ Linux (giữ lịch sử 14 ngày)
./scripts/backup-postgres.sh
ls -lh backups/postgres/ | tail -n 3
```

### 4.2. Thực Thi Phát Hành & Kiểm Chứng Khói 6 Bước Sau Triển Khai (`Post-Deploy Smoke Verification`)

Khi nhận lệnh xuất bản chính thức lên nhánh `main` (gắn thẻ `staging-2026.12.04` cho Staging hoặc `release-2026.12.04` cho Production), đường ống `.github/workflows/deploy.yml` tự động đẩy cặp ảnh `kztek/work-management` và `kztek/work-management-migrate`. Kỹ sư trực vận hành thực hiện tuần tự 6 phép kiểm tra khói (`Smoke Tests`) dưới đây trong vòng `5 phút` đầu sau cắt chuyển:

```bash
# 1. Kéo ảnh mới, chạy migrate an toàn (không có --accept-data-loss) và khởi động app
docker compose pull migrate app
docker compose up -d

# 2. Xác nhận container đạt trạng thái "healthy" qua Node 20 fetch healthcheck
docker inspect --format='{{.State.Health.Status}}' kztek-work-management
curl -sSf http://127.0.0.1:3000/api/health

# 3. Kiểm chứng chốt chặn Zero-Trust Middleware (phải trả HTTP 401 + X-Content-Type-Options: nosniff)
curl -i -s http://127.0.0.1:3000/api/projects | head -n 12

# 4. Kiểm chứng cô lập tệp tĩnh Nginx /uploads/ (phải có đủ nosniff, DENY và CSP sandbox)
curl -I -s http://127.0.0.1/uploads/non-existent-probe.png | grep -iE 'HTTP/|x-content-type|x-frame|content-security-policy'
```

### 4.3. Danh Mục Kiểm Tra Đóng Sổ Của DevOps Lead (`Final Production Release Checklist`)

- [x] **Tech Lead Code Review & Security Audit (`Bước 3.1`):** Đã ký `APPROVED` (`OWASP 10/10 Pass`, `STRIDE 5/5 Pass`, `/verify-pr` xanh toàn bộ).
- [x] **UX-UI Reflection Visual Gate (`Bước 3.2`):** Đã ký `PASS` (`9.48 / 10.0` trên `30` ảnh thật Light/Dark, đạt chuẩn WCAG 2.1 AA & `Rule R14`).
- [x] **Automated 3-Tier Test Suite (`Bước 3.3`):** Đạt `46/46 PASS` (`100%`), dọn sạch dữ liệu kiểm thử `COUNT([TEST]) = 0`.
- [x] **QA Lead Release Sign-off (`Bước 3.4`):** Đã ký `APPROVED` (`P0 = 0`, `P1 = 0`, không thực thi quyền phủ quyết `VETO`).
- [x] **Container, Nginx `/uploads/` & 3-Tier CI Hardening (`Bước 3.5`):** Đã hoàn tất và kiểm chứng thực nghiệm `Exit Code = 0` cho cả `docker compose config` lẫn Node 20 `fetch` healthcheck.
- [x] **DevOps Lead Final Infrastructure & Gate G0 Sign-off (`Bước 3.6`):** **ĐÃ PHÊ DUYỆT CHÍNH THỨC TẠI VĂN BẢN NÀY.**
- [x] **Rollback Plan (`< 3 phút`) & Backup Script (`backup-postgres.sh`/`.ps1`):** Đã thẩm định tính khả thi, tương thích ngược `100%` ở tầng CSDL PostgreSQL 17.

---

## 5. Thẩm Định Kế Hoạch Quay Lui `< 3 Phút` (`Rule R6`) & Khung Giám Sát SLO Sau Phát Hành

### 5.1. Đánh Giá Khả Thi Kịch Bản Quay Lui Khẩn Cấp (`Emergency Rollback Validation`)

Tuân thủ nghiêm ngặt **Rule R6 (`Mitigate trước, fix root cause sau`)**, DevOps Lead xác nhận gói `PLAN-01 (Wave 0)` **không chứa bất kỳ lệnh biến đổi phá hủy lược đồ (`DROP COLUMN`, `ALTER TYPE`) nào trên PostgreSQL 17** — toàn bộ thay đổi nằm ở tầng ứng dụng (`Next.js`, `Electron`, `Avalonia`), cấu hình `Nginx` và `Docker`. Do đó, thời gian khôi phục dịch vụ mục tiêu (**`RTO`**) đạt **`< 3 phút`** và mức mất dữ liệu (**`RPO`**) bằng **`0 byte`**:

| Bước Quay Lui | Thời Lượng Tối Đa | Thao Tác Kỹ Thuật Chuẩn Xác Của Kỹ Sư Trực Ca | Tiêu Chí Xác Nhận Khôi Phục |
|---|---:|---|---|
| **Bước 1: Khoanh vùng nhanh** | `≤ 45 giây` | Chạy `docker compose ps`, `docker compose logs --tail=80 app` và `curl -i http://127.0.0.1:3000/api/health` để xác định lỗi thuộc tầng container `app` hay tầng cấu hình `Nginx`. | Ghi nhận rõ mã lỗi (`unhealthy`, `FATAL_SECURITY_CONFIG`, hoặc `502 Bad Gateway`). |
| **Bước 2: Hạ phiên bản Container `app`** | `≤ 90 giây` | Đổi `IMAGE_TAG` trong `.env` về thẻ ổn định liền trước (ví dụ `IMAGE_TAG=release-2026.12.01`), chạy `docker compose pull app && docker compose up -d --no-deps app` (giữ nguyên `db` và 3 volumes bền vững). | Tiến trình `app` bản trước khởi chạy lại trong `< 10s` mà không đụng chạm dữ liệu trong `postgres-data` hay `uploads-data`. |
| **Bước 3: Hoàn lưu cấu hình `Nginx`** *(Nếu cần)* | `≤ 20 giây` | Chạy `sudo cp /etc/nginx/conf.d/kztek-work-standalone.conf.bak /etc/nginx/conf.d/kztek-work-standalone.conf && sudo nginx -t && sudo systemctl reload nginx`. | Kết nối HTTP/SSE hiện hữu không bị ngắt; cú pháp Nginx báo `syntax is ok`. |
| **Bước 4: Hậu kiểm & Báo cáo Sự cố** | `≤ 25 giây` | Kiểm tra `GET /api/health` trả `200 OK` (`"status":"ok"`), thông báo lên kênh `#incident-channel` và lập báo cáo **Post-Mortem trong vòng `48 giờ`** theo mẫu chuẩn của DevOps Lead. | Tổng thời gian gián đoạn thực tế **`≤ 180 giây` (`< 3 phút`)**. |

### 5.2. Chỉ Tiêu Mức Dịch Vụ (`SLOs`), Ngưỡng Cảnh Báo & Ma Trận Escalation 48 Giờ Đầu

| Hạng Mục Giám Sát (`SLI`) | Mục Tiêu Cam Kết (`SLO`) | Chu Kỳ Thăm Dò / Công Cụ | Ngưỡng Kích Hoạt Cảnh Báo & Hành Động Ứng Phó |
|---|---|---|---|
| **Độ sẵn sàng Container & CSDL (`/api/health`)** | **`≥ 99.9%` Uptime**; phản hồi `200 OK` trong `< 150ms` | Mỗi `15 giây` qua Docker `HEALTHCHECK` (`Node 20 fetch`) | Liên tiếp `3` lần lỗi (`45s` → `unhealthy`) hoặc trả `503`: xếp hạng **`SEV1`** → gọi khẩn cấp (`Page`) **DevOps Lead + Engineering Manager + CTO** trong `≤ 5 phút` và kích hoạt Rollback ngay. |
| **Tỷ lệ lỗi máy chủ (`HTTP 5xx Error Rate`)** | **`< 0.2%`** tổng số request trên Nginx / App | Nhật ký truy cập Nginx & `docker logs kztek-work-management` | Vượt `> 1.0%` trong cửa sổ `5 phút`: xếp hạng **`SEV2`** → gọi khẩn cấp **DevOps Lead + Engineering Manager** trong `≤ 15 phút` để đối chiếu nhật ký và quyết định hạ thẻ ảnh. |
| **Chốt an ninh biên & Cổng Upload `/portal`** | `100%` tệp sai chữ ký nhị phân bị chặn `400`; `0` lỗi `EACCES` ghi đĩa | Quét chuỗi `[FATAL_SECURITY_CONFIG]`, `[SECURITY_BLOCKED]`, `INVALID_FILE_SIGNATURE` | Xuất hiện lỗi quyền ghi `/app/public/uploads/portal-quarantine` hoặc đột biến `429 Too Many Requests` từ một dải IP: kiểm tra `chown 1001:1001` và khóa IP tấn công tại tường lửa biên. |
| **Dung lượng Vùng Cách Ly (`portal-quarantine`)** | Tự động dọn tệp mồ côi `> 2 giờ`; dung lượng ổ đĩa trống `> 25%` | Kiểm tra `df -h /srv/kztek-work/uploads` tại `T+1h`, `T+6h`, `T+24h`, `T+48h` | Dung lượng phân vùng vượt `75%`: rà soát tiến trình dọn tệp mồ côi và mở rộng phân vùng lưu trữ trước khi chuyển sang `S3 / MinIO Adapter` ở `Wave 1`. |

---

## 6. Biên Bản Chính Thức Đóng Gói `PLAN-01` & Mở Khóa Giải Ngân `Wave 1 (PLAN-02..05)`

Căn cứ quy chế điều hành tại **Mục 5.1 và Mục 6.1 `ADR-002`**, việc hoàn thành trọn vẹn Bước 3.6 với kết quả **`100% PASS` trên toàn bộ 16 chỉ tiêu định lượng của Cổng `GATE G0`** chính thức khép lại **Gói thực thi `PLAN-01` (`Wave 0 / Sprint 0 — 80 Man-Days`)** và kích hoạt hiệu lực giải ngân cho **Làn sóng 1 (`Wave 1: Core Parity, < 50ms Multi-View & Native Avalonia Rule R9` — `Sprint 1 → Sprint 4`, ngân sách `320 Man-Days` trực tiếp + `48 Man-Days` dự phòng)**:

| Mã Gói Mở Khóa | Tên Thư Mục Kế Hoạch Chuẩn (`docs/plans/...`) | Khung Sprint & Công Số | Squad Chủ Trì | Trọng Tâm Kiến Trúc & Điều Kiện Khởi Động Ngày 1 (`Sprint 1`) |
|---|---|---|---|---|
| **`PLAN-02`** | `PLAN-pg17-wbs-dag-and-dual-mode-backbone` | `Sprint 1–2` • **`84 MD`** | Squad 1 + Squad 4 | **Mở ngay Ngày 1 `Sprint 1`:** Chốt `src/contracts/*` (`OpenAPI 3.1`) trong `48h` đầu (`DEP-01`); nâng cấp PG17 `ltree` 4 tầng + `DAG DFS < 15ms`, Vietnamese FTS `unaccent`, `Dual-Mode Bus/Outbox` & `S3/MinIO Storage Adapter` (thay thế hẳn tệp cục bộ `UI-W0-01`). |
| **`PLAN-03`** | `PLAN-web-60fps-views-drawer-and-pwa` | `Sprint 1–4` • **`106 MD`** | Squad 2 + Squad 4 | **Chạy song song từ `Sprint 1`:** Gỡ sạch `825+` dòng `!important`, giải phẫu 5 God-Components `< 280 dòng/file`, xây `Normalized Store < 50ms`, `KzVirtualTaskGrid Auto-Size *` (`60 FPS`), `TaskInspectorDrawer 560px`, PWA Bottom 5 nút & xử lý gọn các mục polish `UI-W0-02, 04, 05, 06`. |
| **`PLAN-04`** | `PLAN-desktop-3pane-ide-sync-and-parity` | `Sprint 2–4` • **`42 MD`** | Squad 3 + Squad 2 | **Mở nối tiếp Store `PLAN-03`:** Hợp nhất `100%` `/desktop` vào `Normalized Store + SSE` (`0%` lệch dữ liệu với `/board`), ra mắt không gian `3-Pane Multi-Tab Workstation` (`Ctrl+Tab / Ctrl+W`) và đồng bộ nhãn `splitRatio` động (`UI-W0-07`). |
| **`PLAN-05`** | `PLAN-avalonia-r9-foundation-and-ticket-sync` | `Sprint 1–4` • **`88 MD`** | Squad 3 + Squad 1 | **Mở ngay Ngày 1 `Sprint 1`:** Tách Solution 4 projects `.NET 8` (`Core/Android/iOS/Windows`), nâng cấp đồng bộ sang **`100% KztekComponentAvalonia` (`Rule R9`)**, tách 6 `UserControl` (`§20.4`), xử lý token `KzBrandWordmark` Dark Mode (`UI-W0-03`) & đồng bộ 2 chiều `Ticket ↔ Task`. |

```text
================================================================================
QUYẾT ĐỊNH NGHIỆM THU ĐÓNG CỔNG KIỂM DUYỆT GATE G0 & CẤP PHÉP MỞ KHÓA WAVE 1
================================================================================
Dự án / Hệ sinh thái : KZTEK Work Management — Lộ trình KZTEK Work OS 3.0
Gói kế hoạch đóng sổ : PLAN-01 (PLAN-wave0-security-portal-and-ui-tokens-2026-12-04)
Mã biên bản phê duyệt: DEPLOY-wave0-gate-g0-2026-12-04
Đối soát chỉ tiêu G0 : 16 / 16 Chỉ tiêu ADR-002 & MASTER-PLAN ĐẠT 100% (PASS)
  [x] An ninh OWASP/STRIDE : 10/10 Pass | 65/65 APIs Guarded | 0 Critical/High
  [x] Kiểm thử Tự động     : 46/46 PASS (Playwright 5 + Vitest 36 + Avalonia 5)
  [x] Chất lượng UI/UX     : 9.48/10 PASS | WCAG 2.1 AA >= 4.5:1 | Rule R14 100%
  [x] Hạ tầng Container/CI : Non-Root uid 1001 | Node 20 fetch Exit 0 | Nginx 3 Headers
  [x] Kế hoạch Rollback    : Đã kiểm định RTO < 3 phút | RPO = 0 byte (PG17 an toàn)
  [x] Quản trị 17 SDLC Docs: Đã lập SDLC-INDEX (01_VS -> 17) & CODE-GRAPH v2.5.2
Phán quyết cuối cùng : ✅ GATE G0 PASSED — UNLOCK WAVE 1 (PLAN-02, PLAN-03, PLAN-04, PLAN-05)
Người ký phê duyệt   : DevOps Lead (L3 — Lead, KZTEK Infrastructure & DevSecOps)
Thời điểm ký duyệt   : 2026-12-04 20:35 (GMT+7)
Báo cáo điều hành lên: Engineering Manager (L2) & Chief Technology Officer (L1)
================================================================================
```

---

## 7. Lịch Sử Cập Nhật (`Revision History`)

| Phiên Bản | Ngày Cập Nhật | Tác Giả & Vai Trò | Nội Dung Thay Đổi Chi Tiết |
|---|---|---|---|
| `1.0` | `2026-12-04` | `DevOps Lead (L3)` | Thẩm định độc lập Two-Eyes toàn bộ hạ tầng `Dockerfile`, `docker-compose.yml`, `infra/nginx/kztek-work-standalone.conf`, `.github/workflows/ci-gate-g0.yml` và kế hoạch Rollback `< 3 phút`; lập bảng đối soát định lượng `16/16` chỉ tiêu `GATE G0` (`ADR-002`); ký quyết định **`GATE G0 PASSED`** đóng gói `PLAN-01` và mở khóa giải ngân `Wave 1 (PLAN-02..05)`. |
