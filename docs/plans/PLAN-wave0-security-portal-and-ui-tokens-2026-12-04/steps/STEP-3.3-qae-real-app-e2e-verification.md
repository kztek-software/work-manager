---
step: 3.3
plan: ../PLAN-MASTER.md
agent: qa-engineer
status: done
completed_at: 2026-12-04T19:49:00+07:00
deps: ["3.1"]
---

# STEP 3.3 — Kiểm thử Ứng dụng Thật & Bộ E2E Automation (`A2-UX-01`, `A5-UX-01`, API Auth, Avalonia)

## Input nhận
- Mã nguồn đã qua Tech Lead review & ký `APPROVED` ở Bước 3.1 (`docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md`), tài liệu đặc tả kỹ thuật `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` và tiêu chí nghiệm thu của `PLAN-01` (`Gate G0`).

## Nhiệm vụ
Khởi động ứng dụng thật trên cổng cô lập `http://127.0.0.1:3011`, viết và thực thi bộ kịch bản kiểm thử tự động `Playwright` cho Zero-Trust Middleware (`TC-G0-01`), Cô lập dữ liệu & Upload khách hàng `/portal` `A5-UX-01` (`TC-G0-02`), Công thái học Di động `A2-UX-01` (`TC-G0-03`), Đồng bộ Design Tokens Light/Dark + Bảng `Auto-Size *` R14.3 + `/desktop` `cancelReason` (`TC-G0-04`), và REST API Mobile + CRUD Task (`TC-G0-05`), kết hợp chạy toàn bộ `Vitest` (`36/36`) và `dotnet test` (`Avalonia.Headless` `5/5`), dọn sạch dữ liệu `[TEST]` (`COUNT = 0`) và dừng sạch server cổng `3011`.

## Definition of Done
- [x] Có bộ test tự động thực thi thật trên app đang chạy: `Vitest` (`36/36`) + `Playwright` (`5/5`: `TC-G0-01` → `TC-G0-05`) + `dotnet test` (`5/5`) toàn bộ `PASS 100%` (`46/46 PASS`).
- [x] Xuất bản `docs/qa/QA-REPORT-wave0-gate-g0-2026-12-04.md` (+ `.docx` với `--no-pdf` khi chạy song song cùng 3.2) kèm log thực thi thực tế mới nhất và dọn sạch test data `COUNT([TEST]) = 0`.
- [x] Cập nhật `STEP-3.3` (+ `.docx` với `--no-pdf`).

