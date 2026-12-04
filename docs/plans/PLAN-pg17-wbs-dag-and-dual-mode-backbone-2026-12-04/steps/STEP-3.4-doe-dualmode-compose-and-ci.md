---
step: 3.4
plan: ../PLAN-MASTER.md
agent: devops-engineer
status: done
completed_at: 2026-12-04 23:49
deps: ["3.3"]
---

# STEP 3.4 — Cấu hình `docker-compose.yml` Đa Chế độ (`Dual-Mode Profiles`), Cập nhật CI & `SDLC-INDEX`

## Input nhận
- Biên bản `QA-SIGNOFF-plan02-backbone-2026-12-04.md` (Bước 3.3 — `GO / RELEASE SIGN-OFF APPROVED`, `82/82` tests PASS, `P0 = P1 = P2 = 0`, kèm 4 yêu cầu `RISK-P02-01..04`) và kiến trúc Dual-Mode trong `TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` + `ADR-002` (`DEC-02`).

## Nhiệm vụ
Nâng cấp `docker-compose.yml` và `.env.example` hỗ trợ rõ ràng 2 chế độ vận hành (`REALTIME_ADAPTER=postgres` / `OUTBOX_ADAPTER=postgres` / `STORAGE_DRIVER=local` mặc định không cần Redis cho On-Premise 1 máy chủ, và service `redis:7-alpine` dưới profile tùy chọn `cloud-ha` + biến `S3_*` cho MinIO/S3); cập nhật `.github/workflows/ci-gate-g0.yml` chạy cả bài E2E `plan02-backbone.spec.ts` + kiểm tra `openapi.json`; cập nhật `docs/SDLC-INDEX.md` và `code-graph/CODE-GRAPH.md` (+ `.docx`, `.pdf`) cùng tài liệu hạ tầng `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md` (kèm SQL Rollback script an toàn).

## Definition of Done
- [x] `docker compose config` và `docker compose --profile cloud-ha config` đều hợp lệ `Exit Code = 0`.
- [x] `.github/workflows/ci-gate-g0.yml` bao phủ đầy đủ migration & E2E của cả Wave 0 và `PLAN-02`.
- [x] Xuất bản `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md`, cập nhật `docs/SDLC-INDEX.md` & `CODE-GRAPH.md` (+ `.docx`, `.pdf`), cập nhật `STEP-3.4` + `PLAN-MASTER.md` + `git commit`.

## Đã làm
1. **Nâng cấp Hạ tầng Kép `Dual-Mode` (`Dockerfile`, `docker-compose.yml`, `.env.example` — Khép kín `RISK-P02-01` & `RISK-P02-02`):**
   - Phát hiện và sửa lỗi thiếu module trong stage `migrate` của `Dockerfile`: bổ sung `COPY src/lib/pg17-bootstrap.ts ./src/lib/pg17-bootstrap.ts` để `prisma/seed.ts` thực thi thành công `ensurePg17BackboneInitialized({ force: true })` ngay sau `npx prisma db push`, tự động kích hoạt `ltree`, `unaccent`, `pg_trgm`, `kz_immutable_unaccent`, 5 `CHECK` constraints và 6 chỉ mục `GIST`/`GIN` trong container.
   - Nâng cấp `docker-compose.yml` khớp `100%` tên biến môi trường đọc trong code thật (`INFRA_PROFILE`, `REALTIME_ADAPTER`, `OUTBOX_ADAPTER`, `REDIS_URL`, `STORAGE_DRIVER`, `LOCAL_UPLOADS_DIR`, `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE`, `S3_PUBLIC_BASE_URL`):
     - **Chế độ mặc định (`On-Premise Single-Server`):** Chỉ khởi chạy `db` (`postgres:17-alpine` ICU `vi-VN`) + `migrate` + `app` (`0` dịch vụ Redis).
     - **Chế độ mở rộng (`--profile cloud-ha` / `--profile cloud-redis`):** Khởi chạy thêm `redis` (`redis:7-alpine`, `read_only: true`, `tmpfs /tmp`, `no-new-privileges:true`, giới hạn `mem_limit: 512m` / `cpus: 1.0`, hỗ trợ `REDIS_PASSWORD`, bind loopback `127.0.0.1:6379`, healthcheck `redis-cli ping` → `PONG`).
   - Kiểm chứng trực tiếp bằng `Docker v29.9.3` / `Docker Compose v5.7.1`: `docker compose config --quiet` (`db, migrate, app`), `docker compose --profile cloud-ha config --quiet` (`db, migrate, redis, app`) và `docker compose --profile cloud-redis config --quiet` đều đạt **`Exit Code = 0`**.
   - Viết mới `.env.example` phân tách 8 nhóm biến rõ ràng (bao gồm `ENCRYPTION_KEY`, cấu hình `ONPREM` vs `CLUSTER`, `STORAGE_DRIVER` `local`/`s3`/`minio`, và chú thích hạn ngạch Zalo ZNS `≤ 1 tin / 15 phút`).
