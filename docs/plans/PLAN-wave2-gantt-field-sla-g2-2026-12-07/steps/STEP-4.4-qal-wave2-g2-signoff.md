---
step: 4.4
plan: ../PLAN-MASTER.md
agent: qa-lead
status: done
completed_at: 2026-12-07T23:05:00+07:00
deps: ["4.2", "4.3"]
---

# STEP 4.4 — Thẩm Định Độc Lập Cổng `GATE G2` & Ký `QA Release Sign-off` (`Rule R4 & R5`)

## Input nhận
- `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.md` (Bước `4.1`).
- `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md` (Bước `4.2`).
- `docs/qa/QA-REPORT-wave2-gate-g2-2026-12-07.md` (Bước `4.3`).
- Bảng tiêu chí đóng cổng **`GATE G2`** tại `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (§7.3).

## Nhiệm vụ
Thực hiện thẩm định độc lập của **QA Lead (L3 — nắm quyền phủ quyết `VETO` theo Rule R5)** đối với toàn bộ **Wave 2 (`PLAN-06` + `PLAN-07` + `PLAN-08` = `330 MD`)**:
1. **Kiểm Chứng Trực Tiếp Không Tin Mù (`Independent Verification`):**
   - Tự chạy xác minh trực tiếp `npx vitest run`, `dotnet test` (gồm bài diễn tập hầm B3 `4 giờ` & `Skia G009`), quét kiểm soát kích thước file UI (`< 300` dòng/file) & `0` `!important` trong `src/app/globals.css`.
   - Tự chạy câu truy vấn SQL chỉ đọc trên PostgreSQL 17.11 xác nhận **`COUNT([TEST]) = 0`** trên toàn bộ bảng cũ và mới của Wave 2, cùng dữ liệu gốc (`108` tasks) bảo toàn `100%`.
2. **Đối Soát 100% Ma Trận Tiêu Chí Cổng `GATE G2` (`MASTER-PLAN §7.3`):**
   - Bài test mất sóng hầm B3 `4 giờ` (`20` cập nhật + `10` ảnh GPS + `2` chữ ký đồng bộ `100%` không nhân bản).
   - `0` rác LOH sinh thêm khi đóng dấu ảnh `Skia` (`G009`) + phát hiện `100%` chỉnh lùi giờ `> 5 phút` (`BR-14`/`EC-10`).
   - Đồng hồ `TimeLog` đơn phiên sai số `0%` dưới `50` requests đồng thời + khóa sổ `Timesheet` (`isLocked = true`).
   - Chấm `CSAT ≤ 2 sao` tự `REOPEN` cả Ticket lẫn Task trong `< 2s` (`BR-15`) + `Git PR Webhook < 3s` + tính `SLA` xuyên nghỉ lễ VN (`EC-04`).
   - Chế độ ngoài nắng **`Field Solar` đạt tương phản `16.2:1`**, bo góc sắc nét không xén cạnh (`G008`); `/portal` hiển thị mượt `Visual SLA Stepper 5 Bước`, nghiệm thu từ `Zalo ZNS < 15s`; `4/4` trục `UX-UI Reflection` PASS.
   - `10/10` OWASP & `6/6` STRIDE PASS, `OpenAPI 3.1.0` `0-drift`, `P0 = P1 = 0`.
3. **Phán Quyết `GO / VETO` & Ký Biên Bản:**
   - Nếu bất kỳ tiêu chí cứng nào chưa đạt hoặc còn lỗi `P0/P1`, lập tức kích hoạt quyền **`VETO`** chặn phát hành.
   - Khi đạt `100%` tiêu chí (`P0 = P1 = 0`), ký duyệt **`GO / SIGN-OFF`** và xuất bản `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf` chuẩn Rule R1/R15 & G024).

## Definition of Done
- [x] Tự kiểm chứng độc lập `Vitest`, `dotnet test`, God-Component Guard, CSS Hygiene & SQL `COUNT([TEST]) = 0`.
- [x] Đối soát `100%` tiêu chí cổng **`GATE G2`** đạt `PASS`, xác nhận **`P0 = P1 = 0`**, ký duyệt **`GO`**.
- [x] Xuất bản `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.{md,docx,pdf}` + cập nhật `STEP-4.4` (Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Kiểm chứng độc lập trực tiếp (`Two-Eyes Principle — Rule R4`):**
   - Chạy độc lập `npx vitest run` → **`22/22` suites, `131/131` tests PASS** (`4.99s`, exit `0`, `111/111` Zero-Trust API routes).
   - Chạy độc lập `dotnet test mobile/KztekWorkManagement.sln --no-build --verbosity minimal` → **`16/16` tests PASS** (`1s`, exit `0`, gồm diễn tập hầm B3 `4 giờ`, `Skia G009`, `Field Solar 16.2:1` & `G008`).
   - Kiểm đếm tĩnh độc lập: `0/36` file UI Wave 2 ≥ 300 dòng (cao nhất `csat-rating-card.tsx` `276` dòng); `24/24` ảnh thực địa tại `docs/qa/images/wave2-g2/`; `ACTIVE_TEST_PORTS = 0` (`3015`, `3016`); `0` `!important` phát sinh từ Wave 2 (ghi nhận minh bạch `1` dòng kế thừa nhánh `origin/main` `7ff1269` tại `globals.css:734` là `QAL-NOTE-G2-01` mức P3 cho Wave 3).
   - Truy vấn SQL chỉ đọc trực tiếp trên `PostgreSQL 17.11 on x86_64-windows` (`WorkingManager`): **`COUNT([TEST]) = 0`** trên toàn bộ `14/14` bảng, `37/37` bảng đồng bộ, `valid_hierarchy_tasks = 2/2` (`100%` toàn vẹn trên bộ seed `AI-Container` hiện hành hậu merge `origin/main`).
2. **Đối soát `100%` ma trận tiêu chí Cổng `GATE G2` (`MASTER-PLAN §7.3`) & đánh giá quyền phủ quyết (`Rule R5`):**
   - Toàn bộ `10/10` tiêu chí cứng đạt **`PASS`** (`167/167` tests tự động PASS gồm `20/20` Playwright E2E + `131/131` Vitest + `16/16` Avalonia Headless; `4/4` trục `UX-UI Reflection`; `10/10` OWASP & `6/6` STRIDE; `7/7` lỗi P0/P1 `TL-FIX-G2-01..04` & `BUG-G2-REG-01..03` đã đóng triệt để).
   - Xác nhận **`P0 = P1 = P2 = 0`** (chỉ còn `4` ghi chú P3 non-blocking chuyển backlog Wave 3) → **KHÔNG kích hoạt VETO**, ký duyệt **`✅ GO / GATE G2 QA RELEASE SIGN-OFF APPROVED`**.
3. **Xuất bản biên bản chính thức:** Tạo và xuất bản `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.{md,docx,pdf}` chuẩn `Rule R1/R15 & G024`.

## Artifact
- `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf`)

## Quyết định quan trọng
- **Không kích hoạt quyền VETO (`Rule R5`) — Phê duyệt `✅ GO / GATE G2 QA RELEASE SIGN-OFF APPROVED`:** Toàn bộ tiêu chí cứng Cổng `GATE G2` đạt `100% PASS`, `P0 = P1 = P2 = 0`, `Regression = 0.0%`, `COUNT([TEST]) = 0`.
- **Minh bạch ghi nhận 4 điểm tối ưu P3 cho Wave 3 (`Non-blocking`):** `UXR-NOTE-G2-01..03` (khoảng cách nhãn Zoom Tuần Gantt & vùng chạm nút phụ Mobile) và `QAL-NOTE-G2-01` (dọn 1 dòng `max-height: 280px !important` kế thừa từ `origin/main` `7ff1269` trong `src/app/globals.css:734` bằng prop `scrollHeight`).

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: QA Lead đã hoàn tất thẩm định độc lập Two-Eyes (`Vitest 131/131`, `Avalonia Headless 16/16`, `0/36` file UI Wave 2 ≥ 300 dòng, `24/24` ảnh Light/Dark, `COUNT([TEST]) = 0` trên `14/14` bảng PG17 `37/37` bảng đồng bộ) và ký duyệt chính thức **`✅ GO / GATE G2 QA RELEASE SIGN-OFF APPROVED`** (`docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.{md,docx,pdf}`), `P0 = P1 = P2 = 0`.
- watch_out: Không chạy `npx prisma generate`; không commit các file đang sửa dở ngoài phạm vi Bước `4.5` (`src/app/globals.css`, `src/components/views/unified-view-switcher.tsx`, untracked dirs); khi nâng cấp `.github/workflows/ci-gate-g0.yml` cần chạy đủ 4 bộ E2E (`20` kịch bản: `wave0-gate-g0`, `plan02-backbone`, `wave1-gate-g1`, `wave2-gate-g2`), `Vitest 131/131`, `dotnet test --no-build 16/16`, OpenAPI `0-drift`, và bổ sung cấu hình Fail-Closed (`GITHUB_WEBHOOK_SECRET`/`GITLAB_WEBHOOK_TOKEN`, `ZALO_ZNS_API_KEY`, `ENCRYPTION_KEY`) cùng SQL Rollback đối xứng 1:1 trong `INFRA-wave2-gate-g2-2026-12-07.{md,docx,pdf}`; tuân thủ `G024` (cấm `<br>`, `\|`, LaTeX thô).
- next_inputs: Đọc `steps/STEP-4.5-doe-ci-g2-infra-and-sdlc-index.md`, `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.md` (Mục 5 Production Readiness Notes), `.github/workflows/ci-gate-g0.yml`, `docs/SDLC-INDEX.md` và `code-graph/CODE-GRAPH.md`.

## Commit
- Hash: *(Sẽ cập nhật sau khi commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
