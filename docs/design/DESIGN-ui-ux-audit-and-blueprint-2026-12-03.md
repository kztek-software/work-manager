# DESIGN-ui-ux-audit-and-blueprint-2026-12-03: Kiểm Toán Chuyên Sâu UI/UX Đa Nền Tảng & Bản Thiết Kế Hệ Thống Giao Diện Thế Hệ Mới — KZTEK Work OS 3.0

> **Mã tài liệu:** `DESIGN-ui-ux-audit-and-blueprint-2026-12-03` | **Phiên bản:** 1.0 | **Ngày lập:** 2026-12-04  
> **Người lập:** UI/UX Designer (L4 — Senior IC) | **Báo cáo trực tiếp:** CTO (L1)  
> **Hợp tác & Bàn giao:** Product Manager (L2), Business Analyst (L4), Tech Lead (L3 — Bước 1.4), Engineering Manager (L2 — Bước 2.1), Senior/Junior Developer (L4/L5)  
> **Tài liệu tham chiếu đầu vào:**  
> - PRD Chiến lược: `docs/prd/PRD-market-leader-strategy-2026-12-03.md` (`GAP-01 → GAP-12`, `Trụ cột P1 → P6`, Mục 6)  
> - Đặc tả Nghiệp vụ & Epics: `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` (`R1–R5 × A1–A5`, `EPIC-01 → EPIC-12`, `US-001 → US-012`, `BR-01 → BR-18`, `EC-01 → EC-12`)  
> **Phương pháp kiểm toán:** Reverse Code-to-Doc Read-Only 100% đối chiếu trực tiếp mã nguồn giao diện thực tế (`file:line`), quy chuẩn bắt buộc **KZTEK Rule R9, R14, R15, §20.4** và chuẩn công thái học phần mềm hàng đầu thế giới (**Linear, Notion, Figma, Asana**).

---

## 1. Tóm Tắt Điều Hành Kiểm Toán UI/UX & Triết Lý Thiết Kế KZTEK Work OS 3.0

### 1.1. Bức Tranh Tổng Thể Hiện Trạng UI/UX Phiên Bản v2.4
Qua khảo sát trực tiếp từng tệp mã nguồn giao diện trên toàn bộ **5 bề mặt ứng dụng (`A1 → A5`)**, hệ thống **KZTEK Work Management v2.4** thể hiện nền tảng thị giác ban đầu rất ấn tượng ở phân hệ Web trung tâm (`A1`): bảng màu **Obsidian Dark** sang trọng kết hợp sắc cam thương hiệu `#F05922`, cơ chế chuyển trang tức thời `< 10ms` nhờ `useTabCache`, thẻ công việc `TaskCard` tinh gọn có thanh tiến độ việc con chạy dọc cạnh đáy, và trình soạn thảo `WysiwygEditor` trực quan.

Tuy nhiên, khi đặt lên bàn cân kiểm toán khắt khe để chinh phục vị thế **Sản phẩm Top 1 Thị trường (KZTEK Work OS 3.0)** phục vụ từ kỹ sư R&D, kỹ sư công trường ngoài nắng gắt/tầng hầm mất sóng đến Chủ đầu tư và Ban Giám đốc điều hành 100+ dự án, hệ thống đang bộc lộ **6 nút thắt kiến trúc UI/UX nghiêm trọng**:
1. **Đứt gãy tương phản màu sắc ở chế độ Sáng (`Light Mode`) và lệch cấu hình Tailwind Dark Mode:** `tailwind.config.ts:4` khai báo `darkMode: ["class"]`, trong khi `src/lib/theme-context.tsx:36` chỉ gán thuộc tính `data-theme="light" | "dark"` mà không bật/tắt lớp `.dark` trên thẻ `<html>`. Hệ quả là hàng loạt lớp `dark:*` không hoạt động đúng, biến `--accent-hover: #FFAA80` (`globals.css:39`) làm chữ trắng trên nút bấm bị mờ lóa (tương phản chỉ đạt `1.78:1`, trượt chuẩn WCAG AA `4.5:1`), và tiêu đề phiếu khách hàng trong `ticket-drawer.tsx:389` gán cứng `text-white` trở nên **tàng hình hoàn toàn** trên nền sáng `#F7F6FB` (tương phản `1.06:1`).
2. **Pha trộn thư viện giao diện gây phình đại CSS & thiếu nhất quán:** Hệ thống dùng chồng chéo **PrimeReact 10.9.3** (`Dialog`, `Dropdown`, `DataTable`, `Toast`) cùng các component Tailwind tự viết (`DropdownMenu`, `SearchInput`, `Tooltip`), buộc `src/app/globals.css` (dòng `306–1131`) phải gánh hơn **825 dòng ghi đè `!important`** cứng nhắc.
3. **Hội chứng "Modal che khuất ngữ cảnh" & God-Components khổng lồ:** Nhấp vào bất kỳ công việc hay phiếu hỗ trợ nào cũng bật hộp thoại `PrimeReact Dialog` khổng lồ (`w-[96vw] max-w-[1400px] h-[90vh]` tại `task-dialog.tsx:706`) che kín toàn bộ bảng Kanban phía sau, làm đứt mạch đối chiếu nhiều đầu việc. Đồng thời, 8 tệp giao diện chính phình to từ `1.082` đến `2.297` dòng code trong một tệp duy nhất, gây khó bảo trì và tốn chi phí kết xuất lại.
4. **Độc canh góc nhìn Kanban — Thiếu không gian thao tác mật độ cao:** Chưa có thanh chuyển đổi đa góc nhìn (`List Spreadsheet Inline-Edit`, `Interactive Gantt`, `Calendar`, `Workload Heatmap`, `Project Docs`), khiến PM không thể sửa hàng loạt 50 dòng bằng bàn phím hay nhìn đường găng tiến độ (`GAP-01`, `GAP-02`).
5. **Trôi lệch nghiêm trọng trên trạm Desktop (`/desktop` — `A3`):** `desktop-split-view.tsx` dùng sai tên trạng thái (`"REVIEW"` thay vì `"IN_REVIEW"` tại dòng `69, 491`), sai thuộc tính việc con (`st.isCompleted` thay vì `st.done` tại dòng `525, 531`), hiện mã giả `"KZ-01"` và thiếu hoàn toàn phím tắt toàn hệ điều hành (`globalShortcut`) trong `desktop/main.js`.
6. **Ứng dụng Native Mobile C# Avalonia (`A4`) vi phạm Rule R9, §20.4 & G012:** Chưa sử dụng thư viện chuẩn `KztekComponentAvalonia`, viết gộp `DataTemplate` dài trong View cha, đặt nút Quay lại bên trong `ScrollViewer` bị cuộn trôi mất (`TaskDetailView.axaml:12`), bắt người dùng tự gõ chữ in hoa `"URGENT"` / `"BUG"` vào ô `TextBox` thô khi tạo việc (`CreateTaskView.axaml:31, 37`), dùng Emoji thay Vector Icon và hiện nguyên mã HTML thô `<p><strong>` trong mô tả việc.

### 1.2. Năm Nguyên Lý Thiết Kế Bất Biến Của KZTEK Work OS 3.0
1. **Zero-Latency Perceived Speed (`< 50ms`):** Mọi chuyển đổi giữa 6 góc nhìn, mở thanh trượt chi tiết hay đánh dấu hoàn thành đều phản hồi tức thì từ bộ đệm cục bộ (`SWR + IndexedDB`), không bao giờ chặn màn hình bằng vòng xoay tải trang toàn cục.
2. **Context Preservation Over Heavy Modals:** Chuyển đổi triệt để từ hộp thoại Modal chiếm trọn màn hình sang **Slide-Over Peek Inspector (`520px–640px`)** giữ nguyên tầm nhìn danh sách/bảng bên trái, đồng thời hỗ trợ phím tắt `Alt+Enter` phóng toàn trang khi cần tập trung sâu.
3. **Progressive Disclosure (Chống hội chứng phình đại ClickUp):** Mặc định dự án mới chỉ hiển thị thanh công cụ tinh gọn (`Kanban + List`); các mô-đun chuyên sâu (`Gantt Baseline`, `Timesheet`, `SLA`, `Custom Fields`) tự động bật mở thông minh theo Mẫu dự án ngành (`EPIC-11`) mà không làm ngợp người dùng mới.
4. **Field-First Thumb & Solar Ergonomics:** Trên thiết bị di động (`A2`, `A4`), 100% tác vụ cốt lõi của kỹ sư hiện trường nằm trong vùng với ngón cái 1 tay (`≥ 44×44px` trên PWA, `≥ 48×48px` trên Field Mode), đọc sắc nét dưới nắng công trường (`16.2:1`) và an tâm tuyệt đối khi mất sóng tầng hầm.
5. **Tuân thủ Tuyệt đối Quy chuẩn KZTEK Rule R9, R14 & §20.4:** Căn giữa dọc 100% phần tử (`R14.1`), phủ kín phím tắt + `<kbd>` tooltip cho mọi hành động lặp lại (`R14.2`), cột bảng dữ liệu tự co giãn `Auto-Size *` lấp đầy khung nhìn (`R14.3`), và chuẩn hóa C# Avalonia trên `KztekComponentAvalonia` tách nhỏ `UserControl` độc lập.

---

## 2. Kiểm Toán Chuyên Sâu Mã Nguồn UI & UX Hiện Tại Trên 5 Ứng Dụng (`A1 → A5`)

### 2.1. Bảng Tổng Hợp Điểm Số Kiểm Toán & Mức Độ Tuân Thủ Quy Chuẩn Hiện Tại

