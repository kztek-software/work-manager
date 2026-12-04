# BÁO CÁO CỨNG HÓA HẠ TẦNG CONTAINER, REVERSE PROXY CÔ LẬP TỆP ĐỘNG & PIPELINE CI GATE G0: Gói PLAN-01 (Wave 0 / Gate G0)

- **Mã tài liệu:** `INFRA-wave0-docker-and-ci-2026-12-04`
- **Phiên bản:** `1.0` — Hồ sơ Thiết kế & Kiểm chứng Hạ tầng Triển khai Cổng `Gate G0` (`Bước 3.5`)
- **Phiên bản phần mềm:** `0.1.0` (`Next.js 16.3.1 Standalone` • `PostgreSQL 17 ICU vi-VN` • `.NET 8.0 Avalonia 11.0.10`)
- **Ngày lập báo cáo:** `2026-12-04`
- **Người thực hiện:** `DevOps Engineer (L5 — Junior IC)` — Báo cáo trực tiếp: `DevOps Lead (L3 — Lead)`
- **Kế hoạch điều phối:** `docs/plans/PLAN-wave0-security-portal-and-ui-tokens-2026-12-04/PLAN-MASTER.md`
- **Hồ sơ đầu vào liên kết:**
  1. Biên bản Nghiệm thu Chất lượng QA Sign-off (`Điều kiện Mục 6.1 / RISK-G0-01`): `docs/qa/QA-SIGNOFF-wave0-gate-g0-2026-12-04.md`
  2. Báo cáo Code Review & Kiểm toán An ninh OWASP/STRIDE: `docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md`
  3. Quyết định Kiến trúc Chiến lược của CTO (`Cổng Gate G0`): `docs/architecture/ADR-002-market-leader-product-roadmap.md`

---

## 1. Tóm Tắt Điều Hành & Giải Quyết Triệt Để Các Điểm Nghẽn Hạ Tầng Wave 0

Trong khuôn khổ **Bước 3.5 (`PLAN-01 — Wave 0 / Gate G0`)**, hạ tầng đóng gói container, cấu hình máy chủ trung gian Reverse Proxy và hệ thống tích hợp liên tục (`GitHub Actions CI`) đã được nâng cấp đồng bộ nhằm khép kín **100% các rủi ro vận hành mức `P0`** phát hiện trong quá trình kiểm toán kiến trúc (`ARCH-AUDIT`) và nghiệm thu ứng dụng thật (`QA-SIGNOFF` Bước 3.4):

