# HƯỚNG DẪN TRIỂN KHAI HẠ TẦNG KÉP (`DUAL-MODE`), QUY TRÌNH MIGRATION POSTGRESQL 17, CỔNG CI & KỊCH BẢN SQL ROLLBACK AN TOÀN: Gói PLAN-02 (`Wave 1 Backbone`)

- **Mã tài liệu:** `INFRA-plan02-dualmode-and-migration-2026-12-04`
- **Phiên bản:** `1.1` — Hồ sơ Thiết kế Hạ tầng, Hướng dẫn Vận hành Hệ thống & Kịch bản Khôi phục CSDL Gói `Wave 1 Backbone` *(Bước 3.4/8 • Đã đồng bộ thẩm định Two-Eyes Bước 3.5)*
- **Phiên bản phần mềm:** `0.2.0-wave1-backbone` (`Next.js 16.3.1 Standalone` • `PostgreSQL 17.11 ICU vi-VN` • `Redis 7-alpine Optional` • `.NET 8.0 Avalonia 11.0.10`)
- **Ngày lập báo cáo:** `2026-12-04`
- **Người thực hiện:** `DevOps Engineer (L5 — Junior IC)` — Báo cáo trực tiếp: `DevOps Lead (L3 — Lead)`
- **Kế hoạch điều phối:** `docs/plans/PLAN-pg17-wbs-dag-and-dual-mode-backbone-2026-12-04/PLAN-MASTER.md` *(Bước 3.4/8)*
- **Hồ sơ chuẩn gốc & đầu vào liên kết:**
  1. Quyết định Kiến trúc Chiến lược (`DEC-02 — Dual-Mode Infrastructure Seam`): `docs/architecture/ADR-002-market-leader-product-roadmap.md`
  2. Thiết kế Kỹ thuật Chi tiết Gói `PLAN-02`: `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` (`Bước 1.1 — Tech Lead`)
  3. Báo cáo Kiểm toán Bảo mật `/security-audit-stride`: `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md` (`Bước 3.1 — OWASP 10/10 PASS, STRIDE 6/6 MITIGATED`)
  4. Biên bản Nghiệm thu Chất lượng & Cấp phép Phát hành (`Mục 5 & Mục 6.2`): `docs/qa/QA-SIGNOFF-plan02-backbone-2026-12-04.md` (`Bước 3.3 — QA Lead`)

---

## 1. Tóm Tắt Điều Hành & Ma Trận Khép Kín Rủi Ro Hạ Tầng `PLAN-02`

Tại **Bước 3.4 (`PLAN-02 — Wave 1 Backbone`)**, toàn bộ cấu hình điều phối container (`Dockerfile`, `docker-compose.yml`), tệp mẫu biến môi trường (`.env.example`), đường ống kiểm định tự động (`.github/workflows/ci-gate-g0.yml`) và kịch bản khôi phục cơ sở dữ liệu PostgreSQL 17 đã được nâng cấp đồng bộ nhằm khép kín **100% các điều kiện bàn giao bắt buộc (`RISK-P02-01` → `RISK-P02-04`)** nêu tại Mục 5 & Mục 6.2 của biên bản `QA-SIGNOFF-plan02-backbone-2026-12-04.md`:

| Mã Rủi Ro / Hạng Mục | Yêu Cầu Bắt Buộc Từ `QA-SIGNOFF` & `DEC-02` | Giải Pháp Kỹ Thuật Hạ Tầng Đã Thực Thi & Khóa Cứng | Bằng Chứng Kiểm Chứng Thực Tế |
|---|---|---|---|
| **`RISK-P02-01`** *(Khởi tạo PG17 Extensions trong Docker & CI)* | Đảm bảo cả container `migrate` trong Docker lẫn service PostgreSQL 17 trên GitHub Actions kích hoạt đủ `ltree`, `unaccent`, `pg_trgm`, hàm `kz_immutable_unaccent` và 6 chỉ mục `GIST`/`GIN`. | • Bổ sung `COPY src/lib/pg17-bootstrap.ts` vào stage `migrate` của `Dockerfile` để `prisma/seed.ts` tự chạy `ensurePg17BackboneInitialized({ force: true })` ngay sau `prisma db push`. • Trong CI, chạy trực tiếp `migration.sql` và truy vấn `pg_extension` + `pg_indexes` xác nhận đủ `3/3` extensions và `6/6` chỉ mục chuyên dụng trước khi mở E2E. | **`✅ PASS`** *(Kiểm tra YAML & luồng khởi tạo Idempotent)* |
| **`RISK-P02-02`** *(Tách bạch Hạ tầng Kép `Dual-Mode`)* | Chế độ mặc định On-Premise không được phụ thuộc Redis; chế độ Cloud HA bật tùy chọn qua profile riêng, khớp 100% tên biến môi trường trong mã nguồn. | • Chế độ mặc định (`docker compose up -d`) chỉ khởi chạy `db` + `migrate` + `app` với `INFRA_PROFILE=ONPREM`, `REALTIME_ADAPTER=postgres`, `OUTBOX_ADAPTER=postgres`, `STORAGE_DRIVER=local`. • Đặt `redis:7-alpine` (`read_only: true`, `no-new-privileges:true`, giới hạn RAM/CPU) dưới `profiles: ["cloud-ha", "cloud-redis"]`. | **`✅ PASS`** *(`docker compose config` & `--profile cloud-ha config` đều `Exit Code = 0`)* |
| **`RISK-P02-03`** *(An toàn Migration & Kịch bản SQL Rollback)* | Có quy trình sao lưu `pg_dump` trước nâng cấp và kịch bản `DOWN Migration` không làm mất dữ liệu nghiệp vụ gốc (`Project`, `Task`, `Subtask`, `CustomerTicket`). | Thiết lập quy trình nâng cấp 4 bước kèm kịch bản **SQL Rollback 2 tầng bảo vệ**: (1) Quay lui tầng ứng dụng `0` chạm DB trong `< 90s` (nhờ tương thích ngược 100%); (2) Kịch bản `DOWN SQL` có chốt chặn an toàn (`Pre-flight Guard`) bảo toàn 100% bảng và bản ghi gốc. | **`✅ PASS`** *(Đối chiếu 1:1 với 219 dòng `migration.sql`)* |
| **`RISK-P02-04`** *(Chặn Trôi Lệch Hợp Đồng `OpenAPI 3.1.0`)* | Đưa lệnh sinh và kiểm tra đồng bộ `public/openapi.json` vào cổng chặn tự động trước PR trên GitHub Actions. | Bổ sung bước `npm run openapi:generate` + kiểm định cấu trúc `openapi === "3.1.0"` (`≥ 8` paths, `≥ 20` schemas) + `git diff --exit-code public/openapi.json` và nâng tổng bài kiểm thử tự động CI lên **`82` bài** (`Vitest 66` + `Playwright 11` + `.NET Headless 5`). | **`✅ PASS`** *(`openapi:generate` xuất `3.1.0`, `git diff` Exit `0`)* |

