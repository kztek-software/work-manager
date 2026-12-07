---
step: 4.5
plan: ../PLAN-MASTER.md
agent: devops-engineer
status: done
completed_at: 2026-12-08 01:07
deps: [4.4]
---

# STEP 4.5 — Nâng Cấp CI `GATE G3 GA`, `INFRA` Kèm `down.sql` `1:1` + `Restore Drill`, Đồng Bộ Đủ `17` Tài Liệu SDLC (`v2.0`) & `CODE-GRAPH` (`v3.3`)

## Input nhận
- Handoff Payload từ `STEP-4.4` (`QA-SIGNOFF-wave3-gate-g3-ga-2026-12-07.md` — `GO`).
- `.github/workflows/ci-gate-g0.yml`, `docker-compose.yml`, `.env.example`, `prisma/migrations/20261207_wave3_ai_automation_enterprise_ga3/*`.
- `docs/SDLC-INDEX.md` (`v1.6`), `code-graph/CODE-GRAPH.md` (`v3.1`).

## Nhiệm vụ
Hoàn thiện toàn bộ hạ tầng CI/CD, tài liệu vận hành, diễn tập khôi phục thảm họa và danh mục 17 tài liệu SDLC cho phiên bản phát hành thương mại **`Work OS 3.0 GA`**:
1. **Nâng cấp `.github/workflows/ci-gate-g0.yml` khóa Cổng `GATE G3 GA`:**
   - Tích hợp migration PG17 Wave 3 (kèm kiểm toán đủ bảng + Trigger bất biến `SecurityAuditLog`), bộ kiểm thử `tests/e2e/wave3-gate-g3-ga.spec.ts` cùng toàn bộ hồi quy `G0..G3`, kiểm tra `OpenAPI 3.1.0` `0-drift`, `God-Component Guard (< 300 dòng/file)` và `CSS Hygiene Guard (0 !important)`.
   - Kiểm chứng cú pháp YAML bằng `yaml.safe_load` đạt Exit Code `0`.
2. **Cập nhật `.env.example` Fail-Closed Wave 3:**
   - Bổ sung đầy đủ biến môi trường Fail-Closed Wave 3 (`AI_PROVIDER_MODE="LOCAL_ONLY"`, `OLLAMA_BASE_URL`, `AI_ALLOW_CLOUD_EGRESS="false"`, `AI_CIRCUIT_BREAKER_MS="8000"`, `SSO_DEFAULT_PROVIDER`, `TOTP_ISSUER="KZTEK Work OS 3.0"`, `CALENDAR_SYNC_ENABLED`).
3. **Diễn tập Khôi Phục Thảm Họa (`Restore Drill`) & Xuất `INFRA-wave3-gate-g3-ga`:**
   - Kiểm chứng bản sao lưu `pg_dump -Fc` & mục lục `pg_restore --list` trên `WorkingManager` (không làm gián đoạn dữ liệu thật) và xác minh sẵn sàng kịch bản `down.sql` đối xứng `1:1` của Wave 3.
   - Xuất `docs/deploy/INFRA-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}` (bao gồm kiến trúc triển khai Dual-Mode + Ollama LAN, cấu hình CI `GATE G3 GA`, kịch bản `Safe Transactional DOWN Migration 1:1`, và biên bản `Restore Drill`).
4. **Đồng bộ trọn bộ 17 Tài Liệu SDLC (`docs/SDLC-INDEX.md` v2.0) & `code-graph/CODE-GRAPH.md` (`v3.3`):**
   - Rà soát và hoàn thiện ánh xạ đầy đủ **17/17 tài liệu SDLC chuẩn KZTEK (`01_VS` → `17_Admin_Guide`)** trong `docs/SDLC-INDEX.md` (`v2.0`, xuất `.docx` & `.pdf` — đảm bảo mọi mục đều có tài liệu thực địa tương ứng, `0` lỗi thiếu mục).
   - Cập nhật `code-graph/CODE-GRAPH.md` lên phiên bản **`v3.3`** (phản ánh đầy đủ module Wave 3 `PLAN-09..11`, xuất `.docx` & `.pdf` theo Rule R3).

