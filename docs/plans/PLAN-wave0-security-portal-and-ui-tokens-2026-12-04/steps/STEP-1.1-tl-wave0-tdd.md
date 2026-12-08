---
step: 1.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: done
completed_at: "2026-12-04 18:27"
deps: []
---

# STEP 1.1 — Lập Technical Design Doc Chi tiết cho Gói PLAN-01 (Wave 0 / Gate G0)

## Input nhận
- `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (15 gói `A1..A5-FEAT/UI/UX-01`), `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md`, `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md`, `docs/architecture/ADR-002-market-leader-product-roadmap.md`, `code-graph/CODE-GRAPH.md`, và `_workspace/CONTEXT-HINTS.md`.

## Nhiệm vụ
Rà soát `git diff` hiện hữu trên workspace, chạy thử `npx tsc --noEmit` để xác định danh sách lỗi kiểu thực tế, và xuất bản `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` đặc tả chính xác contract API, middleware, ma trận 61 routes `withApiAuth`, `Scoped Public Upload Token`, Design Tokens WCAG AA, Electron Sandbox, Avalonia fixes và ranh giới file cho Phase 2.

## Definition of Done
- [x] Khảo sát `git diff` hiện tại trên `src/` và chạy `npx tsc --noEmit` để liệt kê chính xác các lỗi kiểu cần xử lý.
- [x] Xuất bản `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` (+ `.docx`, `.pdf` theo Rule R1).
- [x] Điền đầy đủ `STEP-1.1` (kèm Handoff Payload 3 key), cập nhật `PLAN-MASTER.md` và `git commit` đúng file thuộc Bước 1.1.

## Đã làm
- Thực hiện kiểm tra thực địa đầy đủ trước thiết kế:
  1. Chạy `git status --short` & `git diff src/`: xác định chính xác **7 tệp API route** đang có thay đổi unstaged hợp lệ (`src/app/api/attachments/[id]/route.ts`, `src/app/api/attachments/route.ts`, `src/app/api/board/route.ts`, `src/app/api/projects/[projectId]/tasks/[taskId]/{attachments,comments,subtasks,subtasks/[subtaskId]}/route.ts`) cùng `src/generated/prisma/*` (`startedAt`, `cancelledAt`, `cancelReason`) để chỉ định bảo toàn 100% ở Bước 2.1.
  2. Chạy `npx next typegen` & `npx tsc --noEmit`: xác nhận baseline hiện tại đạt `0` lỗi kiểu, đồng thời phát hiện ràng buộc kiểu nghiêm ngặt `RouteHandlerConfig<Route>` trong `.next/types/validator.ts` của Next.js `16.3.1` và thiết kế generic `RouteParamsContext<P>` trong `src/lib/api-guard.ts` để giữ `tsc = 0` khi gỡ `ignoreBuildErrors: true`.
  3. Kiểm tra tài liệu nội bộ Next.js `16.3.1` (`node_modules/next/dist/docs/.../middleware.md` & `build/index.js`), quét toàn bộ **61/61 tệp `route.ts`** hiện hữu, quét đệ quy phát hiện chính xác **35 lời gọi `confirm()`/`alert()` trên 17 tệp UI**, phát hiện thêm mật khẩu mặc định ghi cứng trong `LoginViewModel.cs:34-35`, và xác minh `KztekComponentAvalonia.csproj` trên máy đang dùng `Avalonia 12.1.2` (lệch major với `Mobile.csproj` `Avalonia 11.0.10`).
- Thiết kế và vẽ 2 sơ đồ kiến trúc `.png` độ phân giải `300 DPI` (`5.75" × 4.85"` và `5.75" × 4.30"`, tuân thủ cứng Rule R15 `≤ 5.8" × 5.5"`): `wave0-zero-trust-middleware-and-upload-flow.png` và `wave0-phase2-parallel-file-boundaries.png`.
- Xuất bản trọn bộ `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` (+ `.docx`, `.pdf`) bao phủ: `ASSUMPTIONS` + `Goals/Non-Goals`, kiến trúc `src/middleware.ts` + fail-fast secrets an toàn cho `next build`, ma trận đủ `61/61` routes hiện hữu + `4` routes mới (`= 65` endpoints), đặc tả `Scoped Public Upload Token` + `Magic Bytes` + `portal-quarantine`, khử XSS `rich-markdown.tsx`, mở 2 API Mobile (`405 → 200`, `404 → 200`), Design Tokens WCAG AA, Electron Sandbox, Avalonia fixes và **Bảng khóa ranh giới file 0.0% xung đột giữa Bước 2.1, 2.2 và 2.3**.

## Artifact
- `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md`
- `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.docx`
- `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.pdf`
- `docs/tech/images/wave0-zero-trust-middleware-and-upload-flow.png`
- `docs/tech/images/wave0-phase2-parallel-file-boundaries.png`

## Quyết định quan trọng
- **Tách `src/lib/auth-edge.ts` & dùng `src/middleware.ts` duy nhất trong Wave 0:** Next.js `16.3.1` ném lỗi build nếu có đồng thời `middleware.ts` và `proxy.ts`; giữ duy nhất `src/middleware.ts` (đúng `KS-02` & `PLAN-MASTER`) không kéo theo `pg`/`prisma` native.
- **Lazy Memoized Secret Getters + `isNextBuildPhase()`:** Chặn đứng khóa mặc định `AUTH_SECRET` / `ENCRYPTION_KEY` khi chạy runtime production nhưng không làm gãy `next build` tĩnh trong Docker/CI, đồng thời cache `32-byte` key để `scryptSync` chỉ chạy 1 lần duy nhất.
- **Hỗ trợ cả `POST` và `GET` trên `/api/upload/public-token` + Tách `/api/tickets/track/[code]`:** Khóa hẳn `/api/tickets/[ticketId]` nội bộ sau `withApiAuth` (chặn `VIEWER` sửa trả `403`), đưa tra cứu và phản hồi khách hàng sang `/api/tickets/track/[code]` chỉ nhận mã `TK-...` để triệt tiêu IDOR theo CUID.
- **Giữ đồng nhất `Avalonia 11.0.10` cho `Mobile.csproj` & `HeadlessTests.csproj` ở Wave 0:** Tránh xung đột nhị phân với `KztekComponentAvalonia` (`Avalonia 12.1.2`) trên máy; nâng cấp đồng bộ Solution 4 projects lên `12.1.2` ở Wave 1 theo đúng `ADR-002 (DEC-04)`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã kiểm kê xong toàn bộ 61/61 tệp `src/app/api/**/route.ts`, đã kiểm tra `git diff src/` và `npx next typegen && npx tsc --noEmit` (`= 0` lỗi nền), đã phân tích `DomainServices.cs` của Mobile — KHÔNG cần khảo sát lại từ đầu, đọc thẳng Mục 2, 3, 4 và Bảng Ranh giới File Mục 5.3 trong `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md`.
- watch_out: (1) TUYỆT ĐỐI bảo toàn logic `$transaction` + `Activity` + `TASK_INCLUDE` đang nằm unstaged trên 7 tệp API (`attachments/[id]`, `attachments`, `board`, và 4 tệp dưới `projects/[projectId]/tasks/[taskId]/...`), chỉ bọc thêm `withApiAuth` và khóa nhánh `projectId`/`ticketId` của `POST /api/attachments`; (2) Dùng `RouteParamsContext<P>` khớp chính xác tên tham số thư mục `[...]` để không vỡ `.next/types/validator.ts` khi gỡ `ignoreBuildErrors: true`; (3) Hỗ trợ cả `POST` và `GET` trên `/api/upload/public-token`, kiểm tra `isNextBuildPhase()` trong fail-fast secrets, chỉ chạm đúng tập file của Bước 2.1 (Mục 5.3 TDD) và KHÔNG stage `.gemini/*` hay `desktop/`/`mobile/`.
- next_inputs: `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` (Mục 2.1–2.3 cho `middleware.ts` + 65 API routes, Mục 3.1–3.4 cho `Scoped Public Upload Token` + `attachments/tickets` + XSS `rich-markdown.tsx` + 2 API Mobile `GET .../tasks/[taskId]` & `PATCH /api/notifications/[notificationId]`, Mục 4.1 cho `next.config.ts` & 4 bộ test `Vitest`, Mục 5.3 cho khóa ranh giới file).

## Commit
- Hash: 13eb455
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped