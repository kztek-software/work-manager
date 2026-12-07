---
step: 2.3
plan: ../PLAN-MASTER.md
agent: senior-developer
status: todo
completed_at: null
deps: [2.1]
---

# STEP 2.3 — Backend `PLAN-10`: `No-Code Automation Engine` & `A3` Desktop OS Tools (`Ctrl+Alt+Space`, `Ctrl+Alt+B`, `NSIS/MSI`, WinForms `KztekComponent` R9) (`∥ 2.2`)

## Input nhận
- Handoff Payload từ `STEP-2.1` (Schema PG17 Wave 3 & Prisma Client đã sẵn sàng — KHÔNG chạy lại `prisma generate`).
- `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (Kiến trúc `PLAN-10` & File Ownership Matrix tách biệt tuyệt đối với Bước `2.2`).
- `desktop/main.js`, `desktop/preload.js`, `desktop/package.json`, `windows-tools/KztekWorkApp.cs`.

## Nhiệm vụ
Thực thi trọn bộ Backend **`PLAN-10`** và công cụ hệ điều hành **`A3 Desktop`** (chạy song song `∥` với Bước `2.2`, tuyệt đối chỉ chỉnh sửa các tệp trong vùng sở hữu `PLAN-10` theo File Ownership Matrix):
1. **Động cơ `No-Code Automation` (`When – If – Then`, `hopCount ≤ 3`):**
   - Xây dựng `src/lib/automation/engine.ts` & `src/lib/automation/templates.ts` (kèm sẵn **12 mẫu tự động hóa 1 chạm** chuẩn nghiệp vụ KZTEK: chuyển trạng thái, gán người xử lý, cảnh báo SLA, tạo subtask, thông báo Zalo/Web Push).
   - Thực thi cơ chế chống vòng lặp vô hạn **`hopCount ≤ 3`** (truyền ngữ cảnh `hopCount` xuyên chuỗi sự kiện, ghi log trạng thái `SKIPPED_LOOP_GUARD` vào `AutomationExecutionLog` nếu vượt ngưỡng).
   - API CRUD & thực thi thử nghiệm (tất cả bọc `withApiAuth`): `GET/POST /api/automations`, `GET/PATCH/DELETE /api/automations/[ruleId]`, `POST /api/automations/[ruleId]/test`, `GET /api/automations/logs`.
2. **Nâng cấp `desktop/` Electron (`Global Hotkeys`, `Screen-Clipping Annotator` & `NSIS/MSI`):**
   - Đăng ký `globalShortcut` an toàn (hỗ trợ tùy chỉnh tổ hợp phím tránh xung đột, giữ nguyên `sandbox: true` & `contextIsolation: true`):
     - **`Ctrl+Alt+Space`** (`Global Quick-Capture < 100ms`): bật cửa sổ Spotlight (`680 × 180px`) phân tích cú pháp `Smart Tokens` (`#DựÁn`, `@NgườiLàm`, `!ƯuTiên`, `^HạnChót`), nhấn `Enter` lưu nhanh và tự ẩn trả tiêu điểm về cửa sổ cũ.
     - **`Ctrl+Alt+B`** (`Screen-Clipping Annotator ≤ 3s` `US-007`): gọi `desktopCapturer.getSources`, kiểm tra `Magic Bytes PNG`, mở lớp phủ cắt màn hình kèm thanh công cụ vẽ chú thích (`Khung chữ nhật đỏ`, `Mũi tên`, **`Làm mờ Blur` che mật khẩu/dữ liệu nhạy cảm**, `Chữ ghi chú`), nhấn `Ctrl+Enter` tạo ngay `BUG` kèm ảnh & thông số OS/màn hình.
   - Hoàn thiện cấu hình đóng gói doanh nghiệp ký số `.exe NSIS` & `.msi MSI` trong `desktop/package.json` / `desktop/electron-builder.yml` (hỗ trợ triển khai hàng loạt qua Active Directory GPO, chạy độc lập không cần Node.js trên máy trạm).
3. **Gỡ phụ thuộc `node_modules` ở `windows-tools/KztekWorkApp.cs` chuẩn `KztekComponent` (Rule R9):**
   - Xóa bỏ hoàn toàn đoạn mã gọi `cmd.exe /c node ./node_modules/...` trong `windows-tools/KztekWorkApp.cs`.
   - Nâng cấp hộp thoại cấu hình kết nối máy chủ (`ServerUrl` LAN/Cloud + kiểm tra `/api/health`) sang **WinForms sử dụng tối đa thư viện chuẩn `KztekComponent` (tuân thủ nghiêm Rule R9 — `GEMINI.md §20.1`)**.
4. **Kiểm thử Unit (`Vitest`):**
   - Viết `tests/unit/wave3-automation-and-desktop.test.ts` kiểm chứng động cơ `When – If – Then`, chặn vòng lặp `hopCount ≤ 3`, bộ phân tích `Smart Tokens` (`#`, `@`, `!`, `^`), kiểm tra `Magic Bytes PNG`, và xác minh `desktop/main.js` + `windows-tools/KztekWorkApp.cs` sạch `node_modules` & giữ cứng `sandbox: true`.

## Definition of Done
- [ ] Động cơ `No-Code Automation` (`hopCount ≤ 3`, `12` mẫu) & API `/api/automations/*` hoàn tất, bọc `withApiAuth`.
- [ ] `desktop/` Electron hỗ trợ đầy đủ `Ctrl+Alt+Space` (`< 100ms`), `Ctrl+Alt+B` (`Screen-Clipping Annotator` + `Blur` `≤ 3s`) và cấu hình đóng gói `NSIS/MSI`.
- [ ] `windows-tools/KztekWorkApp.cs` sạch `100%` `node_modules` và dùng chuẩn WinForms `KztekComponent` (Rule R9).
- [ ] `npx tsc --noEmit = 0`, `npx vitest run tests/unit/wave3-automation-and-desktop.test.ts` PASS 100%.
- [ ] Cập nhật `STEP-2.3` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `src/lib/automation/*` & `src/app/api/automations/*`
- `desktop/main.js`, `desktop/preload.js`, `desktop/quick-capture/*`, `desktop/screen-clipper/*`, `desktop/electron-builder.yml`
- `windows-tools/KztekWorkApp.cs`
- `tests/unit/wave3-automation-and-desktop.test.ts`

## Quyết định quan trọng
*(Chờ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn tất Bước 2.3)*
- watch_out: *(Điền sau khi hoàn tất Bước 2.3)*
- next_inputs: *(Điền sau khi hoàn tất Bước 2.3)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
