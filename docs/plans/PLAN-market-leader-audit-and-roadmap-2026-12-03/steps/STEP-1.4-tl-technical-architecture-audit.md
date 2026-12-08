---
step: 1.4
plan: ../PLAN-MASTER.md
agent: tech-lead
status: done
completed_at: 2026-12-04 01:01
deps: ["1.2"]
---

# STEP 1.4 — Kiểm toán Toàn diện Kiến trúc Kỹ thuật, Bảo mật, Hiệu năng & Đề xuất Kiến trúc Đích

## Input nhận
- PRD Chiến lược (`docs/prd/PRD-market-leader-strategy-2026-12-03.md`), Đặc tả Epics (`docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md`), `code-graph/CODE-GRAPH.md` và báo cáo lịch sử `docs/architecture/ARCH-AUDIT-system-2026-11-02.md`.

## Nhiệm vụ
Kiểm toán thực tế codebase hiện tại (tháng 12/2026 — sau khi đã có G0 Security fixes và Task Lifecycle `CANCELLED`/`startedAt`), xác nhận chính xác hạng mục nào đã giải quyết và hạng mục nào còn tồn đọng/nợ kỹ thuật (`CONFIRMED` kèm `file:line`), đánh giá OWASP/STRIDE, khả năng mở rộng CSDL/Realtime/Queue/Search/AI, độ lệch kiến trúc Desktop (`desktop/` + `windows-tools/`) & Mobile (`mobile/` Rule R9/R20.4), và thiết kế Kiến trúc Đích đạt chuẩn Enterprise SaaS/On-Premise số 1 thị trường.

## Definition of Done
- [x] Kiểm tra trực tiếp mã nguồn `src/`, `prisma/schema.prisma`, `desktop/`, `windows-tools/`, `mobile/`, `Dockerfile`, `docker-compose.yml` với dẫn chứng `file:line` chính xác.
- [x] Xuất bản `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md` đầy đủ: Ưu điểm kỹ thuật hiện có, Nhược điểm/Rủi ro bảo mật – hiệu năng – kiến trúc còn tồn tại, Kiến trúc Đích (Realtime WebSocket/Redis, Outbox Queue, Full-Text + Vector Search pgvector cho AI, Offline-first Sync cho Mobile/Desktop, chuẩn hóa `KztekComponentAvalonia` R9) kèm 3 sơ đồ kiến trúc `.png` 300 DPI.
- [x] Chạy `python scripts/md_to_docx_kztek.py ... --no-pdf` theo Rule R1 cho nhánh chạy song song và cập nhật đầy đủ step file (`Commit: pending-sync` chờ Dispatcher đồng bộ sau khi nhánh `1.3 ∥ 1.4` hoàn tất).

## Đã làm
1. **Kiểm toán đối chiếu Delta (`11/2026 → 12/2026`) với dẫn chứng `CONFIRMED` `file:line` trên toàn bộ kho mã:**
   - Xác nhận rõ các hạng mục G0 & Lifecycle đã xanh (`scryptAsync` tại `src/lib/auth.ts:7,16-33`, Cookie `httpOnly: true` tại `src/lib/auth.ts:99`, `tokenVersion` tại `prisma/schema.prisma:18`, khóa `/api/users` & đóng `/api/auth/register`, `AES-256-GCM enc:v1:` tại `src/lib/crypto-secrets.ts:53-105`, `DOMPurify` cho nhánh HTML tại `src/lib/sanitize.ts:66-75`, Magic Bytes ảnh & CSP `/uploads/*`, `/api/tasks/[taskId]` alias và `src/lib/task-lifecycle.ts` kèm 10 unit tests).
   - Phát hiện và chứng minh chính xác các lỗ hổng `Critical:` / hồi quy / nợ kỹ thuật còn tồn tại: (a) `POST /api/attachments` (`src/app/api/attachments/route.ts:95-114`) bỏ quên xác thực khi không truyền `taskId`; (b) Hồi quy vỡ luồng đính kèm ảnh của khách hàng trên `/portal` do `POST /api/upload` (`src/app/api/upload/route.ts:132-135`) chặn cứng `401` trong khi `FileUploadZone` (`src/components/ui/file-upload-zone.tsx:67`) dùng chung endpoint này; (c) Stored XSS qua liên kết `[nhãn](javascript:...)` ở nhánh Markdown thuần (`src/components/ui/rich-markdown.tsx:194-209`); (d) Lỗ hổng RCE giao thức trên Electron (`desktop/main.js:46,60-65` tắt `sandbox: false` và gọi thẳng `shell.openExternal(url)`); (e) Lỗi ngầm Docker Healthcheck dùng `wget` trên `node:20-bookworm-slim` không cài sẵn `wget` (`docker-compose.yml:63`, `Dockerfile:58-80`) và thiếu `chown` cho `/app/data`; (f) Chưa có `src/middleware.ts`, mới chỉ `4/61` routes (`6.5%`) dùng `withApiAuth` (lọt `mustChangePassword` ở 57 routes, `PATCH /api/tickets/[ticketId]` cho phép `VIEWER` sửa Ticket); (g) Truy vấn không phân trang (`board/route.ts:41-45`, `my-work/route.ts:24-79`), thiếu FTS tiếng Việt bỏ dấu, 4 trạng thái In-Memory, `ignoreBuildErrors: true` (`next.config.ts:12`), 9 God-files `> 1.000` dòng, `KztekWorkApp.cs:82,97` phụ thuộc `node_modules` và `mobile/` vi phạm toàn diện Rule R9 / §20.4 / `GOTCHAS G012` kèm gãy cứng 2 API (`405`/`404`) và lộ mật khẩu cứng `LoginView.axaml:58`.