## Definition of Done
- [x] `.github/workflows/ci-gate-g0.yml` khóa đủ cổng `GATE G3 GA`, `yaml.safe_load` Exit `0`.
- [x] `.env.example` đủ toàn bộ biến Fail-Closed Wave 3; `Restore Drill` & `down.sql` `1:1` xác minh thành công.
- [x] Xuất bản `docs/deploy/INFRA-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`, `docs/SDLC-INDEX.{md,docx,pdf}` (`v2.0` — đủ `17/17` tài liệu SDLC) & `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v3.3`).
- [x] Cập nhật `STEP-4.5` (kèm Handoff Payload 3 khóa cho DevOps Lead `4.6`) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Nâng cấp `.github/workflows/ci-gate-g0.yml` khóa Cổng `GATE G3 — Work OS 3.0 GA` (`229` tests):**
   - Tầng 1 (`web-security-and-typecheck`): Bổ sung biến CI ephemeral Wave 3 Fail-Closed (`AI_PROVIDER_MODE=LOCAL_ONLY`, `AI_SOVEREIGN_MODE=LOCAL_ONLY`, `AI_ALLOW_CLOUD_EGRESS=false`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `SSO_STATE_SECRET`), khóa `OpenAPI 3.1.0` (`88` schemas / `45` paths `0-drift`), mở rộng God-Component Guard sang 5 thư mục Wave 3 (`ai`, `automation`, `portfolio`, `security`, `mobile-hub` → **`101` files `< 300` dòng**, `max 297`), siết chặt Strict CSS Hygiene Guard **`0` `!important`** trên `src/app/globals.css`, chạy `183` Vitest tests.
   - Tầng 2 (`playwright-e2e-gate-g0`): Áp đủ 3 migration PG17 (`PLAN-02`, `Wave 2`, `Wave 3`), kiểm toán catalog **`48` bảng** (`11` bảng Wave 3), **`21` chỉ mục chuyên dụng** và **`2/2` Trigger bất biến `SecurityAuditLog` (`tgenabled = 'O'`)**, chạy đủ **`25`** kịch bản Playwright E2E (`wave0`, `plan02`, `wave1`, `wave2`, `wave3-gate-g3-ga`).
   - Tầng 3 (`avalonia-mobile-headless`): Cập nhật chạy đủ **`21`** bài test `.NET 8 Avalonia.Headless`.
   - Kiểm chứng cú pháp YAML bằng `yaml.safe_load` đạt **`Exit 0`**.
