# BÁO CÁO CODE REVIEW, `/verify-pr` & KIỂM TOÁN BẢO MẬT STRIDE — WAVE 2 (`GATE G2`)

- **Dự án:** KZTEK Work Management (`work-manager`)
- **Phạm vi kiểm duyệt:** Toàn bộ Wave 2 — `PLAN-06` (Gantt Canvas 60 FPS, TimeLog/Timesheet, Docs Slash Editor, Custom Fields, Mobile Web A2), `PLAN-07` (Avalonia `.NET 8` Offline Hầm B3, GPS Watermark, Field Solar Mode, Desktop Electron Mini-Timer & Offline SOP Cache), `PLAN-08` (Customer Portal v2, WorkingCalendar SLA, Chunked Upload 1MB, Acceptance PDF + Zalo ZNS, CSAT Auto-Reopen, B2B Portal, Public FAQ, Git PR Webhook) và hòa giải hậu merge `origin/main`
- **Vai trò thực hiện:** Tech Lead (L3 — Two-Eyes Principle, `Rule R4`)
- **Ngày kiểm toán:** 2026-12-07
- **Phán quyết cổng `GATE G2`:** **✅ APPROVED FOR PARALLEL UX-UI REFLECTION (4.2) ∥ GATE G2 E2E (4.3)**

---

## 1. Tóm Tắt Điều Hành (Executive Summary)

Kiểm duyệt độc lập theo nguyên tắc Two-Eyes (`Rule R4`) đã thẩm định toàn bộ mã nguồn Wave 2, đối soát trực tiếp cấu trúc bảng/cột PostgreSQL 17.11 (`WorkingManager`) hậu merge `origin/main`, chạy trọn bộ cổng `/verify-pr` trên cả hai hệ sinh thái TypeScript/Next.js 16 và `.NET 8`/Avalonia, đồng thời thực thi kiểm toán bảo mật chuyên sâu **OWASP Top 10 + STRIDE 6 trụ cột** trên **5 bề mặt rủi ro mới** của Wave 2.

Trong quá trình kiểm toán, Tech Lead phát hiện và **vá dứt điểm ngay 4 điểm cứng hóa bảo mật (`TL-FIX-G2-01` → `TL-FIX-G2-04`)** liên quan đến chiếm quyền phiên `UploadSession` hết hạn, chặn sớm OOM DoS trên endpoint tải phân mảnh `PUT /chunk`, chống Replay & Rate-Limit trên `Git PR Webhook`, và vá lỗ hổng bỏ qua `magicToken` khi chấm `CSAT` trên phiếu đã cấp `magicTokenHash`. Sau khi vá và bổ sung bộ test hồi quy, toàn bộ **147 bài kiểm thử tự động** (`131` Vitest + `16` Avalonia Headless) và bản dựng production đều đạt **100% PASS** với **0 lỗ hổng Critical/High còn mở**.

---

## 2. Đối Soát Đồng Bộ Schema PostgreSQL 17.11 (`WorkingManager`) Hậu Merge `origin/main`

Kết quả truy vấn đối chiếu trực tiếp `information_schema.columns` và `pg_indexes` trên cơ sở dữ liệu `WorkingManager` với `prisma/schema.prisma`:

| Hạng mục kiểm định PG17 | Kết quả thực tế | Trạng thái |
|---|---|---|
| Tổng số bảng `prisma/schema.prisma` vs DB `WorkingManager` | `37 / 37` bảng khớp tuyệt đối | ✅ PASS |
| Số cột thiếu hậu merge `origin/main` (`User.phone`, `messtie*`, `CustomerTicket.*`, `SystemSetting.*`, 14 bảng Wave 2) | `0` cột thiếu (`MISSING_COLS_COUNT = 0`) | ✅ PASS |
| Chỉ mục bảo vệ đơn phiên TimeLog (`BR-06`) | `TimeLog.uq_timelog_single_active_per_user` (Partial Unique Index `WHERE "endedAt" IS NULL`) | ✅ PASS |
| Chỉ mục SLA, Magic Token & Vietnamese FTS | `idx_ticket_sla_active_due`, `uq_ticket_magic_token_hash`, `idx_task_fts_vi_gin`, `idx_ticket_fts_vi_gin`, `idx_public_kb_title_unaccent_trgm_gin` | ✅ PASS |
| Tình trạng sẵn sàng cho E2E (`4.2 ∥ 4.3`) | `0` nguy cơ lỗi Prisma `P2022` (cột không tồn tại) | ✅ READY |