| Bề Mặt Ứng Dụng | Mã Nguồn Trọng Tâm Đã Kiểm Chứng (`file:line`) | Điểm UI (Thị giác & Token) | Điểm UX (Luồng & Công thái) | Tuân Thủ Rule R14 (Center / Hotkey / `*`) | Lỗi Tương Phản / Kiến Trúc Nghiêm Trọng Nhất |
|---|---|---|---|---|---|
| **A1. Web App Core** | `globals.css:1-1131`, `app-shell.tsx:1-1965`, `board-view.tsx:1-1644`, `task-dialog.tsx:1-1687`, `users/page.tsx:1-2297` | **8.2 / 10** (Dark đẹp; Light lỗi hover & dark class) | **7.6 / 10** (Nhanh `<10ms`, nhưng thiếu đa view & lạm dụng Modal) | **Đạt 75%** (`cancelled` table đạt `*`; `users` tổng cột `108%`) | `--accent-hover: #FFAA80` (`1.78:1`), lệch `darkMode: ["class"]`, `button.tsx` gộp màu `danger = accent`. |
| **A2. Mobile Responsive Web** | `app-shell.tsx:1275-1594`, `board-view.tsx:1126-1490`, `task-dialog.tsx:905-945`, `my-work-view.tsx:346-450` | **7.5 / 10** (Có Safe-area, Bottom Sheet lọc gọn) | **6.8 / 10** (Bottom Nav thiếu `MyWork` & nút `+ Tạo`; thiếu vuốt thẻ) | **Đạt 70%** (Một số nút lọc `h-8 = 32px` nhỏ hơn chuẩn chạm `44px`) | Thanh điều hướng đáy 5 nút bỏ quên trang quan trọng nhất `Việc của tôi` và nút tạo nhanh. |
| **A3. Desktop Workstation** | `src/app/desktop/page.tsx:1-467`, `desktop-split-view.tsx:1-596`, `command-palette.tsx:1-372`, `desktop/main.js:1-154` | **6.5 / 10** (Gán cứng màu tối `#1A1438` phá vỡ Light Mode) | **5.8 / 10** (Tốt ở `Alt+C/S`, nhưng đứt gãy trạng thái & mất dữ liệu) | **Đạt 60%** (Có phím tắt `C`, `Ctrl+K`, `Alt+C/S`; thiếu bảng `*`) | Lọc sai `"REVIEW"` làm mất việc `IN_REVIEW`; đọc sai `st.isCompleted`; `setBadgeCount` không chạy trên Windows. |
| **A4. Native Mobile C# Avalonia** | `BrandTokens.axaml:1-41`, `AppStyles.axaml:1-89`, `MainView.axaml:1-118`, `KanbanBoardView.axaml:1-129`, `TaskDetailView.axaml:1-130`, `CreateTaskView.axaml:1-61` | **4.5 / 10** (Dùng Emoji chữ, thiếu trạng thái tab đang chọn, lộ HTML) | **4.0 / 10** (Nhập tay chữ `URGENT` vào `TextBox`, nút Back trôi mất khi cuộn) | **Vi phạm R9, R14 & §20.4** (Chưa dùng `KztekComponentAvalonia`, gộp template) | Vi phạm Rule R9 & G012; lộ thẻ HTML thô; thiếu hoàn toàn Offline UI, Contact gọi nhanh và Field Toolkit. |
| **A5. Customer Ticket Portal** | `portal/page.tsx:1-540`, `portal/tickets/[trackingCode]/page.tsx:1-535`, `ticket-drawer.tsx:1-899` | **7.4 / 10** (Trang tra cứu rõ ràng, nhưng lỗi chữ trắng nền sáng) | **7.0 / 10** (Gửi nhanh tốt, nhưng thiếu đồng hồ SLA, FAQ & CSAT) | **Đạt 72%** (`TicketDrawer` có `Alt+C/D/L`, nhưng là Modal giữa màn hình) | `ticket-drawer.tsx:389` gán `text-white` làm mất tiêu đề ở Light Mode; chưa có đếm ngược SLA & đánh giá sao. |

---

### 2.2. Kiểm Toán Chi Tiết Ứng Dụng A1 — Web App Core (`Next.js 16`)

#### A. Phân Tích Chiều Giao Diện Thị Giác & Hệ Thống Thiết Kế (UI Visual & Design System)
- **Ưu điểm xác thực (`CONFIRMED`):**
  1. **Hệ thống bề mặt Obsidian Dark có chiều sâu thị giác cao (`src/app/globals.css:5-22`):** Phân tầng 4 lớp nền tối từ `--background: #090B10` → `--surface: #111520` → `--surface-2: #181E2E` → `--surface-3: #20273D` kết hợp viền bán trong suốt `rgba(255,255,255,0.08)` tạo độ nổi khối sắc sảo tương đương Linear, giảm mỏi mắt khi lập trình viên làm việc đêm.
  2. **Thiết kế thẻ `TaskCard` cân bằng mật độ thông tin (`src/components/board/task-card.tsx:62-217`):** Dải màu độ ưu tiên rộng `2.5px` dọc cạnh trái (`dòng 70`), thanh tiến độ việc con mảnh `2.5px` sát mép dưới (`dòng 209-216`) và hạn chế tô màu lòe loẹt trên nhãn thường (chỉ tô đỏ `rose-500` cho nhãn lỗi tại `dòng 136-145`) giúp mắt quét nhanh 30 thẻ trên bảng mà không bị nhiễu thị giác.
  3. **Kỹ thuật hoạt ảnh CSS tinh tế tránh lỗi lệch khung cố định (`src/app/globals.css:219-272`):** Sử dụng thuộc tính độc lập `translate` và `scale` thay vì `transform` shorthand trong `@keyframes fade-in-up` và bỏ `forwards` trên `.animate-page-enter` giúp `DragOverlay` không bị trôi tọa độ khi kéo thả.
- **Nhược điểm & Lỗi UI nghiêm trọng (`CONFIRMED`):**
  1. **Lỗi tương phản nghiêm trọng khi rê chuột trên nút chính ở Light Theme (`src/app/globals.css:39`):** Trong khối `[data-theme="light"]`, biến `--accent-hover` được đặt là `#FFAA80` (cam phấn nhạt). Khi người dùng rê chuột lên nút chính có chữ trắng (`bg-accent text-white hover:bg-accent-hover` tại `src/components/ui/button.tsx:11`), tỷ lệ tương phản tụt xuống **`1.78:1`** (vi phạm nặng chuẩn WCAG 2.1 AA tối thiểu `4.5:1`), chữ trắng gần như biến mất.
  2. **Đứt gãy cơ chế `dark:` của Tailwind CSS (`tailwind.config.ts:4` vs `src/lib/theme-context.tsx:36`):** `tailwind.config.ts` cấu hình `darkMode: ["class"]` (đòi hỏi thẻ `<html>` có class `.dark`), nhưng `ThemeProvider` chỉ gọi `document.documentElement.setAttribute("data-theme", theme)`. Do đó toàn bộ các class như `dark:text-emerald-400`, `dark:text-rose-300`, `dark:border-amber-500/40` trong `task-dialog.tsx:94, 965, 1097` và `ticket-drawer.tsx:446` **không bao giờ kích hoạt** dù người dùng đang ở chế độ tối mặc định!
  3. **Mất ngữ nghĩa màu Nguy hiểm (`Danger`) trên hệ thống Button (`src/components/ui/button.tsx:15`):** Biến thể `danger` đang khai báo `bg-accent text-white hover:bg-accent-hover` — tức là nút **Xóa vĩnh viễn** có màu cam thương hiệu `#F05922` giống hệt nút **Lưu / Tạo mới**, gây nguy cơ bấm nhầm thao tác phá hủy dữ liệu.
  4. **Tooltip biểu đồ gán cứng màu tối trên nền sáng (`src/app/projects/[projectId]/dashboard/page.tsx:57-65` & `reports/page.tsx:135-142`):** Hằng số `tooltipStyle` gán cứng `backgroundColor: "#181E2E"`, tạo mảng đen lạc lõng khi xem Dashboard/Reports ở chế độ Light Theme thương hiệu KZTEK.
  5. **Pha trộn thư viện UI & Quá tải `!important` (`src/app/globals.css:306-1131`, `src/components/ui/dialog.tsx:1-76`):** Tệp `dialog.tsx` bọc `PrimeDialog` giả lập API kiểu Radix (`DialogTrigger`, `DialogOverlay = () => null`), trong khi `globals.css` phải dùng hơn `260` từ khóa `!important` để ép PrimeReact theo màu giao diện. Tại `users/page.tsx:1208-1214`, tổng chiều rộng phần trăm các cột `<Column>` của `DataTable` cộng lại thành **`108%`** (`26+18+22+18+8+8+8 = 108%`), vi phạm quy tắc chia tỷ lệ cột chuẩn R14.3.

#### B. Phân Tích Chiều Luồng Tương Tác & Công Thái Học (UX Flow, Ergonomics & Cognitive Load)
- **Ưu điểm xác thực (`CONFIRMED`):**
  1. **Trải nghiệm chuyển phân hệ tức thời (`src/lib/tab-cache.ts` & `app-shell.tsx:67`):** Kết hợp bộ nhớ đệm RAM SWR và `prefetchTab` khi di chuột qua thanh bên giúp chuyển đổi giữa Board, MyWork, Sprints, Dashboard mượt mà không độ trễ.
  2. **Điều hướng Sidebar linh hoạt & giàu ngữ cảnh (`src/components/app-shell.tsx:180-330, 828-1080`):** Thanh bên cho phép kéo co giãn `220px–460px` (nhấp đúp trả về `260px`), ghim trang hay dùng lên đầu (`pinKeyOf`), gom nhóm dự án theo trạng thái và đổi nhanh trạng thái dự án ngay trên thẻ Sidebar.
  3. **Luồng hủy việc nhân văn & bảo vệ KPI (`src/components/board/task-dialog.tsx:1026-1104` & `board-view.tsx:1062-1083, 1350-1420`):** Khi chuyển sang `CANCELLED`, giao diện tự động mở khung nhập lý do kèm 4 chip gợi ý nhanh (*"Thay đổi phạm vi"*, *"Trùng lặp công việc"*...) và tách riêng bảng lưu trữ việc đã hủy (`Alt+H`) tuân thủ bảng `table-fixed` chuẩn R14.
- **Nhược điểm & Ma sát UX cốt tử (`CONFIRMED`):**
  1. **Thiếu hoàn toàn 5 góc nhìn điều hành cốt lõi (`src/app/board/board-view.tsx:1500-1518` — `GAP-01`):** Màn hình dự án khóa cứng ở 5 cột Kanban dọc. Khi dự án có `300+` đầu việc, PM không có `List Grid` để sửa nhanh bằng bàn phím, không có `Gantt` để nhìn đường găng hay lịch nghỉ lễ (`US-002`), và không có `Swimlanes` ngang để gom việc theo Epic/Nhân sự.
  2. **Ma sát hộp thoại `TaskDialog` quá khổ & bắt bấm "Lưu thay đổi" thủ công (`src/components/board/task-dialog.tsx:706, 743-765`):** Mở chi tiết việc bật Modal chiếm `96vw × 90vh` che kín bảng việc; mọi thay đổi nhỏ như đổi Độ ưu tiên, Hạn chót hay Nhãn bên trong hộp thoại đều giữ ở state tạm bắt người dùng phải rê chuột lên góc trên bấm nút **"Lưu thay đổi"** (nếu bấm ra ngoài lớp nền mờ `dismissableMask={true}` tại `dòng 704` sẽ mất sạch nội dung vừa sửa mà không có cảnh báo!).
  3. **Sử dụng `window.confirm()` và `alert()` đồng bộ chặn luồng trình duyệt (`task-dialog.tsx:674, 687`, `dashboard/page.tsx:182`, `ticket-drawer.tsx:252`):** Làm giảm tính chuyên nghiệp của sản phẩm Enterprise và thiếu hoàn toàn thanh **Hoàn tác (`Undo Toast Ctrl+Z`)** khi lỡ tay kéo nhầm cột hoặc xóa mục.
  4. **Các God-Components vượt ngưỡng bảo trì:** `users/page.tsx` (`2.297` dòng), `app-shell.tsx` (`1.965` dòng), `task-dialog.tsx` (`1.687` dòng), `board-view.tsx` (`1.644` dòng), `settings/page.tsx` (`1.628` dòng) ôm đồm cả chục hộp thoại con và logic gọi API trực tiếp.

