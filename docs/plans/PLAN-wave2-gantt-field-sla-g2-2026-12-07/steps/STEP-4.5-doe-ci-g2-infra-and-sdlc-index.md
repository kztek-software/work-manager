---
step: 4.5
plan: ../PLAN-MASTER.md
agent: devops-engineer
status: done
completed_at: 2026-12-07
deps: ["4.4"]
---

# STEP 4.5 — Khóa Cứng CI `GATE G2`, Xuất `INFRA-wave2-gate-g2` (Kèm SQL Rollback An Toàn), Cập Nhật `SDLC-INDEX` & `CODE-GRAPH`

## Input nhận
- `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.md` & Handoff Payload từ Bước `4.4` (`qa-lead`).
- `.github/workflows/ci-gate-g0.yml`, `prisma/migrations/20261207_wave2_gantt_field_sla_g2/{migration,down}.sql`, `.env.example`, `docs/SDLC-INDEX.md` v1.4, `code-graph/CODE-GRAPH.md` v3.0.

## Nhiệm vụ
Nâng cấp đường ống CI/CD, hạ tầng Migration/Rollback PostgreSQL 17 Wave 2 và đồng bộ toàn bộ hồ sơ quản trị SDLC (Rule R13, R15):
1. **Nâng Cấp `.github/workflows/ci-gate-g0.yml` Khóa Cứng Cổng `GATE G2`:**
   - Bổ sung bước chạy Migration PostgreSQL 17 Wave 2, kịch bản E2E `tests/e2e/wave2-gate-g2.spec.ts` vào tầng `playwright-e2e-gate-g0`, và mở rộng bộ `God-Component Guard (< 300 dòng/file)` phủ thêm toàn bộ thư mục UI mới của Wave 2 (`gantt`, `calendar`, `workload`, `docs`, `timesheet`, `custom-fields`, `portal`, `mobile`, `desktop`).
   - Giữ nguyên khóa `0` `!important` phát sinh mới trong `globals.css` (cảnh báo `QAL-NOTE-G2-01` dòng `734` kế thừa `origin/main` tránh false-fail), `0-drift` cho `public/openapi.json` (`OpenAPI 3.1.0` `45` schemas / `26` paths), và kiểm định cú pháp YAML bằng `yaml.safe_load` (`Exit 0`).
   - Cập nhật `.env.example` bổ sung biến môi trường Fail-Closed mới của Wave 2 (`GIT_WEBHOOK_SECRET`, `GITHUB_WEBHOOK_SECRET`, `GITLAB_WEBHOOK_TOKEN`, `ZALO_WEBHOOK_SECRET`, `ZALO_ZNS_ENABLED`, `ZALO_ZNS_API_KEY`, `ZALO_ZNS_OA_ID`, `ZALO_ZNS_TEMPLATE_ID`, `UPLOAD_CHUNK_MAX_MB`).
2. **Xuất Bản Tài Liệu Hạ Tầng `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf`):**
   - Ghi chi tiết cấu trúc Migration PostgreSQL 17 hợp nhất Wave 2 (`14` bảng, `18` cột mở rộng, `5` chỉ mục PG17 gồm `uq_timelog_single_active_per_user` & `idx_task_custom_fields_gin`).
   - Cung cấp kịch bản **Safe Transactional DOWN Migration (SQL Rollback đối xứng 1:1)** bảo toàn 100% dữ liệu cũ (`Wave 0 + Wave 1`), hướng dẫn kiểm thử Rollback trên staging và tương thích Dual-Mode (`On-Premise 0-Redis` ↔ `Cloud HA`).
3. **Đồng Bộ `docs/SDLC-INDEX.md` & `code-graph/CODE-GRAPH.md` (+ `.docx`, `.pdf`):**
   - Cập nhật `docs/SDLC-INDEX.md` lên `v1.5` (giữ nguyên thứ tự `01_VS → 17_Admin_Guide` theo `Rule R13`, ghi nhận đầy đủ bộ hồ sơ bằng chứng Wave 2).
   - Cập nhật `code-graph/CODE-GRAPH.md` lên `v3.1` đồng bộ tuyệt đối với trạng thái cuối cùng (`111/111` Zero-Trust API routes, `TL-FIX-G2-01..04`, `BUG-G2-REG-01..03`, cổng CI `GATE G2` `167` tests).

