---
step: 1.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: done
completed_at: 2026-12-07T23:47:00+07:00
deps: []
---

# STEP 1.1 — Thiết Kế Kỹ Thuật Chi Tiết (`TDD`) & Schema PostgreSQL 17 Hợp Nhất Wave 3 (`PLAN-09` + `PLAN-10` + `PLAN-11` → `GATE G3 GA`)

## Input nhận
- `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.md` (Handoff Payload mở khóa `PLAN-09`, `PLAN-10`, `PLAN-11`; CI `GATE G2` `167` tests; `OpenAPI 3.1.0` `45` schemas / `26` paths; `111/111` Zero-Trust routes; `QAL-NOTE-G2-01` & `UXR-NOTE-G2-01..03`).
- `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (§7.3 tiêu chí `GATE G3` & Chương 8 bảng `PLAN-09..11`).
- `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` (`EPIC-06`, `EPIC-07`, `EPIC-08`, `EPIC-09`, `EPIC-10`, `EPIC-11`, `EPIC-12`, `BR-11..17`, `EC-05`, `EC-08`, `EC-11`, `US-006`, `US-007`, `US-012`).
- `code-graph/CODE-GRAPH.md` (`v3.1`), `prisma/schema.prisma` (`37` bảng), `src/contracts/openapi-generator.ts`, `tests/unit/api-auth-coverage.test.ts`, `desktop/main.js`, `windows-tools/KztekWorkApp.cs`, `mobile/` và `src/app/globals.css:734`.

## Nhiệm vụ
Khảo sát ranh giới mã nguồn thực tế sau `GATE G2` và thiết kế tài liệu kỹ thuật hợp nhất `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (+ `.docx`, `.pdf` kèm **2 sơ đồ kiến trúc `300 DPI`** chuẩn Rule R1/R15 & G024) bao phủ trọn vẹn Wave 3 (`310 MD`):
1. **Thiết kế Schema & Migration PostgreSQL 17 Hợp Nhất Wave 3 + `down.sql` đối xứng `1:1` (chạy `npx prisma generate` 1 lần duy nhất ở Bước `2.1`):**
   - `AiDocumentChunk` (hỗ trợ `pgvector` HNSW nếu extension khả dụng hoặc fallback `tsvector`/`float8[]` an toàn trên PG17 chuẩn, luôn có cột `projectId`, `visibilityScope`, `isInternalOnly` phục vụ tiền lọc SQL RBAC `EC-05`).
   - `AutomationRule` + `AutomationExecutionLog` (cấu trúc `When – If – Then`, kiểm soát `hopCount ≤ 3` chống vòng lặp vô hạn).
   - `CompanyOkr` + `OkrKeyResult` + `OkrProjectLink` (cây OKRs công ty gắn kết tỷ trọng tiến độ dự án thực tế).
   - `UserTwoFactor` (TOTP bí mật mã hóa AES-256-GCM + mã dự phòng băm SHA-256), `SsoProviderConfig` (OIDC / SAML / LDAP cấu hình mã hóa).
   - `SecurityAuditLog` gắn chuỗi băm **`SHA-256 Hash Chain`** (`prevHash`, `entryHash`, `sequenceNo`) kèm **PostgreSQL Trigger cấm tuyệt đối `UPDATE`, `DELETE`, `TRUNCATE`** ở tầng CSDL.
   - `CalendarSyncConnection` (đồng bộ lịch 2 chiều Google Calendar / Microsoft Outlook qua iCal/OAuth2) & `DeviceRemoteWipeToken` (lệnh xóa đệm từ xa cho thiết bị `A4` khi `isActive = false` `EC-11`).
   - Kịch bản `Safe Transactional DOWN Migration` (`down.sql`) đối xứng `1:1` (gỡ Trigger trước khi xóa bảng, bảo toàn 100% bảng/dữ liệu Wave 0–2).
2. **Thiết kế Kiến trúc `PLAN-09` (`Sovereign AI Copilot`):**
   - Hợp đồng `IAIProviderAdapter` với 3 triển khai: `OllamaVllmLocalAdapter` (`LOCAL_ONLY` chặn 100% kết nối ngoài LAN/Private CIDR qua `Sovereign Egress Guard` — `0-byte Egress` `BR-11`), `CloudLlmAdapter` (tùy chọn có `allowCloudEgress` bật rõ ràng), và `LocalHeuristicAdapter` (dự phòng tức thì khi không có GPU).
   - `Zod Output Validator` + `CircuitBreaker 8s` (`EC-08`, tự chuyển `HALF_OPEN` sau cooldown, không bao giờ làm sập API cốt lõi).
   - Luồng `Hybrid RAG` tiền lọc SQL `FieldPolicyGuard.buildAiWhereClause(user)` trước khi truy xuất ngữ nghĩa (`EC-05`); API bóc tách `WBS`, tóm tắt bình luận, dự báo rủi ro Sprint, lọc tự nhiên `Ctrl+K`, `Faster-Whisper` Voice-to-Task, `AI Smart Deflection` (`isPublicKb = true`, `0%` lộ `isInternalOnly`) & `AI Auto-Triage` (`≥ 85%`).
