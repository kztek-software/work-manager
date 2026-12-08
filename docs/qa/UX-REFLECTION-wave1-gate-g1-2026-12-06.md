# BÁO CÁO PHẢN BIỆN TRỰC QUAN `UX-UI REFLECTION` 4 TRỤC R1–R4 — WAVE 1 (`GATE G1`)

| Thuộc tính | Giá trị |
|---|---|
| **Mã tài liệu** | `UX-REFLECTION-wave1-gate-g1-2026-12-06` |
| **Kế hoạch liên quan** | `PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06` (Bước `4.2/12` — `WF-FEATURE`) |
| **Phạm vi thẩm định** | 5 bề mặt Wave 1 trên ứng dụng thật (`Next.js 16.3.1` + `PostgreSQL 17.11`) và `Avalonia.Headless` (`.NET 8`): `A1` Web App, `A2` Mobile Web PWA (`390×844`), `A3` Desktop 3-Pane IDE, `A4` Native Mobile Avalonia, `A5` Customer Ticket Drawer |
| **Người thẩm định** | UX-UI Reflection (L4 — Senior IC, báo cáo lên QA Lead L3) |
| **Ngày thẩm định** | 2026-12-07 |
| **Phán quyết** | **✅ PASS ALL 4 AXES (R1–R4) — MỞ KHÓA E2E BENCHMARK `GATE G1`** |

---

## 1. Tóm tắt Điều hành & Phán quyết

Thực hiện kiểm định trực quan trên ứng dụng production thật chạy tại `http://127.0.0.1:3013` (đăng nhập tài khoản quản trị thực `admin@kztek.net`, dữ liệu PostgreSQL 17 thật gồm 5 dự án, 108 công việc và phiếu ticket khách hàng, **`0`** bản ghi rác `[TEST]` tạo ra) cùng bộ kiểm định `Avalonia.Headless` (`11/11` tests PASS) trên cả hai giao diện **Light Mode (`data-theme="light"`)** và **Obsidian Dark Mode (`data-theme="dark"`)**:

- **Phát hiện và khắc phục ngay trong vòng phản biện (`2` bản vá trực quan `UXR-FIX-01..02`):**
  1. **`UXR-FIX-01` (P1 — Tương phản Dropdown Light Mode):** Phát hiện toàn bộ `PrimeReact .p-dropdown` trên thanh lọc `/board` (`Tất cả Sprint`, `Tất cả nhân sự`, `Trạng thái`, `Ưu tiên`...) và trong `TicketSlideOverDrawer` (`Mới tiếp nhận`, `Trung bình`) bị mất chữ ở Light Mode (chữ trắng `rgba(255,255,255,0.87)` trên nền `#F7F6FB`, tỷ lệ tương phản `1.08:1`) do khối `UNIFIED PRIMEREACT THEME LAYER` trong `src/app/globals.css` bị gói trong `@layer components` nên thua luật unlayered của `lara-dark`. Đã đưa khối override ra ngoài `@layer components` mà vẫn giữ **`0` khai báo `!important`**, nâng tương phản lên **`> 13:1`** (`#251C53` trên `#FFFFFF`) và chụp lại xác nhận sạch lỗi.
  2. **`UXR-FIX-02` (P2 — Tương phản huy hiệu `Realtime Live` Light Mode):** Huy hiệu `Realtime Live` trong `src/components/board/view/board-header.tsx` dùng `text-emerald-400` (`1.92:1` trên nền sáng) và nền offline gán cứng `bg-neutral-800`. Đã chuyển sang `text-emerald-700 dark:text-emerald-400` và `bg-surface-2`, đạt tương phản **`> 5.5:1`** ở cả Light và Dark Mode.
- **Kết quả sau vòng kiểm định lại (Re-Capture & Visual Audit):**
  - **`0`** lỗi runtime/console (`pageErrors = 0`), **`0px`** tràn ngang (`overflowX = 0`) trên toàn bộ 12 ảnh chụp thực tế (`A1`, `A2`, `A3`, `A5` ở cả Light & Dark).
  - **`100%`** nút/huy hiệu có biểu tượng căn giữa dọc (Rule R14.1); cột tiêu đề lưới ảo `KzVirtualTaskGrid` và `/desktop` co giãn `Auto-Size *` lấp kín khung hình (Rule R14.3).
  - Đầy đủ Tooltip & `<kbd>` (`Ctrl+K`, `Alt+C`, `Alt+S`, `Alt+Enter`, `Ctrl+W`, `J/K`, `Esc`, `1/2/3`) theo Rule R14.2; `5/5` nút thanh điều hướng dưới `Persistent Bottom Bar` trên `390×844` đạt **`76×51px`** và **`48×48px`** (`≥ 44×44px`).
  - `A4` Native Mobile `.NET 8` Avalonia đạt **`11/11` Headless tests PASS** (`0` warning, `0` error), xác nhận `KzMobileTopBarView` nằm ở `Grid.Row=0` ngoài `ScrollViewer` (`G012`), `5` `PathIcon` vector sạch Emoji, `KzRichMarkdownViewer` lọc `100%` HTML thô, và `100% KztekComponentAvalonia` (Rule R9).