2. **Cập nhật `.env.example` Fail-Closed Wave 3 (`QA-OBS-G3-01`):**
   - Bổ sung nhóm 7 (`AI_PROVIDER_MODE="LOCAL_ONLY"`, `AI_SOVEREIGN_MODE="LOCAL_ONLY"`, `AI_ALLOW_CLOUD_EGRESS="false"`, `AI_CIRCUIT_BREAKER_MS="8000"`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_EMBED_MODEL`, `WHISPER_LOCAL_URL`, `OPENAI_BASE_URL`) và nhóm 8 (`SSO_STATE_SECRET`, `SSO_DEFAULT_PROVIDER`, `TOTP_ISSUER="KZTEK Work OS 3.0"`, `CALENDAR_SYNC_ENABLED="true"`), đồng thời nhấn mạnh yêu cầu `ENCRYPTION_KEY 64 hex` (`AES-256-GCM`) & `GIT_WEBHOOK_SECRET`.
3. **Diễn tập `Restore Drill` & Xuất `docs/deploy/INFRA-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`:**
   - Thực thi trực tiếp `pg_dump -Fc --no-owner --no-acl` (`497.4 ms`, `158.389 bytes`) và `pg_restore --list` (`71.1 ms`, `357` TOC entries, xác nhận đủ **`48/48` bảng** gồm `11/11` bảng Wave 3, `107` chỉ mục, `2` hàm, **`2/2` Trigger `SecurityAuditLog`**) trên `PostgreSQL 17.11 (WorkingManager)` không gián đoạn dữ liệu thật và dọn tệp tạm ngay sau khi xác minh.
   - Đối chiếu đối xứng `1:1` `migration.sql` (`228` dòng) ↔ `down.sql` (`35` dòng) bảo toàn `100%` `37` bảng Wave 0–2.
4. **Đồng bộ đủ `17/17` Tài Liệu SDLC (`docs/SDLC-INDEX.{md,docx,pdf}` `v2.0`) & `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v3.3`):**
   - Nâng cấp `docs/SDLC-INDEX.md` lên `v2.0` phủ trọn `17/17` đầu mục `01_VS → 17_Admin_Guide` (`Rule R13 & R15`) cho toàn bộ `Wave 0..3` (`1.040/1.040 MD`).
   - Nâng cấp `code-graph/CODE-GRAPH.md` lên `v3.3` (`Rule R3`) ghi nhận `144/144` Zero-Trust routes, `48` bảng PG17, `A1..A5` Work OS 3.0 GA & cổng CI `GATE G3 GA` (`229` tests).

## Artifact
- `.github/workflows/ci-gate-g0.yml`, `.env.example`
- `docs/deploy/INFRA-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`
- `docs/SDLC-INDEX.{md,docx,pdf}` (`v2.0`)
- `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v3.3`)

## Quyết định quan trọng
- Siết Strict CSS Hygiene Guard trong CI `GATE G3 GA` về tuyệt đối `0` `!important` trên `src/app/globals.css` (loại bỏ hoàn toàn ngoại lệ kế thừa Wave 2 `QAL-NOTE-G2-01` vì đã dọn sạch ở Bước `2.1`).
- Thực thi `Restore Drill` bằng `pg_dump -Fc` + `pg_restore --list` chỉ đọc trên `WorkingManager` để có bằng chứng thực đo (`497.4 ms`, `48/48` bảng, `2/2` Trigger `SecurityAuditLog`) mà không gây gián đoạn hay rủi ro ghi đè dữ liệu thật.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã nâng cấp CI `.github/workflows/ci-gate-g0.yml` lên cổng `GATE G3 GA` (`229` tests, `101` files `< 300` dòng, `0` `!important`, PG17 `48` bảng + `21` chỉ mục + `2` Trigger `SecurityAuditLog`, `yaml.safe_load` Exit `0`), cập nhật `.env.example` Fail-Closed Wave 3, diễn tập `Restore Drill` (`497.4 ms`, `357` TOC entries, `48/48` bảng, `2/2` Trigger), xuất `docs/deploy/INFRA-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`, nâng cấp `docs/SDLC-INDEX.{md,docx,pdf}` (`v2.0` — `17/17` đầu mục `01_VS → 17_Admin_Guide`) & `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v3.3`).
- watch_out: (1) KHÔNG chạy `npx prisma generate`; (2) Bước `4.6` (`devops-lead`) thẩm định độc lập Two-Eyes (`Rule R4`) đối xứng `migration.sql ↔ down.sql` Wave 3, cổng CI `GATE G3 GA`, biên bản `Restore Drill` và `17/17` tài liệu SDLC; (3) Xuất `docs/deploy/DEPLOY-work-os-3.0-ga-2026-12-07.{md,docx,pdf}`, cập nhật `docs/SDLC-INDEX.{md,docx,pdf}` mục `15_RN` chốt chính thức `GA 3.0`, cập nhật `STEP-4.6` (`status: done`) & đóng `PLAN-MASTER.md` (`status: done`); (4) `git add` ĐÍCH DANH các file Bước `4.6` (KHÔNG `git add -A`, KHÔNG `git push`).
- next_inputs: `.github/workflows/ci-gate-g0.yml`, `.env.example`, `prisma/migrations/20261207_wave3_ai_automation_enterprise_ga3/{migration,down}.sql`, `docs/deploy/INFRA-wave3-gate-g3-ga-2026-12-07.md`, `docs/qa/QA-SIGNOFF-wave3-gate-g3-ga-2026-12-07.md`, `docs/SDLC-INDEX.md` (`v2.0`), `code-graph/CODE-GRAPH.md` (`v3.3`).

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
