---
step: 3.4
plan: ../PLAN-MASTER.md
agent: devops-engineer
status: todo
completed_at:
deps: ["3.3"]
---

# STEP 3.4 — Cấu hình `docker-compose.yml` Đa Chế độ (`Dual-Mode Profiles`), Cập nhật CI & `SDLC-INDEX`

## Input nhận
- Biên bản `QA-SIGNOFF-plan02-backbone-2026-12-04.md` (Bước 3.3) và kiến trúc Dual-Mode trong `TDD-plan02`.

## Nhiệm vụ
Nâng cấp `docker-compose.yml` và `.env.example` hỗ trợ rõ ràng 2 chế độ vận hành (`REALTIME_ADAPTER=postgres` / `QUEUE_ADAPTER=postgres` mặc định không cần Redis cho On-Premise 1 máy chủ, và service `redis:7-alpine` dưới profile tùy chọn `cloud-ha` + biến `S3_*` cho MinIO/S3); cập nhật `.github/workflows/ci-gate-g0.yml` chạy cả bài E2E `plan02-backbone.spec.ts` + kiểm tra `openapi.json`; cập nhật `docs/SDLC-INDEX.md` và `code-graph/CODE-GRAPH.md` (+ `.docx`, `.pdf`) cùng tài liệu hạ tầng `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md` (kèm SQL Rollback script an toàn).

## Definition of Done
- [ ] `docker compose config` và `docker compose --profile cloud-ha config` đều hợp lệ `Exit Code = 0`.
- [ ] `.github/workflows/ci-gate-g0.yml` bao phủ đầy đủ migration & E2E của cả Wave 0 và `PLAN-02`.
- [ ] Xuất bản `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md`, cập nhật `docs/SDLC-INDEX.md` & `CODE-GRAPH.md` (+ `.docx`, `.pdf`), cập nhật `STEP-3.4` + `PLAN-MASTER.md` + `git commit`.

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
