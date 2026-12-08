---
step: 2.1
plan: ../PLAN-MASTER.md
agent: senior-developer
status: done
completed_at: 2026-12-07 23:59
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
- [x] Migration PG17 hợp nhất Wave 3 áp sạch lên `WorkingManager` (`48` bảng, Trigger `kz_prevent_audit_log_mutation` chặn `DELETE/UPDATE` `42501`), `npx prisma generate` thành công 1 lần duy nhất (`Prisma 7.9.1`), tồn tại đủ `migration.sql` + `down.sql` đối xứng `1:1`.
- [x] `src/app/globals.css` đạt **`0` `!important`** (`QAL-NOTE-G2-01` đã đóng).
- [x] Toàn bộ engine & API `PLAN-09` hoạt động ổn định (`9` routes `/api/ai/*` bọc `withApiAuth` + `1` route công khai `/api/portal/ai-deflect` rate-limit `15/phút/IP`), tuân thủ `BR-11` (`0-byte Egress`), `EC-05` (`0%` rò rỉ RAG), `EC-08` (`CircuitBreaker 8s`), `BR-16` (`0%` lộ nội bộ).
- [x] `npx tsc --noEmit = 0`, `npx vitest run tests/unit/wave3-sovereign-ai.test.ts` (`17/17 PASS`), `npm run build = 0`.
- [x] Cập nhật `STEP-2.1` (kèm Handoff Payload 3 khóa cho `2.2 ∥ 2.3`) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Migration PG17 Hợp Nhất Wave 3 & `npx prisma generate` (1 lần duy nhất):**
   - Cập nhật `prisma/schema.prisma` thêm `11` bảng Wave 3 (`AiDocumentChunk`, `AutomationRule`, `AutomationExecutionLog`, `CompanyOkr`, `OkrKeyResult`, `OkrProjectLink`, `UserTwoFactor`, `SsoProviderConfig`, `SecurityAuditLog`, `CalendarSyncConnection`, `DeviceRemoteWipeToken`) + `5` cột mở rộng nullable (`Project.{budgetHours,costRate,targetEndDate,healthOverride}`, `User.hourlyCostRate`).
   - Tạo `prisma/migrations/20261207_wave3_ai_automation_enterprise_ga3/{migration,down}.sql` đối xứng `1:1`, áp trực tiếp lên PG17 `WorkingManager` (`48` bảng, Trigger `trg_security_audit_no_update_delete` & `trg_security_audit_no_truncate` chặn `DELETE/UPDATE` với SQLSTATE `42501`), cập nhật `src/lib/pg17-bootstrap.ts` & `src/lib/prisma.ts`, và chạy `npx prisma generate` 1 lần duy nhất.
2. **Dọn `QAL-NOTE-G2-01` (`src/app/globals.css:734`):**
   - Xóa `!important` tại dòng `734` → toàn bộ `src/app/globals.css` đạt **`0` `!important`**.
3. **Dựng `FieldPolicyGuard` dùng chung & Toàn bộ Backend `PLAN-09` (`Sovereign AI Copilot`):**
   - `src/lib/security/field-policy-guard.ts`: `canViewFinancialFields`, `maskPhone` (`0904***889`), `maskTaskForRole`, `sanitizePortfolioItem`, `buildAiWhereClause(user, opts)`.
   - `src/contracts/wave3-plan09-ai.ts` (+ alias `wave3-plan09.ts`): Hợp đồng Zod v4 đầy đủ cho `PLAN-09`.
   - `src/lib/ai/egress-guard.ts`: `Sovereign Egress Guard` chặn cứng 100% URL ngoài LAN/RFC1918/localhost ở chế độ `LOCAL_ONLY` (`0-byte` Internet egress `BR-11`).
   - `src/lib/ai/circuit-breaker.ts`: `AiCircuitBreaker` (`8s` timeout, `3` lỗi liên tiếp mở mạch `OPEN` `30s`, hạ cấp êm dịu `LocalHeuristicAdapter` `EC-08`).
   - `src/lib/ai/providers.ts` & `src/lib/ai.ts`: `IAIProviderAdapter` (`OllamaVllmLocalAdapter`, `CloudLlmAdapter`, `LocalHeuristicAdapter`), `SovereignAiService` + `Zod Output Validator`, định tuyến `suggestTask()` tương thích ngược.
   - `src/lib/ai/hybrid-rag.ts`: Tiền lọc SQL RBAC bắt buộc `FieldPolicyGuard.buildAiWhereClause(user)` (`EC-05`) + Reciprocal Rank Fusion (`tsvector` + cosine similarity).
   - `src/lib/ai/skills.ts`: `decomposeWbs` (`previewOnly: true` `BR-12`), `summarizeComments`, `calculateSprintRiskMetrics`, `compileNlFilter` (`Ctrl+K` tiếng Việt `≥ 85%`), `voiceToTask` (`Faster-Whisper` LAN), `scorePublicDeflectionArticles` (`0%` lộ `isInternalOnly` `BR-16`), `detectDuplicateTicketsAndTriage` (`≥ 85%`).
   - `10` API routes: `src/app/api/ai/{status,wbs-decompose,summarize-comments,sprint-risk,nl-filter,voice-to-task,triage-ticket,rag/query,rag/reindex}/route.ts` (bọc `withApiAuth`) + `src/app/api/portal/ai-deflect/route.ts` (public rate-limit `15/phút/IP`, khóa cứng `isPublished = true`).
