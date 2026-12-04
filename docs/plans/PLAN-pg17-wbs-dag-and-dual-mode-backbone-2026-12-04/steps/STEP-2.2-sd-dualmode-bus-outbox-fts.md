---
step: 2.2
plan: ../PLAN-MASTER.md
agent: senior-developer
status: todo
completed_at:
deps: ["2.1"]
---

# STEP 2.2 — Triển khai `OpenAPI 3.1`, Hạ tầng Kép `Dual-Mode Bus/Outbox`, Tìm kiếm Tiếng Việt Không Dấu & `Storage Adapter` (`A1-FEAT-02`)

## Input nhận
- `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` và Handoff Payload từ Bước 2.1 (đã có sẵn schema & Prisma client mới).

## Nhiệm vụ
Thực thi `A1-FEAT-02`: xây dựng `src/contracts/*` bằng Zod + endpoint/script sinh `public/openapi.json` & `GET /api/openapi` chuẩn `OpenAPI 3.1` (bọc `withApiAuth` để khớp guard kiểm thử); nâng cấp `src/lib/bus.ts` / `src/lib/realtime-bus.ts` với `IRealtimeBus` (`PostgresListenNotifyBus` ↔ `RedisPubSubBus`); xây dựng `src/lib/durable-queue.ts` dựa trên bảng `TransactionalOutbox` (`FOR UPDATE SKIP LOCKED` + `DigestCoalescer 180s` `EC-09`) nối vào hệ thống thông báo; xây dựng `GET /api/search` tìm kiếm toàn văn tiếng Việt không dấu (`unaccent + tsvector + pg_trgm`, `P95 ≤ 15ms`); xây dựng `src/lib/storage-adapter.ts` (`LocalFsStorageAdapter` ↔ `S3MinioStorageAdapter`); viết Unit Tests `Vitest` và cập nhật `code-graph/CODE-GRAPH.md` + `.pdf` v2.6 (Rule R3).

## Definition of Done
- [ ] `openapi.json` chuẩn `OpenAPI 3.1` phản ánh đầy đủ các contract mới; mọi route mới đều tuân thủ `api-auth-coverage.test.ts`.
- [ ] `IRealtimeBus` và `TransactionalOutbox` (`IDurableJobQueue` + `DigestCoalescer`) hoạt động bền vững trên PostgreSQL 17 mặc định và sẵn sàng chuyển mạch sang Redis qua biến môi trường.
- [ ] `GET /api/search` tìm kiếm tiếng Việt không dấu chính xác và nhanh (`≤ 15ms`), tôn trọng phân quyền dự án của user; `IStorageAdapter` có đủ cả `LocalFs` và `S3Minio`.
- [ ] `npx tsc --noEmit = 0`, `npm run build = 0`, toàn bộ `Vitest` PASS 100%, cập nhật `CODE-GRAPH.md` + `.docx`/`.pdf` v2.6, cập nhật `STEP-2.2` + `PLAN-MASTER.md` + `git commit`.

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
