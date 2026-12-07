---
step: 4.4
plan: ../PLAN-MASTER.md
agent: qa-lead
status: todo
completed_at: null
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
- [ ] Tự kiểm chứng độc lập `Vitest`, `dotnet test`, God-Component Guard, CSS Hygiene & SQL `COUNT([TEST]) = 0`.
- [ ] Đối soát `100%` tiêu chí cổng **`GATE G2`** đạt `PASS`, xác nhận **`P0 = P1 = 0`**, ký duyệt **`GO`**.
- [ ] Xuất bản `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.{md,docx,pdf}` + cập nhật `STEP-4.4` (Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf`)

## Quyết định quan trọng
*(Sẽ ghi nhận sau khi hoàn thành)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Sẽ cập nhật)*
- watch_out: *(Sẽ cập nhật)*
- next_inputs: *(Sẽ cập nhật)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
