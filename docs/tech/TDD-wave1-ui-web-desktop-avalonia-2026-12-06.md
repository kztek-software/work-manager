# TÀI LIỆU THIẾT KẾ KỸ THUẬT CHI TIẾT (TDD): HỆ SINH THÁI GIAO DIỆN ĐA BỀ MẶT WAVE 1 (`PLAN-03` + `PLAN-04` + `PLAN-05`) & ĐÓNG CỔNG NGHIỆM THU `GATE G1`

- **Mã tài liệu:** `TDD-wave1-ui-web-desktop-avalonia-2026-12-06`
- **Phiên bản:** `1.0` — Bước `1.1/12` (`WF-FEATURE` • Kế hoạch `PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06`)
- **Ngày ban hành:** `2026-12-07`
- **Tác giả:** `Tech Lead (L3 — Lead)` — Báo cáo trực tiếp: `Engineering Manager (L2)` & `CTO (L1)`
- **Phạm vi thực thi:** Toàn bộ **3 gói giao diện Wave 1 (`236 Man-Days`, ưu tiên `P0`)** đã được mở khóa theo biên bản `DEPLOY-plan02-backbone-2026-12-04.md`:
  - **`PLAN-03` (`106 MD`):** Lõi Web `60 FPS`, Giải phẫu 5 God-Components (`< 280 dòng/file`), `KzUI Primitives`, `KzVirtualTaskGrid Auto-Size *`, `TaskInspectorDrawer (560px)`, `Excel/CSV I/O` & Mobile Web PWA (`A1`, `A2`).
  - **`PLAN-04` (`42 MD`):** Desktop `3-Pane Multi-Tab Workstation`, đồng bộ `Normalized Store + SSE` đạt `0%` độ lệch `/board ↔ /desktop` (`A3`).
  - **`PLAN-05` (`88 MD`):** Native Mobile `C# .NET 8` Avalonia Solution 4 Projects chuẩn `100% KztekComponentAvalonia` (`Rule R9`) + 6 `UserControl` (`G012`, `G018`) & Đồng bộ 2 chiều `CustomerTicket ↔ Task (< 1s)` + `TicketSlideOverDrawer (620px)` + Chống Replay `± 300s` Zalo Webhook (`A4`, `A5`).
