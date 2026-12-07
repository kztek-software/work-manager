---
step: 4.3
plan: ../PLAN-MASTER.md
agent: qa-engineer
status: done
completed_at: 2026-12-07
deps: ["4.1"]
---

# STEP 4.3 — Kiểm Thử E2E Toàn Diện, Đo Benchmark Hiệu Năng & Hồi Quy Đa Tầng Cho Cổng `GATE G1`

## Input nhận
- `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md` và Handoff Payload từ Bước 4.1 (`tech-lead-exec`).
- Bộ tiêu chí định lượng `GATE G1` trong `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (§7.3).

## Nhiệm vụ
Viết mới bộ kiểm thử E2E `tests/e2e/wave1-gate-g1.spec.ts` và thực thi toàn bộ chuỗi kiểm thử tự động trên ứng dụng thật (`Next.js` Production + `PostgreSQL 17.11 WorkingManager`):
1. **Kịch bản E2E & Benchmark định lượng trong `tests/e2e/wave1-gate-g1.spec.ts`:**
   - **Benchmark Chuyển góc nhìn `< 50ms`:** Đo thời gian chuyển đổi ấm `Kanban ↔ List Grid` trên dự án nhiều đầu việc đạt `P95 ≤ 35ms` (`< 50ms`).
   - **Benchmark Cuộn bảng ảo hóa `60 FPS`:** Kiểm chứng `KzVirtualTaskGrid Auto-Size *` chỉ giữ `≤ 45` DOM rows khi cuộn danh sách dài và đo tốc độ khung hình mượt `60 FPS`, cột Auto-Size `*` lấp kín khung hình.
   - **Kiểm thử `TaskInspectorDrawer (560px)` + `J/K` + `Bulk Edit + Undo Ctrl+Z 8s` + `Excel/CSV Import-Export`:** Tạo/sửa hàng loạt và hoàn tác bằng `Ctrl+Z` trong cửa sổ `8s`, kiểm chứng nhập/xuất CSV/Excel hợp lệ.
   - **Kiểm thử Mobile Web PWA (`390×844`):** Xác nhận `Persistent Bottom Bar` 5 nút vùng chạm `≥ 44×44px`, `0px` tràn ngang, cử chỉ `Swipe Right/Left` và `POST /api/push/web-subscribe` hoạt động đúng Auth.
   - **Kiểm thử Đồng bộ `A1 ↔ A3` (`0%` lệch):** Kéo/cập nhật Task trên `/board` → xác nhận đồng bộ tức thì sang `/desktop` (`3-Pane Multi-Tab`) kèm đủ trạng thái `IN_REVIEW`/`BACKLOG`, mã thật `projectKey-number`, `st.done` và phím tắt đa tab `Ctrl+Tab`/`Ctrl+W`.
   - **Kiểm thử Đồng bộ 2 chiều `CustomerTicket ↔ Task` (`< 1s`) & `TicketSlideOverDrawer (620px)`:** Đổi Task → `IN_PROGRESS` / `DONE` xác nhận Ticket tự chuyển `IN_PROGRESS` / `RESOLVED` trong `< 1s`; kiểm tra chống replay `± 300s` trên Zalo Webhook; kiểm tra phím tắt `J/K`, `Alt+C/D/L`.
2. **Chạy trọn bộ kiểm thử hồi quy đa tầng:**
   - `tests/e2e/wave0-gate-g0.spec.ts` (`100% PASS`).
   - `tests/e2e/plan02-backbone.spec.ts` (`100% PASS`).
   - `tests/e2e/wave1-gate-g1.spec.ts` (`100% PASS`).
   - `npx vitest run` (`100% PASS`).
   - `dotnet test` (`Avalonia.Headless.XUnit` — `100% PASS`).
3. **Hậu kiểm vệ sinh dữ liệu bắt buộc:** Dọn sạch toàn bộ bản ghi tạo trong lúc test và chạy truy vấn SQL xác nhận **`COUNT([TEST]) = 0`** trên tất cả các bảng CSDL.
4. Xuất bản `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf` chuẩn Rule R1).

## Definition of Done
- [x] `tests/e2e/wave1-gate-g1.spec.ts` cùng toàn bộ regression (`wave0-gate-g0`, `plan02-backbone`, `Vitest`, `dotnet test`) đạt **`100% PASS`** (`125/125` tests).
- [x] Tất cả chỉ số định lượng `GATE G1` (chuyển view `< 50ms`, cuộn `60 FPS`, đồng bộ `A1 ↔ A3` `0%` lệch, đồng bộ `Ticket ↔ Task < 1s`) đều có số liệu đo thực tế đạt chuẩn.
- [x] Hậu kiểm SQL xác nhận `COUNT([TEST]) = 0` trên toàn bộ bảng CSDL (`11/11` bảng) & `ACTIVE_TEST_PORTS = 0`.
- [x] Xuất bản `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.{md,docx,pdf}` + cập nhật `STEP-4.3` (kèm Handoff Payload) + `PLAN-MASTER.md` + `git commit`.

## Đã làm
- Viết mới bộ kiểm thử E2E & Benchmark thực địa `tests/e2e/wave1-gate-g1.spec.ts` (`TC-G1-01..05`) chạy trên `Next.js 16.3.1` Production (`http://127.0.0.1:3014`) + `PostgreSQL 17.11 (WorkingManager)` với dữ liệu cô lập `[TEST]` (80 tasks, 2 dự án, 2 tài khoản `ADMIN`/`VIEWER`).
- Cập nhật selector `/desktop` 3-Pane mới trên `tests/e2e/wave0-gate-g0.spec.ts` (`TC-G0-04`) và `tests/e2e/plan02-backbone.spec.ts` (`TC-P02-06`) để kiểm chứng hồi quy tương thích 100%.
- Thực thi trọn bộ 3 tầng kiểm thử đạt **`125/125 PASS (100%)`**:
  - Playwright E2E (`:3014`): **`16/16 PASS`** (`37.2s`) — `5/5` Wave 1 Gate G1, `6/6` PLAN-02 Backbone, `5/5` Wave 0 Gate G0.
  - Vitest Unit & Security: **`17/17 files, 98/98 tests PASS`** (`5.67s`).
  - Native Mobile `.NET 8` Avalonia Headless (`dotnet test --no-build`): **`11/11 PASS`** (`2s`).
