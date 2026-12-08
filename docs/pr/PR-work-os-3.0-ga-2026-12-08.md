# PULL REQUEST — KZTEK WORK OS 3.0 GA (BẢN PHÁT HÀNH CHÍNH THỨC & HOÀN THIỆN POST-GA)

| Thuộc tính | Thông tin chi tiết |
| :--- | :--- |
| **Tiêu đề PR** | `release(work-os-3.0-ga): Nâng cấp toàn diện KZTEK Work OS 3.0 GA (Waves G0..G3, 5 bề mặt A1..A5, 11 gói PLAN & Hoàn thiện Post-GA)` |
| **Nhánh nguồn → Nhánh đích** | `feature/phase-g0-security-and-golive-blockers` → `main` |
| **Phiên bản phát hành** | **KZTEK Work OS 3.0 GA** (General Availability + Post-GA Polish) |
| **Ngày tổng hợp tài liệu** | 08/12/2026 |
| **Commit đầu nhánh mới nhất** | `e01eed6` (tổng cộng **123 commits** so với nhánh `main`) |
| **Phạm vi thực hiện** | **4 Waves (`G0..G3`)** • **11 gói (`PLAN-01..PLAN-11`)** • **1.040 Man-Days** • **5 bề mặt (`A1..A5`)** + Gói hoàn thiện Post-GA |
| **Trạng thái kiểm định** | **237/237 Test PASS (100%)** • `tsc --noEmit`: **0 lỗi** • `npm run build`: **Exit 0** • OWASP ASVS L2: **ĐẠT** |
| **Đơn vị thực hiện & Duyệt** | Tech Lead / Engineering / QA Lead / DevOps Lead — Kztek Work Manager Team |

---

## TÓM TẮT ĐIỀU HÀNH (EXECUTIVE SUMMARY)

Đợt nâng cấp **KZTEK Work OS 3.0 GA** chuyển đổi hệ thống từ công cụ quản lý công việc đơn thuần (Work Manager v2) thành **nền tảng vận hành doanh nghiệp hợp nhất (Work OS 3.0)** hoạt động đồng bộ trên **5 bề mặt (`A1` Web App, `A2` Mobile Web PWA, `A3` Desktop IDE/Electron/WinForms, `A4` Ứng dụng Di động Native `.NET 8` Avalonia, `A5` Cổng Khách Hàng Portal v2)**.

Toàn bộ kiến trúc dữ liệu được chuẩn hóa trên **PostgreSQL 17.11 (48 bảng)** kèm kịch bản hoàn tác `down.sql` 1:1, bảo vệ bằng **144/144 API routes Zero-Trust**, mở rộng ma trận phân quyền RBAC thêm **6 nhóm / 14 quyền mới**, tích hợp **Trợ lý AI Nội bộ chạy hoàn toàn trong mạng LAN (`0-Egress`)**, **Tự động hóa quy trình**, **Quản trị Danh mục & Mục tiêu OKR**, **Tài liệu dự án sống (Slash Editor)** và **Trung tâm Bảo mật Doanh nghiệp (2FA TOTP, SSO OIDC/SAML, Nhật ký Kiểm toán bất biến SHA-256, Remote Wipe)**.

Sau mốc duyệt phát hành GATE G3 (`b2f0aa5`), nhóm đã hoàn tất gói **Post-GA Polish (`048d716` → `e01eed6`)** nhằm Việt hóa triệt để thuật ngữ, sắp xếp lại điều hướng Sidebar trực quan, bổ sung đầy đủ CRUD & gắn dự án cho OKR, khép kín kiểm tra phân quyền trên cả Sidebar lẫn 15 API route mới, và chuẩn hóa toàn bộ giao diện `/mobile`, `/projects/[projectId]/docs`, `/my-stats`, `/all-projects` vào bố cục `AppShell` đồng nhất.

---

## PHẦN 1 — TOÀN BỘ UI CHỈNH SỬA (CHI TIẾT TRƯỚC → SAU & GIÁ TRỊ TRẢI NGHIỆM)

### Bảng tổng hợp các hạng mục UI đã chỉnh sửa