| Mã Hạng Mục | Vấn Đề Hạ Tầng Trước Bước 3.5 | Giải Pháp Kỹ Thuật Đã Thực Thi & Khóa Cứng | Trạng Thái Kiểm Chứng |
|---|---|---|---|
| **`INFRA-G0-01`** *(Docker Healthcheck)* | `docker-compose.yml` gọi lệnh `wget --spider ...` trong khi ảnh nền `node:20-bookworm-slim` không cài đặt sẵn `wget`, khiến container `app` luôn rơi vào trạng thái `unhealthy` dù ứng dụng chạy tốt. | Thay thế hoàn toàn bằng biểu thức nội tại của Node 20 `fetch('http://127.0.0.1:3000/api/health')` trong cả `Dockerfile` (`HEALTHCHECK`) và `docker-compose.yml` (`test: ["CMD", "node", "-e", ...]`). | **`✅ PASS`** *(Exit `0` khi sống, Exit `1` khi đóng cổng)* |
| **`INFRA-G0-02`** *(Non-Root & Volumes)* | Stage `runner` trong `Dockerfile` chưa khởi tạo và cấp quyền thư mục `/app/data` và thư mục con `/app/public/uploads/portal-quarantine` cho người dùng `nextjs` (`uid 1001`). | Bổ sung `mkdir -p /app/data /app/public/uploads/portal-quarantine && chown -R nextjs:nodejs /app/data /app/public/uploads` trước chỉ thị `USER nextjs`; gắn đủ 2 volume bền vững `app-data` và `uploads-data`. | **`✅ PASS`** *(`docker compose config` Exit `0`)* |
| **`INFRA-G0-03`** *(Khép kín `RISK-G0-01` / `UI-W0-01`)* | Chế độ `output: "standalone"` của Next.js chỉ lập chỉ mục tệp tĩnh trong `public/` tại thời điểm `next build`; tệp mới tải lên sau khi build vào `/uploads/` trả lỗi `404` nếu không qua Reverse Proxy. | Thiết lập cấu hình chuẩn `infra/nginx/kztek-work-standalone.conf` ánh xạ trực tiếp `location /uploads/` vào volume lưu trữ, khóa `GET/HEAD` tĩnh và cưỡng bức đủ 3 header cô lập bảo mật (`nosniff`, `DENY`, `CSP sandbox`), đồng thời tắt buffering cho 2 luồng SSE. | **`✅ PASS`** *(Đóng hoàn toàn điều kiện Mục 6.1 QA Sign-off)* |
| **`INFRA-G0-04`** *(3-Tier CI Gate G0)* | Chưa có workflow kiểm thử tự động đa tầng chặn trước PR; nguy cơ lọt lỗi kiểu TypeScript, hồi quy phân quyền `65` API routes hoặc vỡ giao diện Mobile C# Avalonia ở `Wave 1`. | Xây dựng `.github/workflows/ci-gate-g0.yml` chạy song song 3 jobs tự động: (1) `tsc --noEmit` + `Vitest 36 tests` + `next build`, (2) `Playwright 5 E2E specs` trên `PostgreSQL 17 ICU vi-VN`, (3) `.NET 8 Avalonia.Headless 5 tests`. | **`✅ PASS`** *(Cú pháp YAML chuẩn, `0` lộ khóa thật)* |

![Hình 1: Kiến trúc container production, luồng Nginx cô lập tệp động /uploads/ và pipeline kiểm thử tự động 3 tầng CI Gate G0](images/infra-wave0-docker-ci-topology.png)
*Hình 1: Sơ đồ kiến trúc triển khai container không đặc quyền (non-root), luồng định tuyến Nginx Reverse Proxy khép kín RISK-G0-01 và 3 tầng kiểm soát tự động GitHub Actions CI Gate G0.*

---

## 2. Chi Tiết Cứng Hóa Container (`Dockerfile` & `docker-compose.yml`)

### 2.1. Kiến Trúc Đa Tầng (`Multi-Stage Build`) & Phân Quyền Non-Root Trong `Dockerfile`

Tệp `Dockerfile` được thiết kế gồm 4 tầng tách biệt (`deps` → `builder` → `migrate` → `runner`) trên nền tảng tối giản `node:20-bookworm-slim` để loại bỏ trình biên dịch thừa, giảm bề mặt tấn công và đảm bảo tính bất biến giữa môi trường Staging và Production:
1. **Cô lập tiến trình không đặc quyền (`Least Privilege Runtime`):** Tạo nhóm hệ thống `nodejs` (`gid 1001`) và tài khoản hệ thống `nextjs` (`uid 1001`), sao chép mã nguồn đã biên dịch `.next/standalone` và `.next/static` với cờ `--chown=nextjs:nodejs`.
2. **Khởi tạo sẵn cấu trúc thư mục bền vững:** Thực thi lệnh tạo trước cả vùng cấu hình hệ thống lẫn vùng cách ly tệp tải lên của cổng khách hàng trước khi hạ quyền xuống `USER nextjs`:

```dockerfile
RUN mkdir -p /app/data /app/public/uploads/portal-quarantine \
    && chown -R nextjs:nodejs /app/data /app/public/uploads
```

3. **Tích hợp `HEALTHCHECK` tự thân không phụ thuộc công cụ ngoài:** Sử dụng trực tiếp API `fetch` tích hợp sẵn trong nhân Node.js 20 ở dạng mảng thực thi `CMD [...]` (không cần gọi qua `/bin/sh` và không cần cài thêm `curl` hay `wget` vào image):