- **Tài liệu căn cứ:** `MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`Chương 2–8`, `Gate G1`), `DEPLOY-plan02-backbone-2026-12-04.md`, `DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` (`Rule R9`, `Rule R14`, `§20.4`), `SPEC-feature-gap-and-epics-2026-12-03.md`, và `code-graph/CODE-GRAPH.md` *(v2.7)*.

---

## 1. Kết Quả Khảo Sát Thực Địa Mã Nguồn (`Reverse Code-to-Doc Audit`)

Trước khi chốt bản thiết kế, Tech Lead đã kiểm đếm trực tiếp trên mã nguồn hiện hành (`main` sau `PLAN-02`) và môi trường biên dịch Windows thực tế để loại bỏ hoàn toàn sai số ước lượng:

| Hạng Mục Khảo Sát Thực Tế | Đường Dẫn Chính Xác Trong Repo | Số Liệu Đo Thực Tế | Đích Chuẩn Hóa Wave 1 (`GATE G1`) |
|---|---|---|---|
| **God-Component #1** | `src/components/app-shell.tsx` | **`1.971` dòng** | Tách thành shell điều phối + 6 module con, mỗi file **`< 280` dòng**. |
| **God-Component #2** | `src/app/board/board-view.tsx` | **`1.647` dòng** | Tách thành bộ lọc, Kanban+ Swimlanes, thanh Bulk Action, mỗi file **`< 280` dòng**. |
| **God-Component #3** | `src/components/board/task-dialog.tsx` *(không phải `tasks/`)* | **`1.702` dòng** | Tách thành form metadata, WBS/DAG, checklist, bình luận, mỗi file **`< 280` dòng**. |
| **God-Component #4** | `src/app/projects/[projectId]/settings/page.tsx` | **`1.630` dòng** | Tách theo từng tab cấu hình (General, SMTP, Zalo, Branding, Security), mỗi file **`< 280` dòng**. |
| **God-Component #5** | `src/app/projects/[projectId]/users/page.tsx` | **`2.312` dòng** | Tách thành bảng nhân sự, ma trận vai trò, quản lý nhóm, dialog CRUD, mỗi file **`< 280` dòng**. |
| **Bảng kiểu toàn cục CSS** | `src/app/globals.css` | **`1.154` dòng • `411` lệnh `!important`** | Gỡ sạch **`411 → 0`** lệnh `!important` (chuyển sang `@layer` + CSS variables + `KzUI Primitives`). |
| **Client Cache hiện hữu** | `src/lib/tab-cache.ts` | **`377` dòng** *(Map RAM đơn lẻ, không IndexedDB)* | Nâng cấp thành `Normalized Store + IndexedDB < 50ms` nối `GET /api/sync/delta` & SSE. |
| **Desktop Workstation** | `src/app/desktop/page.tsx` (`710` dòng) & `src/components/desktop/desktop-split-view.tsx` (`614` dòng) | **`1.324` dòng** *(dùng `useState`/`fetch` rời rạc, 3 lỗi lệch, thiếu 9 trường)* | Hợp nhất 100% vào `Normalized Store + SSE`, sửa 3 lỗi lệch + 9 trường, dựng `3-Pane Multi-Tab IDE`. |
| **Ticket Drawer & Zalo Webhook** | `src/components/tickets/ticket-drawer.tsx` (`907` dòng) & `src/app/api/integrations/zalo/webhook/route.ts` (`125` dòng) | Drawer `907` dòng chưa có phím tắt `J/K`, `Alt+C/D/L`; Zalo mới kiểm `timestamp` tùy chọn, chưa có Replay Nonce Cache | Chuẩn hóa `TicketSlideOverDrawer (620px)` + đồng bộ 2 chiều `Ticket ↔ Task (< 1s)` + khóa Replay `± 300s` bắt buộc. |
| **Gói npm (`package.json`)** | `package.json` | Chưa cài `@tanstack/react-virtual`, `exceljs`, `web-push` | Cài `@tanstack/react-virtual` (nhẹ, 0-dep) cho `KzVirtualTaskGrid 60 FPS`; xây bộ Streaming CSV/XLSX & Web Push VAPID chuẩn RFC bằng `node:crypto` + `zlib` thuần (tránh phình bundle & lỗ hổng gói ngoài). |
| **Môi trường `.NET 8` & `KztekComponentAvalonia`** | `mobile/KztekWorkManagement.sln` (`2` projects hiện tại) & `E:\KZTEK\Code_Git\5.BaseUI\KztekComponentAvalonia` | Đã cài `.NET SDK 8.0.425`; **chưa cài workload `android`/`ios`**; tìm thấy kho `KztekComponentAvalonia` cục bộ trên máy (`Controls/KzButton.cs`, `KzCard`, `KzBadge`, `KzComboBox`, `KzAlert`, `KzEmptyState`, ...) | Tách Solution thành **4 projects `.NET 8` + `HeadlessTests`** với cơ chế `TargetFramework` động (mặc định `net8.0` để `dotnet build` & `dotnet test` xanh `Exit 0` trên Windows & Ubuntu CI; bật `net8.0-android`/`net8.0-ios` khi `-p:EnableMobileWorkload=true`), tích hợp gói `KztekComponentAvalonia` nội bộ trong `Mobile.Core` khớp 100% API `Rule R9` để không gãy build CI. |
| **Kiểm soát API Zero-Trust (`KS-02`)** | `tests/unit/api-auth-coverage.test.ts` | Khóa cứng **`71` routes** (`62` `withApiAuth` + `9` public allowlist) | Wave 1 bổ sung **`4` routes bảo vệ mới** (`import`, `export`, `bulk`, `web-subscribe`) → Tổng **`75` routes** (`66` `withApiAuth` + `9` public). |

---

## 2. Kiến Trúc Tổng Thể Đa Bề Mặt & Hợp Nhất Dữ Liệu (`A1`, `A2`, `A3`)

Mục tiêu cốt lõi của Wave 1 là xóa bỏ hoàn toàn tình trạng phân mảnh trạng thái giữa Web (`/board`), Mobile Web (`A2`) và Desktop Workstation (`/desktop`) bằng một lớp dữ liệu duy nhất ở Client (**Single Normalized Client Store**) kết hợp lưu trữ bền vững trên `IndexedDB` và đồng bộ vi sai qua `GET /api/sync/delta` + luồng SSE `/api/board/stream`.

![Hình 1: Kiến trúc Normalized Client Store, IndexedDB < 50ms, SSE và Delta Sync kết nối đồng nhất A1, A2, A3 với Backend PostgreSQL 17](images/tdd-wave1-store-sse-delta-sync.png)
*Hình 1: Luồng đồng bộ một chiều kết hợp Optimistic Update, IndexedDB Persistence (< 50ms), SSE Stream và Delta Sync trên toàn bộ 3 bề mặt trình duyệt (A1 Web 60 FPS, A2 Mobile PWA, A3 Desktop 3-Pane IDE).*

### 2.1. Thiết Kế `Normalized Client Store + IndexedDB < 50ms` (`Bước 2.1`)

Giữ nguyên 100% chữ ký hàm xuất khẩu cũ của `src/lib/tab-cache.ts` (`getTabCache`, `setTabCache`, `mutateTabCache`, `invalidateTaskRelatedCaches`, `useCachedFetch`) để không gây hồi quy cho các trang chưa chuyển đổi, đồng thời xây mới lõi chuẩn hóa tại `src/lib/client-store.ts` và `src/lib/idb-storage.ts`:

1. **Cấu trúc Entity Tables chuẩn hóa (tránh nhân bản đối tượng giữa các View):**
   - `tasksById: Record<string, TaskItem>` (chứa đủ các trường Wave 1: `parentId`, `hierarchyLevel`, `hierarchyPath`, `estimatedHours`, `progressPercent`, `version`, `isBlocked`, `startedAt`, `cancelledAt`, `cancelReason`, `contactName`, `contactPhone`, `sprintId`, `type`, `labels`, `attachments`, `subtasks`).
   - `taskIdsByProject: Record<string, string[]>`, `projectsById: Record<string, ProjectDto>`, `sprintsByProject: Record<string, SprintDto[]>`, `ticketsById: Record<string, CustomerTicketDto>`.
   - `syncCursorByProject: Record<string, string>` (lưu mốc `serverTime` ISO-8601 gần nhất để gọi `GET /api/sync/delta?projectId=...&since=...`).
2. **Tầng bền vững `IndexedDB` (`src/lib/idb-storage.ts` — `kztek_work_cache_v1`):**
   - Dùng API `indexedDB` nguyên bản của trình duyệt (0 gói ngoài, tự hạ cấp an toàn về RAM khi SSR hoặc chế độ ẩn danh bị chặn IDB).
   - Khi mở `/board`, `/desktop` hoặc chuyển đổi góc nhìn (`List ↔ Kanban ↔ MyWork`), Store đọc tức thì từ RAM (`< 5ms`) hoặc hydrate từ `IndexedDB` (`P95 ≤ 35ms`, đạt chuẩn `< 50ms` của `GATE G1`), sau đó chạy ngầm `GET /api/sync/delta` để áp dụng `upserts` & xóa `tombstones`.
3. **Đồng bộ thời gian thực & đa tab trình duyệt:**
   - Một kết nối SSE dùng chung (`src/lib/sse-client.ts`) tới `/api/board/stream?projectId=...` có cơ chế tự kết nối lại (`Exponential Backoff 1s → 30s`); mỗi khi nối lại sau đứt mạng, tự động bắn `GET /api/sync/delta` để bù 100% sự kiện rơi.
   - Kênh `BroadcastChannel("kztek-work-store-v1")` đồng bộ tức thì mọi thay đổi giữa các tab `/board` và `/desktop` mở song song trên cùng trình duyệt (`< 10ms`, độ lệch `0%`).
4. **Optimistic Update, Undo `Ctrl+Z` `8s` & Hòa giải `HTTP 409 FIELD_CONFLICT`:**
   - Mọi thao tác cập nhật (`PATCH` đơn lẻ hoặc `POST /bulk`) ghi snapshot trước khi sửa vào ngăn xếp `UndoStack` (TTL `8.000ms`), cập nhật ngay trên Store để UI phản hồi tức thì (`0ms`), sau đó gửi request kèm `baseVersion`.
   - Nếu máy chủ trả **`200 OK` (`autoMerged: true`)**: tự động hợp nhất payload mới vào `tasksById` và hiện Toast thông tin nhẹ.
   - Nếu máy chủ trả **`409 FIELD_CONFLICT`**: rollback các trường xung đột, mở hộp thoại `KzModal` so sánh trực quan 2 cột (`Giá trị của bạn` vs `Giá trị mới nhất trên máy chủ` từ `serverState` & `conflictingFields`) để người dùng chọn *Giữ bản máy chủ* hoặc *Ghi đè với `baseVersion = serverVersion`*.

### 2.2. Bộ `KzUI Primitives` & Lộ Trình Gỡ Sạch `411` Lệnh `!important` (`Bước 2.1`)

1. **Bộ 5 thành phần nguyên thủy chuẩn hóa (`src/components/ui/kz-*.tsx`):**
   - `kz-drawer.tsx` (`KzDrawer`): Ngăn kéo trượt phải/trái/dưới (hỗ trợ `width="560px"` cho `TaskInspectorDrawer`, `width="620px"` cho `TicketSlideOverDrawer`, và `variant="sheet"` cho `MobileFullSheet`), có focus trap, phím `Esc`, backdrop mờ và animation `200ms` mượt `60 FPS`.
   - `kz-modal.tsx` (`KzModal`): Hộp thoại chuẩn thay thế dần `primereact/dialog`, hỗ trợ kích thước `sm/md/lg/xl`, nút đóng `Esc`, phím tắt `<kbd>` chuẩn `Rule R14.2`.
   - `kz-combobox.tsx` (`KzCombobox`): Danh sách thả xuống tìm kiếm real-time, điều hướng mũi tên `↑/↓/Enter`, portal chống cắt tràn (`overflow-hidden`), thay thế `primereact/dropdown` rườm rà.
   - `kz-toast.tsx` (`KzToast` + `useKzToast`): Hệ thống thông báo góc phải dưới hỗ trợ nút hành động **`Hoàn tác (Ctrl+Z)`** kèm thanh đếm ngược `8s`.
   - `kz-badge.tsx` (`KzBadge`): Huy hiệu trạng thái, ưu tiên, `isBlocked` (đỏ WCAG AA `#DC2626`), WBS level (`EPIC/STORY/TASK`), căn giữa dọc tuyệt đối `inline-flex items-center` (`Rule R14.1`).
