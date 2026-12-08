# BÁO CÁO CODE REVIEW, `/verify-pr` & KIỂM TOÁN BẢO MẬT `/security-audit-stride` — WAVE 1 (`PLAN-03`, `PLAN-04`, `PLAN-05` → `GATE G1`)

| Thuộc tính | Giá trị |
|---|---|
| **Mã tài liệu** | `REVIEW-wave1-g1-stride-audit-2026-12-06` |
| **Kế hoạch liên quan** | `PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06` (Bước `4.1/12` — `WF-FEATURE`) |
| **Phạm vi kiểm duyệt** | Toàn bộ mã nguồn Wave 1 (`PLAN-03` Web/Mobile PWA + `PLAN-04` Desktop 3-Pane IDE + `PLAN-05` Avalonia `.NET 8` R9 & Ticket ↔ Task 2-Way Sync + Zalo Replay Guard) |
| **Người kiểm duyệt** | Tech Lead (L3 — Two-Eyes Principle, Rule R4) |
| **Ngày kiểm duyệt** | 2026-12-07 |
| **Phán quyết** | **✅ APPROVED FOR UX-UI REFLECTION & GATE G1 E2E** |

---

## 1. Tóm tắt Điều hành & Phán quyết

Sau khi thực hiện kiểm duyệt độc lập **Two-Eyes Principle (Rule R4)** trên toàn bộ 5 bề mặt sản phẩm (`A1` Web App, `A2` Mobile Web PWA, `A3` Desktop Workstation, `A4` Native Mobile `.NET 8` Avalonia, `A5` Customer Ticket & Zalo Integration), chạy bộ kiểm định tĩnh/động `/verify-pr` thực tế và kiểm toán bảo mật `/security-audit-stride` (`OWASP Top 10` + `6` trục `STRIDE`) cho 4 bề mặt rủi ro mới của Wave 1:

- **Kiến trúc & Định lượng (`Rule R4`, `R9`, `R14`, `G012`):** 100% file giải phẫu từ 5 God-Components và `ticket-drawer.tsx` đạt **≤ 256 dòng/file** (`< 280` dòng mục tiêu, `< 300` dòng trần cứng); `src/app/globals.css` đạt chính xác **`0` khai báo `!important`** (giảm từ `411 → 0`); `public/openapi.json` đạt **`0` drift** (`29` schemas, `12` paths); `/board ↔ /desktop` đạt **`0%` lệch trường/trạng thái**; giải pháp `mobile/KztekWorkManagement.sln` biên dịch sạch 5 projects `.NET 8` (`0` Warning, `0` Error), chuẩn `100% KztekComponentAvalonia` (`71` điểm dùng `kz:Kz*`), `0` HTML thô, `0` Emoji trên thanh điều hướng dưới, Header cố định ngoài `ScrollViewer` (`G012`).
- **Cứng hóa bảo mật trong vòng Review (`TL-FIX-G1-01..04`):** Phát hiện và vá dứt điểm **4 lỗ hổng/điểm cứng hóa** (`3` High, `1` Medium) về Cross-Project IDOR (`Bulk RESTORE` và `Ticket ↔ Task Sync`), thứ tự xác thực chữ ký trước Replay Cache + trần Nonce Cache `10.000` trên Zalo Webhook, và trần `10.000` dòng chống OOM DoS trên xuất `XLSX`.
- **Kiểm chứng `/verify-pr`:** `npx tsc --noEmit` (`Exit 0`), `npm run build` (`Exit 0`), `npx vitest run` (**`17/17` files, `98/98` tests PASS**), `dotnet build -c Release` (`0` warning, `0` error), `dotnet test --no-build` (**`11/11` Avalonia Headless PASS**).
- **Kiểm toán `/security-audit-stride`:** Đạt **`10/10` OWASP Top 10** và **`6/6` STRIDE** (`PASS / MITIGATED`), **`0` lỗ hổng Critical/High tồn đọng**.

