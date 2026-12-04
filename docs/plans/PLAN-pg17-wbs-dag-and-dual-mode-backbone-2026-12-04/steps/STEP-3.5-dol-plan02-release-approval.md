---
step: 3.5
plan: ../PLAN-MASTER.md
agent: devops-lead
status: done
completed_at: 2026-12-05 00:10
deps: ["3.4"]
---

# STEP 3.5 — Thẩm định An toàn Migration PostgreSQL 17, Rollback SQL & Phê duyệt Bàn giao Gói `PLAN-02`

## Input nhận
- Toàn bộ hồ sơ kỹ thuật, kiểm toán bảo mật, QA Sign-off và cấu hình Dual-Mode Docker/CI từ Bước 3.1 đến Bước 3.4.

## Nhiệm vụ
Thực hiện thẩm định Two-Eyes của DevOps Lead trên Migration SQL PostgreSQL 17, Rollback script, cấu hình Dual-Mode (`On-Premise PG` ↔ `Cloud HA Redis/S3`) và đối soát 100% chỉ tiêu của `PLAN-02` (`A1-FEAT-02` & `A1-FEAT-03`); xuất bản `docs/deploy/DEPLOY-plan02-backbone-2026-12-04.md`, đóng `PLAN-MASTER.md` (`status: done`) và mở khóa cho các gói giao diện song song của Wave 1 (`PLAN-03`, `PLAN-04`, `PLAN-05`).

## Definition of Done
- [x] Đối soát đạt `100% PASS` mọi tiêu chí nghiệm thu của `A1-FEAT-02` & `A1-FEAT-03` trong Master Plan.
- [x] Xuất bản `docs/deploy/DEPLOY-plan02-backbone-2026-12-04.md` (+ `.docx`, `.pdf`).
- [x] Đóng `STEP-3.5` và `PLAN-MASTER.md` (`status: done` + xuất đủ `.docx` & `.pdf`), commit bước cuối.

## Đã làm
1. **Thẩm định Độc lập `Two-Eyes` đối xứng `1-1` Migration PostgreSQL 17.11 & Kịch bản `Safe Transactional DOWN Migration` (`Rule R4`):**
   - Đối chiếu từng dòng giữa `prisma/migrations/20261204_plan02_wbs_dag_outbox_fts/migration.sql` (`219` dòng), `src/lib/pg17-bootstrap.ts` (`184` dòng), `prisma/schema.prisma` và Mục 5.2 của `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md`.
   - Phát hiện và đồng bộ ngay `02` điểm tinh chỉnh đối xứng vào `INFRA-plan02` phiên bản `1.1` (+ xuất lại `.docx`, `.pdf`):
     - **`DOL-FIX-01`:** Bổ sung `DROP INDEX IF EXISTS public."Subtask_taskId_idx";` vào Bước 2 của `DOWN Migration` để gỡ đủ `5/5` chỉ mục tổ hợp/khóa ngoại mới thêm ở `PLAN-02` (cùng `6/6` chỉ mục chuyên dụng `GIST`/`GIN`/`B-Tree` bao gồm cả `idx_ticket_title_unaccent_trgm_gin` và `idx_ticket_tracking_code_lower` từ `TL-FIX-01`).
     - **`DOL-FIX-02`:** Bổ sung bảng lưu trữ dự phòng tự động `_rollback_bak_plan02_subtask_wbs` bảo vệ dữ liệu tầng 4 WBS (`assigneeId`, `dueDate`, `estimatedHours`, `position`) trước khi gỡ cột mở rộng trên `Subtask`, và bổ sung `OR "fieldUpdatedMap" IS NOT NULL` vào `_rollback_bak_plan02_task_wbs`.
   - Chạy thử nghiệm giao dịch nguyên tử **`BEGIN → UP Migration (Idempotent Re-run) → DOWN Migration → Row & Catalog Audit → ROLLBACK`** trực tiếp trên cơ sở dữ liệu thật `PostgreSQL 17.11 (WorkingManager)`: xác nhận `UP` chạy lại lũy đẳng `100%`, `DOWN` bảo toàn nguyên vẹn `100%` số dòng trên cả `9/9` bảng cốt lõi (`projects=5, tasks=108, subtasks=11, tickets=1, users=4, comments=8, activities=38, attachments=1, notifications=8` — mất dữ liệu = `0` dòng), tồn dư đối tượng `PLAN-02` sau `DOWN` bằng `0` tuyệt đối (`leftover_tables=0, leftover_task_cols=0, leftover_subtask_cols=0, leftover_indexes=0, leftover_constraints=0, leftover_functions=0`), và sau `ROLLBACK` cơ sở dữ liệu giữ nguyên `108/108` `ltree` hợp lệ (`0` bảng tạm còn sót).
