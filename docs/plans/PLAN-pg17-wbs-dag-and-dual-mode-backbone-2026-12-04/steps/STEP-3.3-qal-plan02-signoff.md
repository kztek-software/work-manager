---
step: 3.3
plan: ../PLAN-MASTER.md
agent: qa-lead
status: done
completed_at: 2026-12-04 23:31
deps: ["3.2"]
---

# STEP 3.3 — Thẩm định Chất lượng P0 & Ký Biên bản QA Release Sign-off cho Gói `PLAN-02`

## Input nhận
- Báo cáo kiểm thử thực nghiệm `docs/qa/QA-REPORT-plan02-backbone-2026-12-04.md` (Bước 3.2) và Báo cáo kiểm toán bảo mật `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md` (Bước 3.1).

## Nhiệm vụ
Kiểm định độc lập nhật ký kiểm thử E2E/Unit, kết quả đo hiệu năng PostgreSQL 17 (`DAG < 15ms`, `FTS ≤ 15ms`), tính toàn vẹn dữ liệu & tương thích ngược `0%` hồi quy, và ký biên bản `docs/qa/QA-SIGNOFF-plan02-backbone-2026-12-04.md`.

## Definition of Done
- [x] Xác nhận `P0 = 0`, `P1 = 0`, `0%` hồi quy Wave 0, `COUNT([TEST]) = 0`.
- [x] Xuất bản `docs/qa/QA-SIGNOFF-plan02-backbone-2026-12-04.md` (+ `.docx`, `.pdf`).
- [x] Cập nhật `STEP-3.3` + `PLAN-MASTER.md` + `git commit`.

## Đã làm
1. **Thẩm định độc lập theo nguyên tắc Two-Eyes (`Rule R4` & `Rule R5`):**
   - Đối chiếu 100% tiêu chí hoàn thành đo lường được (`Measurable DoD`) của `A1-FEAT-02` và `A1-FEAT-03` trong `MASTER-PLAN-multi-app-roadmap-2026-12-03.md`, mệnh lệnh `DEC-02` (`ADR-002`) và các quy tắc `BR-01..03`, `BR-08` (`KS-05`), `EC-02`, `EC-03`, `EC-09` với bằng chứng trong `QA-REPORT-plan02-backbone-2026-12-04.md` (`82/82` bài test tự động PASS) và `REVIEW-plan02-stride-audit-2026-12-04.md` (`OWASP 10/10 PASS`, `STRIDE 6/6 MITIGATED`).
   - Thực thi độc lập bộ kiểm thử `npx vitest run` đạt **`12/12` test suites PASS — `66/66` tests PASS** và `dotnet test mobile/KztekWorkManagement.sln --no-restore` đạt **`5/5` tests PASS**.
   - Thực thi truy vấn kiểm toán SQL chỉ đọc (`SELECT`) trực tiếp trên `PostgreSQL 17.11 on x86_64-windows` (`WorkingManager`), xác nhận độc lập:
     - Đang hoạt động đủ 3 extensions (`ltree 1.3`, `pg_trgm 1.6`, `unaccent 1.1`), hàm `public.kz_immutable_unaccent` (`IMMUTABLE PARALLEL SAFE`), đủ 10 chỉ mục trọng yếu (6 chỉ mục chuyên dụng `GIST`/`GIN`/`B-Tree` biểu thức + 4 chỉ mục con trỏ/đồng bộ) và 5 ràng buộc `CHECK` cấp CSDL.
     - Toàn bộ **`108/108` công việc hiện hữu** (`5` dự án, `11` subtasks, `1` ticket gốc) bảo toàn toàn vẹn tuyệt đối (`valid_ltree_cast_count = 108`, `null_or_empty_path = 0`, `invalid_level = 0`, `invalid_version = 0`, `invalid_progress = 0`).
     - Vệ sinh môi trường sạch `100%`: **`COUNT([TEST]) = 0` trên cả `10/10` bảng** (`Project`, `Task`, `Subtask`, `TaskDependency`, `CustomerTicket`, `TransactionalOutbox = 0`, `SyncTombstone = 0`, `Notification`, `Attachment`, `User`).