2. **Chiến lược dọn sạch `411` lệnh `!important` trong `src/app/globals.css`:**
   - Nguyên nhân gốc: trước đây `globals.css` ghi đè PrimeReact và chế độ `.dark` bằng hàng trăm bộ chọn `!important`.
   - Giải pháp: Gom toàn bộ token màu Light/Dark vào `@layer base` (`:root`, `.dark, [data-theme="dark"]`), đưa quy tắc ghi đè PrimeReact còn lại vào `@layer components` với độ đặc hiệu rõ ràng (`.kz-app .p-dialog`, `.kz-app .p-dropdown`) thay vì `!important`, đồng thời thay thế PrimeReact tại các bề mặt Wave 1 bằng `KzUI Primitives`. Xác minh bằng kiểm tra tự động `Select-String "!important" src/app/globals.css` đạt **`0` dòng**!

### 2.3. Bản Đồ Giải Phẫu 5 God-Components (`9.262 dòng → < 280 dòng/file`, `Bước 2.1`)

Mọi tệp lớn phải được tách theo ranh giới trách nhiệm đơn lẻ (**SRP**), giữ nguyên 100% hành vi và export gốc để không gãy bất kỳ import nào:

| God-Component Gốc | Số Dòng Hiện Tại | Cấu Trúc Module Con Sau Khi Giải Phẫu (Mỗi Tệp `< 280` Dòng) |
|---|---|---|
| `src/components/app-shell.tsx` | `1.971` | `app-shell.tsx` (orchestrator) + `src/components/shell/{sidebar-nav.tsx, project-switcher.tsx, sidebar-splitter.tsx, top-header.tsx, mobile-nav-drawer.tsx, shell-shortcuts.ts}` |
| `src/app/board/board-view.tsx` | `1.647` | `board-view.tsx` (container) + `src/components/board/{board-toolbar.tsx, board-filters.ts, kanban-column.tsx, kanban-swimlanes.tsx, cancelled-archive-table.tsx}` |
| `src/components/board/task-dialog.tsx` | `1.702` | `task-dialog.tsx` (shell) + `src/components/board/task-dialog/{task-dialog-header.tsx, task-metadata-panel.tsx, task-description-section.tsx, task-subtasks-section.tsx, task-dependencies-section.tsx, task-comments-section.tsx, task-cancel-modal.tsx}` |
| `src/app/projects/[projectId]/settings/page.tsx` | `1.630` | `settings/page.tsx` (tab router) + `src/components/settings/{general-settings-tab.tsx, branding-settings-tab.tsx, smtp-settings-tab.tsx, zalo-settings-tab.tsx, project-danger-zone.tsx}` |
| `src/app/projects/[projectId]/users/page.tsx` | `2.312` | `users/page.tsx` (tab router) + `src/components/users/{users-table.tsx, user-form-modal.tsx, teams-management-tab.tsx, roles-matrix-tab.tsx, project-members-tab.tsx}` |

---

## 3. Thiết Kế Trải Nghiệm Web `60 FPS`, Peek Drawer & Excel I/O (`Bước 2.2`)

### 3.1. `UnifiedViewSwitcher`, `KzVirtualTaskGrid Auto-Size *` & `Kanban+ Swimlanes`

1. **`UnifiedViewSwitcher` (`src/components/board/unified-view-switcher.tsx`):**
   - Thanh chuyển đổi tức thì giữa **`Kanban+`** • **`Bảng Lưới (Grid)`** • **`Nhóm Swimlanes`** đọc chung từ `Normalized Client Store` → thời gian chuyển đổi ấm **`P95 ≤ 35ms` (`< 50ms`)**, giữ nguyên bộ lọc đang chọn và lưu tùy chọn vào `localStorage`.