## Đã làm
1. **Xây dựng hạ tầng Playwright E2E cô lập cổng `3011` (`playwright.config.ts`):** Cấu hình `webServer` tự động khởi chạy máy chủ Next.js `16.3.1` Production tại `http://127.0.0.1:3011` (tách biệt hoàn toàn bộ đếm Rate-Limit RAM khỏi tiến trình của Bước 3.2 trên cổng `3010`), chạy trình duyệt Google Chrome thực tế (`channel: "chrome"`, `workers: 1`) và tự động thu hồi tiến trình sau khi hoàn tất.
2. **Xây dựng & thực thi bộ kiểm thử E2E thực chiến `tests/e2e/wave0-gate-g0.spec.ts` (`5/5 PASS` trong `15.5s`):**
   - **`TC-G0-01` (`64ms`):** Kiểm chứng Zero-Trust Middleware chặn `401 UNAUTHENTICATED` trên `/api/projects`, `/api/attachments`, `/api/tickets`, `/api/admin/projects` kèm đủ 5 OWASP Security Headers (`nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, `X-DNS-Prefetch-Control`), chuyển hướng `307` `/board → /login` và chặn `VIEWER` gọi `/api/admin/projects` (`403 FORBIDDEN_ROLE`).
   - **`TC-G0-02` (`1.4s < 30s`):** Mở thật `/portal`, tải ảnh PNG hợp lệ qua `FileUploadZone` (`Scoped Public Upload Token` → `200 OK`, tệp cách ly tại `portal-quarantine` kèm header `X-Frame-Options: DENY`, `CSP: sandbox`, `nosniff`), chặn giả mạo `.exe` và `.html` đổi đuôi `.png` (`400 INVALID_FILE_SIGNATURE`), tạo phiếu `[TEST] Wave0 Gate G0 Ticket` hoàn tất trong `1.4s`, chặn `VIEWER` sửa Ticket (`403 FORBIDDEN_VIEWER`), xác nhận `GET /api/tickets/track/[code]` đạt `0%` rò rỉ `internalNotes` / bình luận nội bộ / email kỹ sư (`BR-16`) và chặn `GET /api/tickets/[cuid]` ẩn danh (`401`).
   - **`TC-G0-03` (`5.8s`):** Đăng nhập giao diện thật trên khung `390×844` và kiểm tra trên cả `390×844` & `360×800` tại `/my-work` và `/board`: nút Hamburger (`44×44px`), nút Bộ lọc (`44×44px`), bộ chọn lọc (`height = 44px`), chip cột trạng thái (`height ≥ 44px`) và `scrollWidth ≤ innerWidth` (`0px` tràn ngang).
   - **`TC-G0-04` (`3.8s`):** Kiểm chứng đồng bộ kép `data-theme` + class `.dark` trên cả `AppShell` và `/desktop`, bảng `/projects/[id]/users` đạt chuẩn `table-layout: fixed` `100% Auto-Size *` không tràn ngang (Rule R14.3), và luồng chuyển trạng thái `CANCELLED` trên `/desktop` bắt buộc nhập `cancelReason` (`3–1.000` ký tự, chặn chuỗi `"ab"` và lưu `PATCH 200 OK`).
   - **`TC-G0-05` (`140ms`):** Xác thực Bearer JWT thật gọi `GET /api/projects/[projectId]/tasks/[taskId]` (`200 OK` `{ task }`, hết lỗi `405`), `PATCH /api/notifications/[id]` (`200 OK` `{ ok: true, unreadCount }`, hết lỗi `404`) và trọn vòng đời CRUD Task (`CREATE → READ → UPDATE → DELETE → 404`).
3. **Thực thi đồng bộ 2 tầng Unit/Headless & Type-check:**
   - `npx vitest run`: **`7/7` files PASS, `36/36` tests PASS (`1.78s`)**.
   - `dotnet test mobile/KztekWorkManagement.sln --no-build`: **`5/5` Avalonia Headless tests PASS (`730ms`)**.
   - `npx tsc --noEmit`: **`0` lỗi kiểu (`exit code = 0`)**.
4. **Dọn sạch dữ liệu `[TEST]` & Xuất bản báo cáo QA:** Xóa toàn bộ tệp cách ly và bản ghi `[TEST]` / `test_wave0_*@test.internal` theo đúng thứ tự khóa ngoại, đối chiếu độc lập trên PostgreSQL 17 đạt `COUNT([TEST]) = 0` (`tickets: 0, ticket_comments: 0, tasks: 0, projects: 0, notifications: 0, attachments: 0, users: 0, quarantine_files: 0`), xác nhận cổng `3011` đã dừng hoàn toàn và xuất bản `docs/qa/QA-REPORT-wave0-gate-g0-2026-12-04.md` (+ `.docx` với `--no-pdf`).

## Artifact
- `playwright.config.ts`
- `tests/e2e/wave0-gate-g0.spec.ts`
- `docs/qa/QA-REPORT-wave0-gate-g0-2026-12-04.md` (+ `.docx` `--no-pdf`)
- `docs/plans/PLAN-wave0-security-portal-and-ui-tokens-2026-12-04/steps/STEP-3.3-qae-real-app-e2e-verification.md` (+ `.docx` `--no-pdf`)

## Quyết định quan trọng
1. **Khởi tạo tài khoản & dự án kiểm thử cô lập (`test_wave0_admin@test.internal`, `test_wave0_viewer@test.internal`, `TSTG0`) trong `beforeAll`:** Đảm bảo kiểm thử E2E không phụ thuộc mật khẩu tài khoản thật của người dùng, không làm biến động KPI/dữ liệu dự án hiện hữu và cho phép dọn sạch nguyên tử `100%` trong `afterAll` theo đúng quy chuẩn `qa-engineer.md`.
2. **Ghi nhận Non-Blocking Observation cho Wave 1 về phục vụ tệp tĩnh sinh mới sau `next build`:** Trên chế độ `next start` / `standalone` không qua Nginx, Next.js chỉ phục vụ tệp trong `public/` có sẵn lúc biên dịch (mặc dù tệp mới vẫn ghi đúng vào `portal-quarantine` và nhận đủ Header `DENY` + `CSP: sandbox`). Đã ghi nhận rõ trong Mục 5.1 của `QA-REPORT` để Tech Lead / DevOps cấu hình Nginx `alias` hoặc kho đối tượng `S3/MinIO` theo lộ trình Wave 1.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã chạy thực chứng và đạt `PASS 100%` trên toàn bộ `46/46` bài kiểm thử tự động 3 tầng (`Playwright E2E` `5/5` trên máy chủ thật cổng `3011`, `Vitest` `36/36`, `Avalonia Headless xUnit` `5/5`, `tsc --noEmit = 0`), đã dọn sạch `100%` dữ liệu `[TEST]` trong PostgreSQL 17 (`COUNT = 0`) & thư mục `portal-quarantine`, đồng thời đã dừng sạch tiến trình cổng `3011`.
- watch_out: Bước 3.3 chạy song song với Bước 3.2 nên mới xuất `.docx` (`--no-pdf`) cho `QA-REPORT` và `STEP-3.3` — Dispatcher hoặc Bước 3.4/3.5 nhớ xuất bổ sung `.pdf` sau khi hợp nhất song song; lưu ý ghi nhận Non-Blocking Mục 5.1 trong `QA-REPORT` về cấu hình Nginx/Reverse Proxy hoặc Streaming Route cho thư mục `/uploads/` trên bản `standalone` ở Bước 3.5 / Wave 1.
- next_inputs: `docs/qa/QA-REPORT-wave0-gate-g0-2026-12-04.md`, `playwright.config.ts`, `tests/e2e/wave0-gate-g0.spec.ts` (chuyển giao cho Bước 3.4 — `qa-lead` thẩm định độc lập & ký Gate G0 Sign-off cùng kết quả Bước 3.2).

## Commit
- Hash: Chờ Dispatcher hợp nhất song song Bước 3.2 ∥ Bước 3.3
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
