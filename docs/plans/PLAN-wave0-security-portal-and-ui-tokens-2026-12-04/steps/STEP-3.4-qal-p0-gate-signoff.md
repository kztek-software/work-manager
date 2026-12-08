---
step: 3.4
plan: ../PLAN-MASTER.md
agent: qa-lead
status: done
completed_at: 2026-12-04 20:06
deps: ["3.2", "3.3"]
---

# STEP 3.4 — Thẩm định Chất lượng P0 & Ký Biên bản QA Release Sign-off (Wave 0)

## Input nhận
- Báo cáo phản biện trực quan `docs/ux-review/UXR-wave0-gate-g0-2026-12-04.md` (Bước 3.2), Báo cáo kiểm thử thực tế `docs/qa/QA-REPORT-wave0-gate-g0-2026-12-04.md` (Bước 3.3) và Báo cáo kiểm toán bảo mật `docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md` (Bước 3.1).

## Nhiệm vụ
Kiểm tra độc lập toàn bộ bằng chứng thực thi (screenshots thật, log `Vitest` / `Playwright` / `Avalonia.Headless`, 3 quy chuẩn UI/UX R14, `P0 = 0`, `P1 = 0`), lập Test Plan & ký biên bản **QA Sign-off** tại `docs/qa/QA-SIGNOFF-wave0-gate-g0-2026-12-04.md` (áp dụng quyền `VETO` cứng Rule R5 nếu bất kỳ chỉ tiêu nào chưa đạt).

## Definition of Done
- [x] Xác nhận `P0 = 0`, `P1 = 0`, 100% tiêu chí chất lượng & UI/UX R14 của `Gate G0` có bằng chứng thực nghiệm.
- [x] Xuất bản `docs/qa/QA-SIGNOFF-wave0-gate-g0-2026-12-04.md` (+ `.docx`, `.pdf`).
- [x] Cập nhật `STEP-3.4` + `PLAN-MASTER.md` + `git commit`.

## Đã làm
1. **Kiểm định độc lập bằng chứng thực thi 3 tầng & kiểm toán bảo mật:** Đối chiếu trực tiếp nhật ký thực thi mới nhất trong `QA-REPORT-wave0-gate-g0-2026-12-04.md` và `REVIEW-wave0-stride-audit-2026-12-04.md`, xác nhận `46/46` bài kiểm thử tự động đạt `PASS 100%` (`Playwright E2E` `5/5` trên máy chủ thật cổng `3011`, `Vitest` `36/36`, `Avalonia.Headless` `5/5`), `tsc --noEmit = 0`, `npm run build` thành công `39/39` trang, OWASP Top 10 đạt `10/10 Pass`, và hậu kiểm dọn dẹp dữ liệu kiểm thử đạt tuyệt đối `COUNT([TEST]) = 0` trong PostgreSQL 17 cùng `0` tệp còn sót tại `portal-quarantine`.
2. **Thẩm định trực quan độc lập bằng mắt (`read_file`) trên mẫu ảnh chụp kết xuất thật:** Mở kiểm tra trực tiếp `9` ảnh chụp Light & Obsidian Dark đại diện đủ 5 bề mặt (`a1-users-table-light-1440x900.png`, `a1-kzconfirm-danger-light-1440x900.png`, `composite-a2-mobile-board-light-dark.png`, `a3-desktop-light-1440x900.png`, `a3-desktop-cancel-modal-dark-1440x900.png`, `composite-a4-avalonia-light-dark.png`, `a5-portal-tracking-light-1440x900.png`, `a5-ticket-drawer-light-1440x900.png`, `a5-ticket-drawer-dark-1440x900.png`), xác nhận tuân thủ `100%` 3 quy chuẩn UI/UX cứng KZTEK (`Rule R14.1` căn giữa dọc, `Rule R14.2` huy hiệu phím tắt `<kbd>`, `Rule R14.3` bảng `users` `100% Auto-Size *` khít `1130px/1130px` tràn `0px`), tương phản WCAG 2.1 AA (`#D14412` = `4.62:1`, `#DC2626` = `4.83:1`, `TicketDrawer` Light = `15.33:1`) và vùng chạm di động `44×44px`.
3. **Soạn thảo Master Test Plan & Ký Biên bản QA Release Sign-off:** Xuất bản `docs/qa/QA-SIGNOFF-wave0-gate-g0-2026-12-04.md` kèm bản `.docx` và `.pdf` chuẩn KZTEK (Rule R1), thiết lập Ma trận Rủi ro (`RISK-G0-01 → 05`), khóa điều kiện bàn giao hạ tầng Nginx `/uploads/` cho Bước 3.5 và phân loại rõ `6` hạng mục tinh chỉnh giao diện phụ (`UI-W0-02 → 07`) sang Backlog `Wave 1`.