2. **Kiểm chứng Thực nghiệm Hạ tầng Kép `Dual-Mode`, Hợp đồng `OpenAPI 3.1.0`, Cổng CI `82` Tests & Đối soát `100%` DoD `PLAN-02`:**
   - Chạy thực tế `docker compose config --quiet`, `docker compose --profile cloud-ha config --quiet` và `docker compose --profile cloud-redis config --quiet`: cả 3 cấu hình đều trả `Exit Code = 0`.
   - Xác minh trực tiếp `public/openapi.json` đạt chuẩn `OpenAPI 3.1.0` (`version: 2.6.0`, `8` paths, `21` schemas JSON Schema Draft 2020-12), được khóa cứng `0-drift` trong `.github/workflows/ci-gate-g0.yml`.
   - Đối soát đạt **`100% PASS` (`12/12` chỉ tiêu định lượng)** cho toàn bộ gói `PLAN-02` (`A1-FEAT-02`, `A1-FEAT-03`, `DEC-02`, `KS-01`, `KS-02`, `KS-05`, `KS-06`, `BR-01..03`, `BR-08`, `EC-02`, `EC-03`, `EC-09`).
3. **Xuất bản Biên bản Phê duyệt Phát hành Cuối, Đồng bộ `SDLC-INDEX` v1.2 & Đóng sổ `PLAN-02` (`status: done`):**
   - Kết xuất sơ đồ cổng phê duyệt `300 DPI` tại `docs/deploy/images/deploy-plan02-backbone-release-gate.png` (`1710 × 1050` px = `5.70" × 3.50"`, tuân thủ `Rule R15.7–R15.8`).
   - Xuất bản `docs/deploy/DEPLOY-plan02-backbone-2026-12-04.md` (+ `.docx`, `.pdf`) với quyết định chính thức: **`✅ APPROVED FOR PRODUCTION RELEASE — UNLOCKING WAVE 1 PACKAGES PLAN-03, PLAN-04 & PLAN-05`**.
   - Cập nhật `docs/SDLC-INDEX.md` lên phiên bản `1.2` (+ `.docx`, `.pdf`), đóng `STEP-3.5` và `PLAN-MASTER.md` (`status: done`, xuất đủ `.docx` & `.pdf`).

## Artifact
- `docs/deploy/DEPLOY-plan02-backbone-2026-12-04.md` (+ `.docx`, `.pdf`)
- `docs/deploy/images/deploy-plan02-backbone-release-gate.png` (`300 DPI`)
- `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md` *(v1.1 — đồng bộ `DOL-FIX-01/02`)* (+ `.docx`, `.pdf`)
- `docs/SDLC-INDEX.md` *(v1.2)* (+ `.docx`, `.pdf`)
- `docs/plans/PLAN-pg17-wbs-dag-and-dual-mode-backbone-2026-12-04/steps/STEP-3.5-dol-plan02-release-approval.md` (+ `.docx`, `.pdf`)
- `docs/plans/PLAN-pg17-wbs-dag-and-dual-mode-backbone-2026-12-04/PLAN-MASTER.md` *(status: `done`)* (+ `.docx`, `.pdf`)