2. **Thiết kế Kiến trúc Đích "KZTEK Work OS 3.0 Target Architecture" đáp ứng khép kín `EPIC-01 → EPIC-12`, `BR-01 → BR-18` và `EC-01 → EC-12`:**
   - **Tầng CSDL PostgreSQL 17+:** Mở rộng 6 phân vùng gồm cây 4 tầng `ltree` + `TaskDependency` (`Directed DFS Cycle Check < 15ms`), `Custom Fields JSONB + GIN`, `WorkflowStatus` ánh xạ 5 nhóm chuẩn, `TimeLog` (Partial Unique Index đơn phiên `WHERE ended_at IS NULL`) + `Timesheet` khóa sổ, `WorkingCalendar` tính `SLA` trừ ngày lễ VN, `ProjectDoc` + `DocTaskLink` sống, FTS tiếng Việt (`unaccent + tsvector`), `pgvector HNSW` và `SecurityAuditLog` bất biến (PostgreSQL Trigger chặn `UPDATE/DELETE`).
   - **Tầng Hạ tầng Kép (Cloud Cluster ↔ On-Premise Appliance):** Thiết kế `IRealtimeBus` + `IDurableJobQueue` chạy song song `Redis Pub/Sub + BullMQ` (cho Cloud HA) và `PostgreSQL LISTEN/NOTIFY + pg-boss SKIP LOCKED` (cho máy chủ On-Premise đơn lẻ không cần cài thêm Redis), kết hợp `TransactionalOutbox`, `Field-Level Merge` (`version` — `EC-02`) và `Chunked Resumable Upload` + `S3/MinIO Adapter` (`EC-01`).
   - **Sovereign AI Copilot Architecture:** `IAIProviderAdapter` hỗ trợ 100% Air-Gapped Local LLM (`Ollama / vLLM` chạy `Qwen2.5 / BGE-M3 / Whisper`) khóa đường ra Internet (`BR-11`), kết hợp `FieldPolicyGuard` tiền lọc RBAC trước khi truy vấn `pgvector` (`EC-05`), `CircuitBreaker` 8s (`EC-08`) và `Preview Diff` (`BR-12`).
   - **Kiến trúc Đa Bề Mặt & Lộ trình 4 Waves (Wave 0 → Wave 3):** Chia nhỏ God Components + Virtualized Grid/Canvas Gantt `60 FPS`, cứng hóa Electron + OS Hotkeys (`Ctrl+Alt+Space`, `Ctrl+Alt+B`), tái kiến trúc `KztekWorkManagement.Mobile` lên `.NET 8` (`Core / Android / iOS / Windows`) dùng 100% `KztekComponentAvalonia` (Rule R9) + tách `UserControl` (§20.4) + `SQLite OfflineMutationQueue` + `Skia GPS Watermark`, và khôi phục upload `/portal` qua `Scoped Public Upload Token`.
3. **Vẽ 3 sơ đồ kiến trúc `.png` 300 DPI kích thước chuẩn Rule R15 (`≤ 5.8" × 5.5"`) và xuất bản `.docx` thành công.**

## Artifact
- `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md`
- `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.docx`
- `docs/architecture/images/kztek-work-os-3-target-architecture.png`
- `docs/architecture/images/sovereign-ai-and-offline-sync-pipeline.png`
- `docs/architecture/images/postgresql-17-domain-schema-blueprint.png`

