---
step: 3.6
plan: ../PLAN-MASTER.md
agent: devops-lead
status: done
completed_at: 2026-12-04 20:38
deps: ["3.5"]
---

# STEP 3.6 — Thẩm định Hạ tầng CI/Docker, Đối soát Cổng `GATE G0` & Phê duyệt Mở khóa Wave 1

## Input nhận
- Toàn bộ hồ sơ chất lượng & hạ tầng từ Bước 3.1 đến Bước 3.5 (`REVIEW-wave0-stride-audit`, `UXR-wave0-gate-g0`, `QA-SIGNOFF-wave0-gate-g0`, `INFRA-wave0-docker-and-ci`) và tiêu chí cứng `GATE G0` trong `ADR-002`.

## Nhiệm vụ
Thực hiện thẩm định cuối của DevOps Lead trên cấu hình Docker, CI/CD, Rollback Plan và đối soát từng chỉ tiêu định lượng của **Cổng `GATE G0` (`ADR-002`)**; xuất bản quyết định nghiệm thu `docs/deploy/DEPLOY-wave0-gate-g0-2026-12-04.md` chính thức đóng `PLAN-01` (`status: done`) và mở khóa cho `Wave 1 (PLAN-02..05)`.

## Definition of Done
- [x] Đối soát đạt `100% PASS` trên toàn bộ chỉ tiêu kỹ thuật, bảo mật, UI/UX và CI/Docker của `GATE G0`.
- [x] Xuất bản `docs/deploy/DEPLOY-wave0-gate-g0-2026-12-04.md` (+ `.docx`, `.pdf`).
- [x] Cập nhật `STEP-3.6` (`status: done`) và đóng `PLAN-MASTER.md` (`status: done` + xuất `.docx`, `.pdf`), commit bước cuối.