> **Phán quyết chính thức:** **✅ APPROVED FOR UX-UI REFLECTION & GATE G1 E2E** — Mở khóa ngay Bước `4.2` (`ux-ui-reflection`) và Bước `4.3` (`qa-engineer`).

---

## 2. Kết quả Code Review Định lượng Trên 5 Bề Mặt (`A1..A5`)

### 2.1 Giải phẫu 5 God-Components, `globals.css` & Hợp đồng `OpenAPI 3.1.0`

| Hạng mục kiểm toán | Đường dẫn / Phạm vi | Ngưỡng Gate G1 | Kết quả đo thực tế | Trạng thái |
|---|---|---|---|---|
| God-Component 1 (`app-shell.tsx`) | `src/components/app-shell.tsx` + `app-shell/*` | `< 300` dòng/file | Entry `252` dòng, mọi module con `< 280` dòng | ✅ PASS |
| God-Component 2 (`board-view.tsx`) | `src/app/board/board-view.tsx` + `board/components/*` | `< 300` dòng/file | Entry `246` dòng, mọi module con `< 280` dòng | ✅ PASS |
| God-Component 3 (`task-dialog.tsx`) | `src/components/board/task-dialog.tsx` + `task-dialog/*` (`8` files) | `< 300` dòng/file | Entry `245` dòng, max module con `256` dòng | ✅ PASS |
| God-Component 4 (`settings/page.tsx`) | `src/app/projects/[projectId]/settings/*` | `< 300` dòng/file | Entry `203` dòng, mọi tab tách rời `< 280` dòng | ✅ PASS |
| God-Component 5 (`users/page.tsx`) | `src/app/projects/[projectId]/users/*` | `< 300` dòng/file | Entry `204` dòng, mọi phần tách rời `< 280` dòng | ✅ PASS |
| Ticket Drawer (`ticket-drawer.tsx`) | `src/components/tickets/ticket-drawer.tsx` + `drawer/*` (`4` files) | `< 300` dòng/file | Entry `171` dòng, max module con `236` dòng | ✅ PASS |
| Dọn `!important` trên CSS toàn cục | `src/app/globals.css` | `= 0` khai báo | **`0`** khai báo `!important` | ✅ PASS |
| Hợp đồng `OpenAPI 3.1.0` | `npm run openapi:generate` vs `public/openapi.json` | `0` drift | `29` schemas, `12` paths — `git diff` trống (`0` drift) | ✅ PASS |

### 2.2 Tuân thủ Kiến trúc Đa Bề Mặt (`A1 ↔ A3`, `A4` Rule R9 & `G012`, Rule R14)

| Bề mặt | Tiêu chí kiểm tra | Kết quả thẩm định thực tế | Trạng thái |
|---|---|---|---|
| `A1` Web App (`PLAN-03`) | `KzUI` primitives (`KzDrawer`, `KzModal`, `KzCombobox`, `KzToast`, `KzBadge`), `Normalized Store + IndexedDB + SSE`, `KzVirtualTaskGrid` (`@tanstack/react-virtual`), `Floating Bulk Action Bar + Undo 8s`, Rule R14.1–R14.3 | Đầy đủ `5` primitives, `KzVirtualTaskGrid` dùng cột `Auto-Size *` chuẩn R14.3, căn giữa dọc chuẩn R14.1, gắn phím tắt `<kbd>` (`J/K`, `Ctrl+Z`, `Ctrl+K`) chuẩn R14.2 | ✅ PASS |
| `A2` Mobile Web PWA (`PLAN-03`) | `public/sw.js`, `POST/DELETE /api/push/web-subscribe`, `Persistent Bottom Bar` 5 nút vàng, `MobileFullSheet`, cử chỉ vuốt `< 25°` | Đã kiểm chứng qua `tests/unit/web-push-and-swipe.test.ts` (`6/6` PASS) và xác thực `75/75` API routes chuẩn Zero-Trust (`api-auth-coverage.test.ts`) | ✅ PASS |
| `A3` Desktop IDE (`PLAN-04`) | `3-Pane Multi-Tab Workstation`, đồng bộ `Normalized Store + SSE + BroadcastChannel`, `0%` lệch trường `/board ↔ /desktop` | Đã vá đủ 3 lỗi lệch dữ liệu (`BACKLOG + IN_REVIEW`, `${projectKey}-${number}`, `st.done`) và 9 trường chi tiết; kiểm chứng bởi `desktop-multitab-and-parity.test.ts` (`8/8` PASS) | ✅ PASS |
| `A4` Native Avalonia (`PLAN-05`) | Solution `.NET 8` 4 đích (`Core/Windows/Android/iOS`) + `HeadlessTests`, `100% KztekComponentAvalonia` (Rule R9), 6 `UserControl` (§20.4), `G012`, `0` Emoji/HTML thô | `18` tệp AXAML trong `Mobile.Core` đều `≤ 132` dòng, **`71` điểm dùng `kz:Kz*`**, **`0` thẻ HTML thô**, `KzMobileTopBarView` đặt ngoài `ScrollViewer` (`G012`), `KzBottomTabNavView` dùng `5` `PathIcon` vector, `11/11` Headless tests PASS | ✅ PASS |
| `A5` Ticket & Zalo (`PLAN-05`) | Đồng bộ 2 chiều `CustomerTicket ↔ Task (< 1s)`, `EC-06`, chống vòng lặp `syncOrigin`, chống Replay Zalo `± 300s`, `TicketSlideOverDrawer (620px)` | Đồng bộ 2 chiều kèm bảo vệ `projectId` (`TL-FIX-G1-02`), cổng `/api/tickets/track/[code]` lọc sạch `isInternalOnly` & ẩn email kỹ sư (`BR-16`), `8/8` unit tests PASS | ✅ PASS |

---

## 3. Các Bản Vá Cứng Hóa Trong Vòng Review (`TL-FIX-G1-01..04`)

Áp dụng nguyên tắc **Two-Eyes Principle (Rule R4)**, Tech Lead đã phát hiện và sửa dứt điểm 4 điểm rủi ro bảo mật/ổn định ngay trong Bước 4.1:

| Mã bản vá | Mức độ | Tệp tác động | Lỗ hổng phát hiện | Giải pháp đã áp dụng & xác minh |
|---|---|---|---|---|
| `TL-FIX-G1-01` | **High** | `src/app/api/projects/[projectId]/tasks/bulk/route.ts` | Nhánh `action: "RESTORE"` cập nhật `snap.sprintId` trực tiếp từ payload client mà không xác minh `sprintId` thuộc `projectId` hiện tại (Cross-Project IDOR, OWASP A01). | Thu thập toàn bộ `sprintId` non-null trong `validSnapshots`, đối chiếu bằng `prisma.sprint.findMany({ where: { id: { in: restoreSprintIds }, projectId } })`, trả `400 INVALID_SPRINT` nếu có Sprint ngoài dự án. |
| `TL-FIX-G1-02` | **High** | `src/lib/ticket-task-sync.ts` | Cả `syncTicketFromTaskChange` và `syncTaskFromTicketChange` chưa đối chiếu `projectId` giữa `CustomerTicket` và `Task` trước khi ghi chéo trạng thái (nguy cơ Cross-Project Tampering nếu phát sinh liên kết chéo). | Bổ sung chốt kiểm tra `ticket.projectId !== params.projectId` (chiều Task → Ticket) và `task.projectId !== params.projectId` (chiều Ticket → Task); từ chối đồng bộ và ghi log cảnh báo nếu lệch dự án. |
| `TL-FIX-G1-03` | **High** | `src/app/api/integrations/zalo/webhook/route.ts` • `src/lib/zalo/replay-guard.ts` | (1) `verifyZaloReplayWindow` chạy TRƯỚC khi xác thực chữ ký HMAC/secret, cho phép kẻ tấn công chưa xác thực làm ô nhiễm Nonce Cache (Pre-Auth Nonce Pollution DoS); (2) `seenNonces` Map chưa có trần kích thước (OOM DoS). | Đảo thứ tự: xác thực chữ ký HMAC / `safeEqual` (`timingSafeEqual` có kiểm tra độ dài buffer) TRƯỚC, sau đó mới chạy `verifyZaloReplayWindow`; đặt trần `MAX_ZALO_NONCE_ENTRIES = 10.000` kèm FIFO eviction. |
| `TL-FIX-G1-04` | **Medium** | `src/app/api/projects/[projectId]/tasks/export/route.ts` | Nhánh `format=xlsx` gom không giới hạn toàn bộ dòng vào RAM trước khi dựng XML OpenXML, có nguy cơ gây OOM DoS trên dự án cực lớn. | Đặt trần `MAX_XLSX_EXPORT_ROWS = 10.000` cho nhánh `xlsx` (vượt ngưỡng trả `413 XLSX_ROW_LIMIT_EXCEEDED` và hướng dẫn dùng `format=csv` streaming O(500)). |

---

## 4. Kết quả Thực thi `/verify-pr` Thực tế (Sau Khi Áp Dụng `TL-FIX-G1-01..04`)

| Cổng kiểm chứng | Lệnh thực thi | Kết quả thực tế | Trạng thái |
|---|---|---|---|
| TypeScript Static Check | `npx tsc --noEmit` | `0` lỗi kiểu, `Exit 0` | ✅ PASS |
| Production Build | `npm run build` | Next.js 16.3.1 Turbopack build sạch, `Exit 0` | ✅ PASS |
| Vitest Unit & Security Suite | `npx vitest run` | **`17/17` test files, `98/98` tests PASS** (`0` fail, gồm `api-auth-coverage` `75/75` routes) | ✅ PASS |
| OpenAPI 3.1.0 Drift Check | `npm run openapi:generate` + `git diff` | `29` schemas, `12` paths, `0` diff | ✅ PASS |
| `.NET 8` Solution Build | `dotnet build mobile\KztekWorkManagement.sln -c Release` | 5/5 projects build thành công, **`0` Warning, `0` Error** | ✅ PASS |
| Avalonia Headless Suite | `dotnet test mobile\KztekWorkManagement.sln -c Release --no-build` | **`11/11` tests PASS** (`0` fail, `0` skipped) | ✅ PASS |

---

## 5. Kiểm Toán Bảo Mật `/security-audit-stride` Cho 4 Cụm Rủi Ro Wave 1

### 5.1 Ma trận OWASP Top 10 (2021) — `10/10 PASS`

| Mã OWASP | Danh mục | Đánh giá trên 4 cụm rủi ro Wave 1 | Kết quả |
|---|---|---|---|
| `A01` | Broken Access Control | Toàn bộ `75/75` API routes phủ `withApiAuth` hoặc bảo vệ công khai có kiểm soát; `VIEWER` bị chặn `403 FORBIDDEN_VIEWER` trên `bulk` & `import`; chống Cross-Project IDOR trên `bulk UPDATE/RESTORE` (`TL-FIX-G1-01`) và `Ticket ↔ Task Sync` (`TL-FIX-G1-02`); `/api/tickets/track/[code]` lọc sạch `isInternalOnly` & `internalNotes` (`BR-16`). | ✅ PASS |
| `A02` | Cryptographic Failures | Khóa `auth` của Web Push được mã hóa **AES-256-GCM** (`encryptSecret`) trước khi lưu trong `web-push-store.ts`; chữ ký Zalo Webhook dùng `timingSafeEqual` với kiểm tra độ dài chuẩn (`TL-FIX-G1-03`). | ✅ PASS |
| `A03` | Injection | `sanitizeSpreadsheetCell` chặn tuyệt đối **CSV/Excel Formula Injection** (`=`, `+`, `-`, `@`, `\t`, `\r`) bằng tiền tố `'` cho cả CSV lẫn XLSX; `xlsx-mini.ts` thực hiện `escapeXml` đầy đủ; toàn bộ truy vấn DB qua Prisma parameterized queries. | ✅ PASS |
| `A04` | Insecure Design | Đồng bộ 2 chiều `Ticket ↔ Task` chống vòng lặp vô hạn bằng `syncOrigin` (`TASK` / `TICKET`), xử lý `EC-06` mở lại `OPEN` kèm ghi chú nội bộ khi Task bị hủy; `Import CSV` hỗ trợ chế độ `dryRun` xem trước trước khi ghi DB. | ✅ PASS |
| `A05` | Security Misconfiguration | `globals.css` sạch `!important`, `Zalo Webhook` fail-closed `403` khi chưa cấu hình secret; `export` gắn `Cache-Control: no-store` và làm sạch tên file `safeFilePrefix`. | ✅ PASS |
| `A06` | Vulnerable & Outdated Components | `xlsx-mini.ts` viết bằng `node:zlib` thuần (`0` dependency ngoài, tránh CVE từ thư viện Excel cũ); `Mobile.Core` sử dụng Avalonia `11.0.10` ổn định trên `.NET 8`. | ✅ PASS |
| `A07` | Identification & Authentication Failures | `POST/DELETE /api/push/web-subscribe` bọc `withApiAuth`, chỉ cho phép xóa subscription thuộc đúng `existing.userId === user.id`; Zalo Webhook xác thực HMAC/secret trước khi xử lý (`TL-FIX-G1-03`); `Mobile.Core` bổ sung `ISecureTokenStore` + `BiometricAuthService`. | ✅ PASS |
| `A08` | Software & Data Integrity Failures | `public/openapi.json` đồng bộ `0` drift với `src/contracts/*`; `Bulk UPDATE/RESTORE` tăng `version` lạc quan; `Import CSV` dùng `prisma.$transaction` cấp phát mã `number` tuần tự theo lô `250` dòng. | ✅ PASS |
| `A09` | Security Logging & Monitoring Failures | Ghi log cảnh báo có cấu trúc cho từ chối chữ ký Zalo, chặn đồng bộ chéo dự án (`TL-FIX-G1-02`), và ghi nhận sự kiện Web Push vào `TransactionalOutbox`. | ✅ PASS |
| `A10` | Server-Side Request Forgery (SSRF) | `validateWebPushEndpoint` bắt buộc giao thức `https:`, cấm thông tin xác thực trong URL, chặn mọi IP/loopback/private/link-local/metadata (`169.254.169.254`, `10.*`, `172.16-31.*`, `192.168.*`, IPv6) và chỉ cho phép allowlist nhà cung cấp Push chuẩn (`FCM`, `Mozilla`, `Apple`, `WNS`). | ✅ PASS |

### 5.2 Ma trận STRIDE 6 Trục Cho 4 Bề Mặt Mới — `6/6 MITIGATED`