| STT | Nhóm giao diện | Hiện trạng TRƯỚC nâng cấp | Trạng thái SAU nâng cấp (3.0 GA + Post-GA) | Giá trị trải nghiệm mang lại |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Chủ đề Sáng/Tối & CSS | Chứa nhiều `!important` trong `globals.css`, giao diện tối thiếu đồng nhất, độ tương phản chưa đạt chuẩn | Loại bỏ **100%** `!important` (`0` lần xuất hiện), đồng bộ class `.dark` theo chuẩn tương phản **WCAG AA** | Giao diện sạch, dễ bảo trì, không lỗi vỡ màu khi chuyển chế độ Sáng/Tối |
| 2 | Hộp thoại xác nhận | Dùng `window.confirm` và `window.alert` mặc định của trình duyệt (thô, khóa luồng UI) | Thay thế **100%** bằng `KzConfirmDialog` và hook `useKzConfirm` đồng bộ thiết kế hệ thống | Thao tác xóa/xác nhận chuyên nghiệp, nhất quán màu sắc & phím tắt trên mọi trang |
| 3 | Kiến trúc file UI | Tồn tại 5 "God-Components" dài hàng nghìn dòng, khó sửa lỗi và dễ gây hồi quy | Giải phẫu hoàn toàn 5 God-Components, chuẩn hóa **101/101** file UI dưới **300 dòng** | Giảm thời gian tải trang, tăng tốc bảo trì và giảm rủi ro xung đột mã nguồn |
| 4 | Việt hóa nhãn điều hướng | Nhiều nhãn tiếng Anh chuyên ngành khó hiểu với nhân sự vận hành (`LAN 0-Egress`, `Executive Portfolio & OKRs`, `Bảng chấm công`) | Việt hóa rõ nghĩa: `AI Nội bộ (An toàn)`, `Tổng Quan Dự Án & Mục Tiêu`, `Bảng Giờ Công (Timesheet)` | Nhân sự mới, PM và Ban Giám Đốc nắm bắt chức năng ngay trong lần đầu sử dụng |
| 5 | Bố cục Sidebar & `AppShell` | Menu quản trị nằm lẫn với menu tác nghiệp; `/mobile` và `/projects/[projectId]/docs` chạy tách rời, phải bấm Back trình duyệt | Đẩy 3 menu quản trị (`/portfolio`, `/automations`, `/security`) xuống ngay trên `Cấu hình & Cài đặt`; bọc `/mobile` và `/projects/[projectId]/docs` vào `AppShell` (có Sidebar + Breadcrumb) | Luồng di chuyển liền mạch 1 chạm, giữ fallback standalone cho `/mobile` khi chưa đăng nhập |
| 6 | Lỗi cắt nút Lưu trang Tài liệu | Nút `Lưu` màu cam trên thanh công cụ `/projects/[projectId]/docs` bị cắt lề phải ở màn hình laptop phổ thông | Bố cục lại toolbar linh hoạt (`flex-wrap` / căn khoảng trống hợp lý), hiển thị trọn vẹn nút `Lưu` | Người dùng soạn thảo và lưu tài liệu an toàn trên mọi độ phân giải màn hình |
| 7 | Tối ưu Dashboard & Board (Post-GA) | Thẻ KPI `/my-stats` tràn khung; `/all-projects` thiếu nút tạo nhanh; Báo cáo Ticket kéo dài; ô tìm kiếm Board hẹp | `/my-stats` gọn vừa 1 màn hình desktop (`0px` overflow); thêm nút Tạo Dự Án ở `/all-projects`; Báo cáo Ticket 1-view gọn; Board mở rộng ô tìm kiếm + lọc dự án & checkbox nhóm | Giảm thao tác cuộn trang, tìm kiếm và theo dõi tiến độ nhanh hơn đáng kể |
| 8 | Không gian làm việc 6 góc nhìn | Chủ yếu chỉ có Kanban và Danh sách cơ bản, mở chi tiết task phải chuyển trang | **6 góc nhìn mượt 60 FPS** (Kanban, Danh sách, Lịch, Timeline/Gantt, Ma trận Ưu tiên, Khối lượng công việc) + **Peek Drawer** trượt phải + Virtual Scroll + chuẩn cột `Auto-Size *` | Sửa nhanh đầu việc không rời ngữ cảnh, xử lý danh sách lớn mượt mà không giật lag |
| 9 | 4 bề mặt mở rộng (`A2..A5`) | Chủ yếu phục vụ trình duyệt máy tính; kỹ sư hiện trường và khách hàng thiếu trải nghiệm chuyên biệt | Hoàn thiện Mobile PWA (`A2`), Desktop 3-Pane IDE + Electron + WinForms (`A3`), Native `.NET 8` Avalonia Field Solar (`A4`), Portal v2 SLA Stepper (`A5`) | Phủ kín mọi môi trường làm việc: văn phòng, công trường ngoài nắng, tầng hầm offline và khách hàng |

---

### 1.1 Hệ thống giao diện & Chủ đề Sáng/Tối (Light/Dark WCAG AA)

- **Làm sạch CSS tận gốc (commit `3220a36`):** Giải quyết triệt để ghi chú `QAL-NOTE-G2-01` bằng cách loại bỏ toàn bộ lệnh ghi đè `!important` trong `src/app/globals.css` (đạt **0 lần xuất hiện**). Toàn bộ biến màu nền, chữ, viền và trạng thái tương tác được tổ chức theo CSS variables chuẩn hóa, đồng bộ theo class `.dark` và vượt kiểm tra độ tương phản **WCAG AA** cho cả chế độ Sáng lẫn Tối.
- **Loại bỏ hộp thoại trình duyệt thô:** Thay thế **100%** các lời gọi `window.confirm` và `window.alert` rải rác trong ứng dụng bằng bộ component chuẩn `KzConfirmDialog` kết hợp hook `useKzConfirm`. Mọi hành động nhạy cảm (xóa OKR, xóa quy tắc tự động hóa, thu hồi thiết bị, xóa dự án) đều hiển thị hộp thoại xác nhận có tiêu đề rõ ràng, mô tả hệ quả, nút hành động phân biệt mức độ nguy hiểm và hỗ trợ đóng nhanh bằng phím `Esc`.

### 1.2 Kiến trúc bố cục `AppShell`, Điều hướng & Việt hóa nhãn

- **Giải phẫu 5 God-Components:** Tách nhỏ 5 thành phần giao diện cồng kềnh thành các module chuyên biệt theo trách nhiệm đơn lẻ, đạt tỷ lệ **101/101 file UI dưới 300 dòng** mã nguồn, giúp trình duyệt render hiệu quả hơn và đội ngũ dễ kiểm soát chất lượng giao diện.
- **Việt hóa thuật ngữ hướng người dùng (commit `a79b6d2`):** Chuẩn hóa nhãn hiển thị trên Sidebar, tiêu đề trang và nút thao tác sang tiếng Việt dễ hiểu cho cả khối kỹ thuật lẫn Ban Giám Đốc:
  - `LAN 0-Egress` → **`AI Nội bộ (An toàn)`**
  - `Executive Portfolio & OKRs` → **`Tổng Quan Dự Án & Mục Tiêu`**
  - `Bảng chấm công` → **`Bảng Giờ Công (Timesheet)`**
- **Sắp xếp lại phân tầng Sidebar (commit `a79b6d2` & `66d094b`):** Nhóm tác nghiệp hàng ngày được giữ ở khu vực trên cùng; 3 mục quản trị cấp cao gồm **Tổng Quan Dự Án & Mục Tiêu (`/portfolio`)**, **Tự Động Hóa (`/automations`)** và **Bảo Mật Doanh Nghiệp (`/security`)** được đưa xuống nhóm quản trị ngay phía trên **`Cấu hình & Cài đặt`**. Đồng thời, Sidebar tự động ẩn/hiện theo quyền RBAC thực tế của tài khoản đăng nhập.
- **Thống nhất không gian `AppShell` & sửa lỗi cắt nút Lưu (commit `e01eed6`):**
  - Bọc hai trang **`/mobile`** (Cổng QR Cài đặt) và **`/projects/[projectId]/docs`** (Tài liệu dự án) vào khung `AppShell` chuẩn có thanh điều hướng Sidebar và Breadcrumb đồng nhất, loại bỏ cảm giác bị tách rời phải bấm nút Back của trình duyệt.
  - Riêng trang `/mobile` vẫn giữ chế độ **fallback standalone** khi kỹ sư mở đường dẫn từ điện thoại mà chưa đăng nhập, đảm bảo quá trình quét mã QR cấu hình máy chủ LAN không bị gián đoạn.
  - Sửa triệt để lỗi **nút `Lưu` màu cam bị cắt lề phải** trên thanh công cụ trang `/projects/[projectId]/docs`, đảm bảo nút luôn hiển thị đầy đủ và dễ bấm trên cả màn hình laptop 13–14 inch.