## Đã làm
1. **Thẩm định độc lập Two-Eyes toàn bộ hạ tầng IaC, Reverse Proxy & CI/CD (`Dockerfile`, `docker-compose.yml`, `infra/nginx/kztek-work-standalone.conf`, `.github/workflows/ci-gate-g0.yml`, `.github/workflows/deploy.yml`, `docs/SDLC-INDEX.md`):**
   - Xác nhận container chạy dưới quyền không đặc quyền `nextjs:nodejs` (`uid/gid 1001`) đã khởi tạo và cấp quyền sẵn `/app/data` cùng `/app/public/uploads/portal-quarantine`, sử dụng Node 20 `fetch` healthcheck đạt `Exit Code = 0` khi sống / `Exit Code = 1` khi đóng cổng, và `migrate` không dùng `--accept-data-loss`.
   - Xác nhận cấu hình `infra/nginx/kztek-work-standalone.conf` khép kín triệt để điều kiện `RISK-G0-01` (`UI-W0-01`) của `QA Sign-off`: phục vụ trực tiếp `/uploads/` từ volume bền vững với `autoindex off`, khóa `GET/HEAD`, gắn cứng `always` đủ 3 header cô lập (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Content-Security-Policy: "default-src 'none'; sandbox"`), tắt buffering cho cả 2 tuyến SSE và bảo toàn `X-Real-IP` / `X-Forwarded-For`.
   - Xác nhận pipeline 3 tầng `.github/workflows/ci-gate-g0.yml` (`tsc --noEmit` + `Vitest 36` + `Playwright E2E 5` trên `PostgreSQL 17 ICU vi-VN` + `.NET 8 Avalonia.Headless 5`) kích hoạt đầy đủ các chốt ngắt mạch `KS-02` & `KS-03` mà không lộ bất kỳ khóa bí mật thật nào.
   - Phát hiện và ghi nhận 2 lưu ý vận hành thực chiến từ đối chiếu chéo `.env.example` và `Dockerfile` (bắt buộc khai báo đủ cặp `AUTH_SECRET` + `ENCRYPTION_KEY ≥ 32` ký tự trong `.env` Production để không chạm fail-fast `crypto-secrets.ts`, và bổ sung `COPY --from=deps /app/src/generated ./src/generated` cho tầng `builder` ở `PLAN-02`).
2. **Đối soát định lượng `100%` (`16/16`) chỉ tiêu Cổng `GATE G0` theo `ADR-002` (Mục 6.1 & 6.2) và `MASTER-PLAN` (Mục 7.3):**
   - Lập ma trận đối chứng toàn diện `G0-SEC-01 → G0-DOC-16` gắn với từng mã commit (`#40981c3`, `#1c26972`, `#fc0fc1e`, `#aba669a`, `#0f78bbe`, `#9a5bee9`, `#461c42d`, `#d25ea8e`, `#7e7c2f2`): `OWASP Top 10` `10/10 Pass`, `STRIDE` `5/5 Pass`, `65/65` APIs được bảo vệ, `/portal` Scoped Upload `< 1.4s` (`0%` lộ `internalNotes`), `46/46` bài test tự động `PASS 100%`, `P0 = 0`, `P1 = 0`, `UXR` `9.48/10`, WCAG 2.1 AA `≥ 4.5:1` (`4.62:1`, `4.83:1`, `15.33:1`), `Rule R14.1–R14.3` `100% PASS`, `0/35` `confirm/alert`, Mobile `≥ 44×44px` (`0px` tràn ngang) và khởi tạo `docs/SDLC-INDEX.md` (`01_VS → 17_Admin_Guide`).
3. **Thẩm định Rollback Plan `< 3 phút`, Giám sát SLO 48h & Xuất bản Quyết định Nghiệm thu Mở khóa Wave 1:**
   - Thẩm định quy trình quay lui 4 bước đạt `RTO < 3 phút` và `RPO = 0 byte` (do `Wave 0` tương thích ngược `100%` trên PostgreSQL 17), thiết lập ma trận SLO (`Uptime ≥ 99.9%`, `5xx < 0.2%`) và ngưỡng Escalation `SEV1` (`≤ 5m`) / `SEV2` (`≤ 15m`).
   - Kết xuất sơ đồ `300 DPI` `docs/deploy/images/deploy-wave0-gate-g0-signoff-flow.png`, biên soạn và xuất bản `docs/deploy/DEPLOY-wave0-gate-g0-2026-12-04.md` (+ `.docx`, `.pdf`), vượt qua `lint-doc-quality.py --strict` với **`0 ERROR, 0 WARN`** trên cả `.md` lẫn `.docx`.
   - Chính thức ký phê duyệt **`GATE G0 PASSED — UNLOCK WAVE 1 (PLAN-02..05)`**, đóng sổ `PLAN-MASTER.md` (`status: done` + xuất đủ `.docx` và `.pdf`).

## Artifact
- `docs/deploy/DEPLOY-wave0-gate-g0-2026-12-04.md` (+ `.docx`, `.pdf`, `docs/deploy/images/deploy-wave0-gate-g0-signoff-flow.png`)
- `docs/plans/PLAN-wave0-security-portal-and-ui-tokens-2026-12-04/steps/STEP-3.6-dol-gate-g0-approval.md` (+ `.docx`)
- `docs/plans/PLAN-wave0-security-portal-and-ui-tokens-2026-12-04/PLAN-MASTER.md` (`status: done` + `.docx`, `.pdf`)

## Quyết định quan trọng
- **Phê duyệt chính thức `GATE G0 PASSED` & Mở khóa giải ngân `Wave 1` (`320 MD` trực tiếp + `48 MD` dự phòng cho `PLAN-02`, `PLAN-03`, `PLAN-04`, `PLAN-05`):** Toàn bộ `16/16` chỉ tiêu định lượng trong `ADR-002` đã có bằng chứng kiểm thử và mã nguồn đối ứng đạt `100%`, không có thành viên hội đồng nào thực thi quyền `VETO` (`Rule R5`).
- **Quy định bắt buộc kiểm tra cặp khóa `AUTH_SECRET` + `ENCRYPTION_KEY` (`≥ 32` ký tự) trong Pre-Flight Runbook Production:** Ngăn chặn rủi ro quản trị viên chỉ chép `.env.example` cũ thiếu `ENCRYPTION_KEY` dẫn tới chạm chốt chặn fail-fast `[FATAL_SECURITY_CONFIG]` khi khởi chạy container ở `NODE_ENV=production`.
- **Chuyển giao có trật tự các hạng mục cải tiến không chặn phát hành sang đúng gói đích của `Wave 1`:** Bổ sung `ENCRYPTION_KEY` vào `.env.example` & `S3/MinIO Adapter` vào `PLAN-02`, xử lý polish giao diện `UI-W0-02, 04, 05, 06` vào `PLAN-03`, `UI-W0-07` vào `PLAN-04` và `UI-W0-03` (`KzBrandWordmark` Dark Mode + nâng cấp `KztekComponentAvalonia` Rule R9) vào `PLAN-05`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất trọn vẹn `10/10` bước của `PLAN-01` (`Wave 0 / Gate G0`), thẩm định độc lập toàn bộ IaC/Nginx/CI/Rollback, đối soát `16/16` chỉ tiêu định lượng `ADR-002` đạt `100% PASS`, xuất bản `docs/deploy/DEPLOY-wave0-gate-g0-2026-12-04.md` (+ `.docx`, `.pdf`, `0 ERROR / 0 WARN`) và đóng sổ `PLAN-MASTER.md` (`status: done` + `.docx`, `.pdf`).
- watch_out: (1) Khi triển khai lên máy chủ Production thực tế, bắt buộc cấu hình đủ cả `AUTH_SECRET` lẫn `ENCRYPTION_KEY` (`≥ 32` ký tự) trong `.env` và áp dụng `infra/nginx/kztek-work-standalone.conf` cho `/uploads/`; (2) Ngay Ngày 1 `Sprint 1 (Wave 1)`, ưu tiên chốt `src/contracts/*` (`OpenAPI 3.1`) trong `48h` đầu (`DEP-01`) tại `PLAN-02`, đồng thời khởi tạo thủ tục `Apple Developer Program` & duyệt mẫu tin `Zalo ZNS` (`DEP-03 / RISK-EM-05`).
- next_inputs: Khi mở các kế hoạch tiếp theo của `Wave 1` (`PLAN-02`, `PLAN-03`, `PLAN-04`, `PLAN-05`), đọc `docs/deploy/DEPLOY-wave0-gate-g0-2026-12-04.md` (Mục 2.2 & Mục 6), `docs/qa/QA-SIGNOFF-wave0-gate-g0-2026-12-04.md` (Mục 6.2 Backlog Polish), `docs/architecture/ADR-002-market-leader-product-roadmap.md` và `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (Chương 8.1).

## Commit
- Hash: dd6c996
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