> **Phán quyết chính thức:** **✅ PASS ALL 4 AXES (R1–R4)** — Đạt đầy đủ tiêu chuẩn trực quan, tương phản, công thái học và Rule R9/R14/`G012` để mở khóa Bước `4.3` (`qa-engineer` E2E & Performance Benchmark).

---

## 2. Tổng hợp Kết quả Đo Đạc DOM & 4 Trục Phản Biện (R1–R4)

### 2.1 Ma trận Kiểm định 4 Trục Phản biện

| Trục | Tiêu chuẩn thẩm định | Kết quả đo thực tế trên ứng dụng thật | Trạng thái |
|---|---|---|---|
| **R1 — Visual & Brand Contrast (WCAG AA)** | Tương phản chữ/nền `≥ 4.5:1` ở cả Light (`#251C53` / `#D14412`) & Dark (`#F1F4F9` / `#090B10`), không còn chữ trắng tàng hình hay nền gán cứng | Sau khi vá `UXR-FIX-01` (CSS Cascade Layer cho PrimeReact, giữ **`0` `!important`**) và `UXR-FIX-02` (`Realtime Live`), toàn bộ văn bản chính, ô lọc, bảng lưới và ngăn kéo đạt `> 12:1` (Light) và `> 14:1` (Dark). Không còn thành phần nào tàng hình hoặc sai nền. | ✅ PASS |
| **R2 — Layout, Overflow & Rule R14.1 / R14.3** | `0px` tràn ngang (`scrollWidth ≤ clientWidth`); `100%` nút/huy hiệu căn giữa dọc (R14.1); cột bảng `Auto-Size *` lấp kín khung hình (R14.3) | `overflowX = 0` trên `12/12` trạng thái chụp (`1440×900` và `390×844`). `100%` nút có icon căn giữa dọc (`flexBtnAligned = flexBtnTotal`). Cột `TIÊU ĐỀ CÔNG VIỆC (AUTO-SIZE *)` trên `/board` (List Grid) và `/desktop` lấp đầy khung, không để khoảng trắng thừa. | ✅ PASS |
| **R3 — Interactive States, Rule R14.2 & Ergonomics** | Đủ phím tắt `<kbd>` & Tooltip (`Ctrl+K`, `J/K`, `Alt+C`, `Ctrl+W`, `Esc`); vùng chạm di động `≥ 44×44px` | Đo thực tế `5–9` thẻ `<kbd>` hiển thị rõ nét cùng `17–32` nút có `title` Tooltip trên mỗi màn hình. Trên Mobile `390×844`, `5/5` nút `Persistent Bottom Bar` đo được `76×51px` (4 tab) và `48×48px` (nút `+` cam trung tâm) — vượt ngưỡng `44×44px`. | ✅ PASS |
| **R4 — Native Avalonia (Rule R9 & `G012`)** | `100% KztekComponentAvalonia`, Header cố định ngoài `ScrollViewer` (`G012`), `0` Emoji làm icon, `0` thẻ HTML thô | `dotnet test mobile/KztekWorkManagement.sln -c Release --no-build` đạt **`11/11` PASS** (`1s`). Xác nhận trực tiếp trên cây hiển thị `Window (412×860)`: `PART_TopBar` ở `Grid.Row=0` không có tổ tiên `ScrollViewer`, `PART_BottomNav` có đúng `5` `PathIcon` vector, `0` Emoji, `KzRichMarkdownViewer` sạch HTML thô, `CreateTaskView` dùng `2` `KzSegmentedPills` + `2` `KzBottomSheetPicker`. | ✅ PASS |

### 2.2 Chi tiết Bản Vá Trực Quan Thực Hiện Trong Bước 4.2

