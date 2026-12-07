---
step: 4.6
plan: ../PLAN-MASTER.md
agent: devops-lead
status: todo
completed_at: null
deps: [4.5]
---

# STEP 4.6 — Thẩm Định `Two-Eyes` Cuối & Phê Duyệt Phát Hành Thương Mại `GATE G3 — KZTEK Work OS 3.0 GA` (Đóng Sổ `PLAN-MASTER.md`)

## Input nhận
- Handoff Payload từ `STEP-4.5` (`INFRA-wave3-gate-g3-ga`, `SDLC-INDEX` v2.0, `CODE-GRAPH` v3.3, CI `GATE G3 GA`).
- Toàn bộ chuỗi hồ sơ kiểm định Wave 3 (`TDD-wave3`, `REVIEW-wave3-asvs-l2-stride`, `UX-REFLECTION-wave3`, `QA-REPORT-wave3`, `QA-SIGNOFF-wave3`, `INFRA-wave3`).
- `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (§7.3 tiêu chí cứng `GATE G3`).

## Nhiệm vụ
Thực thi kiểm toán độc lập cuối cùng **Two-Eyes Principle (`Rule R4`)** của **DevOps Lead (L3)** để chốt hạ và phát hành thương mại **`KZTEK Work OS 3.0 GA`** (tích lũy đủ **`1.040 / 1.040 MD` (`100%`)** toàn lộ trình 4 Waves):
1. **Chạy 6 phép kiểm toán độc lập trực tiếp (`Exit Code = 0`):**
   - **Diễn tập đối xứng `1:1` Migration/Rollback PG17 Wave 3 (`Safe Dry-Run`):** chạy giao dịch nguyên tử cô lập `BEGIN → down.sql → kiểm đếm bảng/trigger/chỉ mục/dữ liệu gốc → migration.sql → kiểm đếm tái tạo đầy đủ → ROLLBACK` trên `WorkingManager` xác nhận `0` mất dữ liệu, `0` tồn dư.
   - **Hợp lệ hóa CI `GATE G3 GA` & `docker-compose.yml`:** kiểm định `yaml.safe_load` Exit `0`.
   - **Khóa Hợp đồng `OpenAPI 3.1.0` (`0-Drift`):** `git diff --exit-code public/openapi.json` Exit `0`.
   - **Chốt chặn `God-Component Guard` & `CSS Hygiene`:** `0` file UI ≥ 300 dòng & **`0` `!important`** toàn dự án.
   - **Cứng hóa Container `Dockerfile` & `.env.example` Fail-Closed Wave 3:** non-root `USER nextjs`, `HEALTHCHECK /api/health`, đầy đủ khóa Fail-Closed Wave 0–3.
   - **Xác minh đủ `17/17` Tài Liệu SDLC (`docs/SDLC-INDEX.md` v2.0) & `CODE-GRAPH` (`v3.3`).**
2. **Đối soát 100% Tiêu Chí Đóng Cổng `GATE G3 — Work OS 3.0 GA` (`MASTER-PLAN §7.3`):**
   - Xác nhận toàn bộ tiêu chí kỹ thuật, bảo mật (`OWASP ASVS L2 / STRIDE`, `0-byte Egress`, `RAG RBAC`, `FieldPolicyGuard`, `SecurityAuditLog` bất biến, `Remote Wipe`), hiệu năng (`100+` dự án `< 120ms`), trải nghiệm (`Ctrl+Alt+Space < 100ms`, `Ctrl+Alt+B ≤ 3s`, `KztekWorkApp.cs` R9, `4/4` trục UX Reflection) và tài liệu (`17/17` SDLC) đạt `PASS` `100%`.
3. **Ban Hành Biên Bản Phát Hành Thương Mại `Work OS 3.0 GA` & Đóng Sổ Kế Hoạch:**
   - Xuất bản `docs/deploy/DEPLOY-work-os-3.0-ga-2026-12-07.{md,docx,pdf}` (kèm Runbook cắt chuyển Production `3.0.0-ga`, Post-Deploy Smoke `≤ 5 phút`, Kế hoạch Rollback 2 tầng & Tổng kết hoàn thành `1.040 / 1.040 MD` 4 Waves `G0 → G3`).
   - Cập nhật `docs/SDLC-INDEX.{md,docx,pdf}` bản chốt GA (`v2.1`) ghi nhận biên bản phát hành `DEPLOY-work-os-3.0-ga-2026-12-07`.
   - Đóng sổ `PLAN-MASTER.md` (`status: done`, toàn bộ `12/12` steps ✅) và cập nhật `STEP-4.6` (`status: done`).

## Definition of Done
- [ ] Hoàn tất 6 phép kiểm toán độc lập `Two-Eyes` (bao gồm dry-run đối xứng `BEGIN → DOWN → UP → ROLLBACK` PG17 Wave 3 đạt `1:1`).
- [ ] Đối soát `100%` tiêu chí Cổng **`GATE G3 — Work OS 3.0 GA`** (`MASTER-PLAN §7.3`).
- [ ] Xuất bản `docs/deploy/DEPLOY-work-os-3.0-ga-2026-12-07.{md,docx,pdf}` & cập nhật `docs/SDLC-INDEX.{md,docx,pdf}` (`v2.1`) chuẩn Rule R1 & G024.
- [ ] Đóng `STEP-4.6` (`status: done`, Handoff Payload chốt GA) + đóng `PLAN-MASTER.md` (`status: done`) + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `docs/deploy/DEPLOY-work-os-3.0-ga-2026-12-07.{md,docx,pdf}`
- `docs/SDLC-INDEX.{md,docx,pdf}` (`v2.1`)
- `docs/plans/PLAN-wave3-ai-automation-enterprise-ga3-2026-12-07/PLAN-MASTER.md` (`status: done`)

## Quyết định quan trọng
*(Chờ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn tất Bước 4.6)*
- watch_out: *(Điền sau khi hoàn tất Bước 4.6)*
- next_inputs: *(Điền sau khi hoàn tất Bước 4.6)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
