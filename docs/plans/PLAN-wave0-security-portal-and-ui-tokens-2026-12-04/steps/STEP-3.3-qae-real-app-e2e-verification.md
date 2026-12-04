---
step: 3.3
plan: ../PLAN-MASTER.md
agent: qa-engineer
status: todo
completed_at:
deps: ["3.1"]
---

# STEP 3.3 — Kiểm thử Ứng dụng Thật & Bộ E2E Automation (`A2-UX-01`, `A5-UX-01`, API Auth, Avalonia)

## Input nhận
- Mã nguồn đã qua Tech Lead review ở Bước 3.1 và tiêu chí kiểm thử của `PLAN-01` (`Gate G0`).

## Nhiệm vụ
Khởi động ứng dụng thật, viết và thực thi bộ kịch bản kiểm thử tự động `Playwright` cho Công thái học Di động `A2-UX-01` (`≥ 44×44px`, không tràn ngang `360px/390px`) và Cô lập dữ liệu & Upload khách hàng `/portal` `A5-UX-01` (`Scoped Token`, chặn giả mạo Magic Bytes, `0%` lộ `internalNotes`), chạy toàn bộ `Vitest` (`61/61` routes Auth, chặn XSS `javascript:`, chặn `VIEWER` sửa Ticket, Electron `safeOpenExternal`) và `dotnet test` (`Avalonia.Headless`), dọn sạch dữ liệu `[TEST]` sau khi pass.

## Definition of Done
- [ ] Có bộ test tự động thực thi thật trên app đang chạy: `Vitest` + `Playwright` (`A2-UX-01`, `A5-UX-01`) + `dotnet test` toàn bộ `PASS 100%`.
- [ ] Xuất bản `docs/qa/QA-REPORT-wave0-gate-g0-2026-12-04.md` (+ `.docx` với `--no-pdf` khi chạy song song cùng 3.2) kèm log thực thi thực tế mới nhất và dọn sạch test data `COUNT([TEST]) = 0`.
- [ ] Cập nhật `STEP-3.3`.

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