---

## 3. Kiểm Soát Kỷ Luật Mã Nguồn & Kiến Trúc (`Rule R4`, `R9`, `R14`)

| Tiêu chí định lượng | Ngưỡng yêu cầu | Kết quả đo thực tế | Trạng thái |
|---|---|---|---|
| Kích thước file UI mới/sửa Wave 2 (`gantt`, `calendar`, `workload`, `docs`, `timesheet`, `custom-fields`, `mobile`, `portal/*`) | `< 300` dòng/file | `0` file Wave 2 vượt ngưỡng (`100%` file Wave 2 `< 280` dòng; 4 file cũ Phase 4/Wave 0 nằm ngoài phạm vi Wave 2) | ✅ PASS |
| Vệ sinh CSS (`src/app/globals.css`) | `0` `!important` | `0` `!important` | ✅ PASS |
| Cấm hộp thoại trình duyệt thô (`window.confirm/alert/prompt`) | `0` lần gọi trong `src/` | `0` lần gọi (`100%` dùng `KzConfirmPopover` / `KzToast`) | ✅ PASS |
| Hợp đồng `OpenAPI 3.1.0` (`public/openapi.json` vs `src/contracts/*`) | `0-drift` | `45` schemas, `26` paths, `git diff --exit-code` = `0` | ✅ PASS |
| Bao phủ Zero-Trust API (`api-auth-coverage.test.ts`) | `100%` routes | `110 / 110` routes (`93` bọc `withApiAuth` + `17` public/webhook allowlist có cơ chế bảo vệ riêng) | ✅ PASS |
| Mobile `.NET 8` Avalonia (`Rule R9`, `G008`, `G009`, `G012`, `G018`) | Chuẩn `KztekComponentAvalonia`, `0` LOH rác, SQLite WAL | `60` lượt sử dụng `<kz:*>`, `ClipToBounds="True"` trên 5 view chính, `SkiaWatermarkProcessor` giữ `BitmapAllocationCount === 1`, `PRAGMA journal_mode=WAL`, `100%` Parameterized Queries (`0` chuỗi SQL nội suy) | ✅ PASS |
| Desktop Electron (`desktop/main.js`, `preload.js`, `timer-pill.js`) | `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false` | Áp dụng `buildHardenedWebPreferences` cho cả `mainWindow` lẫn `timerPillWindow` (`190×36px`, `focusable: false`), `contextBridge` đóng băng `Object.freeze`, chặn giao thức ngoài ngoài `https:`/`http:`/`mailto:` | ✅ PASS |

---

## 4. Kết Quả Thực Thi `/verify-pr` (Hậu Vá `TL-FIX-G2-01..04`)

| Bước kiểm định `/verify-pr` | Lệnh thực thi | Kết quả | Exit Code |
|---|---|---|---|
| TypeScript Typecheck | `npx tsc --noEmit` | `0` lỗi kiểu dữ liệu | `0` |
| Next.js 16 Production Build | `npm run build` | Biên dịch Turbopack thành công `100%` routes | `0` |
| Unit & Security Tests (Vitest) | `npx vitest run` | **22 / 22 suites (`131 / 131` tests) PASS** | `0` |
| `.NET 8` Avalonia Strict Build | `dotnet build mobile/KztekWorkManagement.sln -warnaserror` | `0 Warning(s)`, `0 Error(s)` (5 projects) | `0` |
| `.NET 8` Avalonia Headless XUnit | `dotnet test mobile/KztekWorkManagement.sln --no-build` | **16 / 16 tests PASS** (`0` Failed, `0` Skipped) | `0` |
| OpenAPI 3.1.0 Drift Guard | `npm run openapi:generate` + `git diff --exit-code` | `45` schemas / `26` paths, `0` thay đổi lệch | `0` |