---

### 2.3. Kiểm Toán Chi Tiết Ứng Dụng A2 — Mobile Responsive Web (`360px–430px`)

- **Ưu điểm UI & UX (`CONFIRMED`):**
  - Tích hợp sẵn vùng đệm tai thỏ iOS `.safe-top` / `.safe-bottom` (`globals.css:131-139`), cuộn ngang mượt theo cột với `snap-x snap-mandatory` đồng bộ thanh tab cột trạng thái (`board-view.tsx:203-231, 1466-1503`), ngăn kéo lọc `Bottom Sheet` gọn gàng (`board-view.tsx:1152-1299`) và chia 3 tab con `Nội dung | Thuộc tính | Lịch sử` trong `TaskDialog` trên màn hình hẹp (`task-dialog.tsx:905-945`).
- **Nhược điểm UI & UX trên màn hình điện thoại (`CONFIRMED`):**
  1. **Thanh điều hướng đáy (`Bottom Navigation Bar`) bố trí sai ưu tiên sử dụng thực tế (`src/components/app-shell.tsx:1536-1594`):** 5 nút dưới đáy hiện đang là `Tổng quan | Board | Sprints | Tickets | Menu` — **bỏ sót hoàn toàn trang `Việc của tôi (/my-work)`** (màn hình nhân sự mở nhiều nhất trên điện thoại) và **thiếu nút hành động trung tâm `[+] Tạo việc nhanh`**. Để vào `Việc của tôi`, người dùng phải bấm `Menu` rồi vươn ngón tay lên góc trên màn hình.
  2. **Vùng chạm cảm ứng (`Touch Targets`) dưới ngưỡng an toàn công thái học `44×44px`:** Nút Hamburger mở menu và nút mở bộ lọc di động chỉ cao `32×32px` (`h-8 w-8` tại `app-shell.tsx:1297` và `board-view.tsx:1139`), các chip đổi cột trạng thái chỉ cao `~28px` (`py-1 text-[11px]` tại `board-view.tsx:1476`), rất dễ bấm trượt khi kỹ sư thao tác bằng một tay ngoài công trường.
  3. **Thiếu thao tác cảm ứng hiện đại & hành động liên hệ 1 chạm:** Chưa có cử chỉ vuốt ngang thẻ việc (`Swipe Right` hoàn thành / `Swipe Left` dời hạn); huy hiệu số điện thoại liên hệ trên `TaskCard` (`task-card.tsx:184-192`) chỉ hiển thị chữ tĩnh cắt ngắn `70px`, bấm vào lại mở hộp thoại lớn thay vì cho phép bấm gọi `tel:` hoặc mở `Zalo` ngay lập tức.

---

### 2.4. Kiểm Toán Chi Tiết Ứng Dụng A3 — Desktop App (`/desktop` Workstation & Native Electron)

- **Ưu điểm UI & UX (`CONFIRMED`):**
  - Ý tưởng không gian chia đôi `DesktopSplitView` (`65:35`, `50:50`, `35:65`), công cụ `SmartWorkCalculator` (`Alt+C` tính Sprint Capacity, JSON, đổi đơn vị), sổ nháp tự lưu `DesktopScratchpad` (`Alt+S`) và cơ chế đóng cửa sổ `[X]` thu xuống khay hệ thống Windows chuẩn Zalo PC (`desktop/main.js:69-86`, `tray-manager.js:30-35`) rất sát nhu cầu dân kỹ thuật.
- **Nhược điểm UI & UX nghiêm trọng (`CONFIRMED`):**
  1. **Đứt gãy hiển thị công việc do lệch tên Enum & Schema (`src/components/desktop/desktop-split-view.tsx:69, 310, 491, 525`):**
     - Dòng `69` lọc cột Kiểm tra bằng `t.status === "REVIEW" || t.status === "TESTING"`, bỏ rơi hoàn toàn trạng thái chuẩn `"IN_REVIEW"` của hệ thống (khiến mọi công việc đang chờ duyệt biến mất khỏi bảng `/desktop`!) và thiếu luôn cột `"BACKLOG"`.
     - Dòng `310, 339, 368, 397, 506` đọc `t.key || "KZ-01"` trong khi model `Task` chỉ có `t.number`, làm mọi thẻ việc hiển thị sai mã giả `"KZ-01"`, `"KZ-02"`.
     - Dòng `525, 531` đọc `st.isCompleted` thay vì `st.done`, khiến tiến độ việc con luôn báo `0 / N`.
  2. **Gán cứng màu tối phá vỡ tính đồng nhất Theme (`src/app/desktop/page.tsx:222, 271`):** Thanh Header trên cùng gán cứng `bg-[#1A1438] border-[#312564]` và ô tìm kiếm `bg-zinc-900/70`, không phản ứng theo `ThemeContext` khi chuyển sang giao diện Sáng.
  3. **Mất toàn bộ khả năng Kéo thả, Realtime SSE & Trường nghiệp vụ (`src/app/desktop/page.tsx:56-59, 118-139`):** Bảng 4 cột trên `/desktop` chỉ là thẻ `div` tĩnh không kéo thả được; form tạo việc rút gọn bỏ mất 9 trường quan trọng (`assigneeId`, `dueDate`, `startedAt`, `sprintId`, `type`, `contactName`, `contactPhone`, `labels`, `attachments`); chọn hủy việc không có chỗ nhập `cancelReason`.
  4. **Thiếu đặc quyền Hệ điều hành trong Electron (`desktop/main.js:144-148`):** Chưa đăng ký bất kỳ `globalShortcut` nào (không thể bấm phím tắt chụp màn hình hay ghi việc nhanh khi đang ở cửa sổ phần mềm khác); hàm `app.setBadgeCount(count)` tại `dòng 146` chỉ hỗ trợ macOS/Linux Unity nên **không hiển thị số đếm thông báo trên thanh Taskbar Windows**.

---

### 2.5. Kiểm Toán Chi Tiết Ứng Dụng A4 — Native Mobile App (`C# .NET 8 Avalonia`)

- **Ưu điểm UI & UX (`CONFIRMED`):**
  - Đã tách sẵn tệp token màu thương hiệu `BrandTokens.axaml` (`#251C53`, `#F05922`), bật `AvaloniaUseCompiledBindingsByDefault` tăng tốc binding (`KztekWorkManagement.Mobile.csproj:8`) và đặt chiều cao nút cơ bản `MinHeight="46"` (`AppStyles.axaml:18, 34, 65`).
- **Nhược điểm & Vi phạm Quy chuẩn Kỹ thuật – UX (`CONFIRMED`):**
  1. **Vi phạm cứng KZTEK Rule R9 (`KztekWorkManagement.Mobile.csproj:13-20`):** Toàn bộ 9 màn hình sử dụng trực tiếp control gốc của Avalonia (`Button`, `TextBox`, `ListBox`, `CheckBox`) thay vì sử dụng thư viện chuẩn nội bộ **`KztekComponentAvalonia`**, đồng thời mới chỉ đóng gói `WinExe` (`net8.0`) chưa có project đích `Android` và `iOS`.
  2. **Vi phạm cứng quy tắc tách `UserControl` (`GEMINI.md §20.4`) & lỗi cuộn mất Header (`GOTCHAS.md G012`):**
     - `KanbanBoardView.axaml:77-124` viết gộp nguyên khối `DataTemplate` thẻ công việc dài gần 50 dòng kèm nút hành động phức tạp ngay trong View cha; `TaskDetailView.axaml:79-123` viết gộp cả danh sách việc con lẫn danh sách bình luận trong một tệp.
     - `TaskDetailView.axaml:8-14` đặt nút **`← Quay lại Bảng việc`** nằm bên trong `<ScrollViewer><StackPanel>`, khiến kỹ sư vừa cuộn xuống đọc bình luận là mất luôn thanh điều hướng quay lại (lỗi điển hình `G012`).
  3. **Trải nghiệm nhập liệu phản công thái học nghiêm trọng (`CreateTaskView.axaml:28-39`):** Trường *Mức độ ưu tiên* (`dòng 31`) và *Loại công việc* (`dòng 37`) dùng... ô nhập chữ `<TextBox>` bắt người dùng tự gõ chuỗi tiếng Anh `"LOW / MEDIUM / HIGH / URGENT"` và `"TASK / BUG / STORY"` trên bàn phím điện thoại!
  4. **Mù trạng thái điều hướng & Lỗi kết xuất nội dung (`MainView.axaml:72-114`, `KanbanBoardView.axaml:20-42`, `TaskDetailView.axaml:37`):**
     - Cả 5 nút trên thanh điều hướng đáy (`MainView.axaml`) và 5 nút lọc cột trên bảng Kanban (`KanbanBoardView.axaml`) đều dùng chung một style tĩnh, **không có màu tô sáng (Active Highlight)** cho biết người dùng đang đứng ở tab nào; icon dùng ký tự Emoji (`📊`, `📋`, `🎫`, `🔔`, `⚙️`) hiển thị lệch lạc giữa Android và iOS.
     - `TaskDetailView.axaml:37` đổ thẳng chuỗi `Task.Description` vào `<TextBlock>`, phơi bày nguyên văn các thẻ `<p>`, `<strong>`, `<span style="color:...">` do trình soạn thảo Web sinh ra.
     - Lặp lại lề đáy thừa `Margin="0,0,0,80"` (`KanbanBoardView.axaml:46`, `TaskDetailView.axaml:9`, `CreateTaskView.axaml:8`) dù `MainView.axaml:8` đã chia `Grid RowDefinitions="Auto,*,Auto"`, làm hụt mất `80px` không gian hiển thị danh sách.

---

### 2.6. Kiểm Toán Chi Tiết Ứng Dụng A5 — Customer Ticket Portal & Điều Phối (`TicketDrawer`)

- **Ưu điểm UI & UX (`CONFIRMED`):**
  - Biểu mẫu gửi sự cố công khai (`/portal/page.tsx`) chia bước mạch lạc, có ô tra cứu mã `TK-...` ngay đầu trang, tự động chuyển sang trang theo dõi tiến độ sau `1.2 giây` (`dòng 160-162`); `TicketDrawer` nội bộ phân biệt rõ bình luận công khai và ghi chú nội bộ (`isInternalOnly`), hỗ trợ phím tắt `Alt+C` chuyển thành Task, `Alt+D` điều phối dự án, `Alt+L` chép mã.
