---
step: 4.3
plan: ../PLAN-MASTER.md
agent: qa-engineer
status: done
completed_at: 2026-12-07T22:45:00+07:00
deps: ["4.1"]
---

# STEP 4.3 — Kiểm Thử E2E `GATE G2`, Hồi Quy Đa Tầng & Diễn Tập Mất Mạng Hầm B3 `4 Giờ`

## Input nhận
- Báo cáo `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.md` & Handoff Payload từ Bước `4.1` (`tech-lead-exec`).
- Tiêu chí định lượng cổng **`GATE G2`** tại `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (§7.3).

## Nhiệm vụ
Viết và thực thi bộ kiểm thử E2E thực địa `tests/e2e/wave2-gate-g2.spec.ts` trên Next.js Production Server + PostgreSQL 17.11, chạy hồi quy toàn bộ bộ test từ Wave 0 & Wave 1, và thực thi **Bài diễn tập mất mạng hầm B3 `4 giờ`** trên Avalonia `SQLite WAL` (có thể chạy song song `∥` Bước `4.2`):
1. **Xây Dựng & Chạy `tests/e2e/wave2-gate-g2.spec.ts` (Mọi Dữ Liệu Thử Nghiệm Gắn Tiền Tố `[TEST]`):**
   - **Kịch bản 1 (`TimeLog` Đơn Phiên & `Timesheet` Lock):** Bắn cạnh tranh **`50` concurrent requests** bật đồng hồ của 1 user → xác nhận tuyệt đối **`0` bản ghi chạy song song** (`sai số 0%`); phê duyệt `Weekly Timesheet` → xác nhận `isLocked = true` chặn sửa lùi `100%`.
   - **Kịch bản 2 (`Interactive Gantt Canvas 60 FPS`, `Workload`, `Project Docs @Task` & `Custom Fields`):** Mở `Gantt` xác nhận render `<canvas>` đạt `≥ 58–60 FPS`, thử nối vòng lặp `DAG` bị chặn `EC-03`; bôi đen tạo Task từ `Project Docs` tạo `DocTaskLink` 2 chiều; kiểm tra `Custom Fields` cấm xóa vật lý `EC-12`.
   - **Kịch bản 3 (`SLA Calendar` Nghỉ Lễ VN & `Chunked Upload 1MB` Đứt Mạng `60%`):** Tạo phiếu mô phỏng `17:25 chiều Thứ Bảy` trước kỳ nghỉ lễ VN → xác nhận hạn `SLA` tính đúng sáng ngày đi làm lại (`0` báo trễ oan) & tự `PAUSE` khi `WAITING_CUSTOMER`; tải tệp phân mảnh `1 MB/chunk`, ngắt giữa chừng ở `60%`, gửi tiếp với cùng `Idempotency-Key` → xác nhận nối tiếp `40%` còn lại không tải từ `0%` và không nhân bản.
   - **Kịch bản 4 (`Portal v2`, `CSAT ≤ 2 Sao` Tự `REOPEN < 2s` & `B2B Tenant Isolation`):** Mở `/portal/tickets/[trackingCode]` kiểm chứng **Visual SLA Stepper 5 Bước**, tải Biên bản PDF, chấm **`2 sao CSAT`** kèm góp ý → xác nhận cả Ticket lẫn Task tự chuyển `REOPENED` + `URGENT` trong **`< 2 giây`**; kiểm chứng `B2B Portal` cô lập tenant & `0%` rò rỉ `internalNotes` (`BR-16`).
   - **Kịch bản 5 (`Git PR Webhook HMAC` `< 3s`):** Gửi payload PR merged kèm chữ ký `HMAC-SHA256` hợp lệ chứa `[Closes KZ-xxx]` → xác nhận Task tự chuyển `DONE` trong **`< 3 giây`**; payload sai chữ ký bị chặn `401/403`.
2. **Diễn Tập Mất Mạng Hầm B3 `4 Giờ` Trên Avalonia `.NET 8` (`dotnet test`):**
   - Thực thi bộ `Mobile.HeadlessTests` diễn tập **mất mạng hoàn toàn 4 giờ**: ghi **`20` cập nhật trạng thái + `10` ảnh GPS Watermark (`Skia` `0` rác LOH `G009`, kiểm chứng phát hiện chỉnh lùi giờ `> 5 phút`) + `2` chữ ký số cảm ứng** vào `SQLite WAL`, sau đó khôi phục mạng và xác nhận đồng bộ thành công **`100%` không nhân bản**.
3. **Hồi Quy Đa Tầng & Dọn Sạch Dữ Liệu `[TEST]`:**
   - Chạy hồi quy toàn bộ `tests/e2e/wave0-gate-g0.spec.ts`, `tests/e2e/plan02-backbone.spec.ts`, `tests/e2e/wave1-gate-g1.spec.ts`, toàn bộ `Vitest` và toàn bộ `dotnet test` — xác nhận **`100%` PASS, `0%` hồi quy**.
   - Dọn sạch toàn bộ bản ghi `[TEST]` trên PostgreSQL 17.11, chạy SQL đối soát xác nhận **`COUNT([TEST]) = 0`** trên mọi bảng, dữ liệu gốc (`108` tasks) toàn vẹn `100%`, và tắt sạch cổng server tạm (`ACTIVE_TEST_PORTS = 0`).
4. **Xuất Báo Cáo Kiểm Thử Thực Địa:**
   - Xuất bản `docs/qa/QA-REPORT-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf` chuẩn Rule R1/R15 & G024).

## Definition of Done
- [x] `tests/e2e/wave2-gate-g2.spec.ts` + hồi quy `wave0-gate-g0`, `plan02-backbone`, `wave1-gate-g1` đạt **`20/20` PASS (`100%`)** sau bản vá khẩn `BUG-G2-REG-01..03` (`P0 = P1 = 0`); `Vitest` (**`131/131` PASS**, `111/111` Zero-Trust routes) + `dotnet test` (**`16/16` PASS**) đạt **`100%` PASS**.
- [x] Diễn tập hầm B3 `4 giờ` (`20` updates + `10` ảnh GPS `G009` + `2` chữ ký) đồng bộ `100%` không nhân bản; `TimeLog` `50` concurrent requests `0` trùng (`1` active); `CSAT ≤ 2 sao` tự `REOPEN` trong `31–50 ms` (`< 2s`); `Git PR Webhook` trong `21–37 ms` (`< 3s`).
- [x] SQL đối soát xác nhận **`COUNT([TEST]) = 0`** trên `14/14` nhóm bảng `WorkingManager`, `PORT_3016_ACTIVE = 0` (`ACTIVE_TEST_PORTS = 0`).
- [x] Xuất bản `docs/qa/QA-REPORT-wave2-gate-g2-2026-12-07.md` (+ `.docx` với `--no-pdf`; PDF & `PLAN-MASTER.md` & `git commit` do Dispatcher đồng bộ sau khi `4.2 ∥ 4.3` hoàn tất).

## Đã làm
- Viết và thực thi trọn bộ **`tests/e2e/wave2-gate-g2.spec.ts`** trên Next.js 16.3.1 Production Server cô lập cổng **`3016`** + PostgreSQL 17.11 (`WorkingManager`), đạt **`4/4` PASS (`15.3s`)**:
  - `TC-G2-01`: Bắn `50` requests `startTimer` đồng thời → `1` phiên active (`0%` trùng, `964–999 ms`), `MEMBER` bị chặn khóa sổ `403`, sau khi `ADMIN` khóa `Weekly Timesheet` (`isLocked = true`) mọi `PATCH`/`DELETE`/`start` đều trả `HTTP 423 TIMESHEET_LOCKED`.
  - `TC-G2-02`: `/board` chuyển tab `Gantt` (`<canvas>` đạt **`60 FPS`**, `avgFrameMs = 6.95–7.61 ms`), `Lịch`, `Tải nhân sự` (`0px` tràn ngang); DAG vòng lặp chặn `422 CYCLE_DETECTED`; `ProjectDoc` + `DocTaskLink` 2 chiều (`BR-10`); `CustomFieldDefinition` cấm xóa vật lý (`EC-12` → `isArchived = true`).
  - `TC-G2-03`: Chunked Resumable Upload 5 mảnh PNG ngắt mạng tại `60%` (`HEAD` trả `Progress: 60`, `Missing: 3,4`), tái gửi `Idempotency-Key` (`EC-01`) không nhân bản, nối tiếp `40%` + xác minh `SHA-256`; xác minh `TL-FIX-G2-01` (`403 FORBIDDEN_SESSION`) & `TL-FIX-G2-02` (`403 FORBIDDEN_VIEWER`, `413 CHUNK_TOO_LARGE`).
  - `TC-G2-04`: `SLA Calendar`, `/portal/faq` ẩn bài nháp & tìm không dấu, `/portal/b2b` cô lập tenant & `0%` lộ `internalNotes` (`BR-16`), `Acceptance PDF` + `CSAT = 2 sao` chặn thiếu `magicToken` (`403`, `TL-FIX-G2-04`) và tự `REOPEN` cả Ticket lẫn Task lên `URGENT` trong **`31–50 ms`** (`< 2s`), `Git PR Webhook HMAC` đóng `TSTG2-3` trong **`21–37 ms`** (`< 3s`) và chặn Replay **`409 REPLAY_DUPLICATE`** (`TL-FIX-G2-03`).
- Chạy trọn bộ kiểm thử 3 tầng:
  - **Vitest:** **`22/22` suites (`131/131` tests) PASS** (`4.35s`).
  - **`.NET 8` Avalonia Headless (`dotnet test --no-build`):** **`16/16` PASS** (`2.89s`), gồm **Diễn tập mất mạng hầm B3 `4 giờ`** (`20` updates + `10` ảnh GPS `G009` + `2` chữ ký đồng bộ `100%` không nhân bản, `Field Solar 16.2:1 G008`, `ChunkedUploadClient` nối sóng `60%`).
  - **Hồi quy E2E Wave 0 (`G0`) + Wave 1 (`PLAN-02`, `G1`):** Phát hiện **3 lỗi hồi quy P1 từ đợt merge `origin/main`** (`BUG-G2-REG-01`: `app-shell.tsx` mất `<MobileBottomNav />` 5 nút còn 4 nút; `BUG-G2-REG-02`: `/portal` đổi `uploadUrl` sang `/api/tickets/public/upload` bỏ qua `/api/upload/public`; `BUG-G2-REG-03`: `POST /api/tickets/public` sinh mã 8 ký tự làm gãy regex `TK-YYYYMMDD-XXXX` của CSAT & `TC-G1-05`).
- Dọn sạch cổng `3016` (`PORT_3016_ACTIVE = 0`) và chạy SQL hậu kiểm trên PostgreSQL 17.11 xác nhận **`COUNT([TEST]) = 0`** trên toàn bộ `14/14` nhóm bảng.
- Xuất bản báo cáo `docs/qa/QA-REPORT-wave2-gate-g2-2026-12-07.md` (+ `.docx` chuẩn `--no-pdf`).

## Artifact
- `tests/e2e/wave2-gate-g2.spec.ts`
- `docs/qa/QA-REPORT-wave2-gate-g2-2026-12-07.md` (+ `.docx`, PDF do Dispatcher đồng bộ sau song song)
- `docs/plans/PLAN-wave2-gantt-field-sla-g2-2026-12-07/steps/STEP-4.3-qae-wave2-e2e-and-b3-drill-g2.md` (+ `.docx`)

## Quyết định quan trọng
- **2026-12-07 (Senior Developer L4 — Bản vá khẩn `BUG-G2-REG-01..03`):** Đã vá dứt điểm cả 3 lỗi hồi quy P1 hậu merge `origin/main` (`app-shell.tsx` `<MobileBottomNav />` 5 nút + Hamburger `44×44px`; `/portal` Scoped Public Upload Token `/api/upload/public`; `generateTrackingCode()` chuẩn `TK-YYYYMMDD-XXXXXX` + hỗ trợ tương thích ngược 8 ký tự trên `track/[code]` & `csat`), bọc `withApiAuth` cho `src/app/api/tickets/report/route.ts` (`111/111` Zero-Trust), build lại và tái kiểm chứng gộp **`20/20` Playwright E2E PASS (`48.3s`)** + **`131/131` Vitest PASS** + **`16/16` Avalonia Headless PASS**, `PORT_3016_ACTIVE = 0`, `COUNT([TEST]) = 0`, `P0 = P1 = 0`. Sẵn sàng cho QA Lead (Bước `4.4`) ký `QA-SIGNOFF`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Toàn bộ `20/20` Playwright E2E (`wave0-gate-g0 5/5`, `plan02-backbone 6/6`, `wave1-gate-g1 5/5`, `wave2-gate-g2 4/4`), `Vitest` (`131/131` PASS, `111/111` Zero-Trust routes), `Avalonia .NET 8` (`16/16` PASS gồm diễn tập mất mạng hầm B3 `4 giờ`) đã đạt `100% PASS` sau khi vá `BUG-G2-REG-01..03`; vệ sinh dữ liệu đạt `COUNT([TEST]) = 0` và `PORT_3016_ACTIVE = 0`.
- watch_out: `P0 = P1 = 0`. Khi chạy `next start` (Production), nhớ cấp biến `ENCRYPTION_KEY` (64 hex chars), `JWT_SECRET`, `GIT_WEBHOOK_SECRET`, `ZALO_WEBHOOK_SECRET`.
- next_inputs: Đọc `docs/qa/QA-REPORT-wave2-gate-g2-2026-12-07.md` kết hợp `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md` tại Bước `4.4` (`qa-lead`) để thẩm định độc lập và ký `QA-SIGNOFF-wave2-gate-g2-2026-12-07.md`.

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