## Artifact
- `docs/qa/QA-SIGNOFF-wave0-gate-g0-2026-12-04.md`
- `docs/qa/QA-SIGNOFF-wave0-gate-g0-2026-12-04.docx`
- `docs/qa/QA-SIGNOFF-wave0-gate-g0-2026-12-04.pdf`

## Quyết định quan trọng
- **Không kích hoạt quyền phủ quyết (`Rule R5 — VETO`) và cấp phép `QA SIGN-OFF APPROVED` cho Gói `PLAN-01` (`Wave 0 / Gate G0`):** Toàn bộ lỗi chặn `P0` và `P1` bằng `0`, tỷ lệ hồi quy `0.0%` (`46/46 PASS`), đạt điểm trực quan `9.48/10.0`.
- **Khóa điều kiện tích hợp hạ tầng bắt buộc cho Bước 3.5 (`RISK-G0-01` / `UI-W0-01`):** Tệp mới tải vào `/app/public/uploads/` sau thời điểm `next build` không được tiến trình `next start` (`output: "standalone"`) tự động phục vụ tĩnh; do đó `devops-engineer` ở Bước 3.5 bắt buộc cấu hình volume bền vững + `chown nextjs:nodejs /app/data /app/public/uploads` và quy định rõ khối Reverse Proxy Nginx `location /uploads/ { alias ...; }` kèm 3 header cô lập (`nosniff`, `X-Frame-Options: DENY`, `CSP: default-src 'none'; sandbox`) trong tài liệu triển khai hạ tầng trước khi chuyển sang `S3 / MinIO Presigned Adapter` ở `Wave 1`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất thẩm định độc lập toàn bộ `46/46` bài test tự động 3 tầng (`Playwright 5/5`, `Vitest 36/36`, `Avalonia.Headless 5/5`), `30/30` ảnh chụp thực tế Light/Dark (`9.48/10.0 PASS`), `10/10` hạng mục OWASP/STRIDE, `3/3` quy chuẩn UI/UX KZTEK Rule R14 (`P0 = 0`, `P1 = 0`, `COUNT([TEST]) = 0`) và đã ký phát hành chính thức `docs/qa/QA-SIGNOFF-wave0-gate-g0-2026-12-04.md` (+ `.docx`, `.pdf`). Không cần chạy lại bộ test nghiệp vụ nếu không sửa mã nguồn ứng dụng.
- watch_out: (1) Khép kín điều kiện Sign-off `RISK-G0-01` (`UI-W0-01`): trong `Dockerfile` / `docker-compose.yml` và báo cáo hạ tầng Bước 3.5, bắt buộc tạo & `chown -R nextjs:nodejs /app/data /app/public/uploads` (gồm `portal-quarantine`), gắn volume lưu trữ bền vững và cung cấp cấu hình Reverse Proxy Nginx `location /uploads/` kèm đủ 3 header `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Content-Security-Policy: default-src 'none'; sandbox` để chế độ Next.js `standalone` hiển thị ảnh tải động không bị `404`; (2) Thay healthcheck `wget` thiếu trên `node:20-bookworm-slim` bằng `node -e "fetch('http://127.0.0.1:3000/api/health')..."`; (3) Khởi tạo khung chỉ mục đủ 17 tài liệu SDLC theo thứ tự chuẩn `01 → 17` (`Rule R13`); (4) Tuyệt đối KHÔNG `git add -A` (working tree có thay đổi `.gemini/*` ngoài phạm vi) và KHÔNG `git push`.
- next_inputs: Đọc `docs/qa/QA-SIGNOFF-wave0-gate-g0-2026-12-04.md` (Mục 6.1 Điều kiện bàn giao hạ tầng), `Dockerfile`, `docker-compose.yml`, `docs/tech/TDD-wave0-security-portal-and-ui-tokens-2026-12-04.md` và `code-graph/CODE-GRAPH.md`.

## Commit
- Hash: d25ea8e
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped