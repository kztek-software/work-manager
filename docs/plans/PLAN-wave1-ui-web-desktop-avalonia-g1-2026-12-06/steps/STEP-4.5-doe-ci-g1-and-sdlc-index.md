---
step: 4.5
plan: ../PLAN-MASTER.md
agent: devops-engineer
status: done
completed_at: 2026-12-07
deps: ["4.4"]
---

# STEP 4.5 — Cập Nhật Cổng CI `GATE G1` (`wave1-gate-g1.spec.ts` + Kiểm Soát God-Component), `docs/SDLC-INDEX.md` & `code-graph/CODE-GRAPH.md`

## Input nhận
- `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.md` và Handoff Payload từ Bước 4.4 (`qa-lead`).
- `.github/workflows/ci-gate-g0.yml`, `docs/SDLC-INDEX.md`, `code-graph/CODE-GRAPH.md` v2.8.

## Nhiệm vụ
Khóa cứng thành quả Wave 1 vào đường ống CI/CD và đồng bộ toàn bộ hồ sơ quản trị SDLC (`Rule R1, R3, R8, R13`):
1. **Nâng cấp `.github/workflows/ci-gate-g0.yml` bổ sung cổng `GATE G1`:**
   - Bổ sung chạy tự động `tests/e2e/wave1-gate-g1.spec.ts` song hành cùng `wave0-gate-g0.spec.ts` và `plan02-backbone.spec.ts`.
   - Bổ sung bước kiểm soát tĩnh **God-Component Guard (`< 300 dòng/file`)** chặn merge nếu 5 cụm giao diện đã giải phẫu (`app-shell`, `board-view`, `task-dialog`, `settings`, `users`) phình ngược vượt ngưỡng `300` dòng.
   - Đảm bảo cổng CI tiếp tục kiểm tra `tsc --noEmit`, `npm run build`, `Vitest`, `dotnet test` (4 projects `.NET 8` + `Mobile.HeadlessTests`) và `public/openapi.json` (`0-drift`).
2. **Cập nhật `docs/SDLC-INDEX.md` (giữ nguyên thứ tự 01..17 theo `Rule R13`):**
   - Ghi nhận trọn bộ hồ sơ mới của đợt `Wave 1 — GATE G1` (`TDD`, `REVIEW/STRIDE`, `UX-REFLECTION`, `QA-REPORT`, `QA-SIGNOFF`) và xuất `.docx` + `.pdf`.
3. **Đồng bộ `code-graph/CODE-GRAPH.md` (Rule R3):**
   - Cập nhật mọi điều chỉnh CI/Build/Files phát sinh từ Bước `4.1 → 4.5` vào `code-graph/CODE-GRAPH.md` và xuất `.docx` + `.pdf`.