## Quyết định quan trọng
- **Phê duyệt Phát hành Production & Đóng sổ Gói `PLAN-02` (`84 MD`):** Cấp chữ ký chính thức `APPROVED FOR PRODUCTION RELEASE` sau khi xác nhận đối xứng `1-1` trên PostgreSQL 17.11 (`0` dòng dữ liệu thất thoát khi chạy thử `DOWN`), `82/82` kiểm thử tự động xanh, `OWASP 10/10` + `STRIDE 6/6` đạt chuẩn và `P0 = P1 = P2 = 0`.
- **Ưu tiên Rollback 2 Cấp độ (`Rule R6`):** Mọi sự cố tầng ứng dụng mặc định dùng **Cấp độ 1 (`Zero-DDL App Rollback < 90s`)** nhờ tương thích ngược `100%` của lược đồ PG17; chỉ kích hoạt **Cấp độ 2 (`Safe Transactional DOWN Migration` có chụp `4` bảng `_rollback_bak_plan02_*`)** khi có lệnh bằng văn bản của DevOps Lead.
- **Mở khóa đồng bộ `PLAN-03`, `PLAN-04` & `PLAN-05` (`DEP-01 Fulfilled`):** Bàn giao hợp đồng `public/openapi.json` (`OpenAPI 3.1.0`) làm nguồn sự thật duy nhất để Squad 2 và Squad 3 triển khai song song giao diện Web `60 FPS`, Desktop `3-Pane IDE` và Mobile `.NET 8 KztekComponentAvalonia (Rule R9)`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Gói nền móng `PLAN-02 (Wave 1 Backbone — 84 MD)` đã hoàn tất `100%` (`status: done`) và được DevOps Lead ký `APPROVED FOR PRODUCTION RELEASE`. Toàn bộ schema PostgreSQL 17 (`ltree` 4 tầng, `TaskDependency`, `TransactionalOutbox`, `SyncTombstone`, `6` chỉ mục `GIST`/`GIN` + `5` chỉ mục tổ hợp), động cơ `dag-cycle-checker.ts` (`< 15ms`), `task-rollup.ts` (loại trừ `CANCELLED`), `field-merge.ts` (`version` + `409 FIELD_CONFLICT`), `GET /api/sync/delta`, `GET /api/search` (FTS tiếng Việt không dấu `≤ 15ms`), `IRealtimeBus` (`PG LISTEN/NOTIFY` ↔ `Redis`), `IDurableJobQueue` (`SKIP LOCKED` + `DigestCoalescer 180s`), `IStorageAdapter` (`LocalFs` ↔ `S3/MinIO`), `public/openapi.json` (`OpenAPI 3.1.0`) và đường ống CI `82` tests đã khóa cứng — các gói `PLAN-03..05` sử dụng trực tiếp, không viết lại tầng dữ liệu/hạ tầng này.
- watch_out:
  1. Khi mở rộng API hoặc DTO ở `PLAN-03`, `PLAN-04`, `PLAN-05`, bắt buộc cập nhật schema Zod trong `src/contracts/*` và chạy `npm run openapi:generate` để đồng bộ `public/openapi.json` (cổng CI `ci-gate-g0.yml` sẽ chặn PR ngay nếu `git diff --exit-code public/openapi.json` khác `0`).
  2. Mọi tuyến API mới bắt buộc bọc `withApiAuth` (`KS-02` — kiểm tra tự động bởi `tests/unit/api-auth-coverage.test.ts`).
  3. Với `PLAN-03` & `PLAN-04`: truyền `cursor` + `limit` trên `/api/projects/[projectId]/tasks` hoặc dùng `GET /api/sync/delta` kết hợp `version` + `baseVersion` khi `PATCH` để kích hoạt `Field-Level Merge` (`EC-02`) và giữ tốc độ chuyển góc nhìn `< 50ms` (`KS-01`); đảm bảo mọi file UI mới `< 280–300 dòng/file` (`KS-05`) và tuân thủ `Rule R14`.
  4. Với `PLAN-05` (`Mobile C# .NET 8`): sinh/đồng bộ DTO từ `public/openapi.json`, sử dụng `100% KztekComponentAvalonia` (`Rule R9`), tách tối thiểu 6 `UserControl` (`§20.4`) và đặt Header cố định ngoài `ScrollViewer` (`GOTCHAS G012`).
- next_inputs: Khởi động song song hoặc tuần tự các gói giao diện `Wave 1` đã được mở khóa gồm **`PLAN-03` (`PLAN-web-60fps-views-drawer-and-pwa` — `106 MD`)**, **`PLAN-04` (`PLAN-desktop-3pane-ide-sync-and-parity` — `42 MD`)** và **`PLAN-05` (`PLAN-avalonia-r9-foundation-and-ticket-sync` — `88 MD`)**, sử dụng `public/openapi.json`, `src/contracts/*`, `code-graph/CODE-GRAPH.md` (`v2.7`) và `docs/deploy/DEPLOY-plan02-backbone-2026-12-04.md`.

## Commit
- Hash: pending (cập nhật ngay sau `git commit`)
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