2. **`KzVirtualTaskGrid` (`src/components/board/kz-virtual-task-grid.tsx`):**
   - Dùng `@tanstack/react-virtual` ảo hóa hàng (`overscan: 12`), hỗ trợ tập dữ liệu tới **`10.000` dòng đạt `60 FPS`** (`frame time ≤ 16.6ms`).
   - Hỗ trợ **cây WBS 4 tầng** (`EPIC → STORY → TASK → Subtask`) với nút mở rộng/thu gọn (`Expand/Collapse`) theo `hierarchyPath`, thụt lề `20px × (level - 1)`, hiển thị thanh tiến độ `progressPercent` và huy hiệu đỏ `isBlocked` (kèm tooltip danh sách mã việc đang chặn).
   - Hỗ trợ **3 mật độ hiển thị**: `Compact (32px)` • `Standard (38px)` • `Touch (52px)`.
   - Chuẩn cột **`Auto-Size *` (`Rule R14.3`)**: các cột cố định (`Checkbox 36px`, `Mã việc 96px`, `Trạng thái 124px`, `Ưu tiên 92px`, `Phụ trách 148px`, `Hạn chót 112px`, `Tiến độ 96px`), cột **Tiêu đề công việc** dùng `flex: 1 1 auto; min-width: 260px` (`Auto-Size *`), không cắt cụt vô lý và không tràn ngang.
3. **`Kanban+ Swimlanes` (`src/components/board/kanban-swimlanes.tsx`):**
   - Gom nhóm ngang theo `Không nhóm (Mặc định)` • `Người phụ trách` • `Độ ưu tiên` • `Sprint` • `Epic cha (WBS)`.
   - Trên mỗi thẻ công việc bổ sung huy hiệu đỏ `isBlocked` (`#DC2626` đạt AA), chỉ báo WBS (`EPIC`/`STORY`) và đếm subtask hoàn thành.

### 3.2. `TaskInspectorDrawer (560px)` + `J/K` & `Floating Bulk Action Bar + Undo 8s`

1. **`TaskInspectorDrawer` (`src/components/board/task-inspector-drawer.tsx`):**
   - Xây trên `KzDrawer` (`width="560px"`), cho phép xem nhanh và chỉnh sửa tại chỗ (`inline edit`) tiêu đề, trạng thái, ưu tiên, người phụ trách, ngày bắt đầu/hạn chót, nhãn, phụ thuộc `DAG`, checklist và bình luận mà không rời khỏi bảng/lưới.
   - Phím tắt không chuột: **`J`** (chọn việc kế tiếp), **`K`** (chọn việc trước đó), **`Enter`** (mở Drawer), **`Esc`** (đóng Drawer), **`Ctrl+S`** (lưu nhanh). Tất cả nút chính có hiển thị `<kbd>` (`Rule R14.2`).
2. **`Floating Bulk Action Bar` (`src/components/board/floating-bulk-action-bar.tsx`) & `POST /api/projects/[projectId]/tasks/bulk`:**
   - Khi tích chọn `≥ 1` dòng trên `KzVirtualTaskGrid` hoặc thẻ trên Kanban, thanh nổi hiện ở đáy màn hình với các tác vụ hàng loạt: *Đổi Trạng thái*, *Gán Người phụ trách*, *Chuyển Sprint*, *Đổi Ưu tiên*, *Xóa hàng loạt*.
   - Gọi `POST /api/projects/[projectId]/tasks/bulk` (bọc `withApiAuth`, chặn `VIEWER` bằng `403 FORBIDDEN_VIEWER`, kiểm tra quyền dự án, chạy trong `prisma.$transaction`, ghi `SyncTombstone` nếu xóa và phát 1 sự kiện SSE gộp).
   - Lưu trạng thái trước thao tác vào `UndoStack` kèm Toast **`Đã cập nhật N công việc — Hoàn tác (Ctrl+Z)`** hiệu lực **`8 giây`**.

### 3.3. Luồng `Excel/CSV Import-Export` Streaming (`10 MD` — `5.000 dòng < 8s`)

- **Xuất dữ liệu (`GET /api/projects/[projectId]/tasks/export`):**
  - Bọc `withApiAuth`, hỗ trợ `?format=csv|xlsx` (mặc định `csv` có BOM UTF-8 `0xEF 0xBB 0xBF` mở chuẩn tiếng Việt trên Microsoft Excel; `xlsx` sinh chuẩn OpenXML `.xlsx` nén ZIP nhẹ bằng `node:zlib` thuần không cần thư viện nặng dễ dính CVE).
  - Truy vấn phân lô theo con trỏ (`batch = 500` dòng) đẩy qua `ReadableStream` (`Transfer-Encoding: chunked`) để bộ nhớ RAM giữ mức hằng số `O(500)` và xuất `5.000` dòng trong `< 3s`.
  - **Chống CSV/Excel Formula Injection (`OWASP`):** Mọi ô văn bản bắt đầu bằng `=`, `+`, `-`, `@`, `\t`, `\r` đều tự động tiền tố bằng dấu nháy đơn `'` trước khi xuất!
- **Nhập dữ liệu (`POST /api/projects/[projectId]/tasks/import`):**
  - Bọc `withApiAuth`, chặn `VIEWER`, giới hạn kích thước tệp `≤ 5 MB` và số dòng tối đa `5.000` dòng/lần.
  - Hỗ trợ chế độ `dryRun=true` (trả về bảng xem trước + danh sách lỗi từng dòng để hiển thị trên `KzModal` Import Wizard) và `dryRun=false` (chèn theo lô `250` dòng trong `prisma.$transaction`, tự sinh `Task.number` nguyên tử và `hierarchyPath` hợp lệ `ltree`).
- **Hợp đồng `OpenAPI 3.1.0`:** Bổ sung schema Zod tại `src/contracts/bulk-and-io.ts` và đăng ký vào `src/contracts/openapi-generator.ts`.

---

## 4. Thiết Kế Mobile Responsive Web PWA (`Bước 2.3` — chạy `∥` Bước 2.2)

1. **Service Worker PWA (`public/sw.js`) & Đăng ký (`src/components/mobile/pwa-register.tsx`):**
   - Áp dụng chiến lược **`Stale-While-Revalidate`** cho tài nguyên tĩnh (`/_next/static/*`, `/icons/*`, `/manifest.json`) và **`Network-First + Fallback Offline Shell`** cho điều hướng trang. Tuyệt đối **KHÔNG cache** các phản hồi API nhạy cảm `/api/auth/*`, `/api/admin/*`, `/api/system/*`.
   - Hỗ trợ lắng nghe sự kiện `push` (hiển thị `self.registration.showNotification`) và `notificationclick` (mở thẳng URL công việc/phiếu khách hàng).