---

## 5. Các Bản Vá Cứng Hóa Bảo Mật Tech Lead (`TL-FIX-G2-01` → `TL-FIX-G2-04`)

| Mã bản vá | Mức độ | Tệp tác động | Lỗ hổng phát hiện | Biện pháp khắc phục đã triển khai |
|---|---|---|---|---|
| `TL-FIX-G2-01` | High | `src/app/api/uploads/sessions/route.ts` | Khi phiên `UploadSession` cùng `Idempotency-Key` đã quá hạn `72h`, người dùng khác có thể ghi đè phiên cũ và giữ nguyên file `.part` mồ côi trên đĩa | Kiểm tra quyền sở hữu `existing.userId` vô điều kiện (trả `403 FORBIDDEN_SESSION` kể cả khi đã hết hạn) và gọi `cleanupChunkSessionTempDir(existing.id)` trước khi tái khởi tạo phiên hết hạn |
| `TL-FIX-G2-02` | High | `src/app/api/uploads/sessions/[sessionId]/chunk/route.ts` | Thiếu chặn sớm tài khoản `VIEWER` tại `PUT /chunk` và đọc toàn bộ `req.arrayBuffer()` vào RAM trước khi kiểm tra kích thước mảnh, tiềm ẩn OOM DoS | Bổ sung chặn `VIEWER` (`403 FORBIDDEN_VIEWER`) và kiểm tra sớm header `Content-Length > session.chunkSizeBytes` trả ngay `413 CHUNK_TOO_LARGE` trước khi nạp bộ đệm |
| `TL-FIX-G2-03` | High | `src/lib/git-webhook.ts`, `src/app/api/webhooks/git/[provider]/route.ts`, `tests/unit/wave2-plan08-and-upload.test.ts` | Endpoint công khai `POST /api/webhooks/git/[provider]` chưa có IP Rate Limit và chưa chặn Replay theo `X-GitHub-Delivery` / `X-Gitlab-Event-UUID` (có thể phát lại để đóng nhầm Task vừa được khách mở lại qua CSAT) | Bổ sung `checkRateLimit` (`60 req/min` theo IP) và bộ đệm chống Replay `checkGitWebhookDeliveryReplay` (trần `10.000` mục, TTL `24h`, trả `409 REPLAY_DUPLICATE`) chạy **sau** khi chữ ký HMAC/Token hợp lệ để chống đầu độc cache |
| `TL-FIX-G2-04` | Critical | `src/lib/csat-reopen.ts`, `tests/unit/wave2-plan08-and-upload.test.ts` | Điều kiện `if (ticket.magicTokenHash && params.magicToken !== undefined && params.magicToken !== null)` cho phép kẻ tấn công bỏ qua hoàn toàn kiểm tra `magicTokenHash` chỉ bằng cách không gửi trường `magicToken` | Siết chặt thành `if (ticket.magicTokenHash)` — bắt buộc truyền và khớp `verifyMagicTrackingToken` (`crypto.timingSafeEqual`) trên mọi phiếu đã cấp `magicTokenHash`, thiếu hoặc sai trả `403 INVALID_MAGIC_TOKEN` |

---

## 6. Ma Trận Kiểm Toán OWASP Top 10 (10/10 PASS)