| Mã bản vá | Mức độ | Tệp chỉnh sửa | Hiện tượng phát hiện trên ảnh thật | Giải pháp & Xác minh sau khi rebuild |
|---|---|---|---|---|
| `UXR-FIX-01` | **P1** | `src/app/globals.css` | Toàn bộ PrimeReact `.p-dropdown` trên `/board` và `/projects/[id]/tickets` hiển thị chữ trắng `rgba(255,255,255,0.87)` trên nền sáng `#F7F6FB` (`1.08:1`) ở Light Mode vì khối override nằm trong `@layer components` (thua luật unlayered của `lara-dark`). | Đóng `@layer components` trước khối `UNIFIED PRIMEREACT THEME LAYER` để các luật biến CSS nằm ngoài layer (giữ nguyên **`0` `!important`**). Rebuild `npm run build` (`Exit 0`), chụp lại xác nhận chữ navy `#251C53` sắc nét (`> 13:1`). |
| `UXR-FIX-02` | **P2** | `src/components/board/view/board-header.tsx` | Huy hiệu `Realtime Live` dùng `text-emerald-400` đạt `1.92:1` ở Light Mode; trạng thái mất kết nối dùng nền tối gán cứng `bg-neutral-800`. | Đổi sang `text-emerald-700 dark:text-emerald-400 border-emerald-600/25` và `bg-surface-2 text-muted border-line` cho trạng thái offline. Chụp lại xác nhận độ sắc nét cao ở cả 2 chế độ. |

---

## 3. Bằng Chứng Trực Quan Thực Địa Trên 5 Bề Mặt (`A1..A5`)

### 3.1 Bề mặt `A1` — Web App (`1440×900`): `/board` Kanban+, `KzVirtualTaskGrid` & `TaskInspectorDrawer (560px)`

- **Đánh giá trực quan:** Sau khi áp dụng `UXR-FIX-01` và `UXR-FIX-02`, thanh lọc đa chiều (`Tất cả Sprint`, `Tất cả nhân sự`, `Trạng thái`, `Ưu tiên`, `Thời hạn`, `Loại task`), bộ chuyển góc nhìn (`Kanban+ [1]`, `List Grid [2]`, `WBS Tree [3]`), huy hiệu `Realtime Live` và các thẻ công việc trên cả Light Mode và Dark Mode đều hiển thị sắc nét, căn chỉnh thẳng hàng, **`0px` tràn ngang**.
- Khi chuyển sang `List Grid` (`KzVirtualTaskGrid Auto-Size *`) và bấm vào công việc `FB-16`, ngăn kéo trượt phải `TaskInspectorDrawer (560px)` mở mượt mà với đủ các phím tắt hiển thị trực tiếp (`↑ K`, `↓ J`, `Alt+Enter`, `Esc`), cho phép cập nhật nhanh Trạng thái, Độ ưu tiên, Người phụ trách, Hạn chót, Mô tả và Bình luận nhanh mà không mất ngữ cảnh bảng.

![A1 Web Board Kanban+ — Light Mode (1440x900, sau UXR-FIX-01 & 02)](images/wave1-g1/a1-board-kanban-light.png)

![A1 Web Board Kanban+ — Obsidian Dark Mode (1440x900)](images/wave1-g1/a1-board-kanban-dark.png)

![A1 Web List Grid & TaskInspectorDrawer 560px — Light Mode (1440x900)](images/wave1-g1/a1-board-list-drawer-light.png)

![A1 Web List Grid & TaskInspectorDrawer 560px — Obsidian Dark Mode (1440x900)](images/wave1-g1/a1-board-list-drawer-dark.png)

---

### 3.2 Bề mặt `A2` — Mobile Web PWA (`390×844`): `/my-work` & `/board` Với `Persistent Bottom Bar` 5 Nút Vàng

- **Đánh giá trực quan:** Trên khung hình di động chuẩn `390×844` ở cả Light Mode và Dark Mode, toàn bộ bố cục đạt **`0px` tràn ngang (`scrollWidth = 390px`)**.
- Thanh điều hướng cố định dưới đáy (`Persistent Bottom Bar`) hiển thị trọn vẹn **5 nút vàng** (`Việc của tôi`, `Bảng việc`, nút tròn cam `+` trung tâm, `Thông báo` kèm huy hiệu số `1`, `Menu`) với kích thước đo thực tế lần lượt là **`76×51px`**, **`76×51px`**, **`48×48px`**, **`76×51px`**, **`76×51px`** — 100% vượt ngưỡng công thái học cảm ứng `44×44px` (Rule R3).
- Màn hình `/my-work` hiển thị rõ gợi ý cử chỉ vuốt (`Vuốt phải hoàn thành, vuốt trái hẹn lại hạn / giao người`), 6 thẻ KPI gọn 2 cột, và bộ lọc tương phản cao. Màn hình `/board` di động cho phép trượt ngang thẻ trạng thái và chuyển đổi `Kanban+ / List Grid / WBS Tree` dễ dàng bằng một ngón tay.

