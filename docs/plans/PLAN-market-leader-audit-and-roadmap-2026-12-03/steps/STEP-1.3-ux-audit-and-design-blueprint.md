---
step: 1.3
plan: ../PLAN-MASTER.md
agent: ui-ux-designer
status: todo
completed_at:
deps: ["1.2"]
---

# STEP 1.3 — Kiểm toán Chuyên sâu UI/UX Đa nền tảng & Thiết kế Design System Thế hệ mới

## Input nhận
- PRD Chiến lược (`docs/prd/PRD-market-leader-strategy-2026-12-03.md`) và Đặc tả Epics (`docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md`).

## Nhiệm vụ
Kiểm toán toàn diện UI & UX thực tế từ mã nguồn giao diện của 5 loại ứng dụng (Web App Core, Mobile Responsive Web, Desktop Workstation `/desktop` & Electron, Mobile C# Avalonia, Customer Ticket Portal `/portal`), đối chiếu quy chuẩn KZTEK R14 & chuẩn trải nghiệm Linear/Notion/Figma; chỉ rõ Ưu/Nhược điểm UI/UX và thiết kế Kiến trúc Giao diện, Luồng tương tác & Design System nâng cấp cho từng loại ứng dụng.

## Definition of Done
- [ ] Khảo sát trực tiếp `src/app/globals.css`, `src/components/app-shell.tsx`, `src/components/board/*`, `src/app/my-work/*`, `src/app/desktop/*`, `src/app/portal/*`, `mobile/KztekWorkManagement.Mobile/Views/*`.
- [ ] Xuất bản `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` tách rõ phần Kiểm toán Ưu/Nhược điểm UI & UX hiện tại và Thiết kế Cải tiến chi tiết cho từng loại ứng dụng (Information Architecture, Micro-interactions, Keyboard-first UX, Mobile Touch Ergonomics, Accessibility, Design Tokens, tuân thủ R14).
- [ ] Chạy `python scripts/md_to_docx_kztek.py` theo Rule R1 và cập nhật step file (chỉ commit file thuộc bước 1.3; lưu ý bước 1.4 chạy song song nên chỉ cập nhật dòng 1.3 hoặc để Dispatcher đồng bộ `PLAN-MASTER.md` an toàn).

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
