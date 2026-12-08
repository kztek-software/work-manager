---
step: 4.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: done
completed_at: 2026-12-07
deps: ["2.2", "2.3", "3.1", "3.2"]
---

# STEP 4.1 — Code Review Toàn Diện, `/verify-pr` & Kiểm Toán Bảo Mật `/security-audit-stride` Cho Toàn Bộ Wave 1 (`GATE G1`)

## Input nhận
- Handoff Payload từ các Bước `2.1`, `2.2`, `2.3`, `3.1`, `3.2`.
- Toàn bộ mã nguồn mới/sửa của `PLAN-03`, `PLAN-04`, `PLAN-05` và `code-graph/CODE-GRAPH.md` v2.8.

## Nhiệm vụ
Thực hiện chốt kiểm duyệt kỹ thuật & bảo mật độc lập của `Tech Lead (L3)` theo **Two-Eyes Principle (`Rule R4`)**:
1. **Code Review toàn diện 5 bề mặt (`A1..A5`):**
   - Kiểm tra ngưỡng giải phẫu 5 God-Components (`< 300 dòng/file`), xác minh đã dọn `825+` dòng `!important` trong `globals.css`.
   - Kiểm tra độ đồng nhất hợp đồng dữ liệu `A1 ↔ A3` (`0%` lệch trường/trạng thái giữa `/board` và `/desktop`).
   - Kiểm tra tuân thủ **Rule R9** (`KztekComponentAvalonia`), **§20.4** (6 `UserControl`, không `DataTemplate` nội tuyến > `30` dòng), **`G012`** (Header ngoài `ScrollViewer`), **Rule R14.1–R14.3** (căn giữa dọc, phím tắt `<kbd>`, cột Auto-Size `*`).
   - Sửa ngay mọi lỗi nghiêm trọng/cứng hóa phát hiện trong vòng review (nếu có) và ghi mã `TL-FIX-*`.
2. **Chạy `/verify-pr` toàn hệ sinh thái:**
   - `npx tsc --noEmit` (`0` lỗi).
   - `npm run build` (`0` lỗi).
   - `npx vitest run` (`100% PASS`, bao gồm kiểm tra `api-auth-coverage.test.ts` khớp đủ 100% API routes).
   - `dotnet test` cho bộ `Mobile.HeadlessTests` (`100% PASS`).
3. **Chạy `/security-audit-stride` (OWASP Top 10 + 6 trục STRIDE):**
   - Trọng tâm kiểm toán 4 bề mặt rủi ro mới của Wave 1:
     1. **`Web Push VAPID` (`POST /api/push/web-subscribe`):** kiểm tra `withApiAuth`, chống SSRF endpoint độc hại, xác thực khóa `p256dh/auth`.
     2. **`Excel/CSV Import-Export`:** chống Formula/CSV Injection (`=`, `+`, `-`, `@`), giới hạn kích thước tệp & số dòng chống DoS/OOM, kiểm soát quyền RBAC dự án (chặn `VIEWER` import).
     3. **`Ticket ↔ Task 2-Way Sync`:** chặn Cross-Project IDOR, không rò rỉ `internalNotes` ra `/portal` (`BR-16`).
     4. **`Zalo Webhook Replay Guard`:** xác minh chữ ký HMAC + cửa sổ thời gian `± 300s` từ chối gói tin phát lại.
4. Xuất bản báo cáo `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md` (+ `.docx`, `.pdf` theo Rule R1).

## Definition of Done
- [x] Vượt `/verify-pr`: `tsc = 0`, `npm run build = 0`, `Vitest 100% PASS` (`98/98`), `dotnet test 100% PASS` (`11/11`).
- [x] Vượt `/security-audit-stride`: `10/10` OWASP Top 10 & `6/6` STRIDE đạt `PASS/MITIGATED`, không còn lỗi bảo mật `Critical/High`.
- [x] Xác nhận định lượng 5 God-Components `< 300 dòng/file` (max `256` dòng), `0` `!important` trên `globals.css`, `0%` lệch `A1 ↔ A3`, `100%` tuân thủ Rule R9 (`71` điểm `kz:Kz*`, `0` HTML thô) & R14.
- [x] Xuất bản `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.{md,docx,pdf}` + cập nhật `STEP-4.1` (kèm Handoff Payload) + `PLAN-MASTER.md` + `git commit`.

