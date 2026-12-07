---
step: 4.3
plan: ../PLAN-MASTER.md
agent: qa-engineer
status: todo
completed_at: null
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
- [ ] `tests/e2e/wave2-gate-g2.spec.ts` + toàn bộ hồi quy (`G0`, `PLAN-02`, `G1`) + `Vitest` + `dotnet test` đạt **`100%` PASS**.
- [ ] Diễn tập hầm B3 `4 giờ` (`20` updates + `10` ảnh GPS `G009` + `2` chữ ký) đồng bộ `100%` không nhân bản; `TimeLog` `50` concurrent requests `0` trùng; `CSAT ≤ 2 sao` tự `REOPEN < 2s`; `Git PR Webhook < 3s`.
- [ ] SQL đối soát xác nhận **`COUNT([TEST]) = 0`**, dữ liệu gốc toàn vẹn `100%`, `ACTIVE_TEST_PORTS = 0`.
- [ ] Xuất bản `docs/qa/QA-REPORT-wave2-gate-g2-2026-12-07.{md,docx,pdf}` + cập nhật `STEP-4.3` (Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `tests/e2e/wave2-gate-g2.spec.ts`
- `docs/qa/QA-REPORT-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf`)

## Quyết định quan trọng
*(Sẽ ghi nhận sau khi hoàn thành)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Sẽ cập nhật)*
- watch_out: *(Sẽ cập nhật)*
- next_inputs: *(Sẽ cập nhật)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
