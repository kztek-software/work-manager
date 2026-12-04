---
step: 3.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: todo
completed_at:
deps: ["2.2"]
---

# STEP 3.1 — Code Review Toàn diện `PLAN-02` & Kiểm toán Bảo mật Schema / API (`/security-audit-stride`)

## Input nhận
- Toàn bộ mã nguồn, migration PostgreSQL 17, contracts `OpenAPI 3.1` và bộ test từ Bước 2.1 & 2.2 kèm `code-graph/CODE-GRAPH.md` v2.6.

## Nhiệm vụ
Thực hiện Code Review cuối của Tech Lead (SOLID, Clean Code, chống SQL Injection trên `$queryRaw` FTS/`ltree`, chống IDOR chéo dự án trên `TaskDependency` / `GET /api/search` / `GET /api/sync/delta`, hiệu năng truy vấn không N+1), chạy đầy đủ `/verify-pr` (`tsc`, `npm run build`, `Vitest`, `dotnet test`) và kiểm toán `/security-audit-stride`, xuất bản `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md`.

## Definition of Done
- [ ] `/verify-pr` đạt `100% PASS` (`tsc = 0`, `npm run build = 0`, `Vitest`, `dotnet test`).
- [ ] Xuất bản `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md` (+ `.docx`, `.pdf`) xác nhận `0` lỗi `Critical:` / Required còn mở.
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