## Definition of Done
- [x] `.github/workflows/ci-gate-g0.yml` hợp lệ cú pháp YAML, tích hợp đủ `wave1-gate-g1.spec.ts`, God-Component Guard (`< 300 dòng/file`) và kiểm tra `.NET 8` Avalonia.
- [x] `docs/SDLC-INDEX.md` cập nhật đầy đủ, giữ đúng chuẩn đánh số `01..17` (Rule R13) và xuất `.docx` + `.pdf`.
- [x] `code-graph/CODE-GRAPH.md` đồng bộ chính xác với mã nguồn hiện hành và xuất đủ `.docx` + `.pdf` (Rule R1 & R3).
- [x] Cập nhật `STEP-4.5` (kèm Handoff Payload 3 khóa cho DevOps Lead) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Nâng cấp cổng CI `.github/workflows/ci-gate-g0.yml` khóa cứng `GATE G1` (`125` tests):**
   - Tích hợp trọn bộ 3 file Playwright E2E (`wave0-gate-g0.spec.ts`, `plan02-backbone.spec.ts`, `wave1-gate-g1.spec.ts` — **`16` kịch bản**), nâng cấu hình job Vitest lên **`98` tests** và `.NET 8` Avalonia Headless lên **`11` tests** (tổng **`125` tests** trên CI).
   - Bổ sung bước **Enforce Wave 1 God-Component Guard (`< 300 lines/file`) & CSS Hygiene (`0 !important`)**: quét tự động `12` gốc thư mục/tệp thuộc 5 cụm đã giải phẫu (`app-shell` + `shell/*`, `board-view` + `board/view/*`, `task-dialog` + `task-dialog/*`, `settings/page.tsx` + `projects/settings/*`, `users/page.tsx` + `projects/users/*`) cùng `ticket-drawer` (`ticket-drawer.tsx` + `tickets/drawer/*`) và kiểm tra `0` `!important` trong `src/app/globals.css`. Chạy kiểm chứng trực tiếp trên workspace: **`49` files audited (max `279` dòng tại `src/components/shell/sidebar-nav.tsx`), `0` `!important` (`Exit Code = 0`)**.
   - Khóa cổng `OpenAPI 3.1.0` lên ngưỡng **`≥ 12` paths & `≥ 29` schemas (`0-drift`)**; chạy kiểm chứng trực tiếp: **`OpenAPI 3.1.0 verified: 12 paths, 29 schemas` (`Exit Code = 0`)**.
   - Đồng bộ `ENCRYPTION_KEY` mẫu CI sang chuỗi 64 ký tự hex (32 bytes) tương thích AES-256-GCM Fail-Closed và kiểm chứng cú pháp YAML bằng `yaml.safe_load` (`CI YAML OK`, `COMPOSE YAML OK` — ghi chú máy Windows host không cài Docker CLI).
2. **Cập nhật `.env.example` chuẩn Production Fail-Closed:**
   - Làm rõ yêu cầu Production cho `ENCRYPTION_KEY` (**bắt buộc 64 ký tự hex — 32 bytes** cho AES-256-GCM Fail-Closed cấu hình hệ thống & Web Push `/api/push/web-subscribe`).
   - Bổ sung `ZALO_WEBHOOK_SECRET=""` kèm ghi chú Production **Fail-Closed `HTTP 403`** nếu thiếu `ZALO_WEBHOOK_SECRET` hoặc `ZALO_OA_SECRET_KEY` / `SystemSetting.oaSecretKey`.
3. **Đồng bộ `docs/SDLC-INDEX.md` (`v1.3`) & `code-graph/CODE-GRAPH.md` (`v2.9`):**
   - Cập nhật `docs/SDLC-INDEX.md` lên `v1.3` (giữ nguyên chuẩn đánh số tuần tự `01_VS → 17_Admin_Guide` theo Rule R13), ghi nhận trọn bộ hồ sơ Wave 1 (`TDD-wave1-ui`, `REVIEW-wave1-g1-stride-audit`, `UX-REFLECTION-wave1-gate-g1`, `QA-REPORT-wave1-gate-g1`, `QA-SIGNOFF-wave1-gate-g1`, CI Gate G1, dự phòng `DEPLOY-wave1-gate-g1`) và xuất đủ `.docx` + `.pdf`.
   - Cập nhật `code-graph/CODE-GRAPH.md` lên `v2.9` (Rule R3) phản ánh `75` REST API routes, `TL-FIX-G1-01..04`, `UXR-FIX-01..02`, `tests/e2e/wave1-gate-g1.spec.ts`, CI Gate G1 (`125` tests + God-Component Guard `49` files) và xuất đủ `.docx` + `.pdf`.

## Artifact
- `.github/workflows/ci-gate-g0.yml`
- `.env.example`
- `docs/SDLC-INDEX.md`, `docs/SDLC-INDEX.docx`, `docs/SDLC-INDEX.pdf`
- `code-graph/CODE-GRAPH.md`, `code-graph/CODE-GRAPH.docx`, `code-graph/CODE-GRAPH.pdf`
- `docs/plans/PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06/steps/STEP-4.5-doe-ci-g1-and-sdlc-index.md` (+ `.docx`)
- `docs/plans/PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06/PLAN-MASTER.md` (+ `.docx`)