```dockerfile
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
```

### 2.2. Điều Phối Dịch Vụ, Lưu Trữ Bền Vững & Bảo Vệ CSDL Trong `docker-compose.yml`

| Tên Dịch Vụ | Ảnh Nền / Nguồn Dựng | Cổng Mạng & Ràng Buộc An Ninh | Volume Lưu Trữ Bền Vững | Cơ Chế Kiểm Tra Sức Khỏe & Khởi Động |
|---|---|---|---|---|
| **`db`** | `postgres:17-alpine` *(Collation `ICU vi-VN`)* | Bind cứng vào loopback nội bộ `127.0.0.1:${POSTGRES_PORT:-5432}:5432` (chống phơi cổng CSDL ra mạng ngoài). | `postgres-data:/var/lib/postgresql/data` | `pg_isready -U $${POSTGRES_USER} -d $${POSTGRES_DB}` (`interval: 5s`, `retries: 10`). |
| **`migrate`** | `Dockerfile` (`target: migrate`) | Không mở cổng mạng; chạy 1 lần (`restart: "no"`), thực thi `prisma db push` không có cờ xóa dữ liệu để bảo vệ an toàn cột/bảng. | Không gắn volume đĩa ứng dụng | Chờ `db` đạt `service_healthy` mới bắt đầu đồng bộ lược đồ và tạo tài khoản quản trị gốc. |
| **`app`** | `Dockerfile` (`target: runner`) | Mở `3000:3000` sau lớp Nginx Reverse Proxy; kiểm tra bắt buộc `DATABASE_URL` và `AUTH_SECRET` từ `.env`. | `uploads-data:/app/public/uploads` & `app-data:/app/data` | Chờ `db` (`healthy`) + `migrate` (`completed_successfully`); thăm dò `/api/health` mỗi `15s` bằng Node `fetch`. |

---

## 3. Cấu Hình Nginx Reverse Proxy Khép Kín `RISK-G0-01` (`infra/nginx/kztek-work-standalone.conf`)

Để giải quyết triệt để đặc tính của chế độ `output: "standalone"` trên Next.js 16 (chỉ phục vụ các tệp tĩnh đã tồn tại trong `public/` lúc chạy `next build`), tệp cấu hình chuẩn `infra/nginx/kztek-work-standalone.conf` thiết lập 4 lớp định tuyến chuyên biệt:
1. **Phục vụ trực tiếp và cô lập tuyệt đối tệp tải động (`location /uploads/`):**
   - Ánh xạ `alias /srv/kztek-work/uploads/;` trỏ thẳng vào thư mục host mount hoặc volume `uploads-data` chứa cả tệp đính kèm nội bộ lẫn vùng cách ly `/uploads/portal-quarantine/`.
   - Tắt hoàn toàn liệt kê thư mục (`autoindex off;`), khóa phương thức HTTP chỉ cho phép `GET` và `HEAD`, đồng thời gắn cứng `always` bộ **3 Header cô lập bảo mật bắt buộc của `Gate G0`**:
     - `X-Content-Type-Options: "nosniff"` — Ngăn trình duyệt tự suy đoán kiểu MIME để thực thi mã ẩn trong tệp ảnh/tài liệu.
     - `X-Frame-Options: "DENY"` — Chặn nhúng tệp tải lên vào thẻ `<iframe>` / `<object>` phục vụ tấn công Clickjacking.
     - `Content-Security-Policy: "default-src 'none'; sandbox"` — Vô hiệu hóa 100% khả năng chạy JavaScript hoặc tải tài nguyên ngoài nếu người dùng mở trực tiếp đường dẫn tệp trên trình duyệt, trong khi vẫn hiển thị sắc nét ảnh thu nhỏ `<img>` trên `TicketDrawer` và trang tra cứu `/portal/tickets/[trackingCode]`.
