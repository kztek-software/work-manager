---
step: 4.5
plan: ../PLAN-MASTER.md
agent: devops-engineer
status: todo
completed_at: null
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
- [ ] `.github/workflows/ci-gate-g0.yml` khóa đủ cổng `GATE G3 GA`, `yaml.safe_load` Exit `0`.
- [ ] `.env.example` đủ toàn bộ biến Fail-Closed Wave 3; `Restore Drill` & `down.sql` `1:1` xác minh thành công.
- [ ] Xuất bản `docs/deploy/INFRA-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`, `docs/SDLC-INDEX.{md,docx,pdf}` (`v2.0` — đủ `17/17` tài liệu SDLC) & `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v3.3`).
- [ ] Cập nhật `STEP-4.5` (kèm Handoff Payload 3 khóa cho DevOps Lead `4.6`) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `.github/workflows/ci-gate-g0.yml`, `.env.example`
- `docs/deploy/INFRA-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`
- `docs/SDLC-INDEX.{md,docx,pdf}` (`v2.0`)
- `code-graph/CODE-GRAPH.{md,docx,pdf}` (`v3.3`)

## Quyết định quan trọng
*(Chờ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn tất Bước 4.5)*
- watch_out: *(Điền sau khi hoàn tất Bước 4.5)*
- next_inputs: *(Điền sau khi hoàn tất Bước 4.5)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