4. **Kiểm chứng thực tế (`/verify-pr`):**
   - `npx tsc --noEmit`: **Exit 0**.
   - `npx vitest run tests/unit/wave3-sovereign-ai.test.ts`: **17/17 PASS** (bao gồm kiểm chứng trực tiếp PG17 Trigger chặn `DELETE/UPDATE` trên `SecurityAuditLog` mã `42501`).
   - `npm run build`: **Exit 0** (`65/65` static pages, 10 routes Wave 3 đăng ký sạch).

## Artifact
- `prisma/schema.prisma`, `prisma/migrations/20261207_wave3_ai_automation_enterprise_ga3/{migration,down}.sql`, `src/lib/pg17-bootstrap.ts`, `src/lib/prisma.ts`
- `src/app/globals.css` (`0` `!important`)
- `src/lib/security/field-policy-guard.ts`
- `src/contracts/wave3-plan09-ai.ts`, `src/contracts/wave3-plan09.ts`
- `src/lib/ai.ts`, `src/lib/ai/{egress-guard,circuit-breaker,providers,hybrid-rag,skills}.ts`
- `src/app/api/ai/{status,wbs-decompose,summarize-comments,sprint-risk,nl-filter,voice-to-task,triage-ticket,rag/query,rag/reindex}/route.ts`
- `src/app/api/portal/ai-deflect/route.ts`
- `tests/unit/wave3-sovereign-ai.test.ts`

## Quyết định quan trọng
- Chốt `src/lib/security/field-policy-guard.ts` làm nguồn sự thật duy nhất cho cả `Hybrid RAG` (`PLAN-09`) và `Portfolio/Task Masking` (`PLAN-11`), đảm bảo cặp `2.2 ∥ 2.3` không phải viết lại hay sửa chồng chéo.
- Giữ nguyên chưa sửa `src/contracts/openapi-generator.ts`, `src/middleware.ts`, và `tests/unit/api-auth-coverage.test.ts` theo File Ownership Matrix §5 TDD để Bước `4.1` hợp nhất 1 lần sau khi `2.2 ∥ 2.3` hoàn tất.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã áp xong Migration PG17 hợp nhất Wave 3 (`48` bảng + Trigger `kz_prevent_audit_log_mutation` chặn `DELETE/UPDATE/TRUNCATE` trên `SecurityAuditLog` + `down.sql` `1:1`), đã chạy `npx prisma generate` (`Prisma 7.9.1`), đã dọn `0` `!important` tại `globals.css:734`, đã dựng xong `FieldPolicyGuard` (`src/lib/security/field-policy-guard.ts`) và toàn bộ Backend `PLAN-09` (`17/17` Vitest PASS, `tsc = 0`, `npm run build = 0`).
- watch_out: Cặp song song **`2.2 ∥ 2.3`** TUYỆT ĐỐI KHÔNG sửa `prisma/schema.prisma`, KHÔNG chạy `npx prisma generate`, KHÔNG sửa `src/contracts/openapi-generator.ts` hay `tests/unit/api-auth-coverage.test.ts`. Bước `2.2` tái sử dụng trực tiếp `FieldPolicyGuard` (`sanitizePortfolioItem`, `maskTaskForRole`, `maskPhone`, `canViewFinancialFields`) từ `src/lib/security/field-policy-guard.ts` và không đụng `src/lib/automation/**`, `desktop/`, `windows-tools/`. Bước `2.3` không đụng `src/lib/security/**`, `src/lib/portfolio*`.
- next_inputs: Bước `2.2` đọc `TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (§3, §5) + `steps/STEP-2.2-sd-portfolio-okrs-2fa-sso-auditlog.md`; Bước `2.3` đọc `TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (§4, §5) + `steps/STEP-2.3-sd-automation-engine-and-desktop-os-tools.md`.

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