| Trục STRIDE | Nguy cơ cụ thể trên Wave 1 | Cơ chế kiểm soát đã xác minh | Kết quả |
|---|---|---|---|
| **S — Spoofing** | Giả mạo gói tin Zalo Webhook hoặc đăng ký Web Push thay người khác | `withApiAuth` gắn `user.id` từ phiên xác thực trên `/api/push/web-subscribe`; Zalo Webhook bắt buộc chữ ký HMAC `x-zevent-signature` hoặc secret khớp `timingSafeEqual` trước mọi xử lý (`TL-FIX-G1-03`). | ✅ MITIGATED |
| **T — Tampering** | Sửa chéo dự án qua `Bulk RESTORE`, `Ticket ↔ Task Sync`, hoặc chèn công thức Excel độc hại | Khóa kiểm tra sở hữu `projectId` trên `sprintId` ở `Bulk UPDATE/RESTORE` (`TL-FIX-G1-01`) và đối chiếu 2 chiều `projectId` trong `ticket-task-sync.ts` (`TL-FIX-G1-02`); tiền tố `'` chống Formula Injection cho mọi ô CSV/XLSX. | ✅ MITIGATED |
| **R — Repudiation** | Phát lại gói tin Zalo Webhook cũ hoặc chối bỏ thao tác đồng bộ/bulk | Cửa sổ chống Replay `± 300s` + Replay Nonce Cache (`REPLAY_EXPIRED` / `REPLAY_DUPLICATE` trả `401`); sự kiện `EC-06` tạo `TicketComment` nội bộ ghi rõ `actorName` & lý do hủy; `Bulk DELETE` ghi `SyncTombstone` kèm `deletedById`. | ✅ MITIGATED |
| **I — Information Disclosure** | Lộ ghi chú nội bộ (`internalNotes` / `isInternalOnly`) ra cổng khách hàng `/portal` hoặc lộ khóa `auth` Web Push | `sanitizePublicTicketPayload` trên `GET /api/tickets/track/[code]` lọc sạch `isInternalOnly`, ẩn email nhân viên, loại bỏ hoàn toàn `internalNotes`; khóa `auth` Web Push mã hóa AES-256-GCM (`enc:v1:...`). | ✅ MITIGATED |
| **D — Denial of Service** | Tải tệp CSV khổng lồ, xuất XLSX làm tràn RAM, hoặc spam gói tin Zalo giả làm phình Nonce Cache | Giới hạn `MAX_IMPORT_BYTES = 5 MB` & `MAX_IMPORT_ROWS = 5.000`; xuất CSV dùng `ReadableStream` O(500); xuất XLSX áp trần `MAX_XLSX_EXPORT_ROWS = 10.000` (`TL-FIX-G1-04`); Zalo xác thực chữ ký trước Nonce Cache + trần `10.000` entries FIFO (`TL-FIX-G1-03`); rate-limit IP trên cổng `/api/tickets/track/[code]`. | ✅ MITIGATED |
| **E — Elevation of Privilege** | Tài khoản `VIEWER` thực thi `Bulk Update/Delete/Restore` hoặc `Import CSV`; khách hàng `/portal` giả mạo `isStaff` | `bulk/route.ts` & `import/route.ts` kiểm tra vai trò dự án và chặn cứng `VIEWER` bằng `403 FORBIDDEN_VIEWER`; `POST /api/tickets/track/[code]` ép cứng `isStaff: false, isInternalOnly: false`. | ✅ MITIGATED |

---

## 6. Bàn giao cho Bước `4.2` (`ux-ui-reflection`) & Bước `4.3` (`qa-engineer`)

- **Không làm lại (`do_not_redo`):** Toàn bộ mã nguồn Wave 1 (`PLAN-03`, `PLAN-04`, `PLAN-05`), 4 bản vá cứng hóa `TL-FIX-G1-01..04`, kiểm chứng `/verify-pr` (`tsc`, `build`, `98/98` Vitest, `11/11` Avalonia Headless, `0` OpenAPI drift) và kiểm toán `/security-audit-stride` (`10/10` OWASP, `6/6` STRIDE) đã hoàn tất và ĐẠT 100%.
- **Lưu ý quan trọng (`watch_out`):**
  1. Bước `4.2` (`ux-ui-reflection`) tập trung chạy ứng dụng thật, chụp screenshot Light/Dark cho Web (`/board`, `/desktop`, `/tickets`), Mobile Web (`390×844` với Bottom Bar 5 nút) và đối chiếu 4 trục R1–R4 (WCAG AA, Rule R14.1–R14.3, `G012`, sạch Emoji/HTML thô).
  2. Bước `4.3` (`qa-engineer`) viết & chạy `tests/e2e/wave1-gate-g1.spec.ts` cùng regression `wave0-gate-g0.spec.ts` + `plan02-backbone.spec.ts`, đo benchmark thực tế (`< 50ms` chuyển góc nhìn, `60 FPS` virtual grid, `0%` lệch `/board ↔ /desktop`, `< 1s` đồng bộ `Ticket ↔ Task`) và xác minh dọn sạch dữ liệu kiểm thử `COUNT([TEST]) = 0`.
  3. Không chạy `npx prisma generate` (dùng Prisma Client hiện có) và trên Windows chạy `dotnet test mobile/KztekWorkManagement.sln --no-build`.
