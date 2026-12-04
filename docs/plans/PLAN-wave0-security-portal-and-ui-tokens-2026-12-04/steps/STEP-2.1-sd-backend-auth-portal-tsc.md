---
step: 2.1
plan: ../PLAN-MASTER.md
agent: senior-developer
status: todo
completed_at:
deps: ["1.1"]
---

# STEP 2.1 — Triển khai Backend Auth 61 Routes, Scoped Portal Upload, Mobile APIs & TypeScript Strict

## Input nhận
- `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` và Handoff Payload từ Bước 1.1.

## Nhiệm vụ
Thực thi trọn vẹn `A1-FEAT-01`, `A5-FEAT-01` và phần Backend của `A4-FEAT-01`: khóa xác thực `POST /api/attachments`, xây `Scoped Public Upload Token` (`GET /api/upload/public-token` + `POST /api/upload/public`) và kết nối vào `/portal` khôi phục đính kèm khách hàng, chặn `VIEWER` sửa Ticket, dựng `src/middleware.ts`, bọc `withApiAuth` lên đủ `61/61` routes, fail-fast secrets production, lọc trắng giao thức chặn XSS `[text](javascript:...)` tại `rich-markdown.tsx`, bổ sung `GET` Task detail & `PATCH /api/notifications` cho Mobile, gỡ `ignoreBuildErrors: true` đạt `tsc --noEmit = 0` và viết Unit/API Tests (`Vitest`).

## Definition of Done
- [ ] `61/61` API routes được bảo vệ chuẩn xác (public routes có token/rate-limit rõ ràng, protected routes qua `withApiAuth` + `mustChangePassword`).
- [ ] Upload khách hàng trên `/portal` qua `Scoped Public Upload Token` hoạt động 100%, chặn tệp giả mạo Magic Bytes, `VIEWER` gọi `PATCH /api/tickets/[ticketId]` trả `403`.
- [ ] `rich-markdown.tsx` chặn 100% link `javascript:`/`data:`/`vbscript:`; Mobile APIs (`GET /api/projects/[projectId]/tasks/[taskId]` & `PATCH /api/notifications`) trả `200 OK`.
- [ ] Gỡ `ignoreBuildErrors: true` trong `next.config.ts`, chạy `npx tsc --noEmit` đạt `0` lỗi và `Vitest` suite PASS 100%.
- [ ] Cập nhật `STEP-2.1` + `PLAN-MASTER.md` + `git commit` đúng các file thuộc Bước 2.1.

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
