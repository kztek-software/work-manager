---
step: 2.3
plan: ../PLAN-MASTER.md
agent: senior-developer
status: done
completed_at: 2026-12-07
deps: [2.1]
---

# STEP 2.3 — Backend `PLAN-10`: `No-Code Automation Engine` & `A3` Desktop OS Tools (`Ctrl+Alt+Space`, `Ctrl+Alt+B`, `NSIS/MSI`, WinForms `KztekComponent` R9) (`∥ 2.2`)

## Input nhận
- Handoff Payload từ `STEP-2.1` (Schema PG17 Wave 3 & Prisma Client đã sẵn sàng — KHÔNG chạy lại `prisma generate`).
- `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (§4 & §5: Kiến trúc `PLAN-10` & File Ownership Matrix tách biệt tuyệt đối với Bước `2.2`).
- `desktop/main.js`, `desktop/preload.js`, `desktop/package.json`, `windows-tools/KztekWorkApp.cs`.

## Nhiệm vụ
Thực thi trọn bộ Backend **`PLAN-10`** và công cụ hệ điều hành **`A3 Desktop`** (chạy song song `∥` với Bước `2.2`, tuyệt đối chỉ chỉnh sửa các tệp trong vùng sở hữu `PLAN-10`).

## Definition of Done
- [x] Động cơ `No-Code Automation` (`hopCount ≤ 3`, `12` mẫu) & API `/api/projects/[projectId]/automations/*` + `/api/automations/*` hoàn tất, `100%` bọc `withApiAuth`.
- [x] `desktop/` Electron hỗ trợ đầy đủ `Ctrl+Alt+Space` (`< 100ms`, `680×180px`, `Smart Tokens`), `Ctrl+Alt+B` (`Screen-Clipping Annotator` + `Blur` + PNG Magic Bytes `≤ 3s`) và cấu hình đóng gói `NSIS/MSI`, giữ cứng `sandbox: true` & `contextIsolation: true`.
- [x] `windows-tools/KztekWorkApp.cs` sạch `100%` `node_modules` & `cmd.exe`, dùng chuẩn WinForms `KztekComponent` (Rule R9 & Rule R14.1–R14.2).
- [x] `npx tsc --noEmit = 0`, `npx vitest run tests/unit/wave3-plan10-automation-desktop.test.ts` PASS `10/10` (`100%`), `tests/unit/electron-security.test.ts` PASS `5/5`.
- [x] Cập nhật `STEP-2.3` (kèm Handoff Payload 3 khóa) + xuất `.docx` bằng `md_to_docx_kztek.py` (không sửa `PLAN-MASTER.md` và không `git commit` theo quy tắc chạy song song `2.2 ∥ 2.3`).

## Đã làm
1. **Hợp đồng Zod v4 & Động cơ `No-Code Automation` (`PLAN-10`):**
   - Tạo `src/contracts/wave3-plan10-automation.ts` & `src/contracts/wave3-plan10.ts` định nghĩa lược đồ Zod cho Trigger (`8` loại), Condition (`6` toán tử), Action (`7` loại), CRUD quy tắc, kích hoạt từ mẫu 1 chạm và thực thi `ExecuteAutomationSchema`.
   - Xây dựng `src/lib/automation/engine.ts` (`evaluateCondition`, `evaluateAllConditions`, `evaluateRulePure`, `executeAutomationRulesForEvent`) với luồng `WHEN → LOOP GUARD (hopCount ≤ 3) → IF → THEN`, chặn cứng mọi chuỗi có `hopCount > 3` (trạng thái `LOOP_ABORTED`) và ghi vết đầy đủ vào `AutomationExecutionLog`.
   - Xây dựng `src/lib/automation/templates.ts` với đúng **12 mẫu quy tắc 1 chạm** chuẩn nghiệp vụ KZTEK (QA auto-assign, leo thang SLA, VIP Fast-Track, Checklist triển khai, CSAT ≤ 2 reopen, cảnh báo DAG blocked...).
   - Tạo `7` API routes (`100%` bọc `withApiAuth`, xác thực Zod):
     - `src/app/api/projects/[projectId]/automations/route.ts`, `[ruleId]/route.ts`, `execute/route.ts`
     - `src/app/api/automations/route.ts`, `[ruleId]/route.ts`, `[ruleId]/test/route.ts`, `logs/route.ts`
2. **Công cụ Hệ điều hành `A3 Desktop` (`desktop/*`):**
   - Tạo `desktop/quick-capture.js` & `desktop/quick-capture.html` (`680×180px`, `Smart Tokens` `#DựÁn @NgườiLàm !ƯuTiên ^HạnChót` hỗ trợ tiếng Việt Unicode, `<kbd>Enter</kbd>` lưu & ẩn trả tiêu điểm về cửa sổ cũ, `<kbd>Esc</kbd>` đóng).
   - Tạo `desktop/screen-clipper.js` & `desktop/screen-clipper.html` (`Ctrl+Alt+B`, `desktopCapturer.getSources`, kiểm định `Magic Bytes PNG`, thanh công cụ `Khung đỏ`, `Mũi tên`, `Làm mờ Blur`, `Chữ ghi chú`, `Ctrl+Enter` tạo `BUG ≤ 3s`).
   - Nâng cấp `desktop/main.js` & `desktop/preload.js` đăng ký `globalShortcut` tùy chỉnh (`Ctrl+Alt+Space`, `Ctrl+Alt+B`), giữ cứng `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`, `safeOpenExternal`.
   - Nâng cấp `desktop/package.json` & tạo `desktop/electron-builder.yml` hỗ trợ đóng gói doanh nghiệp `.exe NSIS` và `.msi MSI` (GPO silent install, không cần Node.js trên máy trạm).
3. **Nâng cấp `windows-tools/KztekWorkApp.cs` chuẩn WinForms `KztekComponent` (Rule R9):**
   - Xóa hoàn toàn tham chiếu `node_modules` và `cmd.exe /c node ...`.
   - Tạo `ServerConfigStore` (lưu `%APPDATA%\KztekWork\config.json`, kiểm tra `/api/health`) và hộp thoại `ServerConfigForm` dùng `KztekComponent.Controls` (`KzPanel`, `KzLabel`, `KzTextBox`, `KzButton`, `KzBadge`), căn giữa dọc `TableLayoutPanel` (`Rule R14.1`), phím tắt `Enter`/`Esc`/`F5` (`Rule R14.2`), kèm `windows-tools/KztekWorkApp.csproj`.
4. **Kiểm chứng (`Vitest` & `tsc`):**
   - Viết `tests/unit/wave3-plan10-automation-desktop.test.ts` (`10/10` PASS), hồi quy `tests/unit/electron-security.test.ts` (`5/5` PASS), `npx tsc --noEmit` (`Exit 0`).

## Artifact
- `src/contracts/wave3-plan10-automation.ts`, `src/contracts/wave3-plan10.ts`
- `src/lib/automation/engine.ts`, `src/lib/automation/templates.ts`, `src/lib/automation/index.ts`
- `src/app/api/projects/[projectId]/automations/route.ts`, `src/app/api/projects/[projectId]/automations/[ruleId]/route.ts`, `src/app/api/projects/[projectId]/automations/execute/route.ts`
- `src/app/api/automations/route.ts`, `src/app/api/automations/[ruleId]/route.ts`, `src/app/api/automations/[ruleId]/test/route.ts`, `src/app/api/automations/logs/route.ts`
- `desktop/main.js`, `desktop/preload.js`, `desktop/package.json`, `desktop/electron-builder.yml`, `desktop/quick-capture.js`, `desktop/quick-capture.html`, `desktop/screen-clipper.js`, `desktop/screen-clipper.html`
- `windows-tools/KztekWorkApp.cs`, `windows-tools/KztekWorkApp.csproj`
- `tests/unit/wave3-plan10-automation-desktop.test.ts`

## Quyết định quan trọng
- Lazy-import `prisma` trong `src/lib/automation/engine.ts` (`getPrismaClient()`) để mọi hàm thuần (`evaluateRulePure`, `evaluateCondition`) chạy độc lập trong Vitest mà không cần `DATABASE_URL`.
- Cung cấp song song cả nhóm route `/api/projects/[projectId]/automations/*` và `/api/automations/*` để tương thích tuyệt đối với giao diện `/automations` (Bước `3.1`) lẫn phạm vi dự án.
- Khởi tạo cửa sổ `quickCaptureWindow` và `screenClipperWindow` theo cơ chế tái sử dụng (ẩn/hiện lại `< 100ms`) và bảo toàn `100%` tính tương thích với bài test bảo mật Electron hiện hữu (`electron-security.test.ts`).

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Toàn bộ động cơ `No-Code Automation` (`hopCount ≤ 3`, `12` mẫu 1 chạm), `7` API routes (`withApiAuth` + Zod `wave3-plan10.ts`), công cụ `A3 Desktop` (`Ctrl+Alt+Space`, `Ctrl+Alt+B` + `Blur`, `NSIS/MSI`) và `windows-tools/KztekWorkApp.cs` (`KztekComponent` R9, sạch `node_modules`) đã hoàn tất và qua kiểm chứng `tsc` + `Vitest`.
- watch_out: Bước `4.1` (Tech Lead) cần đăng ký `src/contracts/wave3-plan10.ts` vào `src/contracts/openapi-generator.ts` và cập nhật `tests/unit/api-auth-coverage.test.ts` cho `7` API routes mới; các hàm thuần trong `engine.ts` chặn cứng tại `hopCount > 3` (`LOOP_ABORTED`).
- next_inputs: Bước `3.1` (Junior Dev UI) gọi `GET/POST /api/automations`, `PATCH/DELETE /api/automations/[ruleId]`, `POST /api/automations/[ruleId]/test`, `GET /api/automations/logs` (hoặc bản dự án `/api/projects/[projectId]/automations/*`) để dựng trang Visual Rule Builder & Thư viện 12 mẫu 1 chạm.

## Commit
- Hash: *(Dispatcher sẽ commit sạch sau khi cả cặp `2.2 ∥ 2.3` hoàn tất)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