2. **Web Push VAPID (`POST /api/push/web-subscribe` & `DELETE /api/push/web-subscribe`):**
   - Bọc `withApiAuth` (chỉ người dùng đã đăng nhập mới đăng ký được cho chính `session.userId`).
   - Lưu vào bảng mới `WebPushSubscription` (`id`, `userId`, `endpoint @unique`, `p256dh`, `authEnc` mã hóa bằng `encryptSecret()` AES-256-GCM, `userAgent`, `createdAt`, `updatedAt`) qua migration lũy đẳng `CREATE TABLE IF NOT EXISTS "WebPushSubscription"`.
   - Kiểm định SSRF nghiêm ngặt: chỉ chấp nhận `endpoint` giao thức `https:` thuộc danh sách tên miền Push Service chuẩn (`fcm.googleapis.com`, `updates.push.services.mozilla.com`, `web.push.apple.com`, `wns2-*.notify.windows.com`) — chặn hoàn toàn IP nội bộ (`127.0.0.1`, `169.254.169.254`, `10.x`, `192.168.x`).
   - Kết nối trực tiếp vào `TransactionalOutbox` (`channel: "WEB_PUSH"`) tận dụng `DigestCoalescer 180s` sẵn có từ `PLAN-02`.
3. **Giao diện Di động Chuẩn Chạm (`≥ 44px` — `src/components/mobile/`):**
   - **`PersistentBottomBar` (`persistent-bottom-bar.tsx`):** Cố định đáy màn hình trên viewport `< 768px` (`safe-area-inset-bottom`), gồm đúng **5 nút vàng**: `Việc của tôi` • `Bảng việc` • **`(+) Tạo nhanh` (Cam `#D94814` nổi bật)** • `Thông báo` (kèm badge số chưa đọc) • `Menu`.
   - **`MobileFullSheet` & `BottomSheetPicker` (`mobile-full-sheet.tsx`, `bottom-sheet-picker.tsx`):** Xây trên `KzDrawer variant="sheet"` giúp chọn Trạng thái, Ưu tiên, Người phụ trách, Sprint trên màn hình cảm ứng `390×844` thuận tay cái, không bao giờ bị tràn khung.
   - **`SwipeableTaskCard` (`swipeable-task-card.tsx`):** Cử chỉ vuốt mượt theo trục ngang (Pointer/Touch Events, ngưỡng kích hoạt `72px`, khóa trục dọc tránh xung đột cuộn trang):
     - **Vuốt phải (`Swipe Right`):** Hoàn thành nhanh (`DONE`, nền xanh lá `#15803D`) kèm Toast Hoàn tác `8s`.
     - **Vuốt trái (`Swipe Left`):** Mở nhanh `BottomSheetPicker` dời hạn chót (`Hôm nay`, `Ngày mai`, `Tuần sau`, `Chọn ngày`).

---

## 5. Thiết Kế Desktop Workstation `3-Pane Multi-Tab IDE` (`PLAN-04` — `Bước 3.1`)

### 5.1. Danh Sách Sửa Triệt Để 3 Lỗi Lệch Dữ Liệu & 9 Trường Thiếu (`/board ↔ /desktop`)

| Nhóm Lỗi Hiện Tại Trên `/desktop` | Biểu Hiện Đo Được Trong Mã Nguồn Cũ | Giải Pháp Khắc Phục Đạt `0%` Độ Lệch |
|---|---|---|
| **Lỗi #1: Lệch cột trạng thái** | `desktop-split-view.tsx` (dòng `69`) gộp chung `BACKLOG` vào `TODO`, không khớp 5 cột hoạt động của `/board` và không tách bảng lưu trữ `CANCELLED`. | Hiển thị đầy đủ 5 cột chuẩn (`BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`) giống 100% `/board`, kèm bộ lọc bật/tắt `CANCELLED` và quy tắc bắt buộc `cancelReason` (`3–1000` ký tự). |
| **Lỗi #2: Sai mã công việc** | `desktop-split-view.tsx` (dòng `312, 341, 370, 399, 510`) đọc trường giả `t.key` (fallback cứng `"KZ-01"`..`"KZ-04"`, `"KZ-TASK"`) trong khi `Task` chỉ có `number` và `project.key`. | Dùng hàm chuẩn hóa `formatTaskCode(project.key, task.number)` trả đúng mã thật **`${project.key}-${task.number}`** trên toàn bộ thẻ, tab và tiêu đề Inspector. |
| **Lỗi #3: Lệch cờ Subtask** | `desktop-split-view.tsx` (dòng `540, 547`) dùng fallback `st.done ?? st.isCompleted` và không cho bật/tắt trực tiếp. | Chuẩn hóa 100% về **`st.done`** đúng hợp đồng Prisma/OpenAPI 3.1, kết nối trực tiếp mutation cập nhật checklist vào `Normalized Client Store`. |
| **Thiếu 9 trường dữ liệu** | Inspector trên `/desktop` chỉ hiển thị tiêu đề, mô tả, trạng thái, ưu tiên. | Bổ sung đủ **9 trường còn thiếu** ngay trong Pane Inspector: `assigneeId`, `startedAt`, `dueDate`, `sprintId`, `type`, `contactName`, `contactPhone`, `labels`, `attachments` (tái sử dụng các sub-component đã tách ở Bước 2.1). |
| **Lệch trạng thái rời rạc** | `src/app/desktop/page.tsx` dùng `useState`/`fetch` riêng, không nối SSE. | Xóa toàn bộ `fetch` rời rạc; đọc/ghi 100% qua `Normalized Client Store` (`client-store.ts`) + SSE `/api/board/stream` + `BroadcastChannel` → sửa ở `/board` hiện tức thì ở `/desktop` (`< 200ms`, `0%` lệch). |

### 5.2. Kiến Trúc `3-Pane Multi-Tab Workstation` (`src/components/desktop/`)

1. **Bố cục 3 khung linh hoạt (`desktop-workstation-layout.tsx`):**
   - **Pane 1 (Trái — Navigation & Project Tree, `240px` thu gọn được):** Chọn dự án, chuyển nhanh `Board / Grid / Sprints / Tickets / My Work`.
   - **Pane 2 (Giữa — Workspace & Multi-Tab Bar):** Thanh tab mở nhiều đối tượng song song (Board, Task `#1`, Task `#2`, Ticket `#1`), hỗ trợ ghim tab, đóng tab nhanh bằng **Chuột giữa (`Middle-Click`)** hoặc phím **`Ctrl+W`**, chuyển tab bằng **`Ctrl+Tab`** / **`Ctrl+Shift+Tab`**.
   - **Pane 3 (Phải — Live Inspector / Tickets / Activity):** Hỗ trợ kéo thanh chia (`Drag Splitter`) mượt mà giữa các mốc chuẩn **`65:35 ↔ 50:50 ↔ 35:65`** (lưu `localStorage`, double-click đặt lại `65:35`).

