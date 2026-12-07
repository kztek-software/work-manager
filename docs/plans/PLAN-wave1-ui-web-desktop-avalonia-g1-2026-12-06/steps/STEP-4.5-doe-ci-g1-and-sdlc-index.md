---
step: 4.5
plan: ../PLAN-MASTER.md
agent: devops-engineer
status: todo
completed_at: null
deps: ["4.4"]
---

# STEP 4.5 — Cập Nhật Cổng CI `GATE G1` (`wave1-gate-g1.spec.ts` + Kiểm Soát God-Component), `docs/SDLC-INDEX.md` & `code-graph/CODE-GRAPH.md`

## Input nhận
- `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.md` và Handoff Payload từ Bước 4.4 (`qa-lead`).
- `.github/workflows/ci-gate-g0.yml`, `docs/SDLC-INDEX.md`, `code-graph/CODE-GRAPH.md` v2.8.

## Nhiệm vụ
Khóa cứng thành quả Wave 1 vào đường ống CI/CD và đồng bộ toàn bộ hồ sơ quản trị SDLC (`Rule R1, R3, R8, R13`):
1. **Nâng cấp `.github/workflows/ci-gate-g0.yml` bổ sung cổng `GATE G1`:**
   - Bổ sung chạy tự động `tests/e2e/wave1-gate-g1.spec.ts` song hành cùng `wave0-gate-g0.spec.ts` và `plan02-backbone.spec.ts`.
   - Bổ sung bước kiểm soát tĩnh **God-Component Guard (`< 300 dòng/file`)** chặn merge nếu 5 cụm giao diện đã giải phẫu (`app-shell`, `board-view`, `task-dialog`, `settings`, `users`) phình ngược vượt ngưỡng `300` dòng.
   - Đảm bảo cổng CI tiếp tục kiểm tra `tsc --noEmit`, `npm run build`, `Vitest`, `dotnet test` (4 projects `.NET 8` + `Mobile.HeadlessTests`) và `public/openapi.json` (`0-drift`).
2. **Cập nhật `docs/SDLC-INDEX.md` (giữ nguyên thứ tự 01..17 theo `Rule R13`):**
   - Ghi nhận trọn bộ hồ sơ mới của đợt `Wave 1 — GATE G1` (`TDD`, `REVIEW/STRIDE`, `UX-REFLECTION`, `QA-REPORT`, `QA-SIGNOFF`) và xuất `.docx` + `.pdf`.
3. **Đồng bộ `code-graph/CODE-GRAPH.md` (Rule R3):**
   - Cập nhật mọi điều chỉnh CI/Build/Files phát sinh từ Bước `4.1 → 4.5` vào `code-graph/CODE-GRAPH.md` và xuất `.docx` + `.pdf`.

## Definition of Done
- [ ] `.github/workflows/ci-gate-g0.yml` hợp lệ cú pháp YAML, tích hợp đủ `wave1-gate-g1.spec.ts`, God-Component Guard (`< 300 dòng/file`) và kiểm tra `.NET 8` Avalonia.
- [ ] `docs/SDLC-INDEX.md` cập nhật đầy đủ, giữ đúng chuẩn đánh số `01..17` (Rule R13) và xuất `.docx` + `.pdf`.
- [ ] `code-graph/CODE-GRAPH.md` đồng bộ chính xác với mã nguồn hiện hành và xuất đủ `.docx` + `.pdf` (Rule R1 & R3).
- [ ] Cập nhật `STEP-4.5` (kèm Handoff Payload 3 khóa cho DevOps Lead) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `.github/workflows/ci-gate-g0.yml` (dự kiến)
- `docs/SDLC-INDEX.md` (+ `.docx`, `.pdf`) (dự kiến)
- `code-graph/CODE-GRAPH.md` (+ `.docx`, `.pdf`) (dự kiến)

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