- **Nhược điểm UI & UX cần nâng cấp (`CONFIRMED`):**
  1. **Lỗi tàng hình tiêu đề Ticket ở chế độ Sáng (`src/components/tickets/ticket-drawer.tsx:389, 458, 475`):** Tiêu đề phiếu trên thanh Header của `TicketDrawer` gán cứng `className="text-xs font-bold text-white"`, khiến khi mở ở chế độ Light Theme (`#F7F6FB`), tiêu đề biến mất hoàn toàn trên nền trắng xám! Tương tự, `portal/tickets/[trackingCode]/page.tsx:314-315` gán cứng nền tối `from-emerald-950/40` và `text-emerald-400` gây lóa và lệch màu trên giao diện sáng.
  2. **`TicketDrawer` mang tên "Drawer" nhưng thực chất là Modal che giữa màn hình (`ticket-drawer.tsx:370-403`):** Dùng `<Dialog className="w-full max-w-4xl">`, che khuất danh sách hàng đợi Ticket bên dưới khiến nhân viên CSKH không thể duyệt lướt nhanh nhiều phiếu liên tiếp bằng phím lên/xuống.
  3. **Thiếu các điểm chạm niềm tin cốt lõi của Service Desk hiện đại (`GAP-10`, `EPIC-09`):** Khi khách hàng gõ tiêu đề lỗi trên `/portal` chưa có thanh gợi ý bài viết tự khắc phục (`AI Smart Deflection`); trang theo dõi `/portal/tickets/[trackingCode]` chỉ có 5 ô lưới rời rạc (`grid-cols-2 sm:grid-cols-5` tại `dòng 274`) chưa có đường nối thời gian thực, chưa có **đồng hồ đếm ngược cam kết SLA**, chưa hiển thị **Biên bản nghiệm thu điện tử PDF** và chưa có khung chấm điểm **CSAT 1–5 sao**.

---

## 3. Kiến Trúc Hệ Thống Thiết Kế Đích — "KZTEK Work OS 3.0 Unified Design System"

![Hình 1: Kiến trúc Design Tokens 3 tầng hợp nhất đa nền tảng, chuẩn tương phản WCAG 2.1 AA và chốt chặn KZTEK Rule R9 / R14](images/design-system-cross-platform-tokens.png)

### 3.1. Chiến Lược Chuẩn Hóa Thư Viện Giao Diện (UI Stack Consolidation)
Để chấm dứt vĩnh viễn tình trạng `825+` dòng `!important` trong `globals.css` và sự xung đột giữa PrimeReact với Tailwind CSS:
1. **Trên hệ Web & Electron (`A1`, `A2`, `A3`, `A5`):**
   - Thống nhất về **1 hệ thống Headless UI Primitives nhẹ + Tailwind CSS Variables (`KzUI Kit` tại `src/components/ui/*`)**: thay thế dần các `PrimeReact Dialog / Dropdown / Sidebar` nặng nề bằng hệ thống `KzDrawer` (Slide-over), `KzModal` (Focus Dialog), `KzSelect / KzCombobox` (hỗ trợ tìm kiếm gõ phím tức thì `< 5ms`), `KzVirtualDataGrid` (bảng lưới ảo hóa `Auto-Size *` chuẩn R14) và `KzToast` (hỗ trợ nút hành động `Hoàn tác Ctrl+Z`).
   - **Đồng bộ hóa kép cơ chế Theme trong `src/lib/theme-context.tsx`:** Khi `theme === "dark"`, gán đồng thời `document.documentElement.classList.add("dark")` VÀ `data-theme="dark"`; khi `theme === "light"`, gỡ class `.dark` và gán `data-theme="light"`. Giải pháp 4 dòng code này khôi phục tức thì hiệu lực của 100% utility `dark:*` trên toàn dự án!
2. **Trên hệ Native Mobile C# Avalonia (`A4`):**
   - Áp dụng **100% thư viện chuẩn `KztekComponentAvalonia`** (tuân thủ nghiêm ngặt **Rule R9**): sử dụng `KzButton`, `KzTextBox`, `KzComboBox / KzSegmentedPicker`, `KzBadge`, `KzCard`, `KzHeaderBar`, `KzBottomSheet`, và đóng gói thêm các control chuyên dụng hiện trường mới (`KzRichMarkdownViewer`, `KzSignaturePad`, `KzWatermarkCameraView`) ngay vào thư viện chung để tái sử dụng toàn công ty.
   - Áp dụng **100% quy tắc tách nhỏ `UserControl` (`GEMINI.md §20.4`)**: tuyệt đối không viết `DataTemplate` quá 30 dòng hoặc gộp nhiều khu vực chức năng trong một tệp `.axaml`.

### 3.2. Bảng Đối Chiếu Design Tokens Đa Nền Tảng & Kiểm Chứng Tương Phản WCAG 2.1 AA

Bảng dưới đây xác lập từ điển Token chuẩn duy nhất ánh xạ 1-1 giữa **Web CSS Variables (`globals.css`)** và **Avalonia ResourceDictionary (`BrandTokens.axaml`)**, khắc phục triệt để mọi lỗi mù chữ/thiếu tương phản đã phát hiện:

| Nhóm Token | Tên Biến Chuẩn Web (`CSS Variable`) | Khóa Chuẩn Avalonia (`x:Key`) | Giá Trị Chế Độ Sáng (`KZTEK Light`) | Giá Trị Chế Độ Tối (`Obsidian Dark`) | Chế Độ Nắng Công Trường (`Field Solar A4`) | Kiểm Chứng Tương Phản WCAG 2.1 AA |
|---|---|---|---|---|---|---|
| **Thương hiệu Chính** | `--kz-brand-navy` | `KzBrandNavy` | `#251C53` | `#3B2F73` (Surface badge) | `#181238` | **`14.12 : 1`** với `#FFFFFF` (**Đạt AAA**) |
| **Điểm nhấn Cam** | `--kz-accent` | `KzAccent` | `#F05922` | `#F05922` | `#EA580C` | Dùng cho Nút lớn Bold `≥14px`, Viền Focus, Icon |
| **Cam Hover / Nút Chữ Trắng** | `--kz-accent-strong` | `KzAccentStrong` | **`#D94814`** *(Sửa lỗi `#FFAA80`)* | `#FF6B35` | `#C2410C` | **`4.62 : 1`** với chữ `#FFFFFF` (**Đạt chuẩn AA**) |
| **Nền Trang Gốc** | `--bg-canvas` | `KzBgCanvas` | `#FFFFFF` | `#090B10` | `#FFFFFF` | Nền gốc tinh khiết, tách bạch với thẻ nổi |
| **Bề Mặt Cấp 1 (Sidebar/Card)** | `--bg-surface-1` | `KzBgSurface1` | `#F7F6FB` | `#111520` | `#F8FAFC` | Tương phản chữ chính đạt `13.4 : 1` (Light) & `15.8 : 1` (Dark) |
| **Bề Mặt Cấp 2 (Toolbar/Hover)** | `--bg-surface-2` | `KzBgSurface2` | `#F0EDF7` | `#181E2E` | `#F1F5F9` | Phân tách rõ hàng chẵn/lẻ và vùng lọc |
| **Bề Mặt Cấp 3 (Active/Input)** | `--bg-surface-3` | `KzBgSurface3` | `#E8E3F0` | `#20273D` | `#E2E8F0` | Đảm bảo nhận diện rõ ô đang chọn bằng bàn phím |
| **Chữ Chính (Primary Text)** | `--text-primary` | `KzTextPrimary` | `#251C53` | `#F1F4F9` | `#0F172A` | **`14.1 : 1` → `16.2 : 1`** (**Đạt AAA** trên mọi bề mặt) |
| **Chữ Phụ (Muted Text)** | `--text-muted` | `KzTextMuted` | **`#5B5478`** *(Tăng đậm từ `#6B6485`)* | **`#94A0B8`** | `#334155` | **`6.15 : 1` (Light)** & **`6.80 : 1` (Dark)** (**Vượt chuẩn AA**) |
| **Viền Tiêu Chuẩn** | `--border-subtle` | `KzBorderSubtle` | `rgba(37, 28, 83, 0.14)` | `rgba(255, 255, 255, 0.09)` | `#94A3B8` (`1.5px`) | Chống xén góc răng cưa trên màn hình thường (`G008`) |
| **Ngữ Nghĩa Nguy Hiểm (Danger)** | `--status-danger` | `KzStatusDanger` | `#DC2626` (Hover `#B91C1C`) | `#EF4444` (Hover `#DC2626`) | `#B91C1C` | **`4.83 : 1`** — Tách rời 100% khỏi màu cam `--kz-accent` |
| **Ngữ Nghĩa Bị Chặn / Trễ SLA** | `--status-blocked` | `KzStatusBlocked` | `#E11D48` (Nền `#FFF1F2`) | `#FB7185` (Nền `#4C0519`) | `#BE123C` | Nổi bật tức thì cho `isBlocked = true` (`BR-03`) & vỡ SLA |
| **Ngữ Nghĩa Trợ Lý AI** | `--ai-accent` | `KzAiAccent` | `#7C3AED` (Nền `#F5F3FF`) | `#A78BFA` (Nền `#2E1065`) | `#6D28D9` | Phân biệt rõ gợi ý của AI với dữ liệu người dùng nhập |

### 3.3. Thang Đo Kiểu Chữ Tiếng Việt (Typography) & Mật Độ Hiển Thị (Information Density)
- **Hệ Font chữ chuẩn hóa:**
  - *Giao diện & Văn bản tiếng Việt:* `Geist Sans, Inter, "Segoe UI", system-ui, sans-serif` — đảm bảo dấu thanh tiếng Việt (`ấ, ể, ữ, ệ, đ`) không bị cắt dấu ở chiều cao dòng chặt (`line-height ≥ 1.35` cho tiêu đề và `1.5` cho đoạn văn).
  - *Mã công việc, Con số, Thời gian SLA & Giờ công:* `Geist Mono, "JetBrains Mono", Consolas, monospace` bật `font-variant-numeric: tabular-nums` để các cột số tiền, giờ công `01:18:42`, ngày hạn chót `dd/MM/yyyy` và mã `PARK-104` thẳng hàng dọc tuyệt đối tới từng pixel.
- **Ba chế độ mật độ hiển thị (`Density Modes` trên `List Grid` & `Gantt`):**
  - `Compact (32px/dòng)`: Dành cho PM/Dev rà soát 30+ đầu việc cùng lúc trên màn hình Laptop `14-inch` / `FullHD`.
  - `Standard (38px/dòng — Mặc định)`: Cân bằng hoàn hảo giữa độ thoáng và lượng thông tin cho đa số nhân sự văn phòng.
  - `Touch / Field (52px/dòng)`: Tự động kích hoạt trên `A2 Mobile Web` và `A4 Mobile Avalonia` để thao tác ngón cái chính xác 100% kể cả khi đeo găng tay mỏng tại công trường.

