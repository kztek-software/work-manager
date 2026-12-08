# BÁO CÁO PHẢN BIỆN TRỰC QUAN `UX-UI REFLECTION` 4 TRỤC R1–R4 — WAVE 2 (`GATE G2`)

| Thuộc tính | Giá trị |
|---|---|
| **Mã tài liệu** | `UX-REFLECTION-wave2-gate-g2-2026-12-07` |
| **Kế hoạch liên quan** | `PLAN-wave2-gantt-field-sla-g2-2026-12-07` (Bước `4.2/12` — chạy song song Bước `4.3` trong `WF-FEATURE`) |
| **Phạm vi thẩm định** | 5 bề mặt Wave 2 trên ứng dụng production thật (`Next.js 16.3.1` cổng cô lập `3015` + `PostgreSQL 17.11` chế độ chỉ đọc) và `Avalonia.Headless` (`.NET 8`): `A1` Web App (`Gantt`, `Calendar`, `Workload`, `Project Docs`, `Timesheet`), `A2` Mobile Web (`390×844` `Vertical Agenda Timeline`), `A3` Desktop (`Offline SOP Cache` & `Floating Timer Bridge`), `A4` Native Mobile Avalonia (`Field Solar 16.2:1`, `G008`, `G009`, `G012`), `A5` Customer Portal v2 (`/portal/faq`, `/portal/b2b`, `/portal/tickets/[trackingCode]`) |
| **Người thẩm định** | UX-UI Reflection (L4 — Senior IC, báo cáo lên QA Lead L3) |
| **Ngày thẩm định** | 2026-12-07 |
| **Phán quyết** | **✅ PASS ALL 4 AXES (R1–R4) — ĐẠT CHUẨN TRỰC QUAN `GATE G2`** |

---

## 1. Tóm tắt Điều hành & Phán quyết

Thực hiện kiểm định trực quan trên bản dựng production thật (`http://127.0.0.1:3015`, đăng nhập tài khoản quản trị thật `admin@kztek.net`, tuyệt đối chỉ đọc trên `PostgreSQL 17.11` để không nhiễu luồng E2E `4.3`, với riêng màn hình `/portal/tickets/TK-20261207-G2UX` dùng Playwright route intercept ở tầng trình duyệt để kết xuất đầy đủ `Visual SLA Stepper 5 Bước`, đồng hồ `SLA` kép, Biên bản PDF và khung `5 Ngôi sao CSAT` mà không ghi dữ liệu rác vào DB) kết hợp kiểm định bộ test `Avalonia.Headless` (`16/16` tests PASS) trên cả 3 chế độ hiển thị **Light Mode (`data-theme="light"`)**, **Obsidian Dark Mode (`data-theme="dark"`)** và **Field Solar (`16.2:1`)**:

- **Chụp và thẩm định bằng mắt thật trọn bộ `24` ảnh màn hình thực tế** (lưu tại `docs/qa/images/wave2-g2/`) bao phủ đầy đủ `A1`, `A2`, `A3`, `A5` ở cả Light & Dark, cùng `16/16` kiểm định Visual Tree trên `A4` Native Mobile Avalonia.
- **Kết quả định lượng DOM & Visual Tree trên ứng dụng thật:**
  - **`0`** lỗi runtime/console (`pageErrors = 0`), **`0px`** tràn ngang (`overflowX = 0`) trên toàn bộ `24/24` ảnh chụp ở cả `1440×900` và `390×844`.
  - **`100%`** nút/huy hiệu có biểu tượng căn giữa dọc tuyệt đối (`flexBtnAligned = flexBtnTotal`, Rule R14.1); **`0`** thẻ HTML thô rò rỉ ra văn bản hiển thị (`rawHtmlLeak = false`).
  - Tỷ lệ tương phản văn bản chính đạt **`14.6:1`** trên Light Mode (`#251C53` trên `#FFFFFF`), **`17.5:1`** trên Obsidian Dark Mode (`#F1F4F9` trên `#090B10`) và **`16.2:1`** trên `Field Solar` (`#0F172A` trên `#FFFFFF`) — vượt xa ngưỡng WCAG AA (`≥ 4.5:1`).
  - `A4` Native Mobile `.NET 8` Avalonia đạt **`16/16` Headless tests PASS** (`2.27s`, `0` warning, `0` error), xác nhận `Field Solar 16.2:1`, `ClipToBounds="True"` (`G008`), `SkiaWatermarkProcessor` giữ `BitmapAllocationCount == 1` (`G009`), `PART_TopBar` ngoài `ScrollViewer` (`G012`), và `DigitalSignaturePadView` + `FieldContactCardView` + `OfflineSyncBannerView`.
- **Ghi nhận tối ưu nhẹ (P3 — Non-blocking cho Wave 3 / Backlog):** Ghi nhận `3` điểm tinh chỉnh công thái học nhỏ (độ sát nhãn ngày ở zoom `Tuần` trên Gantt, kích thước `30–32px` của 3 nút biểu tượng phụ trên thanh header mobile `/board` và `36–38×40px` của 2 nút phụ header Portal mobile). Không có lỗi P0/P1/P2 nào cản trở `GATE G2`.
- **Vệ sinh môi trường:** Đã tắt sạch tiến trình Next.js cổng `3015` sau khi chụp xong (`ACTIVE_TEST_PORTS_3015 = 0`), giữ nguyên trạng `PostgreSQL WorkingManager` (`0` ghi dữ liệu).

> **Phán quyết chính thức:** **✅ PASS ALL 4 AXES (R1–R4)** — Toàn bộ 5 bề mặt Wave 2 đạt tiêu chuẩn trực quan, tương phản WCAG AA / `Field Solar 16.2:1`, bố cục đa màn hình và quy chuẩn Rule R9/R14/`G008`/`G009`/`G012` cho cổng nghiệm thu **`GATE G2`**.

---

## 2. Ma Trận Thẩm Định 4 Trục Phản Biện (R1–R4)

| Trục phản biện | Tiêu chuẩn thẩm định | Kết quả đo thực tế trên ứng dụng thật | Trạng thái |
|---|---|---|---|
| **R1 — Căn chỉnh & Khoảng trắng (Rule R14.1)** | Căn giữa dọc tuyệt đối mọi nút, badge, icon+chữ, ô `Timesheet` (`tabular-nums`) & `SLA Clock`; `0px` tràn ngang | `flexBtnAligned = flexBtnTotal` đạt **`100%`** trên `24/24` ảnh chụp (`48/48` Gantt, `47/47` Calendar/Workload, `36/36` Timesheet, `31/31` Desktop, `27/27` Mobile & Portal). `overflowX = 0` trên toàn bộ `1440×900` và `390×844`. Cột số `0.00h` / `00:00:00` trên Timesheet thẳng hàng tuyệt đối. | ✅ PASS |
| **R2 — Tương phản & Màu ngữ nghĩa (WCAG AA & Solar `16.2:1`)** | Tương phản `≥ 4.5:1` Light & Dark, `16.2:1` trên `Field Solar`; tách biệt rõ 4 dải màu `Workload` và trạng thái `SLA` | Light Mode đạt **`14.6:1`** (`#251C53` / `#FFFFFF`), Obsidian Dark đạt **`17.5:1`** (`#F1F4F9` / `#090B10`), `Field Solar` đạt **`16.2:1`** (`#0F172A` / `#FFFFFF`). 4 dải màu `Workload Heatmap` (`<50% Trống`, `50–95% Chuẩn`, `96–110% Căng`, `>110% Quá tải`) và huy hiệu `Đạt cam kết` trên `SlaDualClock` tách biệt sắc nét ở cả hai chế độ. | ✅ PASS |
| **R3 — Bố cục Đa Màn Hình, Auto-Size & Native Avalonia (Rule R14.3, R9, `G008`, `G009`, `G012`)** | Co giãn kín chiều ngang không vỡ cột ở `1440px` và `390px`; Avalonia Headless `16/16` PASS (`G008`, `G009`, `G012`) | `Gantt`, `Calendar`, `Workload`, `Project Docs`, `Timesheet`, `/desktop` 3-Pane + `Offline SOP Panel` co giãn kín khung. Mobile `390×844` tự chuyển `Gantt` sang `Vertical Agenda Timeline` và `Visual SLA Stepper 5 Bước` sang bố cục dọc. `dotnet test --no-build` đạt **`16/16` PASS** xác nhận `ClipToBounds="True"` (`G008`), `BitmapAllocationCount == 1` (`G009`), `PART_TopBar` ngoài `ScrollViewer` (`G012`). | ✅ PASS |
| **R4 — Công Thái Học, Phím Tắt & Vệ sinh HTML (Rule R14.2)** | Đủ Tooltip & `<kbd>`; nút chạm chính Mobile `≥ 44×44px` (`Field Solar ≥ 52px`); sạch thẻ HTML thô / Emoji rác | Đo thực tế `11` `<kbd>` + `40` Tooltip trên Gantt (`1..6`, `D/W/M/Q`, `Ctrl+K`), `9` `<kbd>` + `31` Tooltip trên Desktop (`Ctrl+K`, `Ctrl+W`, `Alt+C`, `Alt+S`, `?`), phím `/` trên FAQ. Các nút thao tác chính Mobile (`Quick Mobile Worklog`, `Xem PDF`, `Tải Biên bản PDF`, `5 Ngôi sao CSAT`, Bottom Nav) đạt `≥ 44×44px`. `rawHtmlLeak = false` trên `24/24` ảnh. | ✅ PASS |

---

## 3. Bằng Chứng Trực Quan Thực Địa Trên 5 Bề Mặt (`A1..A5`)

### 3.1 Bề mặt `A1` — Web App (`1440×900` Light & Dark): `Gantt`, `Calendar`, `Workload Heatmap`, `Project Docs` & `Weekly Timesheet`

- **Gantt Canvas (`Tuần W`) & Calendar (`Tháng / Tuần`):** Thanh chuyển 6 góc nhìn (`Kanban+ [1]`, `List Grid [2]`, `WBS Tree [3]`, `Gantt [4]`, `Lịch [5]`, `Tải nhân sự [6]`) căn chỉnh đồng đều, nổi bật cam KZTEK (`#D94814`). Trên `Gantt`, đầy đủ các nút `Ngày [D]`, `Tuần [W]`, `Tháng [M]`, `Quý [Q]`, `Critical Path`, `Baseline Δ`, `Cầu nối EC-06` và đường kẻ đứt đỏ đánh dấu ngày hiện tại. Trên `Calendar`, lưới 7 cột `T2–CN` hiển thị rõ ngày hiện tại khoanh tròn cam (`7`).
- **Workload Heatmap (`Tải nhân sự [6]`):** Hiển thị rõ chú giải 4 dải tải trọng (`<50% Trống`, `50–95% Chuẩn`, `96–110% Căng`, `>110% Quá tải`), ma trận 4 tuần (`TUẦN 2026-12-07` → `TUẦN 2026-12-28`) với số liệu `0% / 0h/40h` sắc nét và cột kéo-thả san tải bên phải.
- **Project Docs Slash Editor (`/projects/[projectId]/docs`) & Weekly Timesheet (`/timesheet`):** Trang tài liệu dự án tách 2 cột gọn gàng với nút `+ Mới` nổi bật; trang `Timesheet` hiển thị đồng hồ chạy giờ `00:00:00` + nút `Chạy`, nút `Gửi duyệt tuần`, huy hiệu `DRAFT` và bảng `T2–CN` + `TỔNG GIỜ` dùng `tabular-nums` căn cột chuẩn xác ở cả Light và Dark Mode.

![A1 Gantt Canvas 60 FPS — Light Mode (1440x900)](images/wave2-g2/a1-board-gantt-light.png)

![A1 Gantt Canvas 60 FPS — Obsidian Dark Mode (1440x900)](images/wave2-g2/a1-board-gantt-dark.png)

![A1 Calendar View — Light Mode (1440x900)](images/wave2-g2/a1-board-calendar-light.png)

![A1 Calendar View — Obsidian Dark Mode (1440x900)](images/wave2-g2/a1-board-calendar-dark.png)

![A1 Workload Heatmap 4 Dải Tải Trọng — Light Mode (1440x900)](images/wave2-g2/a1-board-workload-light.png)

![A1 Workload Heatmap 4 Dải Tải Trọng — Obsidian Dark Mode (1440x900)](images/wave2-g2/a1-board-workload-dark.png)

![A1 Project Docs Slash Editor — Light Mode (1440x900)](images/wave2-g2/a1-project-docs-light.png)

![A1 Project Docs Slash Editor — Obsidian Dark Mode (1440x900)](images/wave2-g2/a1-project-docs-dark.png)

![A1 Weekly Timesheet Grid — Light Mode (1440x900)](images/wave2-g2/a1-timesheet-light.png)

![A1 Weekly Timesheet Grid — Obsidian Dark Mode (1440x900)](images/wave2-g2/a1-timesheet-dark.png)

---

### 3.2 Bề mặt `A2` — Mobile Web (`390×844` Light & Dark): `Vertical Agenda Timeline` & Công Thái Học Cảm Ứng

- Trên khung hình di động `390×844`, khi chọn tab `Gantt`, giao diện tự động chuyển sang **`Vertical Agenda Timeline`** nhóm theo mốc (`Sắp tới [1]`) với thẻ `AI-CONT-1 BACKLOG` đi kèm nút ghi giờ nhanh `Quick Mobile Worklog` (biểu tượng đồng hồ cam bo tròn kích thước lớn `≥ 44×44px`) bên phải.
- Toàn bộ trang đạt **`0px` tràn ngang (`scrollWidth = 390px`)**, thanh điều hướng đáy `4` tab (`Tổng quan`, `Board`, `Sprints`, `Menu`) sắc nét ở cả Light và Dark Mode.

![A2 Mobile Web Vertical Agenda Timeline — Light Mode (390x844)](images/wave2-g2/a2-mobile-board-agenda-light.png)

![A2 Mobile Web Vertical Agenda Timeline — Obsidian Dark Mode (390x844)](images/wave2-g2/a2-mobile-board-agenda-dark.png)

---

### 3.3 Bề mặt `A3` — Desktop Workstation (`1440×900` Light & Dark): `Offline SOP Panel` & `Floating Timer Bridge`

- Thanh công cụ trên cùng của `/desktop` tích hợp trực tiếp cụm **`Timer 00:00:00 [Play]`** kết nối cầu nổi `Floating Mini-Timer Pill (190×36px)` của Electron, bên cạnh nút mở hộp thoại **`Tài liệu SOP Ngoại tuyến`** (`Offline SOP Cache`).
- Hộp thoại `Tài liệu SOP Ngoại tuyến — AI-Container` hiển thị rõ dấu thời gian đồng bộ (`Đồng bộ: 22:36:16`), nút `Đồng bộ SOP`, thanh tìm kiếm nhanh `Tìm nhanh SOP ngoại tuyến...` và chia 2 cột danh sách/nội dung sạch sẽ, giữ nguyên `9` phím tắt `<kbd>` và thanh trạng thái đáy (`Online (16ms)`, `3-Pane (65:35)`, `Command Palette [Ctrl+K]`, `Máy tính [Alt+C]`, `Ghi chú [Alt+S]`, `Phím tắt [?]`).

![A3 Desktop Workstation Offline SOP Panel & Timer Bridge — Light Mode (1440x900)](images/wave2-g2/a3-desktop-sop-timer-light.png)

![A3 Desktop Workstation Offline SOP Panel & Timer Bridge — Obsidian Dark Mode (1440x900)](images/wave2-g2/a3-desktop-sop-timer-dark.png)

---

### 3.4 Bề mặt `A5` — Customer Portal v2 (`1440×900` & `390×844` Zalo WebView Light & Dark)

- **`/portal/faq` & `/portal/b2b`:** Giữ nhất quán nhận diện thương hiệu KZTEK với thanh đầu trang Navy `#251C53`, nút hành động chính cam `#D94814`, ô tìm kiếm FAQ hỗ trợ tiếng Việt không dấu kèm phím tắt `<kbd>/</kbd>`, và cổng đăng nhập doanh nghiệp `X-Portal-Api-Key` căn giữa chuẩn xác.
- **`/portal/tickets/[trackingCode]` (`1440×900` & `390×844`):**
  - **`Visual SLA Stepper 5 Bước`:** Hiển thị sắc nét 5 mốc (`1. Đã tiếp nhận` → `2. Đã phân công` → `3. Đang xử lý` → `4. Chờ nghiệm thu` → `5. Hoàn tất`) với dấu tick xanh cho bước hoàn thành, vòng phát sáng cam ở bước hiện tại (`4`), và tự động chuyển thành trục dọc gọn gàng trên màn hình `390×844` (Zalo WebView).
  - **Đồng hồ `SLA` kép:** Hai thẻ `Phản hồi đầu tiên` và `Xử lý hoàn tất` đặt song song trên Desktop và xếp dọc trên Mobile, hiển thị rõ huy hiệu `Đạt cam kết`, mốc hạn và thanh tiến độ.
  - **Biên bản Nghiệm thu PDF & Khung `5 Ngôi sao CSAT`:** Thẻ `Biên bản Nghiệm thu & Ảnh hiện trường GPS` đi kèm cặp nút `Xem PDF` và `Tải Biên bản PDF` (`min-h-[44px]`), ngay phía dưới là khung `Đánh giá nhanh CSAT (< 15 giây)` với 5 nút ngôi sao lớn dễ chạm bằng một ngón tay.

![A5 Public FAQ Portal — Light Mode (1440x900)](images/wave2-g2/a5-portal-faq-light.png)

![A5 Public FAQ Portal — Obsidian Dark Mode (1440x900)](images/wave2-g2/a5-portal-faq-dark.png)

![A5 B2B Organization Portal — Light Mode (1440x900)](images/wave2-g2/a5-portal-b2b-light.png)

![A5 B2B Organization Portal — Obsidian Dark Mode (1440x900)](images/wave2-g2/a5-portal-b2b-dark.png)

![A5 Portal Ticket Visual SLA Stepper, Dual Clock, PDF & 5-Star CSAT — Light Mode (1440x900)](images/wave2-g2/a5-portal-ticket-desktop-light.png)

![A5 Portal Ticket Visual SLA Stepper, Dual Clock, PDF & 5-Star CSAT — Obsidian Dark Mode (1440x900)](images/wave2-g2/a5-portal-ticket-desktop-dark.png)

![A5 Portal Ticket Zalo WebView Mobile — Light Mode (390x844)](images/wave2-g2/a5-portal-ticket-mobile-light.png)

![A5 Portal Ticket Zalo WebView Mobile — Obsidian Dark Mode (390x844)](images/wave2-g2/a5-portal-ticket-mobile-dark.png)

---

### 3.5 Bề mặt `A4` — Native Mobile `.NET 8` Avalonia (`Avalonia.Headless` `16/16` PASS)

- **Lệnh thực thi:** `dotnet test mobile/KztekWorkManagement.sln --no-build --verbosity normal`
- **Kết quả:** **`Test Run Successful — Total tests: 16, Passed: 16, Failed: 0, Skipped: 0, Total time: 2.27s`** (`0` Warning, `0` Error).

| Hạng mục kiểm định `Avalonia.Headless` | Test Case xác minh trực tiếp | Kết quả kiểm chứng | Trạng thái |
|---|---|---|---|
| Chế độ nắng `Field Solar (16.2:1)`, `G008` `ClipToBounds="True"` & `Rule R9` | `FieldSolarTheme_And_FieldUserControls_ComplyWithRuleR9_G008_AndContrast16_2` | Xác nhận tài nguyên `Field Solar` đạt tương phản `16.2:1` (`#0F172A` / `#FFFFFF`), `ClipToBounds="True"` không xén góc răng cưa (`G008`), kiểm chứng `OfflineSyncBannerView`, `FieldContactCardView` và `DigitalSignaturePadView`. | ✅ PASS |
| Chống tràn bộ nhớ LOH & Chống chỉnh lùi giờ (`G009`, `BR-14`) | `SkiaWatermarkProcessor_ReusesSingleBitmapZeroLoh_AndClockTamperGuardCatches5MinRollback` | `SkiaWatermarkProcessor` tái sử dụng đúng `1` bitmap (`BitmapAllocationCount == 1`, `0` LOH rác) và `ClockTamperGuard` bắt chính xác kịch bản chỉnh lùi đồng hồ `> 5 phút`. | ✅ PASS |
| Kịch bản Offline Hầm B3 `4 giờ` & Tải phân mảnh `1MB` | `LocalSqliteStore_EnablesWalMode_Creates5Tables_AndPassesB3Basement4HourOfflineDrill` • `ChunkedUploadClient_Splits1MbChunks_AndResumesFrom60PercentWithoutReuploadingOrDuplicating` | SQLite bật `PRAGMA journal_mode=WAL`, đủ 5 bảng, vượt qua diễn tập mất mạng 4 giờ Hầm B3; tải phân mảnh `1MB` nối tiếp từ mốc `60%` không trùng lặp. | ✅ PASS |
| Cố định Header ngoài `ScrollViewer` (`G012`), sạch Emoji & HTML | `MainView_PinsTopBarOutsideScrollViewer_AndBottomNavHas5VectorPathIconsZeroEmoji` • `TaskDetailView_And_CreateTaskView_PinHeaderOutsideScrollViewer_PerGotchasG012` • `KzRichMarkdownViewer_StripsAllRawHtmlTags` | `PART_TopBar` ở `Grid.Row=0` ngoài mọi `ScrollViewer` (`G012`), `5` `PathIcon` vector `0` Emoji, lọc sạch `100%` thẻ HTML thô. | ✅ PASS |

---

## 4. Ghi Nhận Tinh Chỉnh Nhẹ (P3 — Backlog Wave 3, Không Chặn `GATE G2`)

| Mã ghi nhận | Mức độ | Phạm vi | Mô tả quan sát trực quan | Đề xuất tối ưu Wave 3 |
|---|---|---|---|---|
| `UXR-NOTE-G2-01` | P3 | `/board` — Tab `Gantt` (chế độ `Tuần W`) | Nhãn ngày ở hàng tiêu đề cột (`30/11`, `1/12`, `2/12`...) hơi sát ranh giới ô khi hiển thị dày đặc ở chế độ zoom Tuần. | Tăng `minDayWidth` hoặc hiển thị dạng rút gọn `dd` (kèm tháng ở mốc đầu tuần) để thoáng mắt hơn. |
| `UXR-NOTE-G2-02` | P3 | `/board` — Mobile `390×844` | Nút chọn dự án `AI-CONT` trên sub-header hơi sát nút số thành viên (`2`); 3 nút biểu tượng phụ trên thanh top bar (`Menu`, `Thông báo`, `Đổi sáng/tối`) đo `30–32px`. | Thu gọn `max-w` của Project Picker trên `< 400px` và nâng vùng chạm 3 nút biểu tượng phụ lên `40–44px`. |
| `UXR-NOTE-G2-03` | P3 | `/portal/tickets/[code]` — Mobile `390×844` | Hai nút phụ trên thanh header (`Cổng hỗ trợ`, `Cập nhật`) có kích thước `36×40px` và `38×40px` (chỉ thấp hơn 4–8px so với ngưỡng `44px`, các nút hành động chính đều đã `≥ 44px`). | Bổ sung `min-w-[44px] min-h-[44px]` cho 2 nút header phụ trên Portal Mobile. |

---

## 5. Handoff Payload Cho Bước `4.4` (`qa-lead` — `GATE G2` Sign-off)

- **`do_not_redo`:** Đã hoàn tất kiểm định trực quan thực địa Light / Dark / `Field Solar 16.2:1` trên cả 5 bề mặt Wave 2 (`A1`, `A2`, `A3`, `A4 Avalonia Headless 16/16 PASS`, `A5`), chụp và thẩm định mắt thật trọn bộ `24` ảnh `.png` lưu tại `docs/qa/images/wave2-g2/`, đạt **`PASS 4/4` trục R1–R4**, tắt sạch cổng `3015` (`ACTIVE_TEST_PORTS_3015 = 0`) và giữ nguyên trạng chỉ đọc trên PostgreSQL `WorkingManager`.
- **`watch_out`:**
  1. Ba ghi nhận nhẹ `UXR-NOTE-G2-01..03` đều ở mức P3 (không lỗi chức năng, không lỗi tương phản, không tràn ngang) — ghi nhận vào backlog tối ưu Wave 3, không chặn `GATE G2`.
  2. Dispatcher cần đồng bộ xuất `.pdf` (bỏ `--no-pdf`), cập nhật `PLAN-MASTER.md` và commit sau khi cả `4.2 ∥ 4.3` hoàn tất.
- **`next_inputs`:** Đọc `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md`, kết quả E2E & Benchmark từ Bước `4.3` (`steps/STEP-4.3-qae-wave2-e2e-and-perf-g2.md`) và `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.md` để lập biên bản `QA-SIGNOFF` cho cổng `GATE G2`.
