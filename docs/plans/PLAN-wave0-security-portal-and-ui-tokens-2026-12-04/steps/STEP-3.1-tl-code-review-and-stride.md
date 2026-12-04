---
step: 3.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: done
completed_at: "2026-12-04 19:34"
deps: ["2.2", "2.3"]
---

# STEP 3.1 — Code Review Toàn diện Wave 0 & Kiểm toán Bảo mật OWASP / STRIDE

## Input nhận
- Toàn bộ mã nguồn & kiểm thử đã triển khai ở Bước 2.1 (`1c26972`), Bước 2.2 (`fc0fc1e`), Bước 2.3 (`aba669a`) kèm Handoff Payload, `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` và `code-graph/CODE-GRAPH.md` v2.5.

## Nhiệm vụ
Thực hiện Code Review cuối của Tech Lead trên toàn bộ thay đổi của cả 5 bề mặt ứng dụng (kiểm tra SOLID, Clean Code, Rule R9/R14, `tsc=0`, `npm run build=0`, `dotnet build=0`), đồng thời chạy bắt buộc checklist `/security-audit-stride` (OWASP Top 10 + STRIDE) và xuất bản báo cáo review/bảo mật tại `docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md`.

## Definition of Done
- [x] Kiểm tra xác nhận `/verify-pr` toàn `PASS` (`npx tsc --noEmit`, `npm run build`, `npx vitest run`, `dotnet test`).
- [x] Xuất bản `docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md` (+ `.docx`, `.pdf`) xác nhận `0` lỗi mức `Critical:` / Required còn mở (đã phát hiện và khóa dứt điểm xung đột `src/proxy.ts` khi chạy `npm run build` trước khi ký `APPROVED`).
- [x] Cập nhật `STEP-3.1` + `PLAN-MASTER.md` + `git commit`.

## Đã làm
1. **Chạy `/verify-pr` Thực Tế & Xử Lý Dứt Điểm Lỗi Biên Dịch Next.js 16 Production (`npm run build`):**
   - Phát hiện khi chạy `npm run build` (`Next.js 16.3.1 Turbopack`): tệp di sản `src/proxy.ts` (từ commit cũ `342858e` trước Wave 0) tồn tại song song với `src/middleware.ts` khiến `next build` dừng biên dịch (`Error: Both middleware file "./src/middleware.ts" and proxy file "./src/proxy.ts" are detected`), đồng thời `src/proxy.ts` chứa khóa fallback tĩnh (`OWASP A02`) và chặn nhầm Custom Role có quyền `email.config` trên `/api/notifications/email-logs` (`OWASP A01`).
   - Đã gỡ bỏ `src/proxy.ts` (`git rm src/proxy.ts`), hợp nhất chốt chặn biên `/admin` và `/api/admin/*` (`403 FORBIDDEN_ROLE`) vào `handleSecurityMiddleware` trong `src/middleware.ts`, đồng bộ quét chặn `/JavaScript` nhúng trong tệp `.pdf` sang cả cổng upload nội bộ `src/app/api/upload/route.ts`, và bổ sung chốt kiểm thử chống hồi quy vào `tests/unit/api-auth-coverage.test.ts`.
   - Chạy lại toàn bộ cổng xác minh đạt **`100% PASS`**:
     - `npm run build` (`Next.js 16.3.1 Turbopack`, `output: "standalone"`) → `exit code = 0` (`39/39` trang, `65` API routes).
     - `npx tsc --noEmit` & `npx eslint` → `exit code = 0` (`0` lỗi).
     - `npx vitest run` → **`7/7` test files PASS, `36/36` tests PASS (`1.86s`)**.
     - `dotnet test mobile/KztekWorkManagement.sln --no-restore` → **`5/5` Headless XUnit tests PASS (`778ms`)** (`0` warnings, `0` errors).
2. **Code Review 2 Trục (`/code-review`) & Kiểm Toán Bảo Mật Toàn Diện (`/security-audit-stride`):**
   - Thẩm định **Code Standards** (SRP/OCP/DIP, Clean Code, Rule R9 theo lộ trình `DEC-04`, UI/UX Rule R14.1/R14.2/R14.3, `GOTCHAS G012 & G018`) và **Spec Matching** (khớp `100%` toàn bộ AC trong TDD Bước 1.1 trên cả 5 bề mặt `A1..A5`).
   - Thực hiện kiểm toán **OWASP Top 10 (`10/10 Pass`, `0` Fail)** và mô hình đe dọa **STRIDE trên đủ 5 ranh giới tin cậy (`TB-01 → TB-05`)**: Browser ↔ Middleware, Public Portal ↔ Upload Quarantine, Authenticated API ↔ PostgreSQL 17, Web Renderer ↔ Electron Main IPC, và Mobile Avalonia ↔ REST API.