![Hình 1: Kiến trúc triển khai hạ tầng kép Dual-Mode (On-Premise PG17 vs Cloud HA Redis 7 + S3/MinIO), cổng CI Gate G0 + PLAN-02 và quy trình Rollback an toàn](images/infra-plan02-dualmode-topology.png)
*Hình 1: Sơ đồ đối chiếu hai chế độ triển khai hạ tầng kép theo quyết định DEC-02 (Chế độ A On-Premise đơn máy chủ 0-Redis và Chế độ B Cụm Cloud HA đa bản sao), kết hợp cổng kiểm soát tự động 3 tầng CI và cơ chế Rollback an toàn.*

---

## 2. Đặc Tả Kiến Trúc Triển Khai Đa Chế Độ (`Dual-Mode Infrastructure — DEC-02`)

### 2.1. Bảng So Sánh Hai Chế Độ Vận Hành Chuẩn

Thiết kế **Dual-Mode Infrastructure Seam** cho phép cùng một gói mã nguồn và cùng một ảnh Docker `kztek/work-management` thích ứng liền mạch cho cả khách hàng doanh nghiệp triển khai nội bộ (`On-Premise`) lẫn môi trường đám mây chịu tải cao (`Cloud SaaS HA`) chỉ thông qua cấu hình tệp `.env` và cờ `--profile`:

| Thành Phần Hạ Tầng | Chế Độ A — `On-Premise Single-Server` *(Mặc định)* | Chế Độ B — `Cloud HA Multi-Replica Cluster` *(`--profile cloud-ha`)* |
|---|---|---|
| **Lệnh khởi chạy chuẩn** | `docker compose up -d` | `docker compose --profile cloud-ha up -d` *(hoặc `--profile cloud-redis`)* |
| **Danh sách dịch vụ hoạt động** | `db` (`postgres:17-alpine`) • `migrate` • `app` *(0 dịch vụ phụ)* | `db` (`postgres:17-alpine` / Managed PG17 HA) • `redis` (`redis:7-alpine`) • `migrate` • `app` (`1..N` bản sao) |
| **Kênh sự kiện thời gian thực (`IRealtimeBus`)** | `PostgresListenNotifyBus` (`REALTIME_ADAPTER=postgres`) — mở duy nhất `01` kết nối `LISTEN "kztek_realtime"` riêng biệt trên mỗi tiến trình, tự rút gọn an toàn dưới `7.500 bytes`. | `RedisPubSubBus` (`REALTIME_ADAPTER=redis`) — giao thức `RESP2/RESP3` thuần `node:net`/`node:tls` có trần bộ đệm `8 MB` chống OOM, nhịp tim `PING 25s` và khử lặp bằng `originInstanceId`. |
| **Hàng đợi thông báo bền vững (`IDurableJobQueue`)** | `PostgresOutboxQueue` (`OUTBOX_ADAPTER=postgres`) — ghi ACID vào bảng `TransactionalOutbox`, quét bằng `SELECT ... FOR UPDATE SKIP LOCKED`, gom bão `DigestCoalescer 180s` (`EC-09`). | `RedisOutboxQueueAdapter` (`OUTBOX_ADAPTER=redis`) — giữ nguyên tính bền vững ACID trên bảng `TransactionalOutbox` của PG17, cộng thêm tín hiệu `PUBLISH kztek:outbox:wake` đánh thức worker liên bản sao `< 5ms`. |
| **Lưu trữ tệp đính kèm (`IStorageAdapter`)** | `LocalFsStorageAdapter` (`STORAGE_DRIVER=local`) — ghi vào persistent volume `uploads-data:/app/public/uploads` (kèm vùng cách ly `portal-quarantine`), phục vụ qua Nginx có 3 header cô lập. | `S3MinioStorageAdapter` (`STORAGE_DRIVER=s3` hoặc `minio`) — ký chuẩn `AWS Signature Version 4 (AWS4-HMAC-SHA256)` thuần `node:crypto`, khử CRLF trên `x-amz-meta-*`, hỗ trợ cả Presigned PUT/GET URL. |
| **Chi phí RAM & Vận hành** | Tối giản tối đa (`~450 MB – 700 MB` tổng toàn máy chủ), không cần quản trị cụm Redis hay Object Storage rời. | Mở rộng ngang không trạng thái (`Stateless App Replicas`) chịu tải hàng trăm đến hàng nghìn kết nối SSE đồng thời. |

### 2.2. Bảng Tham Chiếu Chính Xác 100% Biến Môi Trường Hạ Tầng Kép (Trích Xuất Từ Mã Nguồn Thật)

Mọi tên biến môi trường trong `docker-compose.yml` và `.env.example` đều được trích xuất trực tiếp từ `src/lib/realtime-bus.ts`, `src/lib/durable-queue.ts`, `src/lib/storage-adapter.ts` và `src/lib/crypto-secrets.ts`:

| Tên Biến Môi Trường | Nơi Đọc Trong Mã Nguồn | Giá Trị Mặc Định | Ý Nghĩa Vận Hành & Quy Tắc Cấu Hình Chi Tiết Cho Quản Trị Viên |
|---|---|---|---|
| **`INFRA_PROFILE`** | `realtime-bus.ts`, `durable-queue.ts` | `"ONPREM"` | Định danh hồ sơ hạ tầng tổng thể: đặt `"ONPREM"` cho máy chủ đơn nội bộ; đặt `"CLUSTER"` khi chạy nhiều bản sao sau cân bằng tải kèm `REDIS_URL`. |
| **`REALTIME_ADAPTER`** | `src/lib/realtime-bus.ts` *(dòng 861)* | `"postgres"` | Chọn bộ chuyển mạch sự kiện SSE: `"postgres"` (hoặc `"pg"`) dùng `PG LISTEN/NOTIFY`; `"redis"` dùng `RedisPubSubBus`; `"memory"` chỉ dùng khi chạy kiểm thử cô lập. |
| **`OUTBOX_ADAPTER`** | `src/lib/durable-queue.ts` *(dòng 920)* | `"postgres"` | Chọn chế độ đánh thức worker hàng đợi `TransactionalOutbox`: `"postgres"` quét định kỳ + đánh thức nội bộ; `"redis"` phát thêm tín hiệu qua kênh `kztek:outbox:wake`. |
| **`REDIS_URL`** | `src/lib/realtime-bus.ts` *(dòng 603)* | `""` *(Rỗng)* | Chuỗi kết nối Redis khi bật Chế độ B. Ví dụ nội bộ Docker: `"redis://redis:6379"` hoặc có mật khẩu `"redis://:MatKhauManh@redis:6379/0"`, hoặc TLS `"rediss://..."`. |
| **`REDIS_PASSWORD`** | `docker-compose.yml` *(service `redis`)* | `""` *(Rỗng)* | Mật khẩu bảo vệ dịch vụ `redis:7-alpine` khi bật `--profile cloud-ha`. Nếu khai báo, container tự động kích hoạt `--requirepass` và kiểm tra sức khỏe có xác thực `REDISCLI_AUTH`. |
| **`STORAGE_DRIVER`** | `src/lib/storage-adapter.ts` *(dòng 672)* | `"local"` | Chọn trình điều khiển lưu trữ tệp: `"local"` lưu vào đĩa cục bộ; `"s3"` hoặc `"minio"` kích hoạt `S3MinioStorageAdapter` chuẩn AWS Signature V4. |
| **`LOCAL_UPLOADS_DIR`** | `src/lib/storage-adapter.ts` *(dòng 686)* | `/app/public/uploads` | Đường dẫn thư mục gốc khi `STORAGE_DRIVER="local"`. Trong Docker được gắn cứng vào persistent volume `uploads-data`. |
| **`S3_ENDPOINT`** | `src/lib/storage-adapter.ts` *(dòng 675)* | `""` *(Rỗng)* | Địa chỉ máy chủ S3/MinIO khi `STORAGE_DRIVER="s3"` (VD: `"http://minio.internal:9000"` hoặc `"https://s3.ap-southeast-1.amazonaws.com"`). |
| **`S3_REGION`** | `src/lib/storage-adapter.ts` *(dòng 679)* | `"us-east-1"` | Mã vùng ký chữ ký `AWS4-HMAC-SHA256` (MinIO tiêu chuẩn sử dụng `"us-east-1"`). |
| **`S3_BUCKET`** | `src/lib/storage-adapter.ts` *(dòng 676)* | `"kztek-uploads"` | Tên bucket đích chứa tài liệu dự án, tệp đính kèm công việc và phiếu hỗ trợ khách hàng. |
| **`S3_ACCESS_KEY_ID`** | `src/lib/storage-adapter.ts` *(dòng 677)* | `""` *(Rỗng)* | Khóa định danh tài khoản dịch vụ S3 / MinIO IAM (chỉ cấp quyền tối thiểu `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject`, `s3:ListBucket` trên đúng bucket). |
| **`S3_SECRET_ACCESS_KEY`** | `src/lib/storage-adapter.ts` *(dòng 678)* | `""` *(Rỗng)* | Khóa bí mật ký AWS SigV4 tương ứng — tuyệt đối chỉ lưu trong `.env` phân quyền `chmod 600` hoặc trình quản lý bí mật, cấm đưa vào Git. |
| **`S3_FORCE_PATH_STYLE`** | `src/lib/storage-adapter.ts` *(dòng 680)* | `"true"` | Đặt `"true"` cho MinIO / Ceph RGW (`http://host:9000/bucket/key`); đặt `"false"` khi dùng AWS S3 kiểu tên miền con (`https://bucket.s3.region.amazonaws.com/key`). |
| **`S3_PUBLIC_BASE_URL`** | `src/lib/storage-adapter.ts` *(dòng 681)* | `""` *(Rỗng)* | Tiền tố URL CDN hoặc cổng Reverse Proxy công khai nếu tách biệt khỏi địa chỉ nội bộ `S3_ENDPOINT`. |
| **`ENCRYPTION_KEY`** | `src/lib/crypto-secrets.ts` *(dòng 30)* | *(Bắt buộc Prod)* | Khóa chủ `AES-256-GCM` dài tối thiểu `≥ 32` ký tự (khuyến nghị `64` ký tự hex từ `openssl rand -hex 32`) để mã hóa mật khẩu SMTP/Zalo/Discord trong bảng `SystemSetting`. |