| Hạng mục OWASP Top 10 | Phạm vi thẩm định Wave 2 | Cơ chế phòng vệ đã xác minh | Kết quả |
|---|---|---|---|
| A01 Broken Access Control | `UploadSession`, `TimeLog`, `Timesheet Lock`, `B2B Portal`, `CSAT Magic Token` | Cô lập `b2bOrgId` qua `X-Portal-Api-Key` (SHA-256), khóa `VIEWER` (`TL-FIX-G2-02`), bắt buộc `magicToken` (`TL-FIX-G2-04`), kiểm tra `userId` sở hữu phiên (`TL-FIX-G2-01`) và quyền `OWNER`/`ADMIN` khi khóa Timesheet | ✅ PASS |
| A02 Cryptographic Failures | `Git Webhook HMAC`, `Magic Token`, `B2B API Key`, `Acceptance PDF` | Dùng `crypto.timingSafeEqual` cho HMAC-SHA256, GitLab Token và Magic Token SHA-256; không lưu khóa thô trong DB | ✅ PASS |
| A03 Injection | `SQLite WAL` Mobile, `PostgreSQL 17` Prisma, `Chunked Upload` Path Traversal | `100%` SQLite Parameterized Queries (`Parameters.AddWithValue`), Prisma tagged templates (`pg_advisory_xact_lock`), chặn `../` bằng `SAFE_SESSION_ID_REGEX` + `path.resolve` prefix check | ✅ PASS |
| A04 Insecure Design | `TimeLog` Race Condition, `CSAT` Auto-Reopen, `ClockTamperGuard` | Khóa giao dịch `pg_advisory_xact_lock` + Partial Unique Index chống 50 concurrent starts; `Environment.TickCount64` phát hiện chỉnh lùi giờ `> 5 phút` (`BR-14`/`EC-10`) | ✅ PASS |
| A05 Security Misconfiguration | `Git Webhook` Fail-Closed, Electron Sandbox, `globals.css` | `resolveGitWebhookSecret` trả `403 WEBHOOK_SECRET_NOT_CONFIGURED` khi thiếu biến môi trường; Electron giữ `sandbox: true`, `contextIsolation: true`, `webSecurity: true` trên mọi cửa sổ | ✅ PASS |
| A06 Vulnerable Components | Next.js 16.3.1, Prisma 7, `.NET 8`, SkiaSharp 2.88.9 | Toàn bộ bản dựng `npm run build` và `dotnet build -warnaserror` sạch lỗi, không phát sinh dependency bên thứ ba không kiểm soát | ✅ PASS |
| A07 Identification & Auth | `110/110` API routes, `withApiAuth`, `Public Allowlist` | `93` routes nội bộ bắt buộc JWT/Session + `isActive`/`tokenVersion`; `17` routes công khai đều có rate-limit, chữ ký HMAC hoặc mã tra cứu chuẩn hóa | ✅ PASS |
| A08 Software & Data Integrity | `Chunked Upload` SHA-256 + Magic Bytes, `Acceptance PDF` SHA-256 | Kiểm định SHA-256 từng phân mảnh và toàn tệp sau ghép nối, kiểm tra Magic Bytes nhị phân + chặn `/JavaScript` trong PDF, ghi mã băm toàn vẹn biên bản | ✅ PASS |
| A09 Security Logging & Monitoring | `Activity`, `TicketComment` nội bộ, `ClockTamper` | Tự động ghi nhật ký `Activity` khi Git PR đóng Task hoặc CSAT mở lại `URGENT`; khắc dải cảnh báo đỏ trên ảnh hiện trường khi lệch giờ `> 5 phút` | ✅ PASS |
| A10 SSRF | `Electron` `safeOpenExternal`, `Git Webhook`, `Portal` | Danh sách trắng giao thức ngoài (`https:`, `http:`, `mailto:`); không thực hiện outbound fetch theo URL tùy ý do client gửi lên | ✅ PASS |

---

## 7. Ma Trận Mô Hình Hóa Mối Đe Dọa STRIDE (6/6 MITIGATED — 5 Cụm Rủi Ro Wave 2)