---

## 4. Bản Thiết Kế Chi Tiết UI & UX Thế Hệ Mới Theo Từng Ứng Dụng (`A1 → A5`)

![Hình 2: Wireflow trải nghiệm đích trên Web Core (A1) & Desktop Workstation (A3) — Đa góc nhìn dưới 50ms, Slide-Over Peek Inspector, AI Preview Diff và Quick-Capture toàn hệ điều hành](images/multi-view-and-drawer-ux-wireflow.png)

### 4.1. Thiết Kế Nâng Cấp Ứng Dụng A1 — Web App Core (`Master Control Hub`)

#### 4.1.1. Thanh Chuyển Đổi 6 Góc Nhìn Tức Thì (`Unified View Switcher < 50ms` — `EPIC-02`, `US-002`)
Đặt cố định ngay dưới thanh tiêu đề dự án, đọc chung từ `Normalized Client Store (useTabCache + IndexedDB)` để chuyển đổi dưới `50ms` mà không gọi lại mạng:
1. **`[1] Kanban+ (Swimlanes)`:** Kế thừa bảng kéo thả `@dnd-kit` hiện tại nhưng bổ sung nút **`Nhóm làn ngang (Swimlanes)`** theo `Epic cha`, `Người thực hiện`, `Độ ưu tiên` hoặc `Team`. Trên mỗi thẻ `TaskCard`, bổ sung huy hiệu đỏ `Bị chặn bởi #...` (`BR-03`), biểu tượng nhánh `Git PR` (`EPIC-11`) và cho phép nhấp trực tiếp vào ngày hạn / độ ưu tiên để đổi nhanh (`Inline Popover`) không cần mở Drawer.
2. **`[2] List Spreadsheet Inline-Edit (Chuẩn cứng Rule R14.3)`:**
   - Cấu trúc cột co giãn thông minh lấp đầy 100% khung ngang: `[Checkbox 36px] | [Mã 96px] | [Cây Tiêu đề 4 tầng Epic → Story → Task → Subtask: Width = * (flex-1 min-w-[280px])] | [Trạng thái 130px] | [Ưu tiên 110px] | [Người làm 150px] | [Bắt đầu → Hạn chót 165px] | [Phụ thuộc 110px] | [Giờ công / SP 95px]`.
   - **Điều hướng bàn phím kiểu Excel/Linear:** Dùng `↑ / ↓ / ← / →` di chuyển ô sáng, nhấn `Enter` hoặc `F2` sửa ngay trên ô, nhấn `Space` mở nhanh `Peek Drawer`, nhấn `X` chọn dòng.
   - **Thanh Tác vụ Hàng loạt Nổi (`Floating Bulk Action Bar`) & `Undo Toast (Ctrl+Z)`:** Khi chọn `≥ 2` dòng (`Shift+Click`), thanh công cụ màu Navy `#251C53` viền Cam `#F05922` trượt nhẹ từ đáy màn hình cho phép đổi đồng loạt *Người nhận, Trạng thái, Sprint, Ưu tiên, Hạn chót* hoặc *Hủy việc* cho `100+` dòng trong 1 giao dịch. Ngay sau khi thực thi, hiển thị `Undo Toast` có thanh đếm lùi `8 giây` kèm phím tắt `<kbd>Ctrl+Z</kbd>` (`US-002`).
3. **`[3] Interactive Gantt / Timeline & Đường Găng (`EPIC-01`, `EPIC-02`, `BR-05`):**
   - Khung chia đôi đồng bộ cuộn dọc ảo hóa (`EC-07`): bên trái là cây WBS 4 tầng (`280px–380px`), bên phải là lưới thời gian theo `Ngày / Tuần / Tháng / Quý` có tô màu nhạt các cột Thứ Bảy, Chủ Nhật và Ngày nghỉ lễ Việt Nam (`EC-04`).
   - Kéo hai đầu thanh để chỉnh `startedAt` và `dueDate`; kéo chấm tròn ở đuôi thanh A nối sang đầu thanh B để vẽ đường phụ thuộc `BLOCKS` trên lớp `SVG/Canvas` sắc nét (nếu vi phạm vòng lặp `EC-03`, đường nối nháy đỏ và hiện thông báo chỉ rõ chu trình xung đột).
   - Công tắc **`Đường găng (Critical Path)`** tô viền đỏ rực chuỗi việc quyết định tiến độ dự án; công tắc **`So sánh Baseline`** hiển thị thanh bóng mờ màu xám mảnh ngay phía trên thanh thực tế để Chủ đầu tư thấy rõ độ trượt `Δ ngày`.
4. **`[4] Calendar View (2-Way Sync)`:** Lịch Tháng / Tuần / Ngày hiển thị công việc, mốc bàn giao `Milestone` và lịch bảo trì định kỳ (`EPIC-04`), hỗ trợ kéo thả thẻ việc sang ô ngày mới để cập nhật hạn chót tức thì.
5. **`[5] Workload & Capacity Heatmap (`EPIC-02`, `EPIC-10`, `US-010`):** Ma trận Nhân sự (hàng) × Tuần/Ngày (cột). Ô tải trọng tự động đổi màu trực quan: Xanh lá (`50%–95%` định mức `40h/tuần`), Xám nhạt (`< 50%` dư công suất), Vàng cam (`96%–110%`) và **Đỏ cảnh báo (`> 110%` quá tải)**; cho phép PM kéo trực tiếp thanh việc từ dòng kỹ sư đang đỏ thả xuống dòng kỹ sư đang xanh để cân bằng tải tức thì.
6. **`[6] Project Docs & SOP Wiki (`EPIC-05`, `US-005`):** Bố cục 2 cột gồm Cây thư mục trang tài liệu bên trái và trình soạn thảo khối `Slash Editor` bên phải. Gõ `/task` hoặc `@KZ-` nhúng thẻ trạng thái công việc sống vào biên bản họp; **quét bôi đen bất kỳ câu văn nào** sẽ bật thanh nổi `[B] [I] [Highlight] | [+ Tạo Task từ dòng này]` giúp biến kết luận cuộc họp thành đầu việc có liên kết 2 chiều (`BR-10`) trong 2 giây.

#### 4.1.2. Thay Thế Modal Quá Khổ Bằng `Slide-Over Peek Drawer` & Chế Độ `Full-Page Focus`
- **Hành vi mặc định (`Peek Inspector Drawer`):** Nhấp vào công việc trên Kanban, List hoặc Gantt sẽ trượt mở ngăn kéo bên phải rộng `560px` (cho phép kéo mép trái co giãn từ `460px` đến `780px`), **không phủ màn đen che bảng việc bên trái**. Người dùng có thể bấm phím `J` / `K` (hoặc `↑` / `↓`) để lướt xem liên tiếp chi tiết từng công việc ở bên phải trong khi mắt vẫn theo dõi vị trí thẻ trên bảng bên trái!
- **Tự động lưu thông minh (`Auto-Save Properties`) kết hợp kiểm soát an toàn:** Các thuộc tính đơn (Trạng thái, Ưu tiên, Người làm, Hạn chót, Sprint, Nhãn) cập nhật lạc quan tức thì ngay khi chọn (kèm `Undo Ctrl+Z`), loại bỏ thao tác thừa phải bấm nút "Lưu thay đổi" ở góc trên; riêng phần Mô tả dài và Lý do hủy giữ nút `Lưu (Ctrl+S)` rõ ràng và cảnh báo nếu người dùng đóng khi còn chữ nháp chưa lưu.
- **Chuyển sang Toàn trang (`Full-Page Focus — Alt+Enter`):** Đối với các Epic lớn có nhiều tài liệu đính kèm và hàng chục bình luận, bấm biểu tượng `⤢ Mở rộng (Alt+Enter)` trên đầu Drawer sẽ chuyển mượt sang chế độ 3 cột rộng rãi toàn khung trang (giữ đúng URL `/board?taskId=...` để chia sẻ link sâu).

#### 4.1.3. Trải Nghiệm `Sovereign AI Copilot Sidekick` & Lệnh `/ai` Không Xâm Lấn (`EPIC-06`, `BR-11`, `BR-12`)
- **Hiển thị minh bạch Huy hiệu Chủ quyền Dữ liệu (`Sovereign Shield Badge`):** Ở đầu khung AI luôn gắn nhãn trạng thái rõ ràng: `🔒 Nội bộ LAN (Ollama Qwen2.5 — 0 byte ra Internet)` hoặc `☁️ Cloud AI`, tạo sự an tâm tuyệt đối cho khối Ngân hàng / Nhà nước / Tập đoàn.
- **Nguyên tắc `Preview Diff` trước khi ghi (`Human-in-the-Loop`):** Khi người dùng gõ `/ai chia nhỏ việc con` trong trình soạn thảo hoặc bấm `Tóm tắt 30 bình luận`, AI không bao giờ tự ý ghi đè văn bản gốc mà hiển thị khung viền tím nhạt **`Bản xem trước Đề xuất AI`** với các dòng thêm mới tô xanh `+`, kèm 2 nút rõ phím tắt: **`Duyệt áp dụng (Enter)`** và **`Hủy bỏ (Esc)`**.
- **Tìm kiếm & Lọc Ngôn ngữ Tự nhiên trong `Ctrl+K` (`US-006`):** Gõ câu tiếng Việt tự nhiên → thanh lệnh hiển thị dải chip bộ lọc đã biên dịch (`[Loại: BUG] + [Ưu tiên: KHẨN CẤP] + [Người nhận: Chưa giao]`) để người dùng kiểm chứng trực quan và có thể bấm `×` gỡ từng điều kiện lẻ dễ dàng.

#### 4.1.4. Giao Diện Xử Lý Các Kịch Bản Biên Phức Tạp (`EC-02`, `EC-12`, `EPIC-04`, `EPIC-10`)
- **Trình dựng Tự động hóa Trực quan (`Visual Automation Builder` — `EPIC-04`, `US-004`):** Thiết kế dạng luồng khối dọc 3 bước rõ ràng (`KHI SỰ KIỆN XẢY RA` → `NẾU THỎA ĐIỀU KIỆN` → `THỰC HIỆN HÀNH ĐỘNG`) kèm thư viện 12 thẻ mẫu bật 1 chạm, hiển thị rõ huy hiệu bảo vệ `Giới hạn chống lặp: Tối đa 3 bước nhảy` (`BR-08`).
- **Hộp thoại Hợp nhất Xung đột Đồng thời (`Conflict Resolution Modal` — `EC-02`):** Khi xảy ra lỗi `HTTP 409` do 2 người sửa cùng trường `description`, hiển thị khung so sánh 2 cột trực quan (`Phiên bản trên Máy chủ vừa lưu bởi...` vs `Nội dung của bạn`) với 3 lựa chọn: `Giữ bản của tôi`, `Lấy bản máy chủ`, hoặc `Gộp cả hai đoạn`.
- **Trình thuật sĩ Di trú Trạng thái (`Status Migration Wizard` — `US-011`, `EC-12`):** Khi đổi quy trình cột của dự án đang chạy, hiển thị bảng ánh xạ 2 cột (`Trạng thái cũ cần xóa (số lượng việc)` → `Dropdown chọn Trạng thái mới tương ứng`) bắt buộc điền đủ 100% trước khi nút `Xác nhận chuyển đổi` sáng lên.
- **Trung tâm Chỉ huy Lãnh đạo (`Executive Portfolio & OKR Center` — `EPIC-10`, `US-010`):** Nâng cấp trang `All-Projects` thành bảng điều khiển cấp C-Level gồm 4 thẻ tổng hợp sức khỏe danh mục đầu trang, cây tiến độ `Company OKRs` có thể thu mở và bảng lưới dự án `Auto-Size *` hiển thị cột đèn giao thông `GREEN / AMBER / RED` (rê chuột vào hiện rõ công thức trừ điểm theo `BR-17`), cột `Giờ thực tế / Ngân sách` và nút **`Xuất Báo Cáo Giao Ban (DOCX / PDF / XLSX)`** 1 chạm.

---

![Hình 3: Blueprint thiết kế công thái học vùng ngón cái trên Mobile hiện trường (A2 / A4 Avalonia chuẩn Rule R9) và cổng dịch vụ khách hàng Customer Portal 2.0 (A5)](images/mobile-field-and-portal-ux-blueprint.png)

### 4.2. Thiết Kế Nâng Cấp Ứng Dụng A2 — Mobile Responsive Web (`Zero-Install Companion PWA`)

1. **Tái cấu trúc Thanh Điều hướng Đáy 5 Nút Vùng Ngón Cái (`Persistent Thumb-Zone Bottom Bar`):**
   - Thay thế bố cục cũ trong `app-shell.tsx:1536` bằng 5 điểm chạm vàng cao `64px` (vùng chạm mỗi nút `≥ 64×48px` có `safe-bottom`):
     `[1. Việc của tôi (/my-work)]` | `[2. Bảng việc (/board)]` | **`[3. Nút nổi (+) Tạo nhanh / Ghi giờ]`** (nút tròn/bo góc màu Cam `#F05922` chính giữa) | `[4. Thông báo (kèm số đỏ)]` | `[5. Menu & Dự án]`.