3. **Thiết kế Kiến trúc `PLAN-10` (`Visual Automation & Desktop OS Tools`):**
   - Động cơ `No-Code Automation` (`When – If – Then`, `hopCount ≤ 3`, nhật ký `AutomationExecutionLog` truy vết).
   - `desktop/` Electron: đăng ký `globalShortcut` an toàn cho `Ctrl+Alt+Space` (`Quick-Capture < 100ms` + `Smart Tokens`) và `Ctrl+Alt+B` (`desktopCapturer` + `Screen-Clipping Annotator` + công cụ `Blur` che thông tin nhạy cảm tạo Bug `≤ 3s`), cấu hình đóng gói `NSIS/MSI` ký số.
   - Kế hoạch gỡ bỏ hoàn toàn `cmd.exe /c node ./node_modules/...` trong `windows-tools/KztekWorkApp.cs` và chuyển hộp thoại cấu hình sang **100% WinForms `KztekComponent` (Rule R9)**.
4. **Thiết kế Kiến trúc `PLAN-11` (`Executive Portfolio, OKRs, 2FA/SSO, AuditLog, Remote Wipe & QR Hub`):**
   - Động cơ sức khỏe `100+` dự án (`BR-17` `GREEN/AMBER/RED` `P95 < 120ms` bằng truy vấn gộp SQL tránh N+1), cây `Company OKRs`, xuất Báo cáo Giao ban 1 chạm (`DOCX/PDF/XLSX` thuần TypeScript zero-dependency).
   - `FieldPolicyGuard` cắt bỏ `costRate`/`budgetHours` với vai trò không đủ quyền & che số điện thoại `0904***889` (`US-012`), `TOTP 2FA`, `OIDC/SAML/LDAP SSO`, `SecurityAuditLog` `SHA-256 Hash Chain`, `Remote Wipe` (`EC-11` trả `403 ACCOUNT_DEACTIVATED`), `Google/Outlook` sync, `AI Weekly SLA Briefing`, và trang Web `/mobile` QR Hub.
5. **Ma trận Phân công Tệp (`File Ownership Matrix`) không chồng chéo cho các cặp chạy song song (`2.2 ∥ 2.3`, `3.1 ∥ 3.2`, `4.2 ∥ 4.3`):**
   - Chốt chính xác thư mục/tệp sở hữu riêng của từng bước (đặc biệt tách module đăng ký contract OpenAPI & danh sách route auth của `2.1`, `2.2`, `2.3` để Bước `4.1` hợp nhất không xung đột).

## Definition of Done
- [x] Khảo sát đủ `prisma/schema.prisma`, `src/contracts/*`, `desktop/main.js`, `desktop/package.json`, `windows-tools/KztekWorkApp.cs`, `src/lib/ai.ts`, `mobile/`, `src/app/mobile/page.tsx`, `src/app/globals.css:734` và kiểm chứng trực tiếp PG 17.11 `WorkingManager` (`37` bảng, `ltree/pg_trgm/unaccent`, xác nhận `pgvector` chưa cài trên Windows PG17).
- [x] Xuất bản `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (+ `.docx`, `.pdf` + **2 sơ đồ kiến trúc `300 DPI`** chuẩn Rule R1/R15 & G024).
- [x] Chốt hoàn chỉnh DDL Migration PG17 hợp nhất Wave 3 (`11` bảng mới + `5` cột mở rộng + Trigger bất biến `SecurityAuditLog`) + `down.sql` đối xứng `1:1` + File Ownership Matrix không chồng chéo cho `2.2 ∥ 2.3`, `3.1 ∥ 3.2`, `4.2 ∥ 4.3`.
- [x] Cập nhật `STEP-1.1` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Khảo sát thực địa (`Reverse Code-to-Doc`) & kiểm chứng PG 17.11 (`WorkingManager`):**
   - Xác nhận PG `17.11 (x86_64-windows)` có `37` bảng trong `public` và `3` extensions (`ltree 1.3`, `pg_trgm 1.6`, `unaccent 1.1`); `pg_available_extensions` **không có `vector` (`pgvector`)** trên Windows → thiết kế `AiDocumentChunk` dùng `embeddingJson JSONB` + `searchVector TSVECTOR` (GIN) chạy `Exit 0` trên Windows PG17 và tự động nâng `embeddingVec vector(1024)` + HNSW qua khối `DO $$` trên Linux/Docker Production có `pgvector`.
   - Kiểm tra trực tiếp `windows-tools/KztekWorkApp.cs` (dòng `81–82` & `97` gọi `node_modules`), `desktop/package.json` (`11` dòng chưa có `electron-builder`), `src/lib/ai.ts` (`158` dòng gọi thẳng `api.openai.com`), `src/app/globals.css:734` (`max-height: 280px !important;`) và `src/app/mobile/page.tsx` (`1.107` dòng).
2. **Xuất bản TDD Wave 3 & 2 sơ đồ kiến trúc `300 DPI`:**
   - Tạo `docs/tech/images/tdd-wave3-sovereign-ai-and-zero-trust.png` (`1740×1560 @ 300 DPI` = `5.8" × 5.2"`) và `docs/tech/images/tdd-wave3-automation-portfolio-and-os-tools.png` (`1740×1560 @ 300 DPI`).
   - Xuất bản `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` + `.docx` (`999 KB`) + `.pdf` (`1.18 MB`) qua `scripts/md_to_docx_kztek.py` (tuân thủ G023/G024, `0` `<br>`, `0` `\|`, `0` LaTeX thô).
   - Chốt DDL Migration PG17 hợp nhất `20261207_wave3_ai_automation_enterprise_ga3` (`11` bảng mới → `48` bảng tổng, Trigger `kz_prevent_audit_log_mutation()` chặn `UPDATE/DELETE/TRUNCATE` với `SQLSTATE 42501`, `down.sql` đối xứng `1:1`), kiến trúc `PLAN-09`, `PLAN-11`, `PLAN-10` và File Ownership Matrix không chồng chéo cho `2.2 ∥ 2.3`, `3.1 ∥ 3.2`, `4.2 ∥ 4.3`.

## Artifact
- `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (+ `.docx`, `.pdf`)
- `docs/tech/images/tdd-wave3-sovereign-ai-and-zero-trust.png` (`300 DPI`)
- `docs/tech/images/tdd-wave3-automation-portfolio-and-os-tools.png` (`300 DPI`)

