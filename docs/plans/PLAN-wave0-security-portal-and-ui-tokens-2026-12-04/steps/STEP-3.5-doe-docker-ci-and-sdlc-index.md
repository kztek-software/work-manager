---
step: 3.5
plan: ../PLAN-MASTER.md
agent: devops-engineer
status: done
completed_at: 2026-12-04 20:25
deps: ["3.4"]
---

# STEP 3.5 — Sửa Dockerfile & Docker Healthcheck, Dựng GitHub Actions CI & Khởi tạo Khung 17 SDLC Docs

## Input nhận
- Biên bản `QA-SIGNOFF-wave0-gate-g0-2026-12-04.md` (Bước 3.4) và yêu cầu hạ tầng của `A1-FEAT-01` & Chương 8.2 Master Plan.

## Nhiệm vụ
Sửa `Dockerfile` (`mkdir -p /app/data /app/public/uploads` + `chown -R nextjs:nodejs /app/data /app/public/uploads`) và `docker-compose.yml` (thay `wget` thiếu trên `node:20-bookworm-slim` bằng `node -e "fetch('http://127.0.0.1:3000/api/health')..."`); xây dựng pipeline `.github/workflows/ci-gate-g0.yml` (`tsc --noEmit` + `Vitest` + `Playwright` + `dotnet test`); khởi tạo khung chỉ mục quản lý 17 tài liệu SDLC chuẩn KZTEK (`docs/SDLC-INDEX.md` theo Rule R13); kiểm chứng build production & healthcheck thực tế và viết báo cáo hạ tầng `docs/deploy/INFRA-wave0-docker-and-ci-2026-12-04.md`.

## Definition of Done
- [x] `Dockerfile` & `docker-compose.yml` sửa dứt điểm lỗi `wget` healthcheck và phân quyền `/app/data`; `.github/workflows/ci-gate-g0.yml` hợp lệ chuẩn cú pháp.
- [x] Khởi tạo `docs/SDLC-INDEX.md` và `docs/deploy/INFRA-wave0-docker-and-ci-2026-12-04.md` (+ `.docx`, `.pdf`) kèm Rollback Plan đầy đủ.
- [x] Kiểm chứng `npm run build` & `/api/health` trả `200 OK` (`healthy`), cập nhật `CODE-GRAPH.md`/`.pdf` cho thay đổi infra và commit bước 3.5.

