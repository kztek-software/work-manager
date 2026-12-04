---
step: 1.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: todo
completed_at:
deps: []
---

# STEP 1.1 — Lập Technical Design Doc Chi tiết cho Gói PLAN-01 (Wave 0 / Gate G0)

## Input nhận
- `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (15 gói `A1..A5-FEAT/UI/UX-01`), `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md`, `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md`, `docs/architecture/ADR-002-market-leader-product-roadmap.md`, `code-graph/CODE-GRAPH.md`, và `_workspace/CONTEXT-HINTS.md`.

## Nhiệm vụ
Rà soát `git diff` hiện hữu trên workspace, chạy thử `npx tsc --noEmit` để xác định danh sách lỗi kiểu thực tế, và xuất bản `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` đặc tả chính xác contract API, middleware, ma trận 61 routes `withApiAuth`, `Scoped Public Upload Token`, Design Tokens WCAG AA, Electron Sandbox, Avalonia fixes và ranh giới file cho Phase 2.

## Definition of Done
- [ ] Khảo sát `git diff` hiện tại trên `src/` và chạy `npx tsc --noEmit` để liệt kê chính xác các lỗi kiểu cần xử lý.
- [ ] Xuất bản `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` (+ `.docx`, `.pdf` theo Rule R1).
- [ ] Điền đầy đủ `STEP-1.1` (kèm Handoff Payload 3 key), cập nhật `PLAN-MASTER.md` và `git commit` đúng file thuộc Bước 1.1.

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