2. **Cử chỉ Vuốt Thẻ Tự Nhiên (`Touch Swipe Gestures`) & Chế độ `Agenda Timeline`:**
   - Trên danh sách `MyWork` và `List View` di động: **Vuốt sang phải (`Swipe Right`)** hiện nền xanh lá `#10B981` để đánh dấu `HOÀN THÀNH` tức thì (kèm rung phản hồi nhẹ `navigator.vibrate(15)` và thanh `Hoàn tác` 5 giây); **Vuốt sang trái (`Swipe Left`)** hiện 2 nút nhanh: `Hẹn lại hạn` và `Giao người`.
   - Khi người dùng chuyển sang góc nhìn Tiến độ trên màn hình điện thoại `< 640px`, tự động hiển thị **Lịch trình Dọc theo Ngày (`Vertical Agenda Timeline`)** thay vì ép cuộn ngang bảng Gantt phức tạp.
3. **Thẻ Liên hệ Hiện trường 1 Chạm (`1-Tap Field Contact Action`):**
   - Bấm vào huy hiệu `contactPhone` trên điện thoại mở ngay Bottom Sheet nhỏ gọn gồm 3 nút lớn cao `48px`: **`Gọi điện ngay (tel:)`**, **`Nhắn tin / Gọi Zalo (https://zalo.me/...)`** và **`Sao chép số`**, giúp kỹ sư liên lạc với quản lý tòa nhà trong 1 giây.

---

### 4.3. Thiết Kế Nâng Cấp Ứng Dụng A3 — Desktop Workstation (`/desktop` & Native Electron)

1. **Hợp Nhất 100% Lõi Giao Diện & Không Gian 3 Khung Đa Tab (`3-Pane Multi-Tab IDE Layout` — `EPIC-07`):**
   - Xóa bỏ bảng 4 cột tự viết rời rạc trong `desktop-split-view.tsx`; nhúng trực tiếp các góc nhìn chuẩn của `A1` (`Kanban+`, `List Grid *`, `Gantt`, `Workload`) vào Khung Chính và nhúng `TaskInspectorDrawer` + `ProjectDocViewer` vào Khung Phải trên cùng một kho dữ liệu `useTabCache + SSE + IndexedDB`.
   - Bổ sung **Thanh Tab Công việc/Tài liệu (`Multi-Tab Strip`)** ở đầu Khung Phải giống VS Code: kỹ sư có thể ghim mở cùng lúc `[Tab 1: Bug #PARK-104]`, `[Tab 2: SOP Đấu nối ZCU]`, `[Tab 3: Ticket #TK-0089]`, chuyển tab bằng `Ctrl+Tab` và đóng tab bằng `Ctrl+W`.
   - Khôi phục đồng bộ hoàn toàn Light/Dark Theme trên thanh Header Desktop (`dùng --kz-brand-navy / --bg-surface-1` thay cho mã màu cứng `#1A1438`).
2. **Thanh Ghi Việc Toàn Hệ Điều Hành (`Global Quick-Capture Spotlight` — `Ctrl+Alt+Space` / `Ctrl+Shift+Space`):**
   - Cửa sổ Electron không viền (`frameless, transparent, alwaysOnTop`, kích thước `680 × 180px`) bật ngay giữa màn hình trong `< 100ms` từ bất kỳ phần mềm nào trên Windows.
   - Hỗ trợ cú pháp thông minh trên 1 dòng: gõ `Kiểm tra nguồn đầu đọc làn 2 #PARK @Minh !Urgent ^NgàyMai` → tự động nhận diện thẻ Dự án, Người nhận, Độ ưu tiên và Hạn chót thành các viên thuốc màu (`Smart Tokens`), nhấn `Enter` lưu ngay và tự ẩn cửa sổ trả người dùng về đúng phần mềm đang làm dở!
3. **Công Cụ Cắt Màn Hình Chú Thích Báo Lỗi (`Screen-Clipping Annotator` — `Ctrl+Alt+B` — `US-007`):**
   - Đóng băng ảnh màn hình hiện tại, cho phép kéo chọn vùng chữ nhật kèm thanh công cụ nổi 4 món: `Khung chữ nhật đỏ`, `Mũi tên chỉ điểm`, `Làm mờ thông tin nhạy cảm (Blur)` và `Chữ ghi chú`. Nhấn `Ctrl+Enter` đẩy thẳng ảnh vào form tạo `BUG` (hoặc đính kèm vào Task đang bấm giờ) kèm thông số độ phân giải màn hình & OS.
4. **Thanh Đồng Hồ Bấm Giờ Nổi (`Floating Mini-Timer Pill`) & Huy Hiệu Taskbar Windows Chuẩn:**
   - Khi có đồng hồ `TimeLog` đang chạy (`BR-06`) và cửa sổ chính thu xuống System Tray, tùy chọn hiện viên thuốc nhỏ gọn `190 × 36px` bán trong suốt ở góc màn hình (kéo đặt vị trí tùy ý) hiển thị `PARK-104 • 01:18:42 [Tạm dừng]`.
   - Sửa `desktop/main.js` sử dụng `mainWindow.setOverlayIcon(badgeBitmap, ...)` trên Windows `win32` để hiển thị rõ chấm số lượng thông báo chưa đọc trên thanh Taskbar Windows 11.

---

### 4.4. Thiết Kế Nâng Cấp Ứng Dụng A4 — Native Mobile C# Avalonia (`Offline-First Field App`)

#### 4.4.1. Kiến Trúc Tách Nhỏ `UserControl` Chuẩn Rule R9 & `GEMINI.md §20.4`
Thay thế toàn bộ control thô bằng **`KztekComponentAvalonia`** và phân rã rành mạch các màn hình lớn thành các `UserControl` nguyên tử độc lập dùng chung `DataContext` kế thừa:
- `Views/Shell/KzMobileTopBarView.axaml`: Đặt cố định tại `Grid.Row="0"` **bên ngoài mọi `ScrollViewer`** (triệt tiêu hoàn toàn lỗi `G012`), chứa nút Back `44×44px` màu Cam `#F05922`, tiêu đề cắt chữ gọn và nút bật chế độ tương phản cao ngoài trời (`Solar Mode Toggle`).
- `Views/Shell/OfflineSyncBannerView.axaml`: Đặt tại `Grid.Row="1"`, tự động trượt mở khi mất mạng hoặc khi hàng đợi `OfflineMutationQueue` còn mục chưa đẩy: hiển thị rõ `Ngoại tuyến • Đang lưu an toàn 3 thay đổi & 2 ảnh (Chạm xem chi tiết tiến trình tải lên từng phần)` (`EC-01`).
- `Views/Shell/KzBottomTabNavView.axaml`: Đặt tại `Grid.Row="3"` với **5 Vector `PathIcon` sắc nét** (xóa sạch 100% Emoji chữ `📊📋🎫`) và viên thuốc nền cam nhạt `#FFF3ED` + chữ cam đậm `#D94814` tô sáng rõ tab đang mở (`Việc của tôi | Bảng việc | [+ Tạo nhanh] | Tickets | Tài khoản`).
- `Views/Blocks/TaskCardItemView.axaml`: Tách riêng khỏi `KanbanBoardView.axaml` và `MyWorkView.axaml`, hỗ trợ cử chỉ vuốt ngang cảm ứng và huy hiệu gọi nhanh người liên hệ.
- `Views/Blocks/FieldContactCardView.axaml`: Hiển thị nổi bật `ContactName` + `ContactPhone` kèm 2 nút chuẩn `KzButton` cao `46px`: `Gọi điện` và `Chat Zalo`.
- `Views/Blocks/FieldToolkitBarView.axaml` & `DigitalSignaturePadView.axaml`: Cụm 4 công cụ hiện trường độc quyền (`Quét QR thiết bị`, `Chụp ảnh đóng dấu GPS`, `Thu âm giọng nói AI 10s`, `Khung ký tên nghiệm thu cảm ứng`).