2. **Nâng cấp Pipeline `.github/workflows/ci-gate-g0.yml` (`RISK-P02-01` & `RISK-P02-04`):**
   - **Tầng 1 (`web-security-and-typecheck`):** Thêm bước kiểm tra `docker compose config --quiet` (cả `default` & `cloud-ha`), chạy `npm run openapi:generate` xác thực `openapi === "3.1.0"` (`8` paths, `21` schemas) + `git diff --exit-code public/openapi.json` (`0` drift), và chạy `npx vitest run` (`66` tests).
   - **Tầng 2 (`playwright-e2e-gate-g0`):** Sau `npx prisma db push`, thực thi trực tiếp `prisma/migrations/20261204_plan02_wbs_dag_outbox_fts/migration.sql` trên `postgres:17-alpine` (`ICU vi-VN`), kiểm toán danh mục `pg_extension` (`3/3`: `ltree`, `unaccent`, `pg_trgm`) + `pg_indexes` (`6/6` chỉ mục `GIST`/`GIN`/`lower`), và chạy trọn bộ `11` kịch bản Playwright (`tests/e2e/wave0-gate-g0.spec.ts` + `tests/e2e/plan02-backbone.spec.ts`).
   - **Tầng 3 (`avalonia-mobile-headless`):** Giữ vững kiểm thử `.NET 8` `Avalonia.Headless` xUnit (`5/5` tests).
3. **Xuất bản Tài liệu Hạ tầng, SQL Rollback, `SDLC-INDEX` v1.1 & `CODE-GRAPH` v2.7 (Rule R1, R3, R13, R15):**
   - Kết xuất sơ đồ kiến trúc `docs/deploy/images/infra-plan02-dualmode-topology.png` (`1740 × 1230` px @ `300 DPI` = `5.8" × 4.1"`).
   - Biên soạn `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md` (+ `.docx`, `.pdf`) đạt chuẩn `Rule R15`: hướng dẫn từng bước cho quản trị viên mới vận hành cả 2 chế độ, quy trình `pg_dump` + UP Migration PG17 an toàn, và kịch bản **SQL Rollback 2 cấp độ** (`Zero-DDL App Rollback < 90s` + `Safe Transactional DOWN Migration` có chụp bảng lưu dự phòng `_rollback_bak_plan02_*`, bảo toàn tuyệt đối `100%` bảng và dữ liệu nghiệp vụ gốc).
   - Cập nhật `docs/SDLC-INDEX.md` lên `v1.1` (bảo toàn thứ tự `01_VS` → `17_Admin_Guide` theo `Rule R13`, ánh xạ đủ hồ sơ `PLAN-02`) và `code-graph/CODE-GRAPH.md` lên `v2.7` (+ `.docx`, `.pdf`).