- **Tinh chỉnh trải nghiệm Post-GA khác:**
  - Trang Thống kê cá nhân `/my-stats` (commit `048d716`): nén bố cục thẻ KPI vừa khít **100% trong 1 khung hình desktop (`0px` overflow)**.
  - Trang Tất cả dự án `/all-projects` (commit `b19001b`): bổ sung nút **Tạo Dự Án** ngay trên thanh tiêu đề, kết nối trực tiếp vào modal dùng chung của `AppShell`.
  - Báo cáo Ticket & Board (commit `54eaf78`): gom gọn Báo cáo Ticket vào 1 màn hình tổng quan; bổ sung tìm kiếm dự án & checkbox chọn nhiều nhóm ngay trên Board; mở rộng độ rộng ô tìm kiếm Board.

### 1.3 Không gian làm việc 6 góc nhìn & Peek Drawer

- **6 góc nhìn dữ liệu mượt 60 FPS:** Người dùng chuyển đổi tức thời giữa 6 góc nhìn trên cùng một nguồn dữ liệu dự án: **Kanban Board**, **Danh sách (List)**, **Lịch (Calendar)**, **Timeline / Gantt**, **Ma trận Ưu tiên (Priority Matrix)** và **Khối lượng công việc (Workload)**.
- **Peek Drawer trượt phải:** Khi nhấp vào bất kỳ đầu việc nào trên bảng hoặc danh sách, ngăn kéo **Peek Drawer** trượt từ cạnh phải cho phép chỉnh sửa tiêu đề, trạng thái, người phụ trách, hạn chót, checklist và bình luận mà không làm mất vị trí cuộn hay ngữ cảnh hiện tại.
- **Hiệu năng & Chuẩn bảng biểu (Rule R14.3):** Áp dụng **Virtual Scroll** cho danh sách công việc lớn và chuẩn co giãn cột **`Auto-Size *`** giúp các bảng dữ liệu luôn cân đối, không bị thừa khoảng trắng hay cắt chữ bất hợp lý.

### 1.4 Trải nghiệm trên 4 bề mặt mở rộng (`A2..A5`)

- **Mobile Web PWA (`A2`):** Thiết kế thanh điều hướng đáy gồm **5 nút cảm ứng kích thước ≥ 44px** đạt chuẩn thao tác một tay; hỗ trợ thao tác vuốt nhanh (swipe actions) để cập nhật trạng thái công việc trên trang `/my-work`.
- **Desktop (`A3`):**
  - Giao diện **3-Pane IDE** tại `/desktop` tối ưu cho lập trình viên và điều phối viên, đã khắc phục lỗi cắt cột `Hạn chót` ở khung hẹp.
  - Ứng dụng **Electron Sandbox** tích hợp phím tắt toàn cục **Quick-Capture (`Ctrl+Alt+Space`)** ghi nhận việc khẩn tức thì và công cụ **Screen-Clipper (`Ctrl+Alt+B`)** chụp ảnh màn hình kèm che mờ thông tin nhạy cảm trước khi đính kèm vào task/ticket.
  - Thành phần **WinForms** tuân thủ chuẩn tái sử dụng `KztekComponent` (Rule R9).
- **Ứng dụng Di động Native `.NET 8` Avalonia (`A4`):** Xây dựng **6 `UserControl`** tuân thủ chuẩn `KztekComponentAvalonia` (Rule R9), tích hợp chế độ tương phản cao **Field Solar (tỷ lệ tương phản 16.2:1)** giúp kỹ sư công trường đọc rõ nội dung ngay dưới ánh nắng trực tiếp ngoài trời.
- **Customer Portal v2 (`A5`):** Bổ sung thanh tiến trình **SLA Stepper** trực quan theo từng bước xử lý yêu cầu và khắc phục triệt để lỗi thẻ trạng thái (badge) bị vỡ/xuống dòng khi khách hàng tra cứu trên điện thoại di động.

---

## PHẦN 2 — TOÀN BỘ TÍNH NĂNG LÀM THÊM (LÝ DO LÀM LÀ GÌ & CÓ TÁC DỤNG GÌ)

### Bảng tổng hợp nhanh 11 tính năng / nhóm tính năng mới

| STT | Tên tính năng / Nhóm tính năng | Đường dẫn / Bề mặt | Lý do làm | Tác dụng chính |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Tổng Quan Dự Án & Mục Tiêu (Portfolio & OKRs) | `/portfolio` (Web `A1`) | Lãnh đạo thiếu góc nhìn tập trung cho 100+ dự án & độ bám sát mục tiêu chiến lược | Gom đèn sức khỏe Xanh/Vàng/Đỏ, quản trị cây OKR, gắn dự án vào KR & xuất báo cáo giao ban |
| 2 | Tự Động Hóa Quy Trình (Automation Engine) | `/automations` (Web `A1`) | Thao tác lặp lại thủ công (giao việc, nhắc hạn, đổi trạng thái) gây tốn công & dễ sót | Chạy luật `Trigger → Condition → Action` tự động kèm nhật ký & cơ chế chống vòng lặp |
| 3 | Trung Tâm Bảo Mật Doanh Nghiệp | `/security` (Web `A1`) | Đáp ứng yêu cầu kiểm toán, bảo vệ tài khoản đặc quyền và xử lý rủi ro mất thiết bị | Cung cấp 2FA TOTP, SSO (OIDC/SAML), Nhật ký Kiểm toán bất biến SHA-256 & Remote Wipe |
| 4 | AI Nội bộ An toàn (Sovereign AI Copilots) | Thanh lệnh `Ctrl+K` / API `/api/ai/*` | Nhu cầu dùng AI tăng năng suất nhưng tuyệt đối không được gửi dữ liệu nội bộ ra Internet | Tóm tắt, phân rã WBS, lọc tự nhiên, hỏi đáp tài liệu bằng AI chạy trong LAN (`0-Egress`) |
| 5 | Tài Liệu Dự Án Sống & Slash Editor | `/projects/[projectId]/docs` (Web `A1`) | File Word/PDF tĩnh nhanh lỗi thời, tách rời khỏi tiến độ task thực tế và khó dùng offline | Soạn SOP trực tiếp, gõ `/task` nhúng task sống realtime, gắn cờ `SOP Offline`, xuất DOCX/PDF |
| 6 | Bảng Giờ Công (Weekly Timesheet) | `/timesheet` (Web `A1`) | Thiếu cơ chế ghi nhận giờ công chuẩn hóa gắn trực tiếp vào đầu việc để tính chi phí & năng suất | Nhân sự chấm công theo tuần gắn task/dự án; quản lý duyệt, từ chối và khóa sổ kỳ công |
| 7 | Cổng QR Cài Đặt & Cấu Hình Máy Chủ LAN | `/mobile` (Web `A1` & PWA `A2`) | Kỹ sư hiện trường nhập tay địa chỉ IP/Port máy chủ LAN dễ nhầm lẫn khi cài app | Tạo mã QR `kztek-work://onboard` cấu hình 1 chạm, kiểm tra `/api/health`, tải APK/MSI |
| 8 | Ứng Dụng Di Động Native `.NET 8` Avalonia | `mobile/` (Native `A4`) | Kỹ sư thi công dưới tầng hầm B3 mất sóng di động không thể dùng ứng dụng web thuần | Làm việc 100% offline (SQLite WAL), chụp ảnh watermark GPS, Voice-to-Task 10s, Remote Wipe |
| 9 | Cổng Tiếp Nhận & Tra Cứu Ticket Khách Hàng v2 | `/portal` (Portal `A5`) | Khách hàng cần tự gửi sự cố & theo dõi tiến độ minh bạch mà không ảnh hưởng hệ thống nội bộ | Tra cứu theo mã `TK-YYYYMMDD-XXXXXX`, SLA Stepper trực quan, cách ly file đính kèm an toàn |
| 10 | Hệ Thống Phân Quyền Tùy Biến RBAC Mở Rộng | `/roles` + 15 API routes | 6 phân hệ mới cần kiểm soát truy cập chi tiết theo vai trò, tách biệt quyền hệ thống & dự án | Bổ sung 6 nhóm / 14 quyền mới, đồng bộ ẩn/hiện Sidebar và chặn truy cập trực tiếp ở API |
| 11 | Hạ Tầng PG17, Zero-Trust API & OpenAPI 3.1.0 | Core Backend & Database | Cần nền tảng dữ liệu vững chắc, hoàn tác an toàn và tài liệu API đồng nhất cho 5 bề mặt | 48 bảng PostgreSQL 17.11 kèm `down.sql` 1:1, 144/144 API Zero-Trust, OpenAPI 3.1.0 0-drift |

---

### Phân tích chi tiết từng tính năng mới

#### 1. Tổng Quan Dự Án & Mục Tiêu — Portfolio & OKRs

- **Lý do làm là gì:** Khi KZTEK vận hành đồng thời hàng chục đến hàng trăm dự án phần mềm và triển khai hiện trường, Ban Giám Đốc và Trưởng bộ phận phải mở từng dự án riêng lẻ để nắm tiến độ, không có công cụ liên kết các dự án đang chạy với mục tiêu quý/năm (OKRs) của công ty.
- **Có tác dụng gì trong thực tế vận hành KZTEK:** Cung cấp bảng điều khiển tập trung hiển thị trạng thái sức khỏe dự án (Xanh/Vàng/Đỏ), cây mục tiêu OKR công ty/phòng ban. Lãnh đạo có thể tạo mới, chỉnh sửa, cập nhật tiến độ Key Results, xóa OKR, bấm nút **`+ Gắn Dự án`** để liên kết trực tiếp dự án thực thi vào mục tiêu chiến lược và xuất nhanh dữ liệu báo cáo giao ban định dạng **CSV / JSON** (cùng hỗ trợ xuất báo cáo tổng hợp).
- **Đường dẫn & Phân quyền RBAC áp dụng:** Đường dẫn `/portfolio` (API `/api/portfolio/*`). Kiểm soát bởi nhóm quyền `portfolio`: `portfolio.view` (xem bảng tổng quan), `portfolio.manage_okrs` (tạo/sửa/xóa OKR & gắn dự án), `portfolio.export` (xuất báo cáo).

#### 2. Tự Động Hóa Quy Trình — Automation Engine

- **Lý do làm là gì:** Nhiều công việc điều phối lặp đi lặp lại mỗi ngày (chuyển trạng thái khi đủ điều kiện, tự động giao người phụ trách theo nhãn, gửi cảnh báo khi quá hạn SLA) trước đây phụ thuộc vào thao tác thủ công, dễ bị quên khi khối lượng dự án tăng cao.
- **Có tác dụng gì trong thực tế vận hành KZTEK:** Cho phép quản lý thiết lập các quy tắc **`Trigger → Condition → Action`** (Khi – Nếu – Thì) không cần viết code, kích hoạt nhanh từ bộ mẫu có sẵn, chạy thử trước khi áp dụng, theo dõi đầy đủ nhật ký thực thi và có cơ chế **chống vòng lặp vô hạn (loop guard)** để bảo vệ hiệu năng hệ thống.
- **Đường dẫn & Phân quyền RBAC áp dụng:** Đường dẫn `/automations` (API `/api/automations/*`). Kiểm soát bởi nhóm quyền `automations`: `automations.view` (xem quy tắc & nhật ký thực thi), `automations.manage` (tạo, sửa, bật/tắt, xóa quy tắc).

#### 3. Trung Tâm Bảo Mật Doanh Nghiệp

- **Lý do làm là gì:** Khi Work OS 3.0 trở thành nơi lưu trữ kế hoạch dự án, tài liệu kỹ thuật SOP và dữ liệu khách hàng trên cả thiết bị di động mang ra công trường, doanh nghiệp cần cơ chế bảo vệ tài khoản mạnh, đăng nhập tập trung, nhật ký truy vết chống chỉnh sửa và khả năng ứng phó tức thì khi nhân sự làm mất thiết bị.
- **Có tác dụng gì trong thực tế vận hành KZTEK:**
  - **Xác thực 2 lớp (2FA TOTP):** Quyền tự bảo vệ cá nhân dành cho mọi tài khoản, chống chiếm đoạt phiên làm việc khi lộ mật khẩu.
  - **Đăng nhập 1 lần SSO (OIDC / SAML / LDAP):** Tập trung hóa danh tính nhân sự doanh nghiệp, tắt quyền truy cập đồng loạt khi nhân sự nghỉ việc.
  - **Nhật ký Kiểm toán bất biến (`SecurityAuditLog`):** Bảo vệ ở tầng cơ sở dữ liệu bằng trigger PostgreSQL 17 chặn tuyệt đối lệnh `UPDATE`/`DELETE`, kèm kiểm chứng toàn vẹn chuỗi băm **SHA-256**.
  - **Xóa dữ liệu từ xa (`Remote Wipe EC-11`):** Quản trị viên thu hồi phiên và phát lệnh xóa sạch dữ liệu lưu cục bộ trên điện thoại/máy tính bị thất lạc ngay khi thiết bị kết nối mạng trở lại.