## Quyết định quan trọng
- **Tương thích kép `pgvector` (`embeddingJson JSONB` + conditional `vector(1024)`):** Bảo đảm Migration Wave 3 áp sạch `Exit 0` trên Windows PG17 hiện tại mà vẫn kích hoạt tự động `vector(1024)` + HNSW trên Linux/Docker Production.
- **Chạy `npx prisma generate` duy nhất 1 lần ở Bước `2.1`:** Toàn bộ `11` bảng mới + `5` cột mở rộng (`Project.budgetHours/costRate/targetEndDate/healthOverride`, `User.hourlyCostRate`) nằm trọn trong Migration Bước `2.1` để cặp `2.2 ∥ 2.3` không bao giờ xung đột Prisma engine.
- **Hợp nhất `OpenAPI 3.1.0`, `src/middleware.ts` & `api-auth-coverage.test.ts` ở Bước `4.1`:** Mỗi bước `2.1`, `2.2`, `2.3` tạo tệp contract và unit test riêng theo File Ownership Matrix §5 TDD.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã khảo sát xong PG 17.11 (`WorkingManager`, `37` bảng, `ltree/pg_trgm/unaccent`, chưa có `pgvector` trên Windows), `src/lib/ai.ts`, `desktop/package.json`, `windows-tools/KztekWorkApp.cs`, `globals.css:734` và chốt hoàn chỉnh `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.{md,docx,pdf}` (kèm DDL `migration.sql` + `down.sql` `1:1` và File Ownership Matrix). Bước `2.1` KHÔNG cần thiết kế lại DDL hay vẽ lại sơ đồ.
- watch_out: (1) Windows PG17 chưa cài `pgvector` — BẮT BUỘC giữ khối `DO $$ IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'vector')` để `migration.sql` áp `Exit 0` sạch; (2) Bước `2.1` PHẢI đưa đủ **11 bảng mới** + **5 cột mở rộng** (`Project` & `User`) + Trigger `kz_prevent_audit_log_mutation()` vào `prisma/schema.prisma` & `migration.sql` + `down.sql` và chạy `npx prisma generate` đúng **1 lần duy nhất** để `2.2 ∥ 2.3` dùng ngay; (3) Bước `2.1` dọn luôn `QAL-NOTE-G2-01` tại `src/app/globals.css:734` (xóa `!important` → `0`); (4) `FieldPolicyGuard` tạo khung chuẩn tại `src/lib/security/field-policy-guard.ts` để cả `2.1` (`buildAiWhereClause`) và `2.2` (`sanitizePortfolioItem`, `maskPhoneNumber`) dùng chung; (5) Tuân thủ nghiêm File Ownership Matrix §5 TDD (KHÔNG sửa `openapi-generator.ts` hay `api-auth-coverage.test.ts` — để Bước `4.1` hợp nhất).
- next_inputs: Đọc `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (§1 DDL `migration.sql`/`down.sql`, §2 `PLAN-09 Sovereign AI Copilot`, §5 File Ownership Matrix) và `steps/STEP-2.1-sd-pg17-wave3-migration-and-sovereign-ai.md` để triển khai Bước `2.1`.

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