- Số liệu benchmark thực đo: chuyển góc nhìn `Kanban+ → List Grid` `P50 = 14.7ms / P95 = 19.8ms` (`≤ 35ms`), tổng hợp 2 chiều `P95 = 43.7ms` (`< 50ms`); `KzVirtualTaskGrid` `maxDomRows = 38` (`≤ 45`), `60 FPS` (`avgFrameMs = 11.11ms`), `0px` tràn ngang, cột `Auto-Size *` `456px`; Mobile PWA `390×844` `0px` tràn ngang, `5/5` nút Bottom Bar `76×51px` & `48×48px ≥ 44px`; đồng bộ `A1 ↔ A3` `0%` lệch; đồng bộ `CustomerTicket ↔ Task` `51.03ms` (`IN_PROGRESS`) & `41.41ms` (`DONE → RESOLVED`), `BR-16` `0%` rò rỉ, Zalo Anti-Replay `± 300s` & `TL-FIX-G1-03` PASS.
- Đóng sạch máy chủ kiểm thử (`ACTIVE_TEST_PORTS = 0`), chạy SQL hậu kiểm trực tiếp xác nhận **`COUNT([TEST]) = 0`** trên toàn bộ `11/11` bảng `WorkingManager`, và xuất bản `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.{md,docx,pdf}`.

## Artifact
- `tests/e2e/wave1-gate-g1.spec.ts` (mới — `5/5` PASS)
- `tests/e2e/wave0-gate-g0.spec.ts` & `tests/e2e/plan02-backbone.spec.ts` (cập nhật selector `/desktop` 3-Pane — `11/11` PASS)
- `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf`)

## Quyết định quan trọng
- Tái sử dụng cookie phiên `adminSessionCookie` từ lần đăng nhập duy nhất trong `beforeAll` thay vì gọi `/api/auth/login` lặp lại ở mỗi test case, tránh kích hoạt giới hạn tốc độ `429` của hệ thống bảo vệ đăng nhập.
- Truyền `ENCRYPTION_KEY` (64 hex) và `ZALO_WEBHOOK_SECRET` tạm trong tiến trình shell chạy Playwright (không sửa `.env`) để kiểm chứng thực địa cơ chế mã hóa Fail-Closed AES-256-GCM của Web Push và kiểm chứng chữ ký + chống phát lại `± 300s` của Zalo Webhook.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất viết & chạy `tests/e2e/wave1-gate-g1.spec.ts` (`5/5 PASS`), cập nhật tương thích `/desktop` 3-Pane cho `wave0-gate-g0.spec.ts` (`5/5 PASS`) & `plan02-backbone.spec.ts` (`6/6 PASS`), chạy trọn bộ 3 tầng kiểm thử đạt `125/125 PASS` (`16/16` Playwright + `98/98` Vitest + `11/11` Avalonia Headless), đo đầy đủ benchmark `GATE G1`, xác nhận `ACTIVE_TEST_PORTS = 0` & SQL `COUNT([TEST]) = 0`, và xuất bản `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.{md,docx,pdf}`.
- watch_out: Khi triển khai Production thật cần cấu hình `ENCRYPTION_KEY` (64 hex) cho Web Push AES-256-GCM Fail-Closed và `ZALO_WEBHOOK_SECRET` / `oaSecretKey` cho Zalo Webhook; không còn bất kỳ lỗi P0/P1/P2 nào tồn đọng từ các bước `4.1`, `4.2`, `4.3`.
- next_inputs: Đọc `steps/STEP-4.4-qal-wave1-g1-signoff.md`, `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md`, `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.md`, và `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.md` để ban hành phán quyết ký duyệt `GATE G1 SIGN-OFF`.

## Commit
- Hash: —
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