- **Đường dẫn & Phân quyền RBAC áp dụng:** Đường dẫn `/security` (API `/api/security/*`). Kiểm soát chặt chẽ bởi 3 quyền cấp hệ thống (`GLOBAL_ROLE_ONLY_PERMISSIONS`): `security.manage_sso`, `security.view_audit`, `security.remote_wipe` (mặc định chỉ cấp cho `ADMIN`). Riêng thiết lập 2FA TOTP cá nhân mở cho mọi người dùng đã đăng nhập.

#### 4. AI Nội bộ An toàn — Sovereign AI Copilots (`AI Nội bộ`)

- **Lý do làm là gì:** Đội ngũ phát triển và PM cần trợ lý AI hỗ trợ phân rã công việc (WBS), tóm tắt chuỗi bình luận dài, lọc dữ liệu bằng ngôn ngữ tự nhiên và hỏi đáp quy trình, nhưng chính sách an toàn thông tin của KZTEK nghiêm cấm đưa mã nguồn, thông tin dự án hay dữ liệu khách hàng ra các dịch vụ AI đám mây công cộng.
- **Có tác dụng gì trong thực tế vận hành KZTEK:** Vận hành hoàn toàn bằng mô hình AI đặt trong mạng LAN nội bộ của công ty. Tích hợp lớp bảo vệ **`Egress Guard`** ngăn chặn rò rỉ dữ liệu ra Internet và chặn lỗ hổng **SSRF** (Server-Side Request Forgery), giúp nhân sự tăng tốc lập kế hoạch, tóm tắt trao đổi và dự báo rủi ro Sprint mà vẫn giữ 100% chủ quyền dữ liệu.
- **Đường dẫn & Phân quyền RBAC áp dụng:** Kích hoạt qua thanh lệnh `Ctrl+K`, các nút trợ lý trên Task/Sprint và cụm API `/api/ai/*`. Kiểm soát bởi quyền `ai.use` thuộc nhóm `ai`.

#### 5. Tài Liệu Dự Án Sống & Slash Editor

- **Lý do làm là gì:** Tính năng nhập file tài liệu tĩnh trước đây khiến tài liệu kỹ thuật và quy trình chuẩn (SOP) nhanh chóng lạc hậu so với tiến độ thực tế trên Board, đồng thời kỹ sư hiện trường không thể tra cứu tài liệu chuẩn khi làm việc ở khu vực mất mạng.
- **Có tác dụng gì trong thực tế vận hành KZTEK:** Cho phép soạn thảo tài liệu kỹ thuật/SOP trực tiếp trên hệ thống bằng trình soạn thảo **Slash Editor**; gõ `/task` để nhúng đầu việc sống tự động cập nhật trạng thái thời gian thực; gắn cờ **`SOP Offline`** để tự động đồng bộ xuống ứng dụng di động cho kỹ sư hiện trường; quản lý lịch sử phiên bản và xuất thẳng ra tệp **`.DOCX` / `.PDF`** phục vụ bàn giao hoặc lưu trữ.
- **Đường dẫn & Phân quyền RBAC áp dụng:** Đường dẫn `/projects/[projectId]/docs` (bọc trong `AppShell`, API `/api/projects/[projectId]/docs/*`). Kiểm soát bởi nhóm quyền `docs`: `docs.view` (đọc tài liệu & lịch sử), `docs.edit` (soạn thảo, sửa, xuất tài liệu), `docs.publish_kb` (xuất bản bài viết lên Cổng FAQ công khai).

#### 6. Bảng Giờ Công — Weekly Timesheet

- **Lý do làm là gì:** Trước đây việc theo dõi thời gian thực tế tiêu tốn cho từng dự án và từng hạng mục công việc còn rời rạc, khó tổng hợp để đánh giá năng suất, cân đối nguồn lực và tính toán chi phí dự án.
- **Có tác dụng gì trong thực tế vận hành KZTEK:** Nhân sự bấm giờ trực tiếp hoặc khai báo giờ công theo tuần gắn chặt vào từng đầu việc/dự án cụ thể; quản lý dự án và trưởng nhóm xem tổng hợp, thực hiện quy trình **duyệt, từ chối hoặc khóa sổ** bảng giờ công tuần một cách minh bạch.
- **Đường dẫn & Phân quyền RBAC áp dụng:** Đường dẫn `/timesheet` (API `/api/timesheet/*`). Kiểm soát bởi nhóm quyền `timesheet`: `timesheet.log` (bấm giờ & nộp bảng giờ công cá nhân), `timesheet.approve` (duyệt, từ chối và khóa sổ bảng giờ công tuần).

#### 7. Cổng QR Cài Đặt & Cấu Hình Máy Chủ LAN

- **Lý do làm là gì:** Hệ thống KZTEK thường triển khai trên máy chủ nội bộ (LAN/VPN). Việc hướng dẫn kỹ sư hiện trường tự tìm gói cài đặt và gõ tay địa chỉ URL/Port máy chủ dễ xảy ra sai sót và tốn thời gian hỗ trợ từ bộ phận IT.
- **Có tác dụng gì trong thực tế vận hành KZTEK:** Tự động sinh mã QR theo chuẩn liên kết sâu **`kztek-work://onboard`** để cấu hình máy chủ chỉ với **1 lần quét**, tích hợp nút kiểm tra tình trạng kết nối **`/api/health`** trực tiếp và cung cấp khu vực tải nhanh bộ cài **`.APK` (Android)**, **TestFlight (iOS)** và **`.MSI` (Windows)**. Trang hỗ trợ cả chế độ tích hợp trong `AppShell` (khi đã đăng nhập) lẫn chế độ standalone (khi mở nhanh không cần đăng nhập).
- **Đường dẫn & Phân quyền RBAC áp dụng:** Đường dẫn `/mobile` (kiểm tra kết nối qua `/api/health`). Khả dụng cho mọi nhân sự đã đăng nhập trong `AppShell` và mở truy cập cấu hình nhanh ở chế độ standalone.

#### 8. Ứng Dụng Di Động Native `.NET 8` Avalonia (`mobile/`)

- **Lý do làm là gì:** Kỹ sư triển khai hệ thống bãi xe thông minh, kiểm soát ra vào của KZTEK thường xuyên làm việc tại tầng hầm B2–B3 không có sóng 4G/Wi-Fi hoặc khu vực công trường nắng gắt — nơi ứng dụng web truyền thống không đáp ứng được.
- **Có tác dụng gì trong thực tế vận hành KZTEK:**
  - **Offline-first hoàn toàn:** Lưu trữ cục bộ bằng **SQLite WAL**, cho phép xem SOP, cập nhật tiến độ và hàng đợi đồng bộ tự động ngay khi ra khỏi vùng mất sóng.
  - **Chụp ảnh hiện trường gắn watermark GPS:** Tự động đóng dấu tọa độ và thời gian thực lên ảnh nghiệm thu công trường, chống sai lệch bằng chứng thi công.
  - **Tạo việc bằng giọng nói (`AI Voice-to-Task 10s`):** Kỹ sư nói nhanh yêu cầu khi đang bận tay, hệ thống chuyển giọng nói thành đầu việc chuẩn hóa trong khoảng 10 giây.
  - **Bảo mật thiết bị (`Remote Wipe`):** Nhận lệnh thu hồi phiên và xóa sạch dữ liệu cục bộ từ `/security` nếu thiết bị bị thất lạc.
- **Đường dẫn & Phân quyền RBAC áp dụng:** Mã nguồn tại thư mục `mobile/` (`.NET 8` Avalonia), đồng bộ qua API hệ thống với token phiên của người dùng và tuân thủ đầy đủ quyền `tasks.*`, `docs.view`, `ai.use`, `security.remote_wipe`.

#### 9. Cổng Tiếp Nhận & Tra Cứu Ticket Khách Hàng v2

- **Lý do làm là gì:** Khách hàng cần kênh gửi báo lỗi/yêu cầu hỗ trợ chuyên nghiệp và tự kiểm tra tiến độ xử lý mà không phải nhắn tin rời rạc qua nhiều kênh chat; đồng thời hệ thống nội bộ phải được cách ly an toàn khỏi các tệp đính kèm không rõ nguồn gốc từ bên ngoài.
- **Có tác dụng gì trong thực tế vận hành KZTEK:** Khách hàng tạo yêu cầu mới và theo dõi minh bạch tiến độ xử lý qua mã tra cứu chuẩn **`TK-YYYYMMDD-XXXXXX`** hiển thị trên thanh **SLA Stepper**. Toàn bộ tệp đính kèm từ khách hàng được đưa vào vùng cách ly riêng **`/uploads/portal-quarantine`** với chính sách phản hồi **`Content-Security-Policy: sandbox`**, ngăn chặn triệt để nguy cơ thực thi mã độc (XSS/HTML injection) trên miền nội bộ.
- **Đường dẫn & Phân quyền RBAC áp dụng:** Đường dẫn công khai `/portal` (API `/api/portal/*`). Phía nhân sự nội bộ tiếp nhận, phản hồi, chuyển thành task và điều phối dự án theo nhóm quyền `tickets` (`tickets.view`, `tickets.create`, `tickets.reply`, `tickets.convert`, `tickets.delete`, `tickets.assign`).

#### 10. Hệ Thống Phân Quyền Tùy Biến RBAC Mở Rộng (6 nhóm / 14 quyền mới)

- **Lý do làm là gì:** Khi mở rộng thêm 6 phân hệ lớn ở Work OS 3.0, nếu không có ma trận phân quyền chi tiết tương ứng thì sẽ phát sinh hai rủi ro: nhân viên thường nhìn thấy hoặc truy cập được trang quản trị nhạy cảm, hoặc quản trị viên không thể ủy quyền linh hoạt cho Trưởng bộ phận / Tech Lead.
- **Có tác dụng gì trong thực tế vận hành KZTEK:**
  - Mở rộng `src/lib/permissions.ts` (commit `66d094b`) thêm **6 nhóm quyền / 14 mã quyền mới**, nâng cao khả năng phân tách trách nhiệm (Least Privilege).
  - Phân định rạch ròi giữa **quyền cấp dự án** và **quyền chỉ xét theo vai trò hệ thống (`GLOBAL_ROLE_ONLY_PERMISSIONS`)**: các quyền `security.manage_sso`, `security.view_audit`, `security.remote_wipe` (cùng `tickets.assign` và nhóm `settings.*`) chỉ tính theo vai trò hệ thống (`User.role`), Chủ dự án (`OWNER`) của một dự án riêng lẻ **không tự động được cộng dồn** quyền bảo mật toàn hệ thống.
  - **Đồng bộ 2 lớp UI + API:** Sidebar tự động ẩn các mục không có quyền tương ứng, đồng thời **15 API route** thuộc Wave 1–3 thực thi kiểm tra quyền trực tiếp ở tầng server (trả về `403 Forbidden` nếu gọi trái phép).

**Bảng chi tiết 6 nhóm quyền và 14 mã quyền mới (đối chiếu 100% `src/lib/permissions.ts`):**

