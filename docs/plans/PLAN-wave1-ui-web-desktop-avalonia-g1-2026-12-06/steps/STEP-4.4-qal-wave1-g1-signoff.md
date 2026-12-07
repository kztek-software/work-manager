---
step: 4.4
plan: ../PLAN-MASTER.md
agent: qa-lead
status: todo
completed_at: null
deps: ["4.2", "4.3"]
---

# STEP 4.4 — Thẩm Định Độc Lập Toàn Bộ Tiêu Chí Cổng `GATE G1` & Ký `QA Release Sign-off` (`Rule R5`)

## Input nhận
- `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md` (Bước 4.1).
- `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.md` (Bước 4.2).
- `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.md` (Bước 4.3).
- Handoff Payload từ Bước `4.2` và `4.3`.

## Nhiệm vụ
Thực thi quyền thẩm định chất lượng độc lập và quyền phủ quyết **`VETO` (`Rule R5`)** của `QA Lead (L3)` đối với toàn bộ tiêu chí đóng cổng **`GATE G1`** (`MASTER-PLAN §7.3`):
1. **Kiểm chứng độc lập các ngưỡng cứng `GATE G1`:**
   - Chạy kiểm chứng nhanh lại bộ kiểm thử cốt lõi (`Vitest`, `dotnet test`), đếm dòng xác nhận 5 cụm God-Components Web `< 300 dòng/file`, và truy vấn SQL trực tiếp trên `PostgreSQL 17 WorkingManager` xác nhận `COUNT([TEST]) = 0` và toàn vẹn dữ liệu.
   - Đối soát định lượng đủ 100% chỉ tiêu `GATE G1`: chuyển góc nhìn ấm `< 50ms` (`P95 ≤ 35ms`), cuộn lưới ảo hóa `60 FPS`, đồng bộ `/board ↔ /desktop` `0%` lệch, đồng bộ 2 chiều `Ticket ↔ Task < 1s`, `100%` chuẩn `KztekComponentAvalonia` (Rule R9) + 6 `UserControl` (§20.4) + `G012`, `0` Emoji/HTML thô, `UX-UI Reflection` 4 trục R1–R4 `PASS`.
2. **Xác nhận kho lỗi mở `P0 = P1 = 0`:** Phủ quyết `VETO / NO-GO` ngay lập tức nếu còn bất kỳ lỗi `P0` hoặc `P1` chưa đóng; chỉ ký **`GO / RELEASE SIGN-OFF APPROVED`** khi `100%` tiêu chí `GATE G1` đạt chuẩn.
3. Xuất bản biên bản `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf` chuẩn Rule R1 & R15).

## Definition of Done
- [ ] Thẩm định độc lập hoàn tất, đối soát đạt `100%` tiêu chí `GATE G1` trong `MASTER-PLAN §7.3`.
- [ ] Xác nhận `P0 = 0`, `P1 = 0`, `COUNT([TEST]) = 0`, không kích hoạt `VETO`.
- [ ] Ký và xuất bản `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.{md,docx,pdf}` + cập nhật `STEP-4.4` (kèm Handoff Payload) + `PLAN-MASTER.md` + `git commit`.

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf`) (dự kiến)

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