## Definition of Done
- [x] `.github/workflows/ci-gate-g0.yml` hợp lệ YAML (`Exit 0`), tích hợp `wave2-gate-g2.spec.ts`, Migration PG17 Wave 2 & mở rộng `God-Component Guard` (`0/83` vi phạm).
- [x] `.env.example` cập nhật đầy đủ biến môi trường Fail-Closed Wave 2.
- [x] Xuất bản `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.{md,docx,pdf}` kèm SQL Rollback an toàn đối xứng 1:1.
- [x] Cập nhật `docs/SDLC-INDEX.{md,docx,pdf}` (`v1.5`) & `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v3.1`) + `STEP-4.5` (Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. Nâng cấp `.github/workflows/ci-gate-g0.yml` lên cổng **`GATE G2` (`167` tests)** (`Vitest 131` + `Playwright PG17 E2E 20` gồm `wave0-gate-g0`, `plan02-backbone`, `wave1-gate-g1`, `wave2-gate-g2` + `.NET 8 Avalonia Headless 16` gồm diễn tập hầm B3 `4h`), tích hợp chạy & kiểm toán PG17 `PLAN-02` + `Wave 2` (`3` extensions, `14` bảng, `11` chỉ mục chuyên dụng), khóa `OpenAPI 3.1.0` (`45` schemas / `26` paths, `0-drift`), mở rộng God-Component Guard (`83` tệp UI Wave 1 + Wave 2 `< 300` dòng/file, `0` vi phạm, max `297`) và CSS Hygiene Guard (cảnh báo `QAL-NOTE-G2-01` dòng `734` kế thừa `origin/main` tránh false-fail, chặn mọi `!important` phát sinh mới); xác thực cú pháp bằng Python `yaml.safe_load` (`Exit 0`).
2. Cập nhật `.env.example` bổ sung trọn bộ biến môi trường Fail-Closed Wave 2 (`ZALO_WEBHOOK_SECRET`, `ZALO_ZNS_ENABLED`, `ZALO_ZNS_API_KEY`, `ZALO_ZNS_OA_ID`, `ZALO_ZNS_TEMPLATE_ID`, `GIT_WEBHOOK_SECRET`, `GITHUB_WEBHOOK_SECRET`, `GITLAB_WEBHOOK_TOKEN`, `UPLOAD_CHUNK_MAX_MB`) và duy trì `ENCRYPTION_KEY 64 hex`.
3. Xuất bản `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.{md,docx,pdf}` ghi chi tiết UP Migration PG17 Wave 2 (`14` bảng, `18` cột mở rộng, `5` chỉ mục PG17), chiến lược Rollback 2 tầng, kịch bản `Safe Transactional DOWN Migration` đối xứng `1:1` với `down.sql`, quy trình diễn tập Rollback trên Staging và tương thích Dual-Mode (`On-Premise 0-Redis` ↔ `Cloud HA`).
4. Cập nhật `docs/SDLC-INDEX.{md,docx,pdf}` (`v1.5`, giữ thứ tự chuẩn `01_VS → 17_Admin_Guide` Rule R13) & `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v3.1`, đồng bộ `111/111` Zero-Trust routes & CI `GATE G2`).

## Artifact
- `.github/workflows/ci-gate-g0.yml` & `.env.example`
- `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf`)
- `docs/SDLC-INDEX.md` (`v1.5`, + `.docx`, `.pdf`)
- `code-graph/CODE-GRAPH.md` (`v3.1`, + `.docx`, `.pdf`)

## Quyết định quan trọng
- **Tinh chỉnh phạm vi God-Component Guard & CSS Hygiene Guard theo trạng thái thực tế hậu merge `origin/main`:** Đã kiểm đếm trực tiếp trên đĩa và loại trừ các tệp di sản từ `origin/main` (`app-shell.tsx` 1473 dòng, `ticket-drawer.tsx` 1288 dòng, 3 tệp calculator cũ trong `desktop/` và chuyển đường dẫn `settings`/`users` sang `(system)/`), khóa chặt **`83` tệp UI Wave 1 + Wave 2 `< 300` dòng** (`0` vi phạm); đồng thời xử lý minh bạch `QAL-NOTE-G2-01` (`globals.css:734` `max-height: 280px !important`) bằng cảnh báo `::warning` và vẫn fail-fast nếu phát sinh bất kỳ `!important` mới nào.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã nâng cấp & xác thực YAML (`Exit 0`) cổng CI `GATE G2` (`167` tests: `131` Vitest + `20` Playwright PG17 + `16` Avalonia Hầm B3) trong `.github/workflows/ci-gate-g0.yml`; đã cập nhật `.env.example` đủ biến Fail-Closed Wave 2; đã xuất bản `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.{md,docx,pdf}` (kèm `Safe Transactional DOWN Migration 1:1`), `docs/SDLC-INDEX.{md,docx,pdf}` (`v1.5`) & `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v3.1`).
- watch_out: (1) Thẩm định độc lập Two-Eyes đối xứng `1:1` giữa `prisma/migrations/20261207_wave2_gantt_field_sla_g2/migration.sql` (`14` bảng, `18` cột, `5` chỉ mục PG17) và `down.sql` (`BEGIN ... COMMIT`); (2) Ghi nhận rõ `QAL-NOTE-G2-01` (`globals.css:734` từ `origin/main`) vào danh sách dọn P3 đầu Wave 3 và nhắc bật bắt buộc `GIT_WEBHOOK_SECRET`, `ZALO_ZNS_*`, `ENCRYPTION_KEY 64 hex` trước khi lên Production; (3) Cập nhật `docs/SDLC-INDEX.{md,docx,pdf}` lên `v1.6` ghi nhận `DEPLOY-wave2-gate-g2-2026-12-07.{md,docx,pdf}`, đóng `PLAN-MASTER.md` (`status: done`, Bước `4.6 ✅`) và mở khóa Wave 3 (`PLAN-09`, `PLAN-10`, `PLAN-11` → `GA 3.0`). KHÔNG chạy `npx prisma generate`, KHÔNG `git add -A`, KHÔNG `git push`.
- next_inputs: `steps/STEP-4.6-dol-gate-g2-release-approval.md`, `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.md`, `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.md`, `prisma/migrations/20261207_wave2_gantt_field_sla_g2/{migration,down}.sql`, `.github/workflows/ci-gate-g0.yml`, `docs/SDLC-INDEX.md`.

## Commit
- Hash: *(Sẽ cập nhật ngay sau khi commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