## Đã làm
1. **Cứng hóa `Dockerfile`, `docker-compose.yml` & Khép kín điều kiện `RISK-G0-01` bằng `infra/nginx/kztek-work-standalone.conf`:**
   - Cập nhật stage `runner` trong `Dockerfile` tạo sẵn và cấp quyền `mkdir -p /app/data /app/public/uploads/portal-quarantine && chown -R nextjs:nodejs /app/data /app/public/uploads` trước `USER nextjs`, tích hợp `HEALTHCHECK` tự thân bằng Node 20 `fetch('http://127.0.0.1:3000/api/health')`.
   - Đồng bộ `healthcheck` trong `docker-compose.yml` sang `["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]` kèm đủ 2 persistent volumes `uploads-data:/app/public/uploads` & `app-data:/app/data`; xác minh `docker compose config --quiet` trả `Exit Code = 0`.
   - Khởi tạo cấu hình Reverse Proxy chuẩn `infra/nginx/kztek-work-standalone.conf` phục vụ trực tiếp `location /uploads/` từ volume đĩa (khóa `GET/HEAD`, `autoindex off`) kèm đủ 3 header cô lập bảo mật (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Content-Security-Policy: "default-src 'none'; sandbox"`), tắt buffering cho cả 2 luồng SSE (`/api/board/stream`, `/api/projects/*/stream`) và bảo toàn `X-Real-IP` / `X-Forwarded-For`.
2. **Xây dựng Pipeline GitHub Actions CI 3 Tầng (`.github/workflows/ci-gate-g0.yml`):**
   - Thiết lập 3 jobs chạy tự động trên `push` & `pull_request` với quyền tối thiểu `contents: read` và khóa kiểm thử tạm thời `≥ 32` ký tự (`0` lộ khóa thật): (a) `web-security-and-typecheck` (`npm ci` → `prisma generate` → `next typegen` → `tsc --noEmit` → `vitest run` `36` tests → `npm run build`), (b) `playwright-e2e-gate-g0` (`postgres:17-alpine` collation `ICU vi-VN` → `prisma db push` → cài `@playwright/test@1.65.2` & Chrome → `playwright test wave0-gate-g0.spec.ts` `5` kịch bản + kiểm chứng trực tiếp lệnh Node `fetch` healthcheck), (c) `avalonia-mobile-headless` (`.NET 8 SDK` + thư viện `SkiaSharp/Fontconfig` → `dotnet build` & `dotnet test` `5` bài `Avalonia.Headless`).
3. **Kiểm chứng thực tế Build Standalone & Healthcheck Âm/Dương tính:**
   - Chạy `npm run build` thành công `39/39` trang (`0` lỗi TypeScript); chạy lệnh Node `fetch` healthcheck trên cổng đóng `3099` trả đúng `Exit Code = 1`, sau đó bật máy chủ thật `node .next/standalone/server.js` ở `NODE_ENV=production` (`127.0.0.1:3015`) trả `Exit Code = 0` (`{"status":"ok","database":"connected","db":"connected"}`).
4. **Khởi tạo Chỉ mục 17 Tài liệu SDLC (`docs/SDLC-INDEX.md`), Xuất bản Báo cáo Hạ tầng (`INFRA-wave0-docker-and-ci-2026-12-04.md`) & Cập nhật `CODE-GRAPH.md` v2.5.2:**
   - Lập sổ cái quản trị tuần tự `01_VS → 17_Admin_Guide` (`Rule R13 & R15`) kèm lộ trình khóa cổng `Gate G1 / G2 / G3` và sơ đồ trực quan `300 DPI`; xuất bản báo cáo hạ tầng kèm Deploy Checklist & Rollback Plan 4 bước `< 3 phút`; chạy `lint-doc-quality.py --strict` đạt `0 ERROR, 0 WARN` trên cả `.md` và `.docx`; cập nhật `code-graph/CODE-GRAPH.md` lên `v2.5.2` và kết xuất trọn bộ `.docx` + `.pdf` (Rule R1 & R3).

## Artifact
- `Dockerfile`
- `docker-compose.yml`
- `infra/nginx/kztek-work-standalone.conf`
- `.github/workflows/ci-gate-g0.yml`
- `docs/SDLC-INDEX.md` (+ `.docx`, `.pdf`, `docs/images/sdlc-17-docs-gate-roadmap.png`)
- `docs/deploy/INFRA-wave0-docker-and-ci-2026-12-04.md` (+ `.docx`, `.pdf`, `docs/deploy/images/infra-wave0-docker-ci-topology.png`)
- `code-graph/CODE-GRAPH.md` (`v2.5.2` + `.docx`, `.pdf`)

## Quyết định quan trọng
- **Dùng mảng thực thi `CMD ["node", "-e", "fetch(...)"]` cho Docker Healthcheck thay vì cài thêm `wget`/`curl`:** Giữ nguyên ảnh nền tối giản `node:20-bookworm-slim` không phình dung lượng hay mở rộng bề mặt tấn công gói hệ thống, đồng thời tránh lỗi nội suy ký tự `$` của Docker Compose.
- **Tách cấu hình `infra/nginx/kztek-work-standalone.conf` phục vụ trực tiếp `/uploads/` kèm 3 header cô lập cứng (`RISK-G0-01`):** Khắc phục dứt điểm hành vi `404` trên tệp tải động sau `next build` của chế độ `output: "standalone"` mà vẫn khóa chặt thực thi HTML/SVG/JS qua `CSP: default-src 'none'; sandbox` và `X-Content-Type-Options: nosniff`, sẵn sàng trước khi chuyển sang `S3 / MinIO Presigned Adapter` ở `Wave 1`.
- **Cài tường minh `@playwright/test@1.65.2` (`--no-save`) và thư viện `libfontconfig1 / X11` cho SkiaSharp trong `.github/workflows/ci-gate-g0.yml`:** Đảm bảo runner Ubuntu sạch chạy `npm ci` và `dotnet test` không bị thiếu gói trình chạy E2E hoặc thư viện đồ họa native của `Avalonia.Headless`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã cứng hóa xong `Dockerfile` & `docker-compose.yml` (`mkdir + chown` cho `/app/data` và `/app/public/uploads/portal-quarantine`, persistent volumes `app-data` & `uploads-data`, sửa healthcheck sang Node 20 `fetch` kiểm chứng thực tế `Exit 0` khi sống / `Exit 1` khi đóng cổng, `docker compose config` `Exit 0`), tạo `infra/nginx/kztek-work-standalone.conf` khép kín `RISK-G0-01`, dựng `.github/workflows/ci-gate-g0.yml` 3 tầng hợp lệ YAML, khởi tạo `docs/SDLC-INDEX.md` (`01_VS → 17_Admin_Guide`), xuất bản `docs/deploy/INFRA-wave0-docker-and-ci-2026-12-04.md` (+ `.docx`, `.pdf`, `0 ERROR / 0 WARN` trên `lint-doc-quality.py`) và nâng cấp `code-graph/CODE-GRAPH.md` lên `v2.5.2` (+ `.docx`, `.pdf`). Không cần chạy lại build hoặc bộ kiểm thử tự động.
- watch_out: (1) Tại Bước 3.6 (`devops-lead`), cần đối soát độc lập 100% chỉ tiêu định lượng của **Cổng `GATE G0` trong `docs/architecture/ADR-002-market-leader-product-roadmap.md`** và `MASTER-PLAN` Mục 7.3, thẩm định Rollback Plan & cấu hình Nginx `/uploads/`, sau đó xuất bản quyết định nghiệm thu `docs/deploy/DEPLOY-wave0-gate-g0-2026-12-04.md` (+ `.docx`, `.pdf`); (2) Khi viết Markdown có khối lệnh ` ``` `, phải đặt ` ``` ` sát lề trái cột 0 (không thụt đầu dòng trong danh sách) để `md_to_docx_kztek.py` không rò rỉ `DOCX-FENCE-LEAK`, không dùng `<br>` hay `\|` trong bảng và giữ bảng `≤ 6` cột; (3) Khi đóng bước cuối `3.6`, nhớ đổi `status: in_progress → done` và đánh dấu `[x]` dòng artifact cuối trong `PLAN-MASTER.md` rồi xuất cả `.docx` & `.pdf` cho `PLAN-MASTER.md`; tuyệt đối KHÔNG `git add -A` và KHÔNG `git push`.
- next_inputs: Đọc `docs/deploy/INFRA-wave0-docker-and-ci-2026-12-04.md`, `docs/SDLC-INDEX.md`, `Dockerfile`, `docker-compose.yml`, `infra/nginx/kztek-work-standalone.conf`, `.github/workflows/ci-gate-g0.yml`, `docs/qa/QA-SIGNOFF-wave0-gate-g0-2026-12-04.md`, `docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md`, `docs/ux-review/UXR-wave0-gate-g0-2026-12-04.md` và `docs/architecture/ADR-002-market-leader-product-roadmap.md`.

## Commit
- Hash: 7e7c2f2
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