| Nhóm quyền (`id`) | Tên nhóm hiển thị | Mã quyền (`key`) | Phạm vi xét quyền | Vai trò mặc định được cấp |
| :--- | :--- | :--- | :--- | :--- |
| `portfolio` | Tổng Quan Dự Án & Mục Tiêu OKR | `portfolio.view` | Hệ thống / Dự án | ADMIN, OWNER, DEPT_LEAD, TECH_LEAD, TEAM_LEAD |
| `portfolio` | Tổng Quan Dự Án & Mục Tiêu OKR | `portfolio.manage_okrs` | Hệ thống / Dự án | ADMIN, OWNER, DEPT_LEAD |
| `portfolio` | Tổng Quan Dự Án & Mục Tiêu OKR | `portfolio.export` | Hệ thống / Dự án | ADMIN, OWNER, DEPT_LEAD |
| `automations` | Tự Động Hóa Quy Trình — Automation | `automations.view` | Hệ thống / Dự án | ADMIN, OWNER, DEPT_LEAD, TECH_LEAD |
| `automations` | Tự Động Hóa Quy Trình — Automation | `automations.manage` | Hệ thống / Dự án | ADMIN, OWNER, DEPT_LEAD, TECH_LEAD |
| `security` | Bảo Mật Doanh Nghiệp & Kiểm Toán | `security.manage_sso` | **Chỉ vai trò hệ thống** (`GLOBAL_ROLE_ONLY`) | Chỉ ADMIN |
| `security` | Bảo Mật Doanh Nghiệp & Kiểm Toán | `security.view_audit` | **Chỉ vai trò hệ thống** (`GLOBAL_ROLE_ONLY`) | Chỉ ADMIN |
| `security` | Bảo Mật Doanh Nghiệp & Kiểm Toán | `security.remote_wipe` | **Chỉ vai trò hệ thống** (`GLOBAL_ROLE_ONLY`) | Chỉ ADMIN |
| `timesheet` | Bảng Giờ Công & Bấm Giờ — Timesheet | `timesheet.log` | Hệ thống / Dự án | ADMIN, OWNER, DEPT_LEAD, TECH_LEAD, TEAM_LEAD, DEVELOPER, MEMBER, TESTER |
| `timesheet` | Bảng Giờ Công & Bấm Giờ — Timesheet | `timesheet.approve` | Hệ thống / Dự án | ADMIN, OWNER, DEPT_LEAD, TECH_LEAD, TEAM_LEAD |
| `docs` | Kho Tri Thức Dự Án — Project Docs | `docs.view` | Hệ thống / Dự án | Tất cả 9 vai trò (gồm cả VIEWER) |
| `docs` | Kho Tri Thức Dự Án — Project Docs | `docs.edit` | Hệ thống / Dự án | Tất cả trừ VIEWER |
| `docs` | Kho Tri Thức Dự Án — Project Docs | `docs.publish_kb` | Hệ thống / Dự án | ADMIN, OWNER, DEPT_LEAD |
| `ai` | Trợ lý AI Nội bộ — Sovereign AI Copilot | `ai.use` | Hệ thống / Dự án | Tất cả trừ VIEWER |

- **Đường dẫn & Phân quyền RBAC áp dụng:** Quản trị tại `/roles` (yêu cầu `roles.manage`), thực thi đồng bộ trên `AppShell` Sidebar và **15 API route** của Wave 1–3, được kiểm thử tự động trong `wave3-permissions.test.ts`.

#### 11. Hạ Tầng Dữ Liệu PG17, Zero-Trust API & OpenAPI 3.1.0

- **Lý do làm là gì:** Khi mở rộng từ 1 ứng dụng web sang hệ sinh thái 5 bề mặt (`A1..A5`) với yêu cầu bảo mật doanh nghiệp, hệ thống cần lược đồ cơ sở dữ liệu nhất quán, khả năng hoàn tác (rollback) đã kiểm chứng, kiểm soát xác thực toàn diện trên mọi endpoint và hợp đồng API chuẩn hóa để các client (Web, Electron, `.NET 8` Avalonia) không bị lệch dữ liệu.
- **Có tác dụng gì trong thực tế vận hành KZTEK:**
  - **PostgreSQL 17.11 (48 bảng):** Migration hợp nhất cho toàn bộ 4 Waves kèm kịch bản hoàn tác **`down.sql` đối xứng 1:1** đã kiểm chứng chạy thực tế trước khi đóng gói GA.
  - **Zero-Trust API (`144/144` routes):** Toàn bộ 144 API routes được rà soát xác thực phiên, kiểm tra quyền hạn và kiểm soát dữ liệu đầu vào (`FieldPolicyGuard`), không còn endpoint bỏ ngỏ.
  - **OpenAPI 3.1.0 (`88` schemas / `45` paths — `0-drift`):** Tài liệu đặc tả API chuẩn hóa khớp tuyệt đối với mã nguồn thực tế, rút ngắn thời gian tích hợp cho đội Mobile `.NET 8`, Desktop và đối tác nội bộ.
- **Đường dẫn & Phân quyền RBAC áp dụng:** Tầng cốt lõi `prisma/`, `src/app/api/*`, đặc tả OpenAPI tại `docs/openapi/`, bảo vệ đồng nhất bởi middleware xác thực & RBAC toàn cục.

---

## PHẦN 3 — KẾT QUẢ KIỂM ĐỊNH, BẢO MẬT & HƯỚNG DẪN MERGE

### 3.1 Kết quả kiểm thử thực tế mới nhất

| Hạng mục kiểm thử | Công cụ / Phạm vi | Kết quả thực tế | Tỷ lệ đạt |
| :--- | :--- | :--- | :---: |
| Kiểm tra kiểu tĩnh TypeScript | `npx tsc --noEmit` | **0 lỗi** | 100% |
| Kiểm thử Đơn vị & Tích hợp (Unit & Integration) | **Vitest** (28/28 suites, bao gồm `wave3-permissions.test.ts`) | **191/191 PASS** | 100% |
| Kiểm thử Toàn luồng E2E (Full-App G0..G3) | **Playwright** | **25/25 PASS** | 100% |
| Kiểm thử Ứng dụng Di động Native | **`.NET 8` Avalonia Headless** | **21/21 PASS** | 100% |
| **Tổng cộng toàn bộ bộ test tự động** | **Vitest + Playwright + Avalonia** | **237/237 PASS** | **100%** |
| Kiểm tra đóng gói Production Build | `npm run build` | **Exit 0** (thành công, không lỗi build) | 100% |

### 3.2 Kiểm định Bảo mật, Vận hành & Hồ sơ SDLC

- **Chuẩn bảo mật OWASP ASVS L2:** Hoàn tất rà soát và khắc phục các phát hiện bảo mật (`TL-FIX-G3-01..02`, commit `6d450f4`), áp dụng `Egress Guard` chống SSRF cho AI nội bộ, CSP `sandbox` cho `/uploads/portal-quarantine`, và `144/144` API routes tuân thủ Zero-Trust.
- **Tính bất biến của Nhật ký Kiểm toán (`SecurityAuditLog`):** Các trigger PostgreSQL 17 chặn thao tác sửa/xóa bản ghi kiểm toán đã được kích hoạt ở trạng thái `tgenabled = 'O'` và kiểm chứng chuỗi băm SHA-256.
- **Diễn tập Sao lưu & Phục hồi (Restore Drill):** Kiểm chứng thực tế bản sao lưu định dạng tùy biến `pg_dump -Fc` với thời gian phục hồi đạt **`497ms`** (commit `1f76714`) và hoàn tất kiểm chứng hoàn tác `down.sql` 1:1 (commit `b2f0aa5`).
- **Hồ sơ SDLC & Kiến trúc:** Đầy đủ **`17/17` tài liệu SDLC** (`SDLC-INDEX v2.1`), cập nhật `CODE-GRAPH v3.3`, phê duyệt GATE G3 và xuất bản tài liệu triển khai `DEPLOY-work-os-3.0-ga`.