#### 4.4.2. Khắc Phục Triệt Để Trải Nghiệm Nhập Liệu, Đọc Mô Tả & Chụp Ảnh Hiện Trường (`US-008`, `BR-14`)
- **Xóa bỏ ô `TextBox` nhập mã Enum thô trong `CreateTaskView.axaml`:** Thay thế bằng bộ nút chọn ngang 1 chạm **`KzSegmentedPills`** cho *Độ ưu tiên* (`Thấp | TB | Cao | Khẩn cấp` có màu nhận diện rõ ràng) và *Loại việc* (`Công việc | Báo lỗi | Hạng mục`), kết hợp `KzBottomSheetPicker` cho *Người phụ trách* và *Dự án*.
- **Bộ kết xuất `KzRichMarkdownViewer`:** Phân tích cú pháp HTML/Markdown từ Web thành cây `SelectableTextBlock` / `Border` sạch đẹp trên Avalonia (in đậm, danh sách chấm đầu dòng, khối mã, ảnh đính kèm chạm phóng to), chấm dứt 100% hiện tượng lộ thẻ `<p>`, `<strong>` thô.
- **Giao diện Camera Đóng dấu `GPS + Monotonic Timestamp` (`BR-14`, `EC-10`):** Ngay trên khung ngắm camera trong app hiển thị lớp phủ bán trong suốt góc dưới bên trái gồm `Mã Dự án | Mã Task | Giờ chuẩn đối chiếu server | Tọa độ GPS ± sai số mét | Tên Kỹ sư` để kỹ sư thấy rõ thông tin đóng dấu trước khi bấm chụp.
- **Nâng cấp trang `/mobile` trên Web (`src/app/mobile/page.tsx`):** Chuyển đổi từ trang giả lập chứa mật khẩu cứng `Kztek@2026` thành **Trang Cổng Tải Ứng Dụng Chính Thức (`Mobile App Download & QR Onboarding Hub`)** hiển thị mã QR tải gói `.apk` nội bộ / App Store / Google Play và mã QR cấu hình nhanh địa chỉ máy chủ On-Premise LAN chỉ bằng 1 lần quét!

---

### 4.5. Thiết Kế Nâng Cấp Ứng Dụng A5 — Customer Ticket Portal 2.0 & `TicketSlideOverDrawer`

1. **Thanh Gợi Ý Tự Phục Vụ Tức Thì (`AI Smart Deflection Bar` trên `/portal` — `EPIC-06`, `EPIC-09`):**
   - Ngay khi khách hàng gõ tiêu đề sự cố (từ ký tự thứ 5, debounce `300ms`), bên dưới ô tiêu đề trượt mở nhẹ khung gợi ý êm dịu (tối đa 3 bài hướng dẫn ngắn từ Kho tri thức `Public KB` khớp ngữ nghĩa). Khách hàng có thể xem nhanh cách xử lý ngay tại chỗ và bấm `Đã khắc phục xong` (giảm 30–40% phiếu lặp) hoặc tiếp tục gửi phiếu bình thường không bị cản trở.
2. **Thanh Tiến Trình 5 Bước Có Đường Nối & Đồng Hồ Cam Kết `SLA` Kép (`/portal/tickets/[trackingCode]` — `US-009`, `BR-09`):**
   - Nâng cấp 5 hộp rời hiện tại thành **Stepper 5 Nút Tròn Nối Liền Mạch** (`1. Đã tiếp nhận → 2. Đã phân công kỹ sư → 3. Đang xử lý → 4. Chờ khách nghiệm thu → 5. Hoàn tất`), hiển thị mốc giờ thực tế dưới mỗi bước đã qua.
   - Đặt nổi bật 2 huy hiệu **Đồng hồ Cam kết Dịch vụ (`SLA Timer`)** dùng font số `tabular-nums`: (a) *Cam kết phản hồi đầu tiên* và (b) *Cam kết khắc phục dứt điểm*. Khi phiếu ở trạng thái chờ khách cung cấp thêm thông tin (`WAITING_FOR_CUSTOMER`), đồng hồ hiển thị nhãn màu lam **`⏸ Tạm dừng chờ phản hồi của Quý khách`** minh bạch tuyệt đối (`BR-09`).
3. **Khung Biên Bản Nghiệm Thu Điện Tử, Deep-Link `Zalo ZNS` & Đánh Giá `CSAT 1–5 Sao` (`BR-15`):**
   - Khi kỹ sư hoàn tất công việc (`RESOLVED`), đầu trang tra cứu (được mở thẳng từ nút bấm trong tin nhắn **Zalo ZNS** trên điện thoại khách hàng) nổi bật thẻ **`Biên bản nghiệm thu & Kết quả xử lý`** (kèm ảnh hiện trường GPS, chữ ký và nút tải PDF).
   - Ngay bên dưới là cụm **5 Ngôi sao Đánh giá Hài lòng (`CSAT`)** kích thước lớn dễ chạm:
     - Chạm `4` hoặc `5 sao`: Hiện lời cảm ơn trang trọng và đóng phiếu hoàn tất (`CLOSED`).
     - Chạm `1` hoặc `2 sao`: Tự động mở ô nhập góp ý ngắn *"Điểm nào chưa được khắc phục triệt để?"*, chuyển ngay phiếu về trạng thái **`MỞ LẠI KHẨN CẤP (REOPENED)`** và báo động tức thì cho Trưởng bộ phận Kỹ thuật (`US-009`).
4. **Chuẩn hóa `TicketDrawer` Nội Bộ Thành Slide-Over Drawer Thật & Sửa Lỗi Màu Light Mode:**
   - Chuyển `src/components/tickets/ticket-drawer.tsx` từ `PrimeReact Dialog` giữa màn hình sang ngăn kéo trượt bên phải rộng `620px`, đổi toàn bộ các lớp gán cứng `text-white` / `bg-purple-950/40` sang biến ngữ nghĩa `text-foreground` / `bg-purple-500/12 text-purple-700 dark:text-purple-300`, bổ sung thẻ gợi ý **`AI Triage & Cảnh báo vé trùng lặp (≥ 85%)`** ngay đầu ngăn kéo.

---

## 5. Đặc Tả Hand-Off Component Chuẩn Cho Đội Ngũ Kỹ Thuật (Developer Design Specs)

Phần này cung cấp hợp đồng thiết kế chi tiết theo đúng mẫu chuẩn `ui-ux-designer` để Senior/Junior Developer triển khai chính xác ở Pha Thực thi mà không phải suy đoán:

### 5.1. Component Spec 1 — `UnifiedViewSwitcher` & `KzVirtualTaskGrid` (`A1`, `A3`)
- **Mục đích:** Phục vụ `US-001`, `US-002`, `EPIC-01`, `EPIC-02` | Chuyển đổi `< 50ms` giữa 6 góc nhìn và chỉnh sửa bảng lưới phân cấp 4 tầng tốc độ cao.
- **States bắt buộc xử lý:** `Default` | `RowHover` | `CellFocused (viền 2px #F05922)` | `CellInlineEditing` | `RowSelected (nền rgba(240,89,34,0.08))` | `RowBlocked (huy hiệu đỏ #E11D48)` | `BulkSaving` | `EmptyFiltered` | `VirtualScrolling (60 FPS cho 10.000 dòng)`.
- **Components cấu thành:** `ViewTabPill (sm, active-navy)` | `TreeExpandToggle` | `InlineTextCell` | `StatusPillSelect` | `AssigneeQuickSelect` | `FloatingBulkToolbar` | `UndoCountdownToast (8s)`.
- **Design Tokens:** `--bg-surface-1`, `--bg-surface-2`, `--kz-brand-navy`, `--kz-accent-strong (#D94814)`, `row-height: 36px (Standard) / 32px (Compact)`.
- **Accessibility (WCAG 2.1 AA):** Áp dụng chuẩn `role="treegrid"`, `aria-expanded` trên dòng cha `Epic/Story`, `aria-selected` trên dòng đang chọn; tương phản chữ phụ `≥ 6.1:1`; hỗ trợ hoàn toàn cho người chỉ dùng bàn phím.
- **Tuân thủ KZTEK Rule R14:**
  - *Vertical Alignment (R14.1):* Toàn bộ ô `<td>`, `<th>`, huy hiệu trạng thái và cụm avatar + tên dùng `inline-flex items-center align-middle`.
  - *Hotkeys (R14.2):* `Alt+1..6` (Đổi 6 góc nhìn), `↑/↓/←/→` (Di chuyển ô), `Enter` (Sửa ô), `Space` (Mở Peek Drawer), `X` (Chọn dòng), `Shift+↑/↓` (Chọn dải dòng), `Ctrl+Z` (Hoàn tác 8s).
  - *DataGrid Sizing (R14.3):* Cột `Tiêu đề công việc` bắt buộc cấu hình `flex: 1 1 0%` (`Width="*"`), các cột phụ cố định độ rộng tối ưu để bảng luôn lấp kín `100%` chiều ngang màn hình `1366px → 3840px`.

### 5.2. Component Spec 2 — `TaskInspectorDrawer` & `AiPreviewDiffCard` (`A1`, `A2`, `A3`)
- **Mục đích:** Phục vụ `US-001`, `US-003`, `US-005`, `US-006`, `US-011` | Xem và cập nhật toàn diện công việc không che khuất bảng, tích hợp bấm giờ `Timer` và duyệt đề xuất AI.
- **States bắt buộc xử lý:** `PeekOpen (560px)` | `Resizing (460px–780px)` | `FullPageFocus` | `MobileFullSheet (100vw × 96dvh)` | `ReadOnlyViewer` | `CancelledBanner` | `Conflict409Alert` | `AiStreaming` | `AiCircuitBreakerFallback (EC-08)`.
- **Components cấu thành:** `DrawerHeader (Sticky)` | `LiveSingleTimerButton` | `StatusPillDropdown` | `DependencyChipList` | `FieldContactActionChip` | `SlashWysiwygEditor` | `AiPreviewDiffBox`.
- **Design Tokens:** `--bg-surface-1`, `--border-subtle`, `--ai-accent (#7C3AED)`, `shadow-2xl`, chuyển động trượt `180ms cubic-bezier(0.16, 1, 0.3, 1)` (tự tắt khi bật `prefers-reduced-motion`).
- **Accessibility:** Bẫy tiêu điểm thông minh chỉ khi ở chế độ `FullPageFocus` hoặc `MobileFullSheet`; ở chế độ `PeekOpen` cho phép nhấn `Esc` đóng ngăn kéo trả tiêu điểm về đúng dòng/thẻ vừa chọn.
- **Tuân thủ KZTEK Rule R14:** Căn giữa dọc 100% thanh hành động đầu ngăn kéo; gắn đầy đủ `<kbd>` cho `Ctrl+S` (Lưu mô tả), `Alt+Enter` (Phóng toàn trang), `J / K` (Việc tiếp/trước), `Alt+T` (Bật/Dừng bấm giờ), `Alt+L` (Chép link), `Esc` (Đóng).

