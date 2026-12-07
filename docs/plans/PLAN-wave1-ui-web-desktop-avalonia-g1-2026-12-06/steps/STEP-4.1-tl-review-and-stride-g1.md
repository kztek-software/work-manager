---
step: 4.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: todo
completed_at: null
deps: ["2.2", "2.3", "3.1", "3.2"]
---

# STEP 4.1 — Code Review Toàn Diện, `/verify-pr` & Kiểm Toán Bảo Mật `/security-audit-stride` Cho Toàn Bộ Wave 1 (`GATE G1`)

## Input nhận
- Handoff Payload từ các Bước `2.1`, `2.2`, `2.3`, `3.1`, `3.2`.
- Toàn bộ mã nguồn mới/sửa của `PLAN-03`, `PLAN-04`, `PLAN-05` và `code-graph/CODE-GRAPH.md` v2.8.

## Nhiệm vụ
Thực hiện chốt kiểm duyệt kỹ thuật & bảo mật độc lập của `Tech Lead (L3)` theo **Two-Eyes Principle (`Rule R4`)**:
1. **Code Review toàn diện 5 bề mặt (`A1..A5`):**
   - Kiểm tra ngưỡng giải phẫu 5 God-Components (`< 300 dòng/file`), xác minh đã dọn `825+` dòng `!important` trong `globals.css`.
   - Kiểm tra độ đồng nhất hợp đồng dữ liệu `A1 ↔ A3` (`0%` lệch trường/trạng thái giữa `/board` và `/desktop`).
   - Kiểm tra tuân thủ **Rule R9** (`KztekComponentAvalonia`), **§20.4** (6 `UserControl`, không `DataTemplate` nội tuyến > `30` dòng), **`G012`** (Header ngoài `ScrollViewer`), **Rule R14.1–R14.3** (căn giữa dọc, phím tắt `<kbd>`, cột Auto-Size `*`).
   - Sửa ngay mọi lỗi nghiêm trọng/cứng hóa phát hiện trong vòng review (nếu có) và ghi mã `TL-FIX-*`.
2. **Chạy `/verify-pr` toàn hệ sinh thái:**
   - `npx tsc --noEmit` (`0` lỗi).
   - `npm run build` (`0` lỗi).
   - `npx vitest run` (`100% PASS`, bao gồm kiểm tra `api-auth-coverage.test.ts` khớp đủ 100% API routes).
   - `dotnet test` cho bộ `Mobile.HeadlessTests` (`100% PASS`).
3. **Chạy `/security-audit-stride` (OWASP Top 10 + 6 trục STRIDE):**
   - Trọng tâm kiểm toán 4 bề mặt rủi ro mới của Wave 1:
     1. **`Web Push VAPID` (`POST /api/push/web-subscribe`):** kiểm tra `withApiAuth`, chống SSRF endpoint độc hại, xác thực khóa `p256dh/auth`.
     2. **`Excel/CSV Import-Export`:** chống Formula/CSV Injection (`=`, `+`, `-`, `@`), giới hạn kích thước tệp & số dòng chống DoS/OOM, kiểm soát quyền RBAC dự án (chặn `VIEWER` import).
     3. **`Ticket ↔ Task 2-Way Sync`:** chặn Cross-Project IDOR, không rò rỉ `internalNotes` ra `/portal` (`BR-16`).
     4. **`Zalo Webhook Replay Guard`:** xác minh chữ ký HMAC + cửa sổ thời gian `± 300s` từ chối gói tin phát lại.
4. Xuất bản báo cáo `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md` (+ `.docx`, `.pdf` theo Rule R1).

## Definition of Done
- [ ] Vượt `/verify-pr`: `tsc = 0`, `npm run build = 0`, `Vitest 100% PASS`, `dotnet test 100% PASS`.
- [ ] Vượt `/security-audit-stride`: `10/10` OWASP Top 10 & `6/6` STRIDE đạt `PASS/MITIGATED`, không còn lỗi bảo mật `Critical/High`.
- [ ] Xác nhận định lượng 5 God-Components `< 300 dòng/file`, `0%` lệch `A1 ↔ A3`, `100%` tuân thủ Rule R9 & R14.
- [ ] Xuất bản `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.{md,docx,pdf}` + cập nhật `STEP-4.1` (kèm Handoff Payload) + `PLAN-MASTER.md` + `git commit`.

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md` (+ `.docx`, `.pdf`) (dự kiến)
- Các bản vá cứng hóa `TL-FIX-*` nếu phát sinh (dự kiến)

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