---

## 6. Thiết Kế Native Mobile `C# .NET 8` Avalonia (`Rule R9`) & Đồng Bộ `Ticket ↔ Task` (`PLAN-05` — `Bước 3.2`)

![Hình 2: Kiến trúc Solution 4 Projects .NET 8 Avalonia chuẩn KztekComponentAvalonia (Rule R9) và Luồng Đồng bộ 2 chiều CustomerTicket ↔ Task (< 1s)](images/tdd-wave1-avalonia-r9-and-ticket-sync.png)
*Hình 2: Cấu trúc Solution 4 projects .NET 8 build xanh sạch trên Windows/Linux CI, bộ 6 UserControl chuẩn Rule R9/G012 và luồng Domain Event đồng bộ 2 chiều CustomerTicket ↔ Task kèm khóa chống Replay ± 300s trên Zalo Webhook.*

### 6.1. Kiến Trúc Solution 4 Projects `.NET 8` & Đảm Bảo `dotnet test` Xanh `Exit 0` Trên Windows/CI

Qua khảo sát thực địa, máy phát triển Windows và runner CI `ubuntu-latest` hiện có `.NET SDK 8.0.425` nhưng **chưa cài workload `android`/`ios`**. Để Solution có đủ **4 projects `.NET 8`** (`Mobile.Core`, `Mobile.Windows`, `Mobile.Android`, `Mobile.iOS`) + `Mobile.HeadlessTests` mà vẫn chạy **`dotnet build mobile/KztekWorkManagement.sln` & `dotnet test` đạt `Exit 0`** trên mọi máy không cài workload di động:

1. **Cấu trúc `mobile/KztekWorkManagement.sln` (5 projects trong Solution):**
   - `mobile/KztekWorkManagement.Mobile.Core/` (`net8.0`, `Library`): Toàn bộ `Models` (tự sinh từ `public/openapi.json` bằng script `scripts/generate-csharp-dtos.ts`), `Services` (`ApiService`, `AuthService`, `DomainServices`, `DeltaSyncService`), `ViewModels`, `Controls/KztekComponentAvalonia/` (bộ controls `Kz*` tương thích `Rule R9`), `Styles` (`BrandTokens.axaml`, `AppStyles.axaml`), và `Views` (6 `UserControl` §20.4).
   - `mobile/KztekWorkManagement.Mobile.Windows/` (`net8.0`, `WinExe`): Điểm vào Desktop Windows (`Program.cs`, `MainWindow.axaml`) tham chiếu `Mobile.Core`.
   - `mobile/KztekWorkManagement.Mobile.Android/` (`TargetFramework` động: mặc định `net8.0`, chuyển sang `net8.0-android` khi truyền `-p:EnableMobileWorkload=true`): Chứa `MainActivity.cs` (`AvaloniaMainActivity<App>`) bọc `#if ANDROID` và `AndroidManifest.xml`.
   - `mobile/KztekWorkManagement.Mobile.iOS/` (`TargetFramework` động: mặc định `net8.0`, chuyển sang `net8.0-ios` khi truyền `-p:EnableMobileWorkload=true`): Chứa `AppDelegate.cs` (`AvaloniaAppDelegate<App>`) bọc `#if IOS` và `Info.plist`.
   - `mobile/KztekWorkManagement.Mobile.HeadlessTests/` (`net8.0`, `Avalonia.Headless.XUnit 11.0.10`): Kiểm thử tự động toàn bộ 6 `UserControl`, `KztekComponentAvalonia` R9, `G012` Header ngoài `ScrollViewer`, `G018` `ListBoxItemResolver`, sạch Emoji & HTML thô, và `KzSegmentedPills`.
2. **Chiến lược chuẩn hóa `100% KztekComponentAvalonia` (`Rule R9`) tự chủ CI:**
   - Khảo sát cục bộ tại `E:\KZTEK\Code_Git\5.BaseUI\KztekComponentAvalonia` xác nhận hệ quy ước đặt tên namespace `KztekComponentAvalonia.Controls` (`KzButton`, `KzCard`, `KzBadge`, `KzComboBox`, `KzAlert`, `KzEmptyState`, `KzTextBox`).
   - Do GitHub Actions CI không có ổ `E:\KZTEK\...`, ta đóng gói trực tiếp bộ controls nhẹ chuẩn hóa trong namespace `KztekComponentAvalonia.Controls` bên trong `Mobile.Core/Controls/` (gồm `KzButton`, `KzCard`, `KzBadge`, `KzTextBox`, `KzSegmentedPills`, `KzBottomSheetPicker`, `KzEmptyState`, `KzAlert`), thay thế **100%** các nút/thẻ/ô nhập thô trong toàn bộ `.axaml` bằng `kz:Kz*`!
3. **Chuẩn hóa đủ 6 `UserControl` (`§20.4`, `G012`, `G018`, sạch Emoji & HTML thô):**
   1. `KzMobileTopBarView.axaml`: Thanh tiêu đề ghim cố định ở `Grid.Row="0"` **BÊN NGOÀI `ScrollViewer`** (`GOTCHAS G012`).
   2. `KzBottomTabNavView.axaml`: 5 nút điều hướng dùng **5 `PathIcon` vector hình học** (`MyWork`, `Board`, `Projects`, `Tickets`, `Notifications/Settings`), **0 ký tự Emoji**.
   3. `TaskCardItemView.axaml`: Thẻ công việc chuẩn Light/Obsidian Dark (`DynamicResource`), chọn an toàn qua `ListBoxItemResolver` (`GOTCHAS G018`).
   4. `MyWorkView.axaml`: Màn hình Việc của tôi đa dự án (KPI, lọc trạng thái bằng `KzSegmentedPills`, cập nhật nhanh).
   5. `SubtaskAndCommentItemViews.axaml`: Tách riêng `SubtaskItemView` và `CommentItemView` sạch sẽ.
   6. `KzRichMarkdownViewer.axaml` (+ `.axaml.cs`): Bộ phân tích Markdown → Avalonia `Inlines`/`TextBlock` lọc sạch thẻ HTML thô (`<p>`, `<div>`, `<span>`, `<br>`, `<script>`), tuyệt đối không hiển thị chuỗi HTML thô ra giao diện.
   - Đồng thời thay thế toàn bộ ô `TextBox` nhập enum (`Status`, `Priority`, `Type`) bằng **`KzSegmentedPills`** và **`KzBottomSheetPicker`**.