![A2 Mobile Web /my-work — Light Mode (390x844)](images/wave1-g1/a2-mobile-mywork-light.png)

![A2 Mobile Web /my-work — Obsidian Dark Mode (390x844)](images/wave1-g1/a2-mobile-mywork-dark.png)

![A2 Mobile Web /board — Light Mode (390x844)](images/wave1-g1/a2-mobile-board-light.png)

![A2 Mobile Web /board — Obsidian Dark Mode (390x844)](images/wave1-g1/a2-mobile-board-dark.png)

---

### 3.3 Bề mặt `A3` — Desktop 3-Pane Multi-Tab Workstation (`1440×900`): `/desktop`

- **Đánh giá trực quan:** Không gian làm việc `/desktop` thể hiện xuất sắc kiến trúc **3-Pane Multi-Tab Workstation** ở cả Light Mode và Dark Mode:
  - **Pane trái:** Bộ chuyển chế độ (`Lưới Ảo Auto-Size *`, `Kanban+ 5 Cột`, `Kanban+ Swimlanes`), danh sách 4 dự án kèm bộ đếm thực, khu vực `PHIẾU TICKET (1)` hỗ trợ `Middle-Click: Tab nền` và 3 phím tắt nhanh (`Máy tính [Alt+C]`, `Ghi chú [Alt+S]`, `Bảng lệnh [Ctrl+K]`).
  - **Pane giữa:** Lưới ảo `KzVirtualTaskGrid` hiển thị 72 công việc với mã thật (`PGS-40`, `PGS-27`, `PGS-62`...), 3 mật độ dòng (`Compact 32px`, `Standard 38px`, `Touch 52px`), cột tiêu đề `Auto-Size *` chuẩn Rule R14.3.
  - **Pane phải:** Thanh chọn tỷ lệ chia khung (`65:35`, `50:50`, `35:65`), thanh đa tab kèm phím `Ctrl+W`, và đầy đủ **9 trường dữ liệu chi tiết** (`Trạng thái`, `Độ ưu tiên`, `Loại công việc`, `Người phụ trách`, `Sprint`, `Ngày bắt đầu`, `Hạn chót`, `Người liên hệ`, `Số điện thoại liên hệ`, `Nhãn phân loại`, `Mô tả công việc`).
  - **Thanh trạng thái đáy:** Hiển thị `Online (16ms)`, `3-Pane (65:35)`, `Command Palette [Ctrl+K]`, `Máy tính [Alt+C]`, `Ghi chú [Alt+S]`, `Phím tắt [?]`.

![A3 Desktop 3-Pane Multi-Tab Workstation — Light Mode (1440x900)](images/wave1-g1/a3-desktop-3pane-light.png)

![A3 Desktop 3-Pane Multi-Tab Workstation — Obsidian Dark Mode (1440x900)](images/wave1-g1/a3-desktop-3pane-dark.png)

---

### 3.4 Bề mặt `A5` — Customer Ticket Inbox & `TicketSlideOverDrawer (620px)` (`1440×900`)

- **Đánh giá trực quan:** Màn hình `/projects/[projectId]/tickets` và ngăn kéo trượt phải `TicketSlideOverDrawer (620px)` đạt độ tương phản cao ở cả Light Mode (sau `UXR-FIX-01`) và Dark Mode:
  - Header ngăn kéo hiển thị mã tra cứu `TK-20261204-BMCQ`, nút điều hướng bàn phím `^ K`, `v J`, liên kết `Portal`, và `Esc`.
  - Hai ô chọn `TRẠNG THÁI` (`Mới tiếp nhận (OPEN)`) và `ƯU TIÊN` (`Trung bình (MEDIUM)`) rõ nét; nút cam `Chuyển sang Task [Alt+C]` nổi bật, căn giữa dọc chuẩn Rule R14.1–R14.2.
  - Khu vực `Trao đổi & Ghi chú` tách biệt rõ ràng hai luồng bằng màu sắc và biểu tượng: **`Công khai` (xanh lá — `Phản hồi gửi khách`)** và **`Nội bộ` (vàng/xám có biểu tượng ổ khóa — `Ghi chú kỹ thuật nội bộ`)**, ngăn chặn tuyệt đối nhầm lẫn rò rỉ thông tin kỹ thuật ra cổng khách hàng.

![A5 Ticket Inbox & TicketSlideOverDrawer 620px — Light Mode (1440x900, sau UXR-FIX-01)](images/wave1-g1/a5-tickets-drawer-light.png)

![A5 Ticket Inbox & TicketSlideOverDrawer 620px — Obsidian Dark Mode (1440x900)](images/wave1-g1/a5-tickets-drawer-dark.png)