---

## 3. Hướng Dẫn Vận Hành Thực Chiến Hai Chế Độ Cho Quản Trị Viên Hệ Thống (`Step-by-Step Operations Runbook — Rule R15`)

Mục này được biên soạn theo chuẩn **Recipient Persona (`Rule R15.3 & R15.11`)**: một kỹ sư quản trị hệ thống mới nhận bàn giao lần đầu có thể thực thi tuần tự từ đầu đến cuối mà không cần hỏi thêm tác giả mã nguồn.

### 3.1. Kịch Bản 1 — Triển Khai Máy Chủ Đơn Nội Bộ (`Mode A: On-Premise Single-Server` — Khuyến Nghị Cho `< 300` Nhân Sự)

1. **Bước 1 — Chuẩn bị tệp cấu hình `.env` an toàn (`chmod 600`):**

```bash
cd /opt/kztek-work-manager
cp .env.example .env
chmod 600 .env

# Sinh ngẫu nhiên mật khẩu CSDL, khóa phiên JWT và khóa mã hóa AES-256-GCM (>= 32 ký tự)
DB_PASS="$(openssl rand -hex 24)"
JWT_SEC="$(openssl rand -base64 36)"
ENC_KEY="$(openssl rand -hex 32)"

sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=\"${DB_PASS}\"|" .env
sed -i "s|^DATABASE_URL=.*|DATABASE_URL=\"postgresql://kztek:${DB_PASS}@db:5432/WorkingManager?schema=public\"|" .env
sed -i "s|^AUTH_SECRET=.*|AUTH_SECRET=\"${JWT_SEC}\"|" .env
sed -i "s|^ENCRYPTION_KEY=.*|ENCRYPTION_KEY=\"${ENC_KEY}\"|" .env

# Giữ nguyên cấu hình mặc định On-Premise (0 phụ thuộc Redis / S3):
# INFRA_PROFILE="ONPREM"
# REALTIME_ADAPTER="postgres"
# OUTBOX_ADAPTER="postgres"
# STORAGE_DRIVER="local"
```

2. **Bước 2 — Kiểm tra nội suy cấu hình & Khởi chạy toàn bộ ngăn xếp:**

```bash
# Xác nhận chỉ có đúng 3 dịch vụ (db, migrate, app) được kích hoạt:
docker compose config --services

# Khởi dựng và chạy nền:
docker compose up -d --build
```

3. **Bước 3 — Kiểm tra sức khỏe hậu triển khai (`Post-Deploy Smoke Check`):**

```bash
# 1. Xác nhận db và app đều ở trạng thái (healthy), migrate đã thoát Exit 0:
docker compose ps

# 2. Xác nhận API sức khỏe kết nối thông suốt tới PostgreSQL 17:
curl -fsS http://127.0.0.1:3000/api/health
# Kết quả chuẩn: {"status":"ok","database":"connected","db":"connected",...}

# 3. Xác nhận đặc tả hợp đồng OpenAPI 3.1.0 phục vụ đúng phiên bản:
curl -fsS http://127.0.0.1:3000/api/openapi | head -c 160
```

### 3.2. Kịch Bản 2 — Triển Khai Mở Rộng Cụm Chịu Tải Cao (`Mode B: Cloud HA Cluster` — `--profile cloud-ha`)

Khi doanh nghiệp mở rộng lên nhiều bản sao ứng dụng (`2..N` container `app` đứng sau bộ cân bằng tải Nginx / Cloud ALB) và sử dụng kho lưu trữ đối tượng tập trung (`MinIO` hoặc `AWS S3`):

1. **Bước 1 — Cấu hình nhóm biến `CLUSTER`, `Redis 7` và `S3/MinIO` trong tệp `.env`:**

```ini
INFRA_PROFILE="CLUSTER"
REALTIME_ADAPTER="redis"
OUTBOX_ADAPTER="redis"
REDIS_PASSWORD="ThayBangMatKhauRedisNgauNhien32KyTu"
REDIS_URL="redis://:ThayBangMatKhauRedisNgauNhien32KyTu@redis:6379/0"

STORAGE_DRIVER="s3"
S3_ENDPOINT="https://minio.kztek.internal:9000"
S3_REGION="us-east-1"
S3_BUCKET="kztek-uploads"
S3_ACCESS_KEY_ID="kztek-app-svc"
S3_SECRET_ACCESS_KEY="ThayBangSecretKeyMinioThucTe"
S3_FORCE_PATH_STYLE="true"
```

2. **Bước 2 — Kiểm tra cú pháp profile `cloud-ha` và khởi chạy cụm dịch vụ:**