### 6.2. Đồng Bộ 2 Chiều `CustomerTicket ↔ Task (< 1s)`, Chống Replay Zalo & `TicketSlideOverDrawer (620px)`

1. **Động cơ Đồng bộ 2 chiều (`src/lib/ticket-task-sync.ts`):**
   - Tận dụng quan hệ 1-1 có sẵn `CustomerTicket.convertedTaskId` trong `prisma/schema.prisma` (không cần đổi cấu trúc bảng `CustomerTicket` hay `Task`).
   - **Luồng `Task → Ticket`** (gọi từ `PATCH /api/tasks/[taskId]` & `PATCH /api/projects/[projectId]/tasks/[taskId]`):
     - `Task.status` chuyển `IN_PROGRESS` hoặc `IN_REVIEW` → tự động đẩy `CustomerTicket.status = "IN_PROGRESS"`.
     - `Task.status` chuyển `DONE` → tự động đẩy `CustomerTicket.status = "RESOLVED"` và gán `resolvedAt = new Date()`.
     - `Task.status` chuyển `CANCELLED` → đẩy `CustomerTicket.status = "OPEN"` kèm ghi chú nội bộ về lý do hủy.
   - **Luồng `Ticket → Task`** (gọi từ `PATCH /api/tickets/[ticketId]` & `PATCH /api/projects/[projectId]/tickets/[ticketId]`):
     - Khi `CustomerTicket.status` chuyển `RESOLVED`/`CLOSED` hoặc `REJECTED` → đồng bộ trạng thái tương ứng sang `Task` liên kết (có kiểm tra cờ `syncOrigin: "TASK" | "TICKET"` để triệt tiêu 100% nguy cơ vòng lặp vô hạn).
   - Ngay sau giao dịch DB, phát đồng thời sự kiện `task:updated` và `ticket:updated` qua `IRealtimeBus` → cả Web, Desktop và Mobile nhận cập nhật trong **`< 1s`**.
2. **Cứng hóa Chống Replay Attack trên `src/app/api/integrations/zalo/webhook/route.ts`:**
   - Khi xác thực bằng chữ ký `x-zevent-signature`: **bắt buộc** có `body.timestamp` hợp lệ nằm trong cửa sổ **`± 300s`** (nếu thiếu hoặc ngoài cửa sổ → trả ngay **`401 REPLAY_REJECTED`**).
   - Bổ sung bộ nhớ đệm chống phát lại **Replay Nonce Cache** (`Map<string, number>` với khóa là `body.message?.msg_id` hoặc `SHA-256(timestamp + ":" + rawBody)`, TTL `300s`, tự dọn định kỳ) → nếu cùng 1 gói tin bị bắn lại lần 2 ngay trong cửa sổ `300s`, lập tức từ chối bằng **`401 REPLAY_DUPLICATE`**.
3. **Nâng cấp `TicketSlideOverDrawer (620px)` (`src/components/tickets/ticket-drawer.tsx`):**
   - Chuyển sang nền tảng `KzDrawer` (`width="620px"`), tách các khối con (Header, Metadata, Comments, Convert/Dispatch Modals) để giữ file `< 280` dòng.
   - Bổ sung phím tắt điều phối tốc độ cao (kèm nhãn `<kbd>` chuẩn `Rule R14.2`): **`J` / `K`** (duyệt phiếu tiếp/trước), **`Alt+C`** (mở modal Chuyển thành Task), **`Alt+D`** (mở modal Điều phối dự án), **`Alt+L`** (focus ngay vào ô nhập bình luận), **`Esc`** (đóng Drawer).

---

## 7. Ma Trận Phân Công Tệp Không Chồng Chéo (`File Ownership Matrix`) & Kiểm Soát `KS-02`

Để Bước `2.2 ∥ 2.3` và Bước `3.1 ∥ 3.2` chạy song song an toàn tuyệt đối mà không xung đột git, mỗi bước chỉ được phép sở hữu và chỉnh sửa đúng tập tệp được ấn định dưới đây:

| Bước & Agent | Gói Công Việc | Danh Sách Tệp Được Phép Tạo / Sửa (Độc Quyền) | Tệp Cấm Chạm Trong Bước Này |
|---|---|---|---|
| **Bước 2.1** (`senior-developer`) | Lõi `PLAN-03`: `KzUI`, Store + IDB, CSS `0` `!important`, tách 5 God-Components | `src/components/ui/kz-{drawer,modal,combobox,toast,badge}.tsx`, `src/lib/{client-store,idb-storage,sse-client,tab-cache}.ts`, `src/app/globals.css`, `src/components/app-shell.tsx` + `src/components/shell/*`, `src/app/board/board-view.tsx` + `src/components/board/{board-toolbar,board-filters,kanban-column,cancelled-archive-table}.*`, `src/components/board/task-dialog.tsx` + `src/components/board/task-dialog/*`, `src/app/projects/[projectId]/settings/page.tsx` + `src/components/settings/*`, `src/app/projects/[projectId]/users/page.tsx` + `src/components/users/*`, `tests/unit/client-store-and-kzui.test.ts` | Không chạm `src/app/desktop/*`, `mobile/*`, `src/components/mobile/*`, `public/sw.js`, `src/components/tickets/*`. |
| **Bước 2.2** (`junior-developer`, `∥ 2.3`) | UI `PLAN-03`: `KzVirtualTaskGrid`, `UnifiedViewSwitcher`, `Kanban+ Swimlanes`, `TaskInspectorDrawer`, Bulk + Undo, Excel I/O | `package.json` (`@tanstack/react-virtual`), `src/components/board/{unified-view-switcher,kz-virtual-task-grid,kanban-swimlanes,task-inspector-drawer,floating-bulk-action-bar,excel-io-modal}.tsx`, `src/lib/excel-io.ts`, `src/contracts/bulk-and-io.ts`, `src/contracts/openapi-generator.ts`, `public/openapi.json`, `src/app/api/projects/[projectId]/tasks/{bulk,import,export}/route.ts`, `tests/unit/excel-io-and-bulk.test.ts` | Không chạm `public/sw.js`, `src/components/mobile/*`, `src/app/api/push/*`, `prisma/schema.prisma`. |
| **Bước 2.3** (`junior-developer`, `∥ 2.2`) | Mobile Web `PLAN-03`: PWA SW, Web Push VAPID, Bottom Bar 5 nút, `MobileFullSheet`, Swipe | `public/sw.js`, `prisma/schema.prisma` *(chỉ thêm `model WebPushSubscription`)*, `prisma/migrations/20261207_wave1_web_push_subscription/migration.sql`, `src/lib/web-push.ts`, `src/app/api/push/web-subscribe/route.ts`, `src/components/mobile/{pwa-register,persistent-bottom-bar,mobile-full-sheet,bottom-sheet-picker,swipeable-task-card}.tsx`, `tests/unit/web-push-security.test.ts` | Không chạm `src/components/board/kz-virtual-task-grid.tsx`, `src/app/api/projects/[projectId]/tasks/*`, `src/contracts/bulk-and-io.ts`. |
| **Bước 3.1** (`senior-developer`, `∥ 3.2`) | `PLAN-04`: Desktop `3-Pane Multi-Tab Workstation`, đồng bộ Store + SSE, vá 3 lỗi & 9 trường | `src/app/desktop/page.tsx`, `src/components/desktop/{desktop-split-view,desktop-workstation-layout,desktop-tab-bar,desktop-task-inspector}.tsx`, `tests/unit/desktop-parity.test.ts` | Không chạm `mobile/*`, `src/components/tickets/*`, `src/app/api/integrations/zalo/*`. |
| **Bước 3.2** (`senior-developer`, `∥ 3.1`) | `PLAN-05`: Avalonia 4 Projects `R9` + 6 `UserControl`, Đồng bộ `Ticket ↔ Task`, Zalo Replay, `TicketSlideOverDrawer (620px)` | `mobile/**` (`KztekWorkManagement.sln`, `Mobile.Core`, `Mobile.Windows`, `Mobile.Android`, `Mobile.iOS`, `Mobile.HeadlessTests`), `scripts/generate-csharp-dtos.ts`, `src/lib/ticket-task-sync.ts`, `src/app/api/integrations/zalo/webhook/route.ts`, `src/app/api/tasks/[taskId]/route.ts`, `src/app/api/projects/[projectId]/tasks/[taskId]/route.ts`, `src/app/api/tickets/[ticketId]/route.ts`, `src/app/api/projects/[projectId]/tickets/[ticketId]/route.ts`, `src/components/tickets/ticket-drawer.tsx` + `src/components/tickets/drawer/*`, `tests/unit/ticket-task-sync-and-zalo.test.ts`, `code-graph/CODE-GRAPH.md` | Không chạm `src/app/desktop/*`, `src/components/desktop/*`. |

**Quy ước cập nhật `tests/unit/api-auth-coverage.test.ts` (`KS-02`):**
- Bước 2.2 bổ sung `3` routes bảo vệ mới (`bulk`, `import`, `export`) → nâng từ `71` lên `74` (`65` protected + `9` public).
- Bước 2.3 bổ sung `1` route bảo vệ mới (`POST/DELETE /api/push/web-subscribe`) → nâng lên **`75` routes (`66` protected + `9` public)**. Nếu 2.2 và 2.3 chạy đồng thời trên cùng nhánh làm việc, **Bước 2.3** (hoặc **Bước 4.1 Tech Lead Review**) sẽ chốt số đếm cuối `expect(allRoutes.length).toBe(75)` & `expect(protectedCount).toBe(66)` sau khi cả hai nhánh hoàn tất.

---

## 8. Ma Trận Kiểm Định An Ninh (`OWASP + STRIDE`) & Tiêu Chí Đóng Cổng `GATE G1`

| Mối Đe Dọa / Tiêu Chí `GATE G1` | Cơ Chế Kiểm Soát Bắt Buộc Trong Mã Nguồn | Bài Kiểm Thử Xác Minh Tự Động |
|---|---|---|
| **CSV/Excel Formula Injection (`OWASP A03`)** | Escape tiền tố `'` cho mọi ô bắt đầu bằng `=`, `+`, `-`, `@`, `\t`, `\r` khi xuất; chặn file `> 5 MB` hoặc `> 5.000` dòng khi nhập. | `tests/unit/excel-io-and-bulk.test.ts` |
| **Web Push SSRF & Rò rỉ khóa (`OWASP A10/A02`)** | Allowlist hostname Push Service `https:` chuẩn (chặn IP nội bộ); mã hóa `auth` bằng `encryptSecret()` AES-256-GCM; bọc `withApiAuth`. | `tests/unit/web-push-security.test.ts` |
| **Zalo Webhook Replay Attack (`STRIDE Spoofing`)** | Bắt buộc `timestamp` trong `± 300s` + Replay Nonce Cache (`msg_id`/SHA-256 TTL `300s`) trả `401`. | `tests/unit/ticket-task-sync-and-zalo.test.ts` |
| **Hiệu năng & Đồng bộ (`GATE G1`)** | Chuyển view ấm `1.000` tasks `P95 ≤ 35ms (< 50ms)`; lưới `10.000` dòng `60 FPS`; lệch `/board ↔ /desktop = 0%`; đồng bộ `Ticket ↔ Task < 1s`. | `tests/e2e/wave1-gate-g1.spec.ts` |
| **Kỷ luật mã nguồn & Rule R9/R14** | 5 God-Components `< 280` dòng/file (trần cổng `< 300`); `0` dòng `!important` trong `globals.css`; `dotnet build/test` 4 projects `.NET 8` xanh `Exit 0`; `100% KztekComponentAvalonia`, 6 `UserControl`, `G012`, `0` Emoji, `0` HTML thô. | `Mobile.HeadlessTests` (`dotnet test`) + `UX-UI Reflection` + CI Gate |

---

## 9. Lịch Sử Cập Nhật (`Revision History`)

| Phiên Bản | Ngày Ban Hành | Tác Giả | Nội Dung Thay Đổi |
|---|---|---|---|
| `1.0` | `2026-12-07` | `Tech Lead (L3)` | Khảo sát thực địa mã nguồn (5 God-Components = `9.262` dòng, `411` lệnh `!important`, `.NET 8.0.425` không workload di động, kho `KztekComponentAvalonia` cục bộ) và ban hành trọn bộ TDD đa bề mặt Wave 1 (`A1..A5`) kèm 2 sơ đồ `300 DPI` và Ma trận Phân công Tệp không chồng chéo. |