## Quyết định quan trọng
1. **Chọn Modular Monolith + Dual-Mode Infrastructure Adapters thay vì tách Microservices sớm:** Giữ giao dịch ACID xuyên suốt `Task ↔ Epic Rollup ↔ CustomerTicket ↔ SLA ↔ TransactionalOutbox`, đồng thời hỗ trợ cả cụm `Redis + BullMQ + S3` (Cloud SaaS) lẫn `Postgres LISTEN/NOTIFY + pg-boss SKIP LOCKED` (1-Click On-Premise Appliance không cần cài đặt phụ trợ phức tạp).
2. **Thiết lập `Wave 0 (Hardening & Parity Gate — 2 tuần)` chạy trước `Wave 1`:** Bắt buộc vá ngay 5 lỗ hổng/hồi quy `Critical:` vừa phát hiện (`POST /api/attachments` không auth, vỡ upload `/portal` `401`, XSS link `RichMarkdown`, Electron `openExternal` không lọc protocol, Docker healthcheck thiếu `wget`), phủ `withApiAuth` lên đủ 61 routes, gỡ `ignoreBuildErrors: true` và dựng CI Gate (Vitest + Playwright + OpenAPI 3.1 Codegen) trước khi mở rộng tính năng 12 Epics.
3. **Thực thi `FieldPolicyGuard` ở tầng Dịch vụ & Tiền lọc SQL Vector RAG (`EC-05`, `BR-18`):** Cắt bỏ trường nhạy cảm và dự án không thuộc quyền ngay tại tầng truy vấn/DTO dùng chung cho REST, SSE, Xuất Excel và `pgvector` Hybrid RAG để triệt tiêu 100% nguy cơ rò rỉ dữ liệu chéo dự án qua AI Copilot.
4. **Tái kiến trúc Solution `KztekWorkManagement.Mobile` đa đích `.NET 8` tuân thủ cứng Rule R9 & §20.4:** Tách `Mobile.Core` + `.Android` + `.iOS` + `.Windows`, chuẩn hóa 100% control sang `KztekComponentAvalonia`, phân rã từng thẻ/checklist/bình luận thành `UserControl` riêng và đặt Header cố định ngoài `ScrollViewer` (`GOTCHAS G012`).

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn thành kiểm toán mã nguồn thực tế tháng 12/2026 (`CONFIRMED` `file:line`), bảng đối chiếu Delta với bản 11/2026, ma trận OWASP Top 10 + STRIDE, thiết kế Kiến trúc Đích KZTEK Work OS 3.0 (PostgreSQL 17+ `ltree`/DAG/`JSONB`/`tsvector`/`pgvector`/Audit Trigger, Dual-Mode Queue/Realtime, Sovereign AI RAG, Offline Sync & 5 Surfaces chuẩn Rule R9/§20.4) và phân kỳ kỹ thuật 4 Waves (`Wave 0 → Wave 3`) trong `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md`.
- watch_out: (1) Bắt buộc xếp **Wave 0 (2 tuần)** làm chốt chặn đầu tiên trong Master Roadmap để xử lý dứt điểm 5 điểm `Critical:` đang hiện hữu (đặc biệt là hồi quy vỡ upload khách hàng trên `/portal`, lỗ hổng `POST /api/attachments`, XSS link `RichMarkdown`, Electron `openExternal` và Docker `wget` healthcheck) cùng việc phủ `withApiAuth` cho `57/61` routes còn lại; (2) Giữ kiến trúc Dual-Mode (`Redis/BullMQ` cho Cloud Cluster song hành `Postgres LISTEN-NOTIFY/pg-boss` cho On-Premise đơn lẻ) khi ước lượng công số hạ tầng `EPIC-12`; (3) Phần việc Mobile `EPIC-08` cần phân bổ nhân sự Senior C# Avalonia nắm vững `KztekComponentAvalonia` (Rule R9) và quy tắc tách `UserControl` (§20.4).
- next_inputs: Bước 2.1 (`engineering-manager`) và Bước 2.2 (`project-manager`) đọc kết hợp Mục 5.5 & 5.6 của `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md` cùng đầu ra từ Bước 1.2 (`SPEC-feature-gap-and-epics-2026-12-03.md`) và Bước 1.3 (`DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md`) để ước lượng công số, phân bổ nhân sự đa chuyên môn (Web Fullstack, C# Avalonia, AI, DevOps, QA) và lập Master Roadmap.

## Commit
- Hash: pending-sync
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