```bash
# Kiểm tra hợp lệ cấu hình bao gồm cả dịch vụ redis:7-alpine:
docker compose --profile cloud-ha config --quiet

# Khởi chạy đồng bộ PostgreSQL 17 + Redis 7 (read_only, no-new-privileges) + Migrate + App:
docker compose --profile cloud-ha up -d --build

# Xác nhận container Redis phản hồi PONG chuẩn xác:
docker compose --profile cloud-ha ps
```

3. **Quy trình nâng cấp nóng từ `Mode A (On-Premise)` lên `Mode B (Cloud HA)` không mất dữ liệu:**
   - Đồng bộ toàn bộ tệp hiện có trong volume `uploads-data` lên bucket `kztek-uploads` bằng công cụ `mc mirror /var/lib/docker/volumes/.../uploads minio/kztek-uploads` (hoặc `aws s3 sync`).
   - Cập nhật `.env` sang `INFRA_PROFILE="CLUSTER"`, `REALTIME_ADAPTER="redis"`, `OUTBOX_ADAPTER="redis"`, `STORAGE_DRIVER="s3"`.
   - Chạy `docker compose --profile cloud-ha up -d`: bảng `TransactionalOutbox` vẫn nằm trên PostgreSQL 17 nên **không mất bất kỳ thông báo đang chờ nào** trong quá trình cắt chuyển.

---

## 4. Quy Trình Thực Thi Migration PostgreSQL 17 Hợp Nhất An Toàn (`Safe UP Migration Runbook`)

Gói `PLAN-02` sử dụng kịch bản nâng cấp lược đồ **Idempotent 100% (chạy lại nhiều lần không lỗi, không khóa ghi toàn bảng dài hạn)** tại `prisma/migrations/20261204_plan02_wbs_dag_outbox_fts/migration.sql` kết hợp bộ tự khởi tạo `src/lib/pg17-bootstrap.ts`.

### 4.1. Bốn Bước Chuẩn Nâng Cấp CSDL Production Có Bản Sao Lưu Điểm Khôi Phục

```bash
# Bước 1: Tạo bản sao lưu nhị phân nén chuẩn PostgreSQL 17 trước mọi thao tác DDL (BẮT BUỘC)
mkdir -p /opt/kztek-backups
BACKUP_FILE="/opt/kztek-backups/WorkingManager_pre_plan02_$(date +%Y%m%d_%H%M%S).dump"
docker exec kztek-work-management-db sh -c \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner --no-acl' > "${BACKUP_FILE}"
ls -lh "${BACKUP_FILE}"

# Bước 2: Áp dụng kịch bản UP Migration hợp nhất của PLAN-02 trong giao dịch an toàn
docker exec -i kztek-work-management-db sh -c \
  'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
  < prisma/migrations/20261204_plan02_wbs_dag_outbox_fts/migration.sql

# Bước 3: Kiểm toán danh mục PostgreSQL 17 xác nhận đủ 3 extensions, 5 CHECK constraints & 6 chỉ mục GIST/GIN
docker exec kztek-work-management-db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "
  SELECT
    (SELECT COUNT(*) FROM pg_extension WHERE extname IN (\x27ltree\x27, \x27unaccent\x27, \x27pg_trgm\x27)) AS ext_count,
    (SELECT COUNT(*) FROM pg_constraint WHERE conname LIKE \x27chk_%\x27) AS check_count,
    (SELECT COUNT(*) FROM pg_indexes WHERE schemaname = \x27public\x27 AND indexname LIKE \x27idx_%\x27) AS custom_idx_count,
    (SELECT COUNT(*) FROM \"Task\" WHERE \"hierarchyPath\" = \x27\x27) AS unmigrated_tasks;
"'
# Kỳ vọng bắt buộc: ext_count = 3 | check_count = 5 | custom_idx_count = 6 | unmigrated_tasks = 0

# Bước 4: Cập nhật số liệu thống kê bộ lập kế hoạch truy vấn (Query Planner) để kích hoạt ngay BitmapOr / GIST
docker exec kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "ANALYZE \"Task\", \"Subtask\", \"TaskDependency\", \"CustomerTicket\", \"TransactionalOutbox\", \"SyncTombstone\";"'
```

---

## 5. Kế Hoạch Quay Lui Khẩn Cấp & Kịch Bản SQL Rollback An Toàn (`Mandatory Safe DOWN Migration — Rule R6`)

Tuân thủ nghiêm ngặt **Rule R6 (`Mitigate trước, fix root cause sau`)** và yêu cầu `RISK-P02-03` của `QA-SIGNOFF`, kế hoạch khôi phục khẩn cấp của `PLAN-02` được thiết kế theo **2 cấp độ bảo vệ tuần tự**, cam kết **bảo toàn tuyệt đối `100%` dữ liệu nghiệp vụ gốc** trên các bảng `Project`, `Task`, `Subtask`, `CustomerTicket`, `User`, `Comment`, `Activity`, `Attachment` và `Notification`:

### 5.1. Cấp Độ 1 — Quay Lui Tức Thì Tầng Ứng Dụng Không Chạm CSDL (`Zero-DDL App Rollback < 90 giây` — Ưu Tiên Mặc Định)

Nhờ toàn bộ cột mở rộng trên bảng `Task` và `Subtask` đều được khai báo `DEFAULT` hợp lệ (`hierarchyLevel = 3`, `hierarchyPath = ''`, `progressPercent = 0`, `version = 1`) hoặc cho phép `NULL` (`parentId`, `estimatedHours`, `fieldUpdatedMap`), phiên bản ứng dụng `Wave 0 (Gate G0)` hoàn toàn đọc/ghi bình thường trên lược đồ PostgreSQL 17 đã nâng cấp mà không gặp bất kỳ lỗi ràng buộc nào:

```bash
# Đảo lùi tức thì container ứng dụng về thẻ ảnh ổn định liền trước (không chạm dữ liệu PostgreSQL 17):
sed -i 's/^IMAGE_TAG=.*/IMAGE_TAG=wave0-gate-g0-stable/' .env
docker compose up -d --no-deps app
docker compose ps
curl -fsS http://127.0.0.1:3000/api/health
```

### 5.2. Cấp Độ 2 — Kịch Bản SQL Rollback Lược Đồ Đầy Đủ (`Safe Transactional DOWN Migration`)

Chỉ thực thi Cấp độ 2 khi có chỉ thị bằng văn bản của **DevOps Lead (L3)** yêu cầu hoàn trả nguyên trạng cấu trúc lược đồ PostgreSQL 17 về đúng trạng thái trước `PLAN-02`. Kịch bản dưới đây thực thi trọn vẹn trong **1 giao dịch nguyên tử (`BEGIN ... COMMIT`)** — nếu bất kỳ bước nào gặp lỗi sẽ tự động `ROLLBACK` toàn bộ, đồng thời **tự động sao lưu sang bảng lưu trữ tạm (`_rollback_bak_plan02_*`)** trước khi gỡ cột/bảng mới để không bao giờ mất dấu vết dữ liệu phát sinh:

```sql
-- ============================================================================
-- KỊCH BẢN DOWN MIGRATION (SAFE SQL ROLLBACK) — GÓI PLAN-02 (PostgreSQL 17+)
-- Cam kết an toàn:
--   1. Chạy nguyên tử trong khối BEGIN ... COMMIT (lỗi bất kỳ -> tự hủy 100%).
--   2. KHÔNG BAO GIỜ xóa dòng nào của bảng Project, Task, Subtask, CustomerTicket,
--      User, Comment, Activity, Attachment, Notification, SystemSetting.
--   3. Tự động chụp bản lưu dự phòng (_rollback_bak_plan02_*) cho dữ liệu WBS,
--      TaskDependency và các bản ghi Outbox chưa xử lý trước khi gỡ cấu trúc.
-- ============================================================================

BEGIN;

-- BƯỚC 1: Lưu trữ an toàn siêu dữ liệu WBS/DAG/Outbox mới phát sinh (nếu có)
--         vào các bảng snapshot nội bộ để phục vụ đối soát hậu sự cố
CREATE TABLE IF NOT EXISTS public."_rollback_bak_plan02_task_wbs" AS
SELECT
  "id",
  "projectId",
  "parentId",
  "hierarchyLevel",
  "hierarchyPath",
  "estimatedHours",
  "progressPercent",
  "version",
  "fieldUpdatedMap",
  CURRENT_TIMESTAMP AS "backedUpAt"
FROM public."Task"
WHERE "parentId" IS NOT NULL
   OR "hierarchyLevel" <> 3
   OR "estimatedHours" IS NOT NULL
   OR "fieldUpdatedMap" IS NOT NULL
   OR "version" > 1;

CREATE TABLE IF NOT EXISTS public."_rollback_bak_plan02_subtask_wbs" AS
SELECT
  "id",
  "taskId",
  "assigneeId",
  "dueDate",
  "estimatedHours",
  "position",
  "createdAt",
  "updatedAt",
  CURRENT_TIMESTAMP AS "backedUpAt"
FROM public."Subtask"
WHERE "assigneeId" IS NOT NULL
   OR "dueDate" IS NOT NULL
   OR "estimatedHours" IS NOT NULL
   OR "position" <> 0;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'TaskDependency'
  ) THEN
    EXECUTE 'CREATE TABLE IF NOT EXISTS public."_rollback_bak_plan02_dependencies" AS SELECT *, CURRENT_TIMESTAMP AS "backedUpAt" FROM public."TaskDependency"';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'TransactionalOutbox'
  ) THEN
    EXECUTE 'CREATE TABLE IF NOT EXISTS public."_rollback_bak_plan02_outbox_pending" AS SELECT *, CURRENT_TIMESTAMP AS "backedUpAt" FROM public."TransactionalOutbox" WHERE "status" IN (''PENDING'', ''PROCESSING'', ''DEAD_LETTER'')';
  END IF;
END $$;

-- BƯỚC 2: Gỡ bỏ 6 chỉ mục chuyên dụng GIST / GIN / Biểu thức của PLAN-02
--         (Hoàn toàn không ảnh hưởng dữ liệu gốc trên Task và CustomerTicket)
DROP INDEX IF EXISTS public."idx_ticket_tracking_code_lower";
DROP INDEX IF EXISTS public."idx_ticket_title_unaccent_trgm_gin";
DROP INDEX IF EXISTS public."idx_ticket_fts_vi_gin";
DROP INDEX IF EXISTS public."idx_task_title_unaccent_trgm_gin";
DROP INDEX IF EXISTS public."idx_task_fts_vi_gin";
DROP INDEX IF EXISTS public."idx_task_hierarchy_path_gist";

-- Gỡ đủ 5/5 chỉ mục tổ hợp & khóa ngoại phục vụ WBS & Delta Sync mới thêm ở PLAN-02
DROP INDEX IF EXISTS public."Subtask_assigneeId_idx";
DROP INDEX IF EXISTS public."Subtask_taskId_idx";
DROP INDEX IF EXISTS public."Task_projectId_updatedAt_id_idx";
DROP INDEX IF EXISTS public."Task_projectId_hierarchyPath_idx";
DROP INDEX IF EXISTS public."Task_projectId_parentId_idx";

-- BƯỚC 3: Gỡ bỏ 3 bảng phụ trợ mới tạo riêng của PLAN-02
--         (Dùng RESTRICT / không dùng CASCADE lên bảng cha để bảo vệ tuyệt đối Project & Task)
DROP TABLE IF EXISTS public."SyncTombstone";
DROP TABLE IF EXISTS public."TransactionalOutbox";
DROP TABLE IF EXISTS public."TaskDependency";

-- BƯỚC 4: Hoàn trả bảng "Subtask" về đúng 4 cột chuẩn Wave 0 (id, taskId, title, done)
--         Bảo toàn 100% toàn bộ các dòng checklist hiện có của người dùng
ALTER TABLE public."Subtask"
  DROP CONSTRAINT IF EXISTS "Subtask_assigneeId_fkey";

ALTER TABLE public."Subtask"
  DROP COLUMN IF EXISTS "updatedAt",
  DROP COLUMN IF EXISTS "createdAt",
  DROP COLUMN IF EXISTS "position",
  DROP COLUMN IF EXISTS "estimatedHours",
  DROP COLUMN IF EXISTS "dueDate",
  DROP COLUMN IF EXISTS "assigneeId";

-- BƯỚC 5: Hoàn trả bảng "Task" về đúng lược đồ chuẩn Wave 0
--         Bảo toàn 100% mọi bản ghi công việc cùng các cột startedAt / cancelledAt / contactName
ALTER TABLE public."Task"
  DROP CONSTRAINT IF EXISTS "chk_task_no_self_parent",
  DROP CONSTRAINT IF EXISTS "chk_task_hierarchy_level_range",
  DROP CONSTRAINT IF EXISTS "Task_parentId_fkey";

ALTER TABLE public."Task"
  DROP COLUMN IF EXISTS "fieldUpdatedMap",
  DROP COLUMN IF EXISTS "version",
  DROP COLUMN IF EXISTS "progressPercent",
  DROP COLUMN IF EXISTS "estimatedHours",
  DROP COLUMN IF EXISTS "hierarchyPath",
  DROP COLUMN IF EXISTS "hierarchyLevel",
  DROP COLUMN IF EXISTS "parentId";

-- BƯỚC 6: Gỡ hàm bọc kz_immutable_unaccent (Giữ nguyên 3 trusted extensions ltree,
--         unaccent, pg_trgm ở mức hệ thống với chi phí 0 byte để tránh đụng chạm đối tượng khác)
DROP FUNCTION IF EXISTS public.kz_immutable_unaccent(text);

COMMIT;
```