## Artifact
- `Dockerfile` (bổ sung `COPY src/lib/pg17-bootstrap.ts` vào stage `migrate`)
- `docker-compose.yml` (cấu hình Dual-Mode: `On-Premise` mặc định `0` Redis & `--profile cloud-ha` / `cloud-redis` `redis:7-alpine`)
- `.env.example` (tài liệu hóa đầy đủ 8 nhóm biến môi trường khớp 100% mã nguồn)
- `.github/workflows/ci-gate-g0.yml` (`OpenAPI 3.1.0` drift gate + `Compose Dual-Mode` check + `PG17` migration audit + `82` tests)
- `docs/deploy/images/infra-plan02-dualmode-topology.png` (`300 DPI`, `5.8" × 4.1"`)
- `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md` (+ `.docx`, `.pdf`)
- `docs/SDLC-INDEX.md` v1.1 (+ `.docx`, `.pdf`)
- `code-graph/CODE-GRAPH.md` v2.7 (+ `.docx`, `.pdf`)

## Quyết định quan trọng
1. **Khớp chính xác 100% tên biến môi trường theo mã nguồn thực tế:** Đối chiếu trực tiếp với `src/lib/realtime-bus.ts`, `src/lib/durable-queue.ts` và `src/lib/storage-adapter.ts` để khai báo đúng `OUTBOX_ADAPTER` (thay vì `QUEUE_ADAPTER`) và `STORAGE_DRIVER` (thay vì `STORAGE_ADAPTER`), loại bỏ hoàn toàn nguy cơ cấu hình lệch tên biến khi triển khai Production.
2. **Thiết kế SQL Rollback 2 cấp độ có chốt chặn bảo tồn dữ liệu (`Safe Transactional DOWN Migration`):** Ưu tiên Cấp độ 1 đảo lùi `IMAGE_TAG` không chạm CSDL (`< 90s`); ở Cấp độ 2 (`DOWN SQL`), bọc toàn bộ trong giao dịch `BEGIN ... COMMIT` và chụp trước siêu dữ liệu WBS/DAG/Outbox vào các bảng `_rollback_bak_plan02_*` trước khi gỡ cột/bảng mới, không bao giờ xóa bất kỳ bản ghi nào của `Project`, `Task`, `Subtask`, `CustomerTicket`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất nâng cấp `Dockerfile`, `docker-compose.yml` (`docker compose config` & `--profile cloud-ha config` đều `Exit Code = 0`), `.env.example`, `.github/workflows/ci-gate-g0.yml` (`OpenAPI 3.1.0` 0-drift + `82` bài kiểm thử tự động), xuất bản `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.{md,docx,pdf}` (kèm sơ đồ `300 DPI` & kịch bản `Safe Transactional DOWN Migration`), cập nhật `docs/SDLC-INDEX.{md,docx,pdf}` (`v1.1`) và `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v2.7`). Không cần sửa lại `docker-compose.yml` hay chạy lại bộ test.
- watch_out:
  1. Ở Bước 3.5 (`devops-lead`), thẩm định độc lập an toàn Migration PostgreSQL 17 (`prisma/migrations/20261204_plan02_wbs_dag_outbox_fts/migration.sql`) đối chiếu với kịch bản `DOWN Migration` tại Mục 5.2 của `INFRA-plan02-dualmode-and-migration-2026-12-04.md`.
  2. Xuất bản biên bản phê duyệt phát hành cuối `docs/deploy/DEPLOY-plan02-backbone-2026-12-04.md` (+ `.docx`, `.pdf` theo Rule R1 & R15, tuân thủ `GOTCHAS G023` & `G024`), cập nhật trạng thái dòng `15_RN` trong `docs/SDLC-INDEX.md` nếu cần, và đánh dấu hoàn tất toàn bộ `PLAN-02` (`status: completed` trong `PLAN-MASTER.md`) để mở khóa chính thức cho `PLAN-03`, `PLAN-04`, `PLAN-05`.
  3. Chỉ `git add` đích danh các tệp thuộc Bước 3.5 (tuyệt đối không `git add -A` do workspace đang có thay đổi chưa stage trong `.gemini/`), không `git push`.
- next_inputs: Đọc `steps/STEP-3.5-dol-plan02-release-approval.md`, `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md`, `prisma/migrations/20261204_plan02_wbs_dag_outbox_fts/migration.sql`, `docs/qa/QA-SIGNOFF-plan02-backbone-2026-12-04.md` và `docs/SDLC-INDEX.md`.

## Commit
- Hash: (cập nhật ngay khi commit Bước 3.4)
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