---

### 3.5 Bề mặt `A4` — Native Mobile `.NET 8` Avalonia (`Avalonia.Headless` Visual Tree Audit)

Do `TestAppBuilder.cs` cấu hình `UseHeadlessDrawing = true` (mô phỏng bố cục và cây hiển thị Avalonia không cần GPU/Skia frame buffer), việc thẩm định trực quan bề mặt `A4` được thực hiện bằng chạy trực tiếp bộ kiểm định **`Avalonia.Headless.XUnit`** trên cửa sổ `Window (412×860)` thực tế:

- **Lệnh thực thi:** `dotnet test mobile/KztekWorkManagement.sln -c Release --no-build`
- **Kết quả:** **`Passed! — Failed: 0, Passed: 11, Skipped: 0, Total: 11, Duration: 1 s`**

| Hạng mục kiểm định `Avalonia.Headless` (`412×860`) | Test Case xác minh | Kết quả đo trên cây Visual Tree | Trạng thái |
|---|---|---|---|
| Cố định Header ngoài `ScrollViewer` (`GOTCHAS G012`) | `MainView_PinsTopBarOutsideScrollViewer_AndBottomNavHas5VectorPathIconsZeroEmoji` • `CreateTaskView_UsesKzSegmentedPillsAndBottomSheetPicker_ZeroRawEnumTextBoxes` | `PART_TopBar` (`KzMobileTopBarView`) nằm tại `Grid.Row = 0`, `GetVisualAncestors()` có `0` `ScrollViewer`; `KzHeaderBar` trong `CreateTaskView` nằm ngoài mọi `ScrollViewer`. | ✅ PASS |
| Thanh điều hướng đáy sạch Emoji (`5` `PathIcon` vector) | `MainView_PinsTopBarOutsideScrollViewer_AndBottomNavHas5VectorPathIconsZeroEmoji` | `PART_BottomNav` (`KzBottomTabNavView`) nằm tại `Grid.Row = 3`, có chính xác `5` `PathIcon` vector và `0` ký tự Emoji bị cấm. | ✅ PASS |
| Sạch thẻ HTML thô trên mô tả công việc | `KzRichMarkdownViewer_StripsAllRawHtmlTags` | `KzRichMarkdownViewer` lọc sạch `<p>`, `<strong>`, `<script>`, `<div>`, chỉ kết xuất văn bản thuần an toàn. | ✅ PASS |
| Loại bỏ `TextBox` nhập enum thô, chuẩn Rule R9 (`KztekComponentAvalonia`) | `CreateTaskView_UsesKzSegmentedPillsAndBottomSheetPicker_ZeroRawEnumTextBoxes` • `MyWorkView_And_AtomicViews_UseKztekComponentAvaloniaControls` | Chỉ còn `2` `TextBox` (Tiêu đề & Mô tả), thay thế hoàn toàn bằng `2` `KzSegmentedPills` và `2` `KzBottomSheetPicker`; `MyWorkView` xác nhận dùng `KzSearchBox`, `KzSegmentedPills`, `TaskCardItemView`, `KzCard`, `KzBadge`. | ✅ PASS |

---

## 4. Handoff Payload Cho Bước `4.3` (`qa-engineer`)

- **`do_not_redo`:** Đã hoàn tất thẩm định trực quan thực địa Light & Dark cho cả 5 bề mặt (`A1`, `A2`, `A3`, `A4 Headless`, `A5`), vá dứt điểm `UXR-FIX-01` (PrimeReact cascade layer Light Mode giữ `0` `!important`) & `UXR-FIX-02` (`Realtime Live` badge Light Mode), rebuild sạch (`npm run build = 0`, `tsc = 0`), và lưu trọn bộ 12 ảnh `.png` xác minh tại `docs/qa/images/wave1-g1/`.
- **`watch_out`:**
  1. Khi chạy E2E trên ứng dụng thật cho Bước `4.3`, lưu ý chế độ sáng sử dụng thuộc tính `data-theme="light"` trên thẻ `<html>` (còn chế độ tối là `:root, .dark, [data-theme="dark"]`).
  2. Đường dẫn Hộp thư Ticket nằm tại `/projects/[projectId]/tickets` (không phải `/tickets`).
  3. Giữ nguyên quy tắc không chạy `npx prisma generate`, dọn sạch mọi bản ghi `[TEST]` sau E2E (`COUNT([TEST]) = 0`) và tắt sạch tiến trình Next.js server kiểm thử sau khi chạy xong.
- **`next_inputs`:** Đọc `steps/STEP-4.3-qae-wave1-e2e-and-perf-g1.md`, `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.md` và `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md`.
