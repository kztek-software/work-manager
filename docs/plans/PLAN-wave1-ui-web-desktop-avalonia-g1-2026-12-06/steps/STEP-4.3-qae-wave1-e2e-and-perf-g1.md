---
step: 4.3
plan: ../PLAN-MASTER.md
agent: qa-engineer
status: todo
completed_at: null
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
- [ ] `tests/e2e/wave1-gate-g1.spec.ts` cùng toàn bộ regression (`wave0-gate-g0`, `plan02-backbone`, `Vitest`, `dotnet test`) đạt **`100% PASS`**.
- [ ] Tất cả chỉ số định lượng `GATE G1` (chuyển view `< 50ms`, cuộn `60 FPS`, đồng bộ `A1 ↔ A3` `0%` lệch, đồng bộ `Ticket ↔ Task < 1s`) đều có số liệu đo thực tế đạt chuẩn.
- [ ] Hậu kiểm SQL xác nhận `COUNT([TEST]) = 0` trên toàn bộ bảng CSDL.
- [ ] Xuất bản `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.{md,docx,pdf}` + cập nhật `STEP-4.3` (kèm Handoff Payload) + `PLAN-MASTER.md` + `git commit`.

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `tests/e2e/wave1-gate-g1.spec.ts` (dự kiến)
- `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf`) (dự kiến)

## Quyết định quan trọng
*(Sẽ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn thành)*
- watch_out: *(Điền sau khi hoàn thành)*
- next_inputs: *(Điền sau khi hoàn thành)*

## Commit
- Hash: —
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
