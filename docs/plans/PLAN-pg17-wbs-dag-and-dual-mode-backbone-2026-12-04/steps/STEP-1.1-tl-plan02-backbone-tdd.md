---
step: 1.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: todo
completed_at:
deps: []
---

# STEP 1.1 — Thiết kế Kỹ thuật Chi tiết (`TDD`) & Schema PostgreSQL 17 Hợp Nhất cho Gói `PLAN-02`

## Input nhận
- `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`A1-FEAT-02`, `A1-FEAT-03`), `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` (`EPIC-01`, `EPIC-11`, `EPIC-12`, `BR-01..03`, `EC-02`, `EC-03`, `EC-09`), `docs/architecture/ADR-002-market-leader-product-roadmap.md` (`DEC-02`), `prisma/schema.prisma` và `code-graph/CODE-GRAPH.md` v2.5.2.

## Nhiệm vụ
Kiểm tra thực tế các PostgreSQL 17 extensions khả dụng trên CSDL `WorkingManager` (`ltree`, `unaccent`, `pg_trgm`), thiết kế `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` đặc tả đầy đủ DDL Migration hợp nhất, thuật toán `Directed DFS` chặn vòng lặp `DAG` & `recomputeAncestorsRollup`, `Field-Level Merge` (`version` + `fieldUpdatedMap`), `OpenAPI 3.1` Zod contracts, `IRealtimeBus` (`PG LISTEN/NOTIFY` ↔ `Redis`), `TransactionalOutbox` + `IDurableJobQueue` (`SKIP LOCKED` + `DigestCoalescer`), Vietnamese FTS và `IStorageAdapter`.

## Definition of Done
- [ ] Kiểm tra thực tế kết nối PostgreSQL 17 & extensions (`ltree`, `unaccent`, `pg_trgm`) trên DB hiện hành để chọn cú pháp SQL/Index chính xác 100%.
- [ ] Xuất bản `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` (+ `.docx`, `.pdf` & sơ đồ kiến trúc `.png` 300 DPI chuẩn Rule R1/R15).
- [ ] Cập nhật `STEP-1.1` (kèm Handoff Payload 3 key) + `PLAN-MASTER.md` + `git commit`.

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
