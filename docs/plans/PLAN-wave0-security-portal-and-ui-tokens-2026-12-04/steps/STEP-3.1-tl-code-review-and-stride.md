---
step: 3.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: todo
completed_at:
deps: ["2.2", "2.3"]
---

# STEP 3.1 — Code Review Toàn diện Wave 0 & Kiểm toán Bảo mật OWASP / STRIDE

## Input nhận
- Toàn bộ mã nguồn & kiểm thử đã triển khai ở Bước 2.1, 2.2, 2.3 kèm `VERIFICATION REPORT` (`/verify-pr`) và `code-graph/CODE-GRAPH.md`.

## Nhiệm vụ
Thực hiện Code Review cuối của Tech Lead trên toàn bộ thay đổi của cả 5 bề mặt ứng dụng (kiểm tra SOLID, Clean Code, Rule R9/R14, `tsc=0`, `dotnet build=0`), đồng thời chạy bắt buộc checklist `/security-audit-stride` (OWASP Top 10 + STRIDE) và xuất bản báo cáo review/bảo mật tại `docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md`.

## Definition of Done
- [ ] Kiểm tra xác nhận `/verify-pr` toàn `PASS` (`tsc --noEmit`, `npm run build`, `Vitest`, `dotnet test`).
- [ ] Xuất bản `docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md` (+ `.docx`, `.pdf`) xác nhận `0` lỗi mức `Critical:` / Required còn mở (nếu phát hiện lỗi nhỏ, yêu cầu sửa hoặc khóa dứt điểm trước khi APPROVE).
- [ ] Cập nhật `STEP-3.1` + `PLAN-MASTER.md` + `git commit`.

## Đã làm


## Artifact
- 

## Quyết định quan trọng


## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: 
- watch_out: 
- next_inputs: 

## Commit
- Hash: 
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