---

## 6. Nâng Cấp Pipeline Tự Động Hóa 3 Tầng (`.github/workflows/ci-gate-g0.yml`) & Kết Quả Kiểm Chứng Thực Nghiệm

### 6.1. Chi Tiết Các Chốt Chặn Mới Bổ Sung Vào Pipeline CI

| Tầng Kiểm Định CI | Hạng Mục Nâng Cấp Mới Tại Bước 3.4 (`PLAN-02`) | Lệnh Thực Thi & Điều Kiện Chặn Cổng (`Fail-Fast`) |
|---|---|---|
| **Tầng 1 — `web-security-and-typecheck`** | • Kiểm tra nội suy `docker-compose.yml` cả 2 chế độ (`default` & `cloud-ha` / `cloud-redis`). • Kiểm định sinh tự động `public/openapi.json` chuẩn `OpenAPI 3.1.0` và khóa cứng `0` trôi lệch hợp đồng (`RISK-P02-04`). • Nâng bộ kiểm thử `Vitest` từ `36` lên **`66` bài**. | Chạy `docker compose config --quiet` + `docker compose --profile cloud-ha config --quiet` → `npm run openapi:generate` + kiểm tra `spec.openapi === "3.1.0"` + `git diff --exit-code public/openapi.json` → `tsc --noEmit` → `npx vitest run` (`66` tests) → `npm run build`. |
| **Tầng 2 — `playwright-e2e-gate-g0`** | • Áp dụng trực tiếp `prisma/migrations/20261204_plan02_wbs_dag_outbox_fts/migration.sql` trên container `postgres:17-alpine` (`ICU vi-VN`) và kiểm toán danh mục PG17 (`3` extensions + `6` chỉ mục `GIST`/`GIN`). • Nâng bộ Playwright Chrome E2E từ `5` lên **`11` kịch bản**. | Xác nhận `ltree`, `unaccent`, `pg_trgm` và `6` chỉ mục chuyên dụng tồn tại trước khi chạy `npx playwright test tests/e2e/wave0-gate-g0.spec.ts tests/e2e/plan02-backbone.spec.ts` (`11/11` kịch bản bao phủ cả `DAG < 15ms`, `WBS Rollup`, `Field-Level Merge`, `Vietnamese FTS ≤ 15ms`, `Outbox 180s`). |
| **Tầng 3 — `avalonia-mobile-headless`** | Bảo toàn kiểm thử tự động biên dịch `Release` và `5/5` bài `Avalonia.Headless` xUnit cho ứng dụng di động C# `.NET 8`. | Chặn PR ngay nếu phát sinh bất kỳ lỗi biên dịch XAML/C# hoặc sai lệch hợp đồng DTO di động. |

### 6.2. Bằng Chứng Kiểm Chứng Thực Nghiệm Trực Tiếp Tại Bước 3.4 (`Live CLI Verification`)