2. **Xuất bản Biên bản Nghiệm thu Chất lượng `QA-SIGNOFF` (`Rule R1`, `R15` & `GOTCHAS G024`):**
   - Biên soạn `docs/qa/QA-SIGNOFF-plan02-backbone-2026-12-04.md` (`27.3 KB`, sạch `100%` `<br>`, `\|` và LaTeX thô) và xuất bản thành công sang `.docx` và `.pdf` qua `scripts/md_to_docx_kztek.py`.
   - Ký quyết định chính thức **`GO / RELEASE SIGN-OFF APPROVED`** (không kích hoạt quyền phủ quyết `VETO` theo `Rule R5`).

## Artifact
- `docs/qa/QA-SIGNOFF-plan02-backbone-2026-12-04.md`
- `docs/qa/QA-SIGNOFF-plan02-backbone-2026-12-04.docx`
- `docs/qa/QA-SIGNOFF-plan02-backbone-2026-12-04.pdf`

## Quyết định quan trọng
- **Không kích hoạt `VETO` (`Rule R5`) — Cấp phép `GO / RELEASE SIGN-OFF APPROVED`:** Kho lỗi mở đạt `P0 = 0`, `P1 = 0`, `P2 = 0`, tỷ lệ hồi quy `0.0%`, hiệu năng PostgreSQL 17 vượt xa ngưỡng cam kết (`DAG PG17+DFS P95 = 1.22ms < 15ms`; `Vietnamese FTS SQL P95 = 3.03ms & HTTP P95 = 11.97ms ≤ 15ms`).
- **Điều kiện bàn giao sang Bước 3.4 (`devops-engineer`):** Đóng gói cấu hình `docker-compose.yml` Dual-Mode (`onprem` mặc định không cần Redis & `--profile cloud-ha` thêm `redis:7-alpine`), đưa `plan02-backbone.spec.ts` + kiểm tra khớp `public/openapi.json` vào `.github/workflows/ci-gate-g0.yml`, kèm kịch bản `SQL Rollback` an toàn trong tài liệu hạ tầng.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: QA Lead đã hoàn tất thẩm định độc lập (chạy lại `Vitest 12/12 • 66/66 PASS`, `.NET 8 Headless 5/5 PASS`, kiểm toán SQL trực tiếp trên `PostgreSQL 17.11 WorkingManager` xác nhận `108/108` tasks hợp lệ `ltree`, đủ 3 extensions + 10 indexes + 5 `CHECK` constraints, `COUNT([TEST]) = 0` trên cả 10 bảng) và ký xuất bản `docs/qa/QA-SIGNOFF-plan02-backbone-2026-12-04.{md,docx,pdf}` (`GO / RELEASE SIGN-OFF APPROVED`). Không cần chạy lại bộ test hay kiểm toán CSDL.
- watch_out: (1) Không chạy `npx prisma generate` để tránh khóa tệp trên Windows và không ghi bất kỳ dữ liệu giả nào vào `WorkingManager`. (2) Trong `docker-compose.yml`, chế độ mặc định (`docker compose config`) phải chạy gọn nhẹ chỉ với `postgres:17` + `app` (`REALTIME_ADAPTER=postgres`, `QUEUE_ADAPTER=postgres`, `STORAGE_ADAPTER=local`), còn `redis:7-alpine` đặt dưới `profiles: ["cloud-ha"]` để `docker compose --profile cloud-ha config` cũng đạt `Exit Code = 0`. (3) Tuân thủ nghiêm `GOTCHAS G023`, `G024` và `Rule R1` khi tạo `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md` và cập nhật `docs/SDLC-INDEX.md` + `code-graph/CODE-GRAPH.md`.
- next_inputs: Đọc `steps/STEP-3.4-doe-dualmode-compose-and-ci.md`, Mục 5 & 6 của `docs/qa/QA-SIGNOFF-plan02-backbone-2026-12-04.md`, `docker-compose.yml`, `.env.example`, `.github/workflows/ci-gate-g0.yml` và `docs/SDLC-INDEX.md`.

## Commit
- Hash: b37fac1
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