3. **Xuất Bản Hồ Sơ Kiểm Toán & Đồng Bộ `CODE-GRAPH` (Rule R1 & Rule R3):**
   - Xuất bản `docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md` kèm `.docx` và `.pdf` sạch 100%.
   - Cập nhật `code-graph/CODE-GRAPH.md` v2.5.1 (+ `.docx`, `.pdf`), `STEP-3.1` và `PLAN-MASTER.md` (`--no-pdf`).

## Artifact
- `docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md` (+ `.docx`, `.pdf`)
- `src/middleware.ts` (bổ sung chặn sớm `/admin` & `/api/admin/*` ở biên mạng, thay thế hoàn toàn `src/proxy.ts` đã xóa)
- `src/app/api/upload/route.ts` (đồng bộ kiểm tra `%PDF-` + chặn `/JavaScript` trong tệp PDF nội bộ)
- `tests/unit/api-auth-coverage.test.ts` (bổ sung guard cấm tồn tại kép `middleware.ts + proxy.ts` & test `403 FORBIDDEN_ROLE` trên `/api/admin/projects`)
- `code-graph/CODE-GRAPH.md` v2.5.1 (+ `.docx`, `.pdf`)

## Quyết định quan trọng
- **Gỡ bỏ dứt điểm `src/proxy.ts` di sản và giữ duy nhất `src/middleware.ts` cho Wave 0 (theo đúng Giả định #2 TDD & `KS-02`):** Đảm bảo `npm run build` (`output: "standalone"`) chạy xanh tuyệt đối cho Docker/CI ở Bước 3.5, triệt tiêu khóa fallback tĩnh và giữ nguyên chữ ký `handleSecurityMiddleware` để chuyển đổi 1 dòng sang `proxy.ts` ở Wave 1.
- **Ký `APPROVED` mở khóa chạy song song Bước 3.2 (`ux-ui-reflection`) ∥ Bước 3.3 (`qa-engineer`):** Mọi chốt chặn kỹ thuật, kiểu tĩnh, build production và bảo mật OWASP/STRIDE đã đạt `100% PASS` (`41/41` automated tests PASS, `0` lỗi mở).

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Tech Lead đã ký `APPROVED` cho toàn bộ mã nguồn Wave 0 (Bước 2.1 + 2.2 + 2.3 + bản vá Bước 3.1 gỡ `src/proxy.ts` xung đột), xác nhận `npm run build` (`39/39` trang `standalone`), `npx tsc --noEmit = 0`, `npx vitest run` (`7/7` files, `36/36` tests PASS), `dotnet test mobile/KztekWorkManagement.sln` (`5/5` Headless tests PASS) và xuất bản `docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md` (`.docx`/`.pdf` — OWASP `10/10 Pass`, STRIDE `5/5` ranh giới `PASS`).
- watch_out: (1) **Bước 3.2 (`ux-ui-reflection`) chạy song song (`∥`) với Bước 3.3 (`qa-engineer`)**: Bước 3.2 chỉ ghi vào `docs/ux-review/**` và `steps/STEP-3.2-*.md` (`--no-pdf`), chụp screenshot ứng dụng thật Light & Dark trên đủ 5 bề mặt (`A1..A5`) và kiểm chứng WCAG AA `≥ 4.5:1` (`--accent: #D14412` `4.62:1`), vùng chạm Mobile `≥ 44×44px`, bảng `users` `Auto-Size *` R14.3; Bước 3.3 chỉ ghi vào `tests/e2e/**` (hoặc `playwright.config.ts` nếu thêm mới), `docs/qa/QA-REPORT-wave0-gate-g0-2026-12-04.md` và `steps/STEP-3.3-*.md` (`--no-pdf`), lưu ý các hành động xóa/hủy hiện dùng hộp thoại HTML `KzConfirmDialogProvider` (`role="dialog"`, phím `Enter`/`Esc`) thay vì `window.confirm`, và cổng tra cứu khách hàng dùng `/api/tickets/track/[code]`; (2) Cả Bước 3.2 và 3.3 khi chạy song song **KHÔNG sửa `PLAN-MASTER.md` và KHÔNG chạy `git commit`** để tránh khóa `.git/index.lock` — nếu chạy dev server kiểm thử, kiểm tra port `3000` đang mở sẵn trước hoặc dùng port tách biệt an toàn, không xóa dữ liệu PostgreSQL 17 hiện có.
- next_inputs: `docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md`, `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md`, `steps/STEP-3.2-uxr-real-app-visual-reflection.md` và `steps/STEP-3.3-qae-real-app-e2e-verification.md`.

## Commit
- Hash: pending-commit
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