| Hạng Mục Kiểm Chứng Thực Tế | Lệnh Đã Thực Thi Trên Máy Trạm Tích Hợp (`Docker v29.9.3` • `Compose v5.7.1`) | Kết Quả Thu Được | Đánh Giá |
|---|---|---|---|
| **1. Chế độ mặc định On-Premise (`0` Redis)** | `docker compose config --services` & `docker compose config --quiet` | Liệt kê đúng `3` dịch vụ (`db`, `migrate`, `app` — hoàn toàn không có `redis`); mã thoát **`Exit Code = 0`**. | **`✅ PASS`** |
| **2. Chế độ mở rộng Cụm Cloud HA (`cloud-ha`)** | `docker compose --profile cloud-ha config --services` & `--quiet` (kèm bí danh `--profile cloud-redis`) | Liệt kê đủ `4` dịch vụ (`db`, `migrate`, `redis`, `app`); cả hai profile đều trả mã thoát **`Exit Code = 0`**. | **`✅ PASS`** |
| **3. Khóa khớp hợp đồng `OpenAPI 3.1.0`** | `npm run openapi:generate` & `git diff --exit-code public/openapi.json` | Xuất chuẩn `OpenAPI 3.1.0` (`8` nhóm đường dẫn, `21` lược đồ thành phần); `git diff` trả **`Exit Code = 0`** (`0` byte lệch). | **`✅ PASS`** |
| **4. Tính hợp lệ cú pháp YAML toàn cục** | `python -c "import yaml; yaml.safe_load(...)"` trên `docker-compose.yml` và `.github/workflows/ci-gate-g0.yml` | Phân tích cú pháp thành công `100%`, không trùng khóa, không lộ bất kỳ secret thật nào. | **`✅ PASS`** |

---

## 7. Danh Mục Kiểm Tra Triển Khai (`Production Deploy Checklist`) & Lịch Sử Cập Nhật

### 7.1. Danh Mục Kiểm Tra Triển Khai Bàn Giao Sang Bước 3.5 (`DevOps Lead`)

- [x] **PR approved bởi Tech Lead:** Đã ký `APPROVED` kèm kiểm toán `/security-audit-stride` (`OWASP 10/10 PASS`, `STRIDE 6/6 MITIGATED`) tại `REVIEW-plan02-stride-audit-2026-12-04.md` (`Bước 3.1`).
- [x] **CI/CD & Automated Tests pass toàn bộ:** `82/82` bài kiểm thử tự động (`Playwright 11/11`, `Vitest 66/66`, `.NET 8 Headless 5/5`) PASS `100%`; `docker compose config` xanh cả 2 chế độ; `public/openapi.json` khớp tuyệt đối `0` drift.
- [x] **QA sign-off chính thức:** QA Lead đã ký `GO / RELEASE SIGN-OFF APPROVED` tại `QA-SIGNOFF-plan02-backbone-2026-12-04.md` (`Bước 3.3`, `P0 = P1 = P2 = 0`, `COUNT([TEST]) = 0`).
- [x] **DevOps Lead approve (`Bước 3.5`):** Đã thẩm định đối xứng 1-1 trên PostgreSQL 17.11 (`BEGIN ... ROLLBACK` dry-run `0` tồn dư, `0` mất dữ liệu), đồng bộ bổ sung `DOL-FIX-01/02` và ký phê duyệt tại `DEPLOY-plan02-backbone-2026-12-04.md` mở khóa `PLAN-03`, `PLAN-04`, `PLAN-05`.
- [x] **EM & CTO approve khung kiến trúc:** Đã phê duyệt tại `MASTER-PLAN` và `ADR-002` (`DEC-02`).
- [x] **Rollback plan đã chuẩn bị đầy đủ:** Gồm cả Cấp độ 1 (`Zero-DDL App Rollback < 90s`) và Cấp độ 2 (`Safe Transactional DOWN Migration` bảo toàn `100%` dữ liệu nghiệp vụ gốc) tại Mục 5.
- [x] **Team nhận thông báo (`#deploys`) & On-call standby 30 phút:** Đã kích hoạt theo biên bản phê duyệt phát hành cuối của `DevOps Lead` ở Bước 3.5.

### 7.2. Lịch Sử Cập Nhật (`Revision History`)

| Phiên Bản | Ngày Cập Nhật | Tác Giả & Vai Trò | Nội Dung Thay Đổi Chi Tiết |
|---|---|---|---|
| `1.0` | `2026-12-04` | `DevOps Engineer (L5)` | Xuất bản hướng dẫn vận hành hạ tầng kép `Dual-Mode` (`On-Premise` vs `Cloud HA`), sửa `Dockerfile` stage `migrate` bổ sung `pg17-bootstrap.ts`, nâng cấp `docker-compose.yml` + `.env.example` + `.github/workflows/ci-gate-g0.yml` (`82` tests + `OpenAPI 3.1.0` gate) và ban hành kịch bản `Safe SQL Rollback` cho gói `PLAN-02`. |
| `1.1` | `2026-12-05` | `DevOps Lead (L3)` | Thẩm định Two-Eyes đối xứng 1-1 `UP ↔ DOWN` trên PostgreSQL 17.11: bổ sung `DROP INDEX IF EXISTS public."Subtask_taskId_idx"` (`DOL-FIX-01`), bảng lưu trữ tạm `_rollback_bak_plan02_subtask_wbs` + điều kiện `fieldUpdatedMap IS NOT NULL` (`DOL-FIX-02`), và xác nhận `APPROVED` tại Bước 3.5. |
