---
step: 2.1
plan: ../PLAN-MASTER.md
agent: senior-developer
status: todo
completed_at: null
deps: ["1.1"]
---

# STEP 2.1 — Xây `KzUI Primitives`, Gỡ `!important`, Dựng `Normalized Store + IndexedDB < 50ms` & Giải Phẫu 5 God-Components (`A1-UI-02` + `A1-UX-02` Lõi)

## Input nhận
- `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` và Handoff Payload từ Bước 1.1 (`tech-lead-exec`).
- `code-graph/CODE-GRAPH.md` v2.7 (Rule R2).

## Nhiệm vụ
Thực thi phần lõi kiến trúc giao diện Web của gói `PLAN-03`:
1. **Bộ `KzUI Primitives` (`src/components/ui/kz-*.tsx`):** Xây dựng bộ thành phần nhẹ chuẩn KZTEK (`KzDrawer`, `KzModal`, `KzCombobox`, `KzToast`, `KzBadge`) tuân thủ `100%` Rule R14.1 (mọi nút/huy hiệu/icon+chữ căn giữa dọc) và Design Tokens Light/Dark WCAG AA, thay thế dần các dialog PrimeReact nặng nề.
2. **Dọn sạch `825+` dòng `!important` trong `src/app/globals.css`:** Khử các khối ghi đè `!important` cũ, giảm dung lượng gói CSS chính `≥ 35%`, bảo toàn nguyên vẹn chế độ Sáng (`#D94814`) & Obsidian Dark (`.dark`).
3. **Nâng cấp `src/lib/tab-cache.ts` thành `Normalized Client Store + IndexedDB < 50ms`:** Lưu chuẩn hóa theo bảng thực thể (`tasksById`, `projectsById`, `dependenciesByTaskId`, `sprintIds`), đồng bộ vi sai nối trực tiếp `GET /api/sync/delta` & luồng SSE `/api/board/stream`, hỗ trợ cập nhật lạc quan (optimistic update), hoàn tác `Undo` và xử lý xung đột `HTTP 409 FIELD_CONFLICT`.
4. **Giải phẫu trọn vẹn 5 God-Components thành các module con `< 280 dòng/file`:**
   - `src/components/app-shell.tsx`
   - `src/app/board/board-view.tsx`
   - `src/components/tasks/task-dialog.tsx` (hoặc vị trí hiện hữu theo TDD)
   - `src/app/settings/page.tsx`
   - `src/app/users/page.tsx`
   Bảo đảm mọi file sau khi tách đều `< 280 dòng` (ngưỡng kiểm định `< 300 dòng/file`), tái sử dụng được cho cả `/board` và `/desktop`, kèm bộ Unit Tests `Vitest` cho `Normalized Store + IndexedDB`.

## Definition of Done
- [ ] `KzUI Primitives` (`KzDrawer`, `KzModal`, `KzCombobox`, `KzToast`, `KzBadge`) hoàn thiện, căn giữa dọc chuẩn Rule R14.1 ở cả Light & Dark Mode.
- [ ] Dọn sạch `825+` dòng `!important` trong `src/app/globals.css`, không làm vỡ giao diện hiện hữu.
- [ ] `Normalized Store + IndexedDB` đồng bộ vi sai mượt qua `GET /api/sync/delta` & SSE, vượt Unit Tests `Vitest` 100%.
- [ ] Toàn bộ 5 cụm God-Components đã tách gọn `< 280 dòng/file` (xác minh bằng đếm dòng thực tế); `npx tsc --noEmit` báo `0` lỗi và `npx vitest run` PASS 100%.
- [ ] Cập nhật `STEP-2.1` (kèm Handoff Payload 3 khóa cho Bước `2.2`, `2.3`, `3.1`) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `src/components/ui/kz-*.tsx` (dự kiến)
- `src/app/globals.css` (dự kiến)
- `src/lib/tab-cache.ts` & các module store/IndexedDB (dự kiến)
- Các module con sau giải phẫu 5 God-Components `< 280 dòng/file` (dự kiến)
- `tests/unit/normalized-store.test.ts` (dự kiến)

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
