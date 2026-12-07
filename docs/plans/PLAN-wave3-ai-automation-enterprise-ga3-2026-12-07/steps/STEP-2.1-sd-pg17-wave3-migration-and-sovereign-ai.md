---
step: 2.1
plan: ../PLAN-MASTER.md
agent: senior-developer
status: todo
completed_at: null
deps: [1.1]
---

# STEP 2.1 — Migration PG17 Hợp Nhất Wave 3, Dọn `QAL-NOTE-G2-01` & Backend `PLAN-09` (`Sovereign AI Copilot` & `Hybrid RAG`)

## Input nhận
- Handoff Payload từ `STEP-1.1`.
- `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (DDL Migration PG17 hợp nhất Wave 3, Trigger bất biến `SecurityAuditLog`, `down.sql` `1:1`, Kiến trúc `PLAN-09`, File Ownership Matrix).
- `code-graph/CODE-GRAPH.md` (`v3.1`), `prisma/schema.prisma`, `src/app/globals.css:734`.

## Nhiệm vụ
1. **Áp Migration PostgreSQL 17 Hợp Nhất Wave 3 & `npx prisma generate` (đúng 1 lần duy nhất):**
   - Cập nhật `prisma/schema.prisma` bổ sung trọn bộ 10 bảng Wave 3 (`AiDocumentChunk`, `AutomationRule`, `AutomationExecutionLog`, `CompanyOkr`, `OkrKeyResult`, `OkrProjectLink`, `UserTwoFactor`, `SsoProviderConfig`, `SecurityAuditLog`, `CalendarSyncConnection`, `DeviceRemoteWipeToken`) theo đúng TDD `1.1`.
   - Tạo thư mục migration `prisma/migrations/20261207_wave3_ai_automation_enterprise_ga3/` gồm `migration.sql` (kèm Trigger PG17 cấm `UPDATE/DELETE/TRUNCATE` trên `SecurityAuditLog` + chỉ mục hiệu năng `100+` dự án) và `down.sql` đối xứng `1:1`.
   - Áp migration lên CSDL `WorkingManager` (bảo toàn 100% dữ liệu Wave 0–2) và chạy `npx prisma generate` **1 lần duy nhất** để Bước `2.2` và `2.3` sử dụng ngay Prisma Client mới mà không cần generate lại.
2. **Dọn dứt điểm `QAL-NOTE-G2-01` (`globals.css:734`):**
   - Gỡ bỏ hoàn toàn dòng `max-height: 280px !important;` tại `src/app/globals.css:734` (thay bằng prop/class chuẩn không dùng `!important`), đưa tổng số `!important` toàn dự án về **`0` tuyệt đối**.
3. **Triển khai Backend `PLAN-09` (`Sovereign AI Copilot` & `Hybrid RAG`):**
   - Xây dựng tầng `src/lib/ai/`:
     - `IAIProviderAdapter` + 3 triển khai: `OllamaVllmLocalAdapter` (`LOCAL_ONLY`), `CloudLlmAdapter` (chỉ chạy khi bật cấu hình tường minh), `LocalHeuristicAdapter` (fallback tức thì không cần GPU).
     - `Sovereign Egress Guard` (`src/lib/ai/egress-guard.ts`): kiểm tra URL/IP đầu ra, chặn cứng mọi gói tin ra ngoài loopback/LAN private CIDR ở chế độ `LOCAL_ONLY` (`0-byte Egress` `BR-11`) kèm bộ đếm thống kê Egress kiểm chứng được.
     - `CircuitBreaker 8s` (`EC-08`) + `Zod Output Validator` kiểm duyệt mọi JSON AI trả về trước khi trả client.
     - `Hybrid RAG` (`src/lib/ai/hybrid-rag.ts`) bắt buộc tiền lọc SQL RBAC qua `FieldPolicyGuard.buildAiWhereClause(user)` (`EC-05`, `0%` rò rỉ chéo dự án & `0%` lộ `isInternalOnly` `BR-16`).
   - Xây dựng các API routes `PLAN-09` (tất cả routes nội bộ bọc `withApiAuth`; public deflection chỉ truy vấn `isPublicKb = true`):
     - `GET/PUT /api/ai/config` (cấu hình chế độ `LOCAL_ONLY / HYBRID / CLOUD`, trạng thái Sovereign Shield & CircuitBreaker).
     - `POST /api/ai/wbs-decompose` (bóc tách mô tả thành cây `WBS` chuẩn preview).
     - `POST /api/ai/summarize-comments` (tóm tắt chuỗi bình luận dài).
     - `POST /api/ai/sprint-risk` (dự báo rủi ro trễ Sprint từ dữ liệu thực).
     - `POST /api/ai/nl-filter` (biên dịch truy vấn tiếng Việt `Ctrl+K` thành bộ `Filter Chips` cấu trúc).
     - `POST /api/ai/voice-to-task` (tích hợp `Faster-Whisper` / fallback trích xuất đầu việc từ giọng nói `10s`).
     - `POST /api/ai/rag/query` & `POST /api/ai/rag/index` (truy vấn & lập chỉ mục `AiDocumentChunk` tiền lọc RBAC).
     - `POST /api/portal/ai-deflection` (gợi ý tối đa 3 bài `PublicKbArticle` `isPublicKb = true`, `0%` lộ ghi chú nội bộ) & `POST /api/ai/tickets/triage` (cảnh báo vé trùng `≥ 85%` + gợi ý kỹ sư rảnh tải nhất).
   - Viết unit test `Vitest` kiểm chứng `Sovereign Egress Guard (0-byte)`, `Hybrid RAG` tiền lọc `EC-05`, `CircuitBreaker 8s` (`EC-08`), `Zod Output Validator`, `AI Deflection/Triage` (`≥ 85%`) và khai báo fragment OpenAPI riêng của `PLAN-09` theo File Ownership Matrix.

## Definition of Done
- [ ] Migration PG17 hợp nhất Wave 3 áp sạch lên `WorkingManager`, `npx prisma generate` thành công 1 lần duy nhất, tồn tại đủ `migration.sql` + `down.sql` đối xứng `1:1`.
- [ ] `src/app/globals.css` đạt **`0` `!important`** (`QAL-NOTE-G2-01` đã đóng).
- [ ] Toàn bộ engine & API `PLAN-09` hoạt động ổn định, tuân thủ `withApiAuth`, `BR-11` (`0-byte Egress`), `EC-05` (`0%` rò rỉ RAG), `EC-08` (`CircuitBreaker 8s`), `BR-16` (`0%` lộ nội bộ).
- [ ] `npx tsc --noEmit = 0`, `npx vitest run` PASS 100%, `npm run build = 0`.
- [ ] Cập nhật `STEP-2.1` (kèm Handoff Payload 3 khóa cho `2.2 ∥ 2.3`) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `prisma/schema.prisma`
- `prisma/migrations/20261207_wave3_ai_automation_enterprise_ga3/migration.sql` & `down.sql`
- `src/app/globals.css` (`0` `!important`)
- `src/lib/ai/*` & `src/app/api/ai/*`, `src/app/api/portal/ai-deflection/route.ts`
- `tests/unit/wave3-sovereign-ai.test.ts`

## Quyết định quan trọng
*(Chờ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn tất Bước 2.1)*
- watch_out: *(Điền sau khi hoàn tất Bước 2.1)*
- next_inputs: *(Điền sau khi hoàn tất Bước 2.1)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