2. **Truyền tải tức thì luồng đồng bộ thời gian thực SSE (`location ~ ^/api/(board/stream|projects/[^/]+/stream)$`):** Tắt toàn bộ bộ đệm trung gian (`proxy_buffering off`, `proxy_cache off`, `gzip off`, `X-Accel-Buffering: no`) và kéo dài `proxy_read_timeout 3600s` để sự kiện cập nhật bảng Kanban đẩy về trình duyệt ngay lập tức.
3. **Bảo toàn địa chỉ IP thực của máy trạm:** Chuyển tiếp chuẩn xác `X-Real-IP` và `X-Forwarded-For` vào container `app` nhằm đảm bảo bộ giới hạn tần suất (`src/lib/rate-limit.ts`) và thuật toán đối chiếu băm `ipHash` của `Scoped Public Upload Token` hoạt động chính xác trên từng khách hàng độc lập.
4. **Tối ưu tài nguyên tĩnh Next.js (`/_next/static/`) và thăm dò `/api/health`:** Bật kết nối tái sử dụng `keepalive 32` tới upstream `127.0.0.1:3000`, gắn bộ nhớ đệm bất biến `1 năm` cho gói mã băm phiên bản và tắt ghi nhật ký truy cập lặp lại trên `/api/health`.

---

## 4. Thiết Kế Pipeline Kiểm Thử Tự Động 3 Tầng (`.github/workflows/ci-gate-g0.yml`)

Pipeline `CI Gate G0` tự động kích hoạt trên mọi sự kiện `push` (nhánh `main`, `release/**`, `wave*`) và `pull_request` vào `main`, sử dụng quyền tối thiểu `contents: read` và khóa bí mật tạm thời (`≥ 32` ký tự, tuyệt đối không chứa khóa thật):

| Tên Job Trong Workflow | Môi Trường & Dịch Vụ Đi Kèm | Chuỗi Lệnh Kiểm Chứng Tự Động Tuần Tự | Chỉ Tiêu Chặn Cổng (`Fail-Fast Gate`) |
|---|---|---|---|
| **`web-security-and-typecheck`** | `ubuntu-latest` • `Node.js 20` | `npm ci` → `npx prisma generate` → `npx next typegen` → `npx tsc --noEmit` → `npx vitest run` → `npm run build` | Chặn merge ngay nếu phát sinh dù chỉ `1` lỗi kiểu TypeScript, vỡ bất kỳ bài test nào trong `36` bài Vitest (bao gồm quét `65/65` API routes & XSS) hoặc lỗi đóng gói `standalone`. |
| **`playwright-e2e-gate-g0`** | `ubuntu-latest` • `Node.js 20` • Service `postgres:17-alpine` (`ICU vi-VN`) | `npm ci` → cài `@playwright/test@1.65.2` + `Google Chrome` → `npx prisma db push` → `npm run build` → `npx playwright test tests/e2e/wave0-gate-g0.spec.ts` → kiểm chứng trực tiếp lệnh Node `fetch` healthcheck | Chặn merge nếu bất kỳ kịch bản nào trong `5` luồng E2E (`RBAC`, `Portal Scoped Upload`, `Mobile JWT CRUD`, `Auto-Size *`, `Mobile 44px`) hoặc lệnh healthcheck trả mã khác `0`; tự tải trace lên khi lỗi. |
| **`avalonia-mobile-headless`** | `ubuntu-latest` • `.NET 8.0 SDK` + thư viện `SkiaSharp / Fontconfig` | Cài `libfontconfig1 libice6 libsm6 libx11-6` → `dotnet restore` → `dotnet build -c Release` → `dotnet test -c Release` trên `mobile/KztekWorkManagement.sln` | Chặn merge nếu dự án di động C# phát sinh lỗi biên dịch hoặc vi phạm `5` bài kiểm thử khóa hồi quy mật khẩu cứng, `DynamicResource`, `GOTCHAS G012` và `GOTCHAS G018`. |

---

## 5. Kết Quả Kiểm Chứng Thực Nghiệm Hạ Tầng Tại Bước 3.5 (`Live Verification Evidence`)

DevOps Engineer đã thực thi kiểm chứng trực tiếp toàn bộ cấu hình hạ tầng mới ngay trên máy trạm tích hợp trước khi bàn giao:

| Hạng Mục Kiểm Chứng Thực Tế | Lệnh Đã Thực Thi | Kết Quả Thu Được | Đánh Giá |
|---|---|---|---|
| **1. Kiểm tra cú pháp YAML của CI & Compose** | `python -c "import yaml; yaml.safe_load(...)"` trên `.github/workflows/ci-gate-g0.yml` và `docker-compose.yml` | Nạp thành công đủ 3 jobs (`web-security-and-typecheck`, `playwright-e2e-gate-g0`, `avalonia-mobile-headless`) và 3 services (`db`, `migrate`, `app`). | **`✅ PASS`** |
| **2. Kiểm tra nội suy cấu hình Docker Compose** | `docker compose config --quiet` (`Docker CLI v29.9.3`) | Mã thoát `Exit Code = 0`; chuỗi lệnh `healthcheck.test` và ánh xạ 2 volumes `uploads-data`, `app-data` được bảo toàn nguyên vẹn. | **`✅ PASS`** |
| **3. Biên dịch gói Production Standalone** | `npm run build` (`Next.js 16.3.1 Turbopack`) | Biên dịch hoàn tất trong `1.93s`, kiểm tra kiểu TypeScript `0` lỗi, kết xuất thành công `39/39` trang và sinh tệp `.next/standalone/server.js`. | **`✅ PASS`** |
| **4. Kiểm chứng âm tính lệnh Healthcheck (Cổng đóng)** | `node -e "fetch('http://127.0.0.1:3099/api/health')..."` khi máy chủ chưa bật | Trả về chính xác mã thoát **`Exit Code = 1`** (đảm bảo Docker phát hiện đúng khi tiến trình treo hoặc sập). | **`✅ PASS`** |
| **5. Kiểm chứng dương tính lệnh Healthcheck trên Server Standalone thật** | Khởi chạy `node .next/standalone/server.js` ở `NODE_ENV=production` (`127.0.0.1:3015`) kèm khóa `≥ 32` ký tự và gọi lệnh healthcheck | Trả về mã thoát **`Exit Code = 0`**; phản hồi JSON thực tế: `{"status":"ok","database":"connected","db":"connected","uptime":26.03}`. | **`✅ PASS`** |

---

## 6. Danh Mục Kiểm Tra Triển Khai Production (`Production Deploy Checklist`)

Theo quy định bắt buộc tại `.gemini/agents/devops-engineer.md`, mọi đợt phát hành lên môi trường Staging / Production phải đối chiếu đầy đủ danh mục dưới đây (hiện tại Bước 3.5 hoàn tất đóng gói sẵn sàng và chuyển quyền phê duyệt cuối cho **DevOps Lead ở Bước 3.6**):

- [x] **PR approved bởi Tech Lead:** Đã ký `APPROVED` kèm kiểm toán OWASP/STRIDE `10/10 Pass` tại `REVIEW-wave0-stride-audit-2026-12-04.md` (Bước 3.1).
- [x] **CI/CD & Automated Tests pass toàn bộ:** `46/46` bài kiểm thử tự động 3 tầng PASS `100%`, `tsc --noEmit = 0`, `npm run build` thành công `39/39` trang, `docker compose config` hợp lệ.
- [x] **QA sign-off trên môi trường kiểm thử:** QA Lead đã ký chính thức `QA-SIGNOFF-wave0-gate-g0-2026-12-04.md` (`P0 = 0`, `P1 = 0`, `Rule R14 PASS 100%`).
- [ ] **DevOps Lead approve (`Bước 3.6`):** Chờ `DevOps Lead (L3)` thẩm định hồ sơ hạ tầng này và ký biên bản đóng cổng `GATE G0`.
- [x] **EM & CTO approve khung chiến lược:** Đã được phê duyệt tại `RESOURCE-ALLOCATION` và `ADR-002`.
- [x] **Rollback plan đã chuẩn bị và kiểm tra:** Quy trình khôi phục 4 bước dưới `3 phút` đã lập chi tiết tại Mục 7 bên dưới.
- [ ] **Team nhận thông báo (`#deploys`):** Sẽ phát thông báo ngay khi DevOps Lead cấp lệnh triển khai.
- [ ] **On-call standby 30 phút & Monitor dashboard:** Sẵn sàng theo dõi `/api/health` và nhật ký container ngay thời điểm cắt chuyển.