## Đã làm
1. **Kiểm toán định lượng toàn diện 5 bề mặt (`A1..A5`):** Xác minh 100% file giải phẫu từ 5 God-Components và `ticket-drawer.tsx` đều `≤ 256` dòng/file (`< 280` dòng mục tiêu), `src/app/globals.css` còn đúng `0` khai báo `!important`, `npm run openapi:generate` cho `0` drift trên `public/openapi.json` (`29` schemas, `12` paths), `Mobile.Core` có `18` tệp AXAML `≤ 132` dòng với `71` điểm dùng `kz:Kz*` (`KztekComponentAvalonia` Rule R9) & `0` HTML thô, và `GET /api/tickets/track/[code]` lọc sạch `isInternalOnly` / `internalNotes` (`BR-16`).
2. **Áp dụng 4 bản vá cứng hóa bảo mật (`TL-FIX-G1-01..04`):**
   - `TL-FIX-G1-01` (`src/app/api/projects/[projectId]/tasks/bulk/route.ts`): Chống Cross-Project IDOR trên `sprintId` trong nhánh `action === "RESTORE"`.
   - `TL-FIX-G1-02` (`src/lib/ticket-task-sync.ts`): Bổ sung chốt đối chiếu `projectId` 2 chiều (`syncTicketFromTaskChange` & `syncTaskFromTicketChange`) chặn đồng bộ chéo dự án.
   - `TL-FIX-G1-03` (`src/app/api/integrations/zalo/webhook/route.ts`, `src/lib/zalo/replay-guard.ts`): Đảo thứ tự xác thực chữ ký HMAC/`safeEqual` TRƯỚC khi ghi `Replay Nonce Cache` (chống Pre-Auth Nonce Pollution DoS) và áp trần `MAX_ZALO_NONCE_ENTRIES = 10.000` (FIFO eviction).
   - `TL-FIX-G1-04` (`src/app/api/projects/[projectId]/tasks/export/route.ts`): Áp trần `MAX_XLSX_EXPORT_ROWS = 10.000` (trả `413` gợi ý CSV streaming) chống OOM DoS trên xuất `XLSX`.
3. **Chạy `/verify-pr` thực tế sau vá:** `npx tsc --noEmit` (`Exit 0`), `npm run build` (`Exit 0`, 43/43 static pages), `npx vitest run` (`17/17` files, `98/98` tests PASS), `dotnet build mobile\KztekWorkManagement.sln -c Release` (`0` Warning, `0` Error), `dotnet test --no-build` (`11/11` Avalonia Headless PASS).
4. **Xuất bản báo cáo kiểm duyệt:** Tạo `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.{md,docx,pdf}` với đầy đủ ma trận `10/10` OWASP Top 10 & `6/6` STRIDE và phán quyết **`✅ APPROVED FOR UX-UI REFLECTION & GATE G1 E2E`**.

## Artifact
- `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md` (+ `.docx`, `.pdf`)
- `src/app/api/projects/[projectId]/tasks/bulk/route.ts` (`TL-FIX-G1-01`)
- `src/lib/ticket-task-sync.ts` (`TL-FIX-G1-02`)
- `src/app/api/integrations/zalo/webhook/route.ts` & `src/lib/zalo/replay-guard.ts` (`TL-FIX-G1-03`)
- `src/app/api/projects/[projectId]/tasks/export/route.ts` (`TL-FIX-G1-04`)

## Quyết định quan trọng
- **Phán quyết Two-Eyes (`Rule R4`):** **`✅ APPROVED FOR UX-UI REFLECTION & GATE G1 E2E`** sau khi vá dứt điểm `TL-FIX-G1-01..04` và vượt `100%` cổng `/verify-pr` + `/security-audit-stride`.
- **Thứ tự bảo vệ Zalo Webhook:** Bắt buộc xác thực chữ ký HMAC/secret trước khi cấp phát chỗ trong `Replay Nonce Cache` nhằm loại bỏ hoàn toàn bề mặt Pre-Auth Nonce Pollution DoS.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Toàn bộ mã nguồn Wave 1 (`PLAN-03`, `PLAN-04`, `PLAN-05`), 4 bản vá cứng hóa `TL-FIX-G1-01..04`, kiểm chứng `/verify-pr` (`tsc = 0`, `npm run build = 0`, `98/98` Vitest, `11/11` Avalonia Headless, `0` OpenAPI drift) và kiểm toán `/security-audit-stride` (`10/10` OWASP, `6/6` STRIDE) đã hoàn tất và ĐẠT. Phán quyết: `APPROVED FOR UX-UI REFLECTION & GATE G1 E2E`.
- watch_out: (1) Bước `4.2` (`ux-ui-reflection`) chạy ứng dụng thật, chụp screenshot Light/Dark cho Web (`/board`, `/desktop`, `/tickets`), Mobile Web (`390×844` Bottom Bar 5 nút) và đối chiếu 4 trục R1–R4 (WCAG AA, Rule R14.1–R14.3, `G012`, sạch Emoji/HTML thô); (2) Bước `4.3` (`qa-engineer`) viết & chạy `tests/e2e/wave1-gate-g1.spec.ts` cùng regression `wave0-gate-g0.spec.ts` + `plan02-backbone.spec.ts`, đo benchmark `< 50ms` chuyển góc nhìn, `60 FPS` virtual grid, `0%` lệch `/board ↔ /desktop`, `< 1s` đồng bộ `Ticket ↔ Task` và dọn sạch `COUNT([TEST]) = 0`; (3) Không chạy `npx prisma generate`, chạy `dotnet test mobile/KztekWorkManagement.sln --no-build` trên Windows.
- next_inputs: Đọc `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md`, `steps/STEP-4.2-uxr-wave1-visual-reflection.md` (cho Bước 4.2) và `steps/STEP-4.3-qae-wave1-e2e-and-perf-g1.md` (cho Bước 4.3).

## Commit
- Hash: (cập nhật sau git commit)
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
