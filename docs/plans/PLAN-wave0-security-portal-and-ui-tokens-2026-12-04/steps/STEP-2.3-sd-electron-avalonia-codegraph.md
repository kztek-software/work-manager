---
step: 2.3
plan: ../PLAN-MASTER.md
agent: senior-developer
status: todo
completed_at:
deps: ["2.1"]
---

# STEP 2.3 — Cứng hóa Native Electron (`A3`), Sửa Mobile C# Avalonia (`A4`) & Cập nhật `CODE-GRAPH`

## Input nhận
- `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` và Handoff Payload từ Bước 2.1.

## Nhiệm vụ
Thực thi `A3-FEAT-01` (Electron), `A3-UX-01`, `A4-FEAT-01` (Client), `A4-UI-01`, `A4-UX-01` trong `desktop/` và `mobile/`: bật `sandbox: true` + `contextIsolation: true` + whitelist `safeOpenExternal` trong `desktop/main.js` & hoàn thiện System Tray single-instance; xóa mật khẩu ghi cứng trong `LoginView.axaml`, chuyển màu HEX cứng sang `DynamicResource` trong `BrandTokens.axaml`/`AppStyles.axaml`/Views, đồng bộ lời gọi API Mobile với server, sửa lỗi chạm `ListBox` (`GOTCHAS G018`) và dựng project test `KztekWorkManagement.Mobile.HeadlessTests` (`dotnet test` PASS). Sau khi hợp nhất với 2.2, chạy `/verify-pr` và cập nhật `code-graph/CODE-GRAPH.md` + `.pdf` (Rule R3).

## Definition of Done
- [ ] `desktop/main.js` bật `sandbox: true`, `contextIsolation: true`, chặn `100%` giao thức ngoài `http/https/mailto` trong `safeOpenExternal`, đảm bảo single-instance Tray.
- [ ] `mobile/` sạch `100%` mật khẩu ghi cứng, chuyển màu nền cứng sang `DynamicResource`, sửa chạm `ListBox` chuẩn `G018`, `dotnet build` & `dotnet test` trên `HeadlessTests` đạt `0` lỗi / `100% PASS`.
- [ ] Xuất báo cáo `/verify-pr` toàn `PASS` và cập nhật `code-graph/CODE-GRAPH.md` + `.docx`/`.pdf` (Rule R3).
- [ ] Cập nhật `STEP-2.3`.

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