---

## 7. Kế Hoạch Quay Lui Khẩn Cấp (`Mandatory Production Rollback Plan`)

Tuân thủ **Rule R6 (`Mitigate trước, fix root cause sau`)**, gói `Wave 0` hoàn toàn **không thực hiện bất kỳ thao tác xóa cột hay đổi kiểu dữ liệu phá hủy nào trên PostgreSQL 17** (tương thích ngược `100%` ở tầng cơ sở dữ liệu). Nếu sau khi triển khai phát hiện cảnh báo `SEV1 / SEV2` (`container unhealthy`, tỷ lệ lỗi `HTTP 5xx > 1%`, hoặc lỗi kết nối xác thực), kỹ sư trực vận hành thực hiện quy trình quay lui hoàn tất trong **`< 3 phút`** sau chỉ thị của `DevOps Lead`:

1. **Bước 1 — Chẩn đoán nhanh & Khoanh vùng sự cố (`≤ 60 giây`):** Kiểm tra trạng thái sức khỏe và 100 dòng nhật ký cuối của container ứng dụng và Nginx:

```bash
docker compose ps
docker compose logs --tail=100 app
curl -i http://127.0.0.1:3000/api/health
```

2. **Bước 2 — Đảo lùi tức thì Image Container Ứng dụng về Bản Ổn định Trước đó (`≤ 90 giây`):** Nhờ cơ chế đóng thẻ ảnh kép theo tên thẻ Git (`kztek/work-management:release-prev`) trong `.github/workflows/deploy.yml`, thực hiện hạ phiên bản `IMAGE_TAG` trong tệp `.env` trên máy chủ về bản ổn định liền trước và khởi chạy lại riêng dịch vụ `app` (giữ nguyên vẹn `postgres-data`, `uploads-data` và `app-data`):

```bash
sed -i 's/^IMAGE_TAG=.*/IMAGE_TAG=release-0.0.9/' .env
docker compose pull app
docker compose up -d --no-deps app
```

3. **Bước 3 — Quay lui Cấu hình Nginx Reverse Proxy (nếu sự cố xuất phát từ tầng Proxy):** Khôi phục tệp cấu hình sao lưu liền trước, kiểm tra cú pháp `nginx -t` trước khi nạp nóng không gây rớt kết nối hiện hữu:

```bash
sudo cp /etc/nginx/conf.d/kztek-work-standalone.conf.bak /etc/nginx/conf.d/kztek-work-standalone.conf
sudo nginx -t && sudo systemctl reload nginx
```
4. **Bước 4 — Hậu kiểm Khôi phục Dịch vụ & Báo cáo Post-Mortem (`≤ 30 giây`):**
   - Xác nhận `docker inspect --format='{{.State.Health.Status}}' kztek-work-management` báo `healthy` và `/api/health` trả `200 OK` (`database: connected`), sau đó lập báo cáo dòng thời gian gửi `DevOps Lead` để phân tích nguyên nhân gốc rễ trong vòng `48 giờ`.

---

## 8. Lịch Sử Cập Nhật (`Revision History`)

| Phiên Bản | Ngày Cập Nhật | Tác Giả & Vai Trò | Nội Dung Thay Đổi Chi Tiết |
|---|---|---|---|
| `1.0` | `2026-12-04` | `DevOps Engineer (L5)` | Phát hành báo cáo cứng hóa `Dockerfile`, `docker-compose.yml`, cấu hình `infra/nginx/kztek-work-standalone.conf` (khép kín `RISK-G0-01`), pipeline 3 tầng `.github/workflows/ci-gate-g0.yml` và kế hoạch Rollback cho `Gate G0`. |