| Trụ cột STRIDE | Bề mặt rủi ro Wave 2 bị nhắm tới | Kịch bản tấn công đã đánh giá | Biện pháp giảm thiểu & Bằng chứng | Trạng thái |
|---|---|---|---|---|
| **S — Spoofing** | `Git PR Webhook`, `CSAT Magic Token`, `B2B Portal` | Giả mạo PR merged đóng Task; gọi CSAT không kèm `magicToken` để đánh giá lậu; giả danh tổ chức B2B | HMAC-SHA256 / GitLab Token `timingSafeEqual` Fail-Closed `403`; bắt buộc `magicToken` (`TL-FIX-G2-04`); tra cứu `portalApiKeyHash` SHA-256 | ✅ MITIGATED |
| **T — Tampering** | `Chunked Upload 1MB`, `SQLite Offline`, `Skia GPS Watermark`, `Timesheet Lock` | Tráo đổi đuôi tệp độc hại (`.png` giả mạo XSS); chỉnh lùi đồng hồ máy hiện trường `> 5 phút`; sửa giờ công tuần đã khóa sổ | Magic Bytes nhị phân + SHA-256 + dọn tệp tạm hết hạn (`TL-FIX-G2-01`); `ClockTamperGuard` neo `TickCount64`; `assertWeekNotLocked` trả `HTTP 423` | ✅ MITIGATED |
| **R — Repudiation** | `Git PR Webhook`, `CSAT Reopen`, `Acceptance PDF`, `OfflineMutationQueue` | Chối bỏ thao tác đóng/mở lại Task, chối bỏ chữ ký nghiệm thu hiện trường | Lưu vết `Activity`, `TicketComment` hệ thống, `Idempotency-Key` 72h, chữ ký số + `documentSha256` trên Biên bản PDF | ✅ MITIGATED |
| **I — Information Disclosure** | `B2B Portal`, `Ticket Track Portal v2`, `Public FAQ` | Rò rỉ `internalNotes`, bình luận `isInternalOnly = true`, email nội bộ kỹ sư hoặc bài viết FAQ chưa xuất bản | `select` chỉ định tường minh cắt `100%` `internalNotes`, lọc `isInternalOnly: false`, ẩn `authorEmail` nhân sự (`BR-16`), lọc `isPublished: true` | ✅ MITIGATED |
| **D — Denial of Service** | `PUT /api/uploads/sessions/[id]/chunk`, `POST /api/webhooks/git/[provider]`, `POST /csat` | Gửi mảnh dung lượng lớn làm tràn RAM; spam webhook/CSAT gây nghẽn DB; chiếm `Idempotency-Key` | Chặn sớm `Content-Length` trả `413` (`TL-FIX-G2-02`); Rate Limit IP trên `git_webhook` (`TL-FIX-G2-03`), `b2b_portal`, `portal_faq`, `ticket_csat`; Replay cache có trần `10.000` mục | ✅ MITIGATED |
| **E — Elevation of Privilege** | `UploadSession`, `Timesheet Lock`, `TimeLog`, `Electron IPC` | Tài khoản `VIEWER` tải tệp; `MEMBER` tự duyệt/khóa Timesheet hoặc sửa TimeLog người khác; Renderer gọi Node API | Chặn `VIEWER` (`403`), kiểm tra `OWNER`/`ADMIN` trên `/timesheets/[id]/lock`, kiểm tra `existing.userId` trên `TimeLog` & `UploadSession`, Electron `sandbox: true` | ✅ MITIGATED |

---

## 8. Phán Quyết & Bàn Giao Sang Cặp Chạy Song Song (`4.2 ∥ 4.3`)

- **Phán quyết chính thức:** **✅ APPROVED FOR PARALLEL UX-UI REFLECTION (4.2) ∥ GATE G2 E2E (4.3)**.
- **Điều kiện vận hành cho Bước `4.2` (UX/UI Reviewer) và Bước `4.3` (QA Engineer):**
  1. Cơ sở dữ liệu PostgreSQL 17.11 `WorkingManager` đã đồng bộ `37/37` bảng, `0` cột thiếu (`MISSING_COLS_COUNT = 0`), sẵn sàng chạy kiểm thử giao diện và E2E thật.
  2. Khi kiểm thử CSAT trên phiếu đã phát hành `magicTokenHash`, client bắt buộc gửi kèm `magicToken` qua query `?token=...`, header `X-Magic-Token` hoặc body (`TL-FIX-G2-04`); phiếu chưa cấp `magicTokenHash` vẫn cho phép đánh giá Zero-Login bằng mã tra cứu `TK-...`.
  3. Khi kiểm thử Git PR Webhook, đảm bảo truyền `X-GitHub-Delivery` / `X-Gitlab-Event-UUID` duy nhất cho mỗi kịch bản hợp lệ và kiểm tra trả về `409 REPLAY_DUPLICATE` khi phát lại cùng UUID (`TL-FIX-G2-03`).