### 3.3 Danh sách commit tiêu biểu (Wave 3 GA & Post-GA)

| Commit | Mô tả nội dung chính |
| :---: | :--- |
| `63d9074` | Thiết kế kỹ thuật Wave 3 GA 3.0, lược đồ PG17 & Ma trận sở hữu file song song |
| `3220a36` | Migration hợp nhất PG17 (48 bảng), `0` `!important` trong CSS, `FieldPolicyGuard` & Backend AI Nội bộ |
| `433cba2` | Hoàn thiện `PLAN-11` Enterprise (Portfolio/OKR, Security) & `PLAN-10` Automation + Công cụ OS Desktop |
| `41a5e28` | Hoàn thiện UI Web/A2/Portal v2 + Avalonia Voice-to-Task/Remote Wipe + `/mobile` QR Hub |
| `6d450f4` | Tech Lead Review, OpenAPI 3.1.0 `0-drift` (`88`/`45`), `144/144` Zero-Trust & bản vá OWASP ASVS L2 |
| `3de9694` | Khắc phục 5 lỗi UXR/QA trong đợt kiểm thử Wave 3 G3 |
| `5448dde` | QA Lead ký duyệt (Sign-off) GATE G3 cho bản phát hành Work OS 3.0 GA |
| `1f76714` | Nâng cấp CI GATE G3 GA, diễn tập Restore Drill (`497ms`), `SDLC-INDEX v2.0` (`17/17`) & `CODE-GRAPH v3.3` |
| `b2f0aa5` | Phê duyệt phát hành GATE G3 Work OS 3.0 GA (kiểm chứng rollback 1:1 PG17), xuất bản `DEPLOY-work-os-3.0-ga` |
| `048d716` | Thu gọn thẻ KPI `/my-stats` vừa khít 1 màn hình desktop (`0px` overflow) |
| `b19001b` | Bổ sung nút Tạo Dự Án trên tiêu đề `/all-projects` kết nối modal dùng chung `AppShell` |
| `a79b6d2` | Việt hóa nhãn điều hướng, sắp xếp lại Sidebar và bổ sung sửa/xóa/gắn dự án cho OKR |
| `66d094b` | Ma trận phân quyền RBAC Wave 1–3 (6 nhóm / 14 quyền), ẩn/hiện Sidebar & kiểm tra trên 15 API routes |
| `54eaf78` | Thu gọn Báo cáo Ticket 1-view, bổ sung tìm kiếm dự án & checkbox nhóm trên Board, mở rộng ô tìm kiếm |
| `e01eed6` | Bọc `/mobile` và `/projects/[id]/docs` vào panel `AppShell` và sửa triệt để lỗi cắt nút Lưu |

### 3.4 Checklist trước khi Merge & Quy trình Deploy / Rollback

#### Checklist bắt buộc trước khi bấm Merge vào `main`

- [x] `npx tsc --noEmit` đạt **0 lỗi** và `npm run build` kết thúc **Exit 0**.
- [x] Toàn bộ **237/237** test tự động (Vitest `191`, Playwright `25`, Avalonia `21`) đều **PASS**.
- [x] Đã xác minh đủ **6 nhóm / 14 quyền mới** trong `src/lib/permissions.ts`, đồng bộ Sidebar & 15 API routes.
- [x] Đã kiểm chứng UI sau Post-GA: `/mobile`, `/projects/[projectId]/docs` (nút Lưu không bị cắt), `/portfolio`, `/automations`, `/security`, `/my-stats`.
- [ ] Sao lưu cơ sở dữ liệu Production bằng `pg_dump -Fc` ngay trước khung giờ bảo trì triển khai.
- [ ] Xác nhận các biến môi trường Production (`DATABASE_URL`, cấu hình SSO/SMTP, URL AI LAN nội bộ, `NEXT_PUBLIC_APP_URL`) đã sẵn sàng.
- [ ] Tech Lead, QA Lead và Engineering Manager xác nhận phê duyệt Pull Request trước khi merge.

#### Quy trình Deploy ngắn gọn

1. **Sao lưu dữ liệu (Pre-flight Backup):** Chạy `pg_dump -Fc` lưu bản snapshot PostgreSQL 17 hiện tại vào kho lưu trữ an toàn và kiểm tra dung lượng tệp backup.
2. **Cập nhật mã nguồn & Migration:** Merge nhánh `feature/phase-g0-security-and-golive-blockers` vào `main`, kéo mã nguồn mới trên máy chủ triển khai, chạy migration PostgreSQL 17 (48 bảng + trigger bất biến `SecurityAuditLog`).
3. **Seed phân quyền RBAC & Build:** Chạy đồng bộ ma trận phân quyền mặc định (6 nhóm / 14 quyền mới), thực thi `npm ci && npm run build` và khởi động lại dịch vụ ứng dụng.
4. **Kiểm tra sau triển khai (Smoke Test):** Gọi `/api/health`, xác minh đăng nhập, kiểm tra Sidebar theo vai trò (`ADMIN` vs `MEMBER`), mở thử `/portfolio`, `/automations`, `/security`, `/projects/[id]/docs`, `/mobile` và `/portal`.

#### Quy trình Rollback khẩn cấp (khi phát sinh sự cố SEV1/SEV2)

1. **Tạm dừng lưu lượng mới** và đưa ứng dụng về nhánh/tag ổn định trước đó trên `main`.
2. **Hoàn tác cơ sở dữ liệu:** Thực thi bộ kịch bản hoàn tác đối xứng **`down.sql` 1:1** cho các migration mới, hoặc khôi phục trực tiếp từ bản sao lưu `pg_dump -Fc` (đã diễn tập phục hồi thành công trong **`497ms`**).
3. **Khởi động lại dịch vụ & xác minh `/api/health`**, đồng thời lưu log sự cố để phân tích nguyên nhân gốc (Post-Mortem).