## Quyết định quan trọng
- **Phạm vi God-Component Guard bao quát đủ `49` tệp con:** Không chỉ quét 5 tệp gốc mà quét toàn bộ thư mục con đã giải phẫu (`shell/`, `board/view/`, `task-dialog/`, `projects/settings/`, `projects/users/`, `tickets/drawer/`) để chặn triệt để tình trạng phình mã ngược `≥ 300` dòng ở bất kỳ module con nào.
- **Bảo toàn Rollback Plan không phá vỡ hạ tầng:** Không thay đổi lược đồ DB hay chạy `npx prisma generate`; mọi thay đổi ở Bước 4.5 hoàn toàn ở tầng CI/Config/Docs nên có thể rollback tức thì bằng `git revert <commit>` mà không ảnh hưởng dữ liệu hay dịch vụ runtime.
- **Giữ nguyên thứ tự `01_VS → 17_Admin_Guide` (`Rule R13`):** Dự phòng dòng `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.md` trong mục `14_Deployment` và `15_RN` để DevOps Lead (Bước `4.6`) ký ban hành chính thức và chốt `v1.4` (nếu cần) hoặc khóa sổ phát hành.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã nâng cấp `.github/workflows/ci-gate-g0.yml` khóa cổng `GATE G1` (`125` tests: `98` Vitest + `16` Playwright gồm `wave1-gate-g1.spec.ts` + `11` `.NET 8` Avalonia Headless, `OpenAPI 3.1.0` `29` schemas / `12` paths `0-drift`, God-Component Guard `49` files `< 300` dòng max `279`, `0` `!important` trong `globals.css`), đã xác thực YAML bằng `yaml.safe_load` & chạy pass Guard trên workspace (`Exit 0`), đã cập nhật `.env.example` Fail-Closed (`ENCRYPTION_KEY 64 hex` & `ZALO_WEBHOOK_SECRET`), và đã xuất bản `docs/SDLC-INDEX.{md,docx,pdf}` (`v1.3`) + `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v2.9`).
- watch_out:
  1. Thẩm định Two-Eyes độc lập toàn bộ cổng `GATE G1` (`PLAN-02 + PLAN-03 + PLAN-04 + PLAN-05`) dựa trên `QA-SIGNOFF-wave1-gate-g1-2026-12-06.md`, `.github/workflows/ci-gate-g0.yml`, `.env.example`, `docs/SDLC-INDEX.md` v1.3 và `code-graph/CODE-GRAPH.md` v2.9.
  2. Biên bản `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf`) bắt buộc ghi rõ **Rollback Plan** đầy đủ, danh sách biến môi trường Fail-Closed Production (`AUTH_SECRET >= 32`, `ENCRYPTION_KEY = 64 hex`, `ZALO_WEBHOOK_SECRET / oaSecretKey`), trạng thái `125/125` tests & `10/10` tiêu chí `GATE G1`, và tuyên bố mở khóa **Wave 2 (`PLAN-06..08`)**.
  3. Cập nhật `STEP-4.6`, chốt `PLAN-MASTER.md` sang `status: done`, cập nhật dòng `4.6` thành `✅` và xuất `.docx` (tuân thủ `G024`, KHÔNG `git add -A`, KHÔNG `git push`).
- next_inputs: Đọc `steps/STEP-4.6-dol-gate-g1-release-approval.md`, `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.md`, `.github/workflows/ci-gate-g0.yml`, `.env.example`, `docs/SDLC-INDEX.md` v1.3 và `code-graph/CODE-GRAPH.md` v2.9.

## Commit
- Hash: (xem `git log -1` sau khi commit Bước 4.5)
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
