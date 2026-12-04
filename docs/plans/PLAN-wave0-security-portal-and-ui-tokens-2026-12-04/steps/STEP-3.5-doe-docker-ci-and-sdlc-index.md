---
step: 3.5
plan: ../PLAN-MASTER.md
agent: devops-engineer
status: todo
completed_at:
deps: ["3.4"]
---

# STEP 3.5 — Sửa Dockerfile & Docker Healthcheck, Dựng GitHub Actions CI & Khởi tạo Khung 17 SDLC Docs

## Input nhận
- Biên bản `QA-SIGNOFF-wave0-gate-g0-2026-12-04.md` (Bước 3.4) và yêu cầu hạ tầng của `A1-FEAT-01` & Chương 8.2 Master Plan.

## Nhiệm vụ
Sửa `Dockerfile` (`mkdir -p /app/data /app/public/uploads` + `chown -R nextjs:nodejs /app/data /app/public/uploads`) và `docker-compose.yml` (thay `wget` thiếu trên `node:20-bookworm-slim` bằng `node -e "fetch('http://127.0.0.1:3000/api/health')..."`); xây dựng pipeline `.github/workflows/ci-gate-g0.yml` (`tsc --noEmit` + `Vitest` + `Playwright` + `dotnet test`); khởi tạo khung chỉ mục quản lý 17 tài liệu SDLC chuẩn KZTEK (`docs/SDLC-INDEX.md` theo Rule R13); kiểm chứng build production & healthcheck thực tế và viết báo cáo hạ tầng `docs/deploy/INFRA-wave0-docker-and-ci-2026-12-04.md`.

## Definition of Done
- [ ] `Dockerfile` & `docker-compose.yml` sửa dứt điểm lỗi `wget` healthcheck và phân quyền `/app/data`; `.github/workflows/ci-gate-g0.yml` hợp lệ chuẩn cú pháp.
- [ ] Khởi tạo `docs/SDLC-INDEX.md` và `docs/deploy/INFRA-wave0-docker-and-ci-2026-12-04.md` (+ `.docx`, `.pdf`) kèm Rollback Plan đầy đủ.
- [ ] Kiểm chứng `npm run build` & `/api/health` trả `200 OK` (`healthy`), cập nhật `CODE-GRAPH.md`/`.pdf` cho thay đổi infra và commit bước 3.5.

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
