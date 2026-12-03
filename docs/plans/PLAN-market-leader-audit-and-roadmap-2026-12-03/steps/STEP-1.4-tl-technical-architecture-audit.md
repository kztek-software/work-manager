---
step: 1.4
plan: ../PLAN-MASTER.md
agent: tech-lead
status: todo
completed_at:
deps: ["1.2"]
---

# STEP 1.4 — Kiểm toán Toàn diện Kiến trúc Kỹ thuật, Bảo mật, Hiệu năng & Đề xuất Kiến trúc Đích

## Input nhận
- PRD Chiến lược (`docs/prd/PRD-market-leader-strategy-2026-12-03.md`), Đặc tả Epics (`docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md`), `code-graph/CODE-GRAPH.md` và báo cáo lịch sử `docs/architecture/ARCH-AUDIT-system-2026-11-02.md`.

## Nhiệm vụ
Kiểm toán thực tế codebase hiện tại (tháng 12/2026 — sau khi đã có G0 Security fixes và Task Lifecycle `CANCELLED`/`startedAt`), xác nhận chính xác hạng mục nào đã giải quyết và hạng mục nào còn tồn đọng/nợ kỹ thuật (`CONFIRMED` kèm `file:line`), đánh giá OWASP/STRIDE, khả năng mở rộng CSDL/Realtime/Queue/Search/AI, độ lệch kiến trúc Desktop (`desktop/` + `windows-tools/`) & Mobile (`mobile/` Rule R9/R20.4), và thiết kế Kiến trúc Đích đạt chuẩn Enterprise SaaS/On-Premise số 1 thị trường.

## Definition of Done
- [ ] Kiểm tra trực tiếp mã nguồn `src/`, `prisma/schema.prisma`, `desktop/`, `windows-tools/`, `mobile/`, `Dockerfile`, `docker-compose.yml` với dẫn chứng `file:line` chính xác.
- [ ] Xuất bản `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md` đầy đủ: Ưu điểm kỹ thuật hiện có, Nhược điểm/Rủi ro bảo mật – hiệu năng – kiến trúc còn tồn tại, Kiến trúc Đích (Realtime WebSocket/Redis, Outbox Queue, Full-Text + Vector Search pgvector cho AI, Offline-first Sync cho Mobile/Desktop, chuẩn hóa `KztekComponentAvalonia` R9).
- [ ] Chạy `python scripts/md_to_docx_kztek.py` theo Rule R1 và cập nhật step file + git commit đúng file thuộc bước 1.4.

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