### 5.3. Component Spec 3 — `FieldTaskExecutionScreen` Trên `KztekComponentAvalonia` (`A4`)
- **Mục đích:** Phục vụ `US-008`, `EPIC-08`, `BR-14`, `EC-01`, `EC-10` | Giúp kỹ sư hiện trường xử lý trọn vẹn checklist, ảnh GPS và chữ ký khách hàng bằng 1 tay dưới tầng hầm mất mạng.
- **States bắt buộc xử lý:** `OnlineSynced` | `OfflineQueued (hiện OfflineSyncBannerView)` | `ChunkUploading (hiển thị % từng phần)` | `ClockSkewWarning` | `SolarHighContrast` | `SignedLocked`.
- **Components cấu thành (100% `KztekComponentAvalonia` + tách riêng `UserControl` theo §20.4):** `KzMobileTopBarView` (`Grid.Row="0"`) | `OfflineSyncBannerView` (`Grid.Row="1"`) | `FieldContactCardView` | `KzRichMarkdownViewer` | `SubtaskChecklistView` | `FieldToolkitBarView` | `DigitalSignaturePadView` | `KzBottomTabNavView` (`Grid.Row="3"`).
- **Design Tokens (`BrandTokens.axaml`):** `KzBrandNavy (#251C53)`, `KzAccentStrong (#D94814)`, `KzRadiusMd (12)`, chiều cao nút chạm `MinHeight="48"` (`52` ở chế độ Field Solar).
- **Accessibility & Ergonomics:** Cỡ chữ tối thiểu `13sp` (nhãn phụ) và `15sp–18sp` (nội dung chính); không dùng màu sắc đơn độc mà luôn đi kèm Vector `PathIcon` + nhãn chữ tiếng Việt rõ nghĩa.
- **Tuân thủ KZTEK Rule R9, R14 & G012:** Header ghim cứng ngoài `ScrollViewer`; toàn bộ `KzButton` đặt `VerticalContentAlignment="Center" HorizontalContentAlignment="Center"`; trên bản `Mobile.Desktop` gắn đủ `HotKey` (`Ctrl+F`, `Ctrl+N`, `F5`, `Escape`).

### 5.4. Component Spec 4 — `GlobalQuickCaptureWindow` & `ScreenClipAnnotator` (`A3 Electron`)
- **Mục đích:** Phục vụ `US-007`, `EPIC-07` | Ghi nhận công việc trong 3 giây và cắt màn hình báo lỗi từ bất kỳ ứng dụng nào trên Windows.
- **States bắt buộc xử lý:** `HiddenIdle (< 250MB RAM)` | `SpotlightActive` | `RegionSelecting (Crosshair)` | `Annotating (Draw/Arrow/Blur/Text)` | `UploadingMagicBytesValidated` | `OfflineQueuedLocal`.
- **Tuân thủ KZTEK Rule R14:** Đăng ký `globalShortcut` trong `desktop/main.js` (`Ctrl+Alt+Space` mở Quick-Capture, `Ctrl+Alt+B` cắt màn hình báo lỗi), hiển thị thanh chỉ dẫn phím tắt nổi ngay dưới khung chọn vùng (`Enter: Đính vào Bug mới | Ctrl+C: Chép ảnh | Esc: Hủy`).

### 5.5. Component Spec 5 — `PortalSlaTimelineCard` & `CsatSignOffWidget` (`A5`)
- **Mục đích:** Phục vụ `US-009`, `EPIC-09`, `BR-09`, `BR-15`, `BR-16` | Minh bạch hóa thời hạn cam kết dịch vụ, hiển thị biên bản nghiệm thu điện tử và khép vòng đánh giá chất lượng khách hàng.
- **States bắt buộc xử lý:** `SlaOnTrack (Emerald)` | `SlaWarningUnder25Pct (Amber)` | `SlaPausedWaitingCustomer (Blue)` | `SlaBreached (Rose)` | `ResolvedAwaitingCsat` | `CsatSubmittedClosed (4-5 Sao)` | `CsatLowReopened (1-2 Sao → tự mởช่อง nhập lý do)`.
- **Tuân thủ KZTEK Rule R14 & Bảo mật BR-16:** Căn giữa dọc 100% bước tiến trình và huy hiệu đồng hồ `tabular-nums`; tương phản đạt chuẩn AA trên cả Light/Dark mode; tuyệt đối không render trường nội bộ.

---

## 6. Bảng Quy Chuẩn Phím Tắt Toàn Hệ Thống & Ma Trận Đối Chiếu KZTEK Rule R14

### 6.1. Bảng Phím Tắt Thống Nhất Đa Bề Mặt (`Universal Keyboard Shortcut Registry` — Rule R14.2)

Mọi nút bấm tương ứng trên giao diện Web (`A1`) và Desktop (`A3`, `A4 Desktop Head`) bắt buộc hiển thị phím tắt này trong thuộc tính `title` / `Tooltip` kèm thẻ `<kbd>`:

| Phạm Vi | Tổ Hợp Phím Chuẩn | Hành Động Thực Thi | Vị Trí Hiển Thị Chỉ Dẫn `<kbd>` |
|---|---|---|---|
| **Toàn Hệ điều hành (`A3`)** | `Ctrl + Alt + Space` | Mở thanh `Global Quick-Capture` ghi việc trong 3 giây | Menu Khay hệ thống Windows & Cài đặt Desktop |
| **Toàn Hệ điều hành (`A3`)** | `Ctrl + Alt + B` | Chụp cắt vùng màn hình & chú thích tạo `Bug` tức thì | Menu Khay hệ thống & Thanh trạng thái Desktop |
| **Toàn Ứng dụng (`A1/A3`)** | `Ctrl + K` / `Cmd + K` | Mở `Command Palette` & Tìm kiếm / Lọc tự nhiên AI | Nút Lệnh nhanh trên Header chính |
| **Toàn Ứng dụng (`A1/A3`)** | `?` hoặc `Ctrl + /` | Mở bảng tra cứu toàn bộ phím tắt (`Shortcuts Modal`) | Biểu tượng Bàn phím góc trên phải |
| **Toàn Ứng dụng (`A1/A3`)** | `C` *(ngoài ô nhập)* | Mở nhanh hộp thoại tạo công việc mới trong dự án | Nút `+ Task mới` đầu trang |
| **Toàn Ứng dụng (`A1/A3`)** | `/` *(ngoài ô nhập)* | Đưa con trỏ vào ô lọc tìm kiếm nhanh của góc nhìn hiện tại | Placeholder ô tìm kiếm `(bấm /)` |
| **Toàn Ứng dụng (`A1/A3`)** | `Ctrl + Z` *(trong 8s)* | **Hoàn tác (`Undo`)** thao tác kéo thả, sửa hàng loạt hoặc đổi trạng thái | Nút hành động trên `Undo Toast` |
| **Đa Góc nhìn Dự án (`A1/A3`)** | `Alt + 1` → `Alt + 6` | Chuyển tức thì `< 50ms`: `1:Kanban` • `2:List` • `3:Gantt` • `4:Lịch` • `5:Workload` • `6:Docs` | Tooltip trên từng nút của `UnifiedViewSwitcher` |
| **Bảng Lưới `List Grid` (`A1/A3`)** | `↑ / ↓ / ← / →` & `Enter` | Di chuyển giữa các ô dữ liệu và bật chế độ sửa trực tiếp tại chỗ | Thanh gợi ý mảnh cuối bảng lưới |
| **Bảng Lưới & Kanban (`A1/A3`)** | `Space` / `J` / `K` | Bật/Đóng `Peek Inspector Drawer` và duyệt việc kế tiếp (`J`) / trước đó (`K`) | Header của `TaskInspectorDrawer` |
| **Chi tiết Công việc (`Drawer`)** | `Alt + Enter` | Chuyển đổi giữa `Slide-Over Peek Drawer` và `Full-Page Focus` | Nút Phóng rộng góc phải Drawer |
| **Chi tiết Công việc (`Drawer`)** | `Ctrl + S` / `Ctrl + Enter` | Lưu mô tả chi tiết / Gửi bình luận nhanh / Xác nhận biểu mẫu | Nút `Lưu` & Nút `Gửi bình luận` |
| **Chi tiết & Công cụ (`A1/A3`)** | `Alt + T` / `Alt + A` | Bật hoặc dừng đồng hồ `Timer` (`Alt+T`) / Gọi gợi ý `AI Copilot` (`Alt+A`) | Nút Bấm giờ & Nút AI Gợi ý |
| **Công cụ Kỹ sư (`A1/A3`)** | `Alt + C` / `Alt + S` / `Alt + H` | Bật Máy tính năng suất (`Alt+C`) / Sổ nháp (`Alt+S`) / Kho việc đã hủy (`Alt+H`) | Header & Thanh lọc trạng thái |

### 6.2. Lộ Trình Phân Rã God-Components & Kiểm Định Chất Lượng Giao Diện Trước Phát Hành
1. **Kế hoạch giải phẫu 5 God-Components trên Web Core (phối hợp cùng Tech Lead ở Bước 1.4):**
   - Tách `src/components/app-shell.tsx` (`1.965` dòng) → `SidebarNav`, `ProjectSwitcherPopover`, `GlobalTopHeader`, `MobileBottomTabBar`, `CreateProjectDialog` (mỗi tệp `< 280` dòng).
   - Tách `src/components/board/task-dialog.tsx` (`1.687` dòng) → `TaskInspectorDrawer`, `TaskPropertiesSidebar`, `TaskSubtaskTree`, `TaskActivityTimeline`, `TaskCancelReasonBox`.
   - Tách `src/app/projects/[projectId]/users/page.tsx` (`2.297` dòng) → `UsersTableTab` (sửa tổng độ rộng cột về chuẩn `Auto-Size *` `100%`), `TeamsGridTab`, `RolePermissionMatrixTab`.
   - Tách `src/app/projects/[projectId]/settings/page.tsx` (`1.628` dòng) → 7 component tab độc lập (`SmtpTab`, `BrandingTab`, `NotificationsTab`, `ZaloConfigTab`, `DiscordConfigTab`, `AiSovereignConfigTab`, `DiagnosticsTab`).
2. **Danh sách Kiểm định Trực quan Bắt buộc (`UX-UI Reflection Gate` trước khi QA Sign-off từng Wave):**
   - Chạy kiểm thử tự động và chụp ảnh màn hình thật ở **cả 2 chế độ `Light` & `Obsidian Dark`** trên 3 độ phân giải (`390×844` Mobile, `1366×768` Laptop phổ thông, `2560×1440` Workstation) cùng **Headless Screenshot cho C# Avalonia (`A4`)**.
   - Chặn merge (`BLOCK`) nếu phát hiện bất kỳ nút bấm lệch tâm dọc, bảng dữ liệu dư khoảng trống lề phải, chữ tương phản `< 4.5:1`, hoặc màn hình Avalonia viết gộp không dùng `KztekComponentAvalonia`.
