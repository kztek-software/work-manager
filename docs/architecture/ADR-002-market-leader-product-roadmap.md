# ADR-002: Phê Duyệt Chiến Lược Sản Phẩm Đứng Đầu Thị Trường, Kiến Trúc Đích Đa Ứng Dụng & Cơ Chế Quản Trị Giải Ngân 4 Làn Sóng — KZTEK Work OS 3.0

- **Mã quyết định:** `ADR-002`
- **Quan hệ kế thừa:** Kế thừa nền tảng và nâng tầm phạm vi chiến lược của `docs/architecture/ADR-001-system-architecture-roadmap.md` *(ban hành ngày `2026-11-02`)*
- **Người ban hành:** `Chief Technology Officer — CTO (L1 — Executive)`
- **Ngày ban hành:** `2026-12-04`
- **Kế hoạch điều phối gốc:** `docs/plans/PLAN-market-leader-audit-and-roadmap-2026-12-03/PLAN-MASTER.md` *(Bước 2.3 — CTO Two-Eyes Strategic Review)*
- **Bộ hồ sơ căn cứ thẩm định:**
  1. `docs/prd/PRD-market-leader-strategy-2026-12-03.md` *(Product Manager L2 — Chiến lược thương mại & 6 trụ cột đột phá)*
  2. `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` *(Business Analyst L4 — Ma trận 25 giao điểm `R1–R5 × A1–A5`, `EPIC-01..12`, `BR-01..18`, `EC-01..12`)*
  3. `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` *(UI/UX Designer L4 — Kiểm toán UI/UX 5 ứng dụng, Design Tokens & chuẩn Rule R14)*
  4. `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md` *(Tech Lead L3 — Kiểm toán mã nguồn/OWASP/STRIDE tháng 12/2026 & Kiến trúc đích PostgreSQL 17+)*
  5. `docs/planning/RESOURCE-ALLOCATION-market-leader-2026-12-03.md` *(Engineering Manager L2 — Định biên `12` nhân sự, ngân sách `1.196 Net MD` & Tờ trình Escalation Mục 8)*
  6. `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` *(Project Manager L3 — Lộ trình thực thi `13 Sprints`, `58` Work Packages & hàng đợi `PLAN-01 → PLAN-11`)*
- **Mức độ ưu tiên:** `P1` *(Chiến lược Thống lĩnh Thị trường 2027–2029; riêng `Wave 0 / Sprint 0` mang mức ưu tiên tuyệt đối `P0 — Mandatory Security & Parity Blocker`)*

---

## 1. Trạng thái

**Approved with Mandatory Governance Gates (`G0 → G3`) & Architectural Kill-Switches (`KS-01 → KS-06`)**
*(Phê duyệt Chính thức kèm 4 Cổng Chặn Giải Ngân Bắt Buộc và 6 Chốt Ngắt Mạch Kiến Trúc Tự Động)*

> **Hiệu lực điều hành tức thì:** Quyết định này có hiệu lực thi hành bắt buộc trên toàn bộ khối Sản phẩm, Kỹ thuật, Thiết kế, Đảm bảo Chất lượng và Vận hành Hạ tầng của KZTEK kể từ ngày ký. Cấp phép mở ngay gói thực thi đầu tiên **`PLAN-01` (`Wave 0 — 80 Man-Days`)**, đồng thời **đóng băng cứng mọi hoạt động phát triển tính năng mở rộng của `Wave 1`** cho đến khi Hội đồng Nghiệm thu ký xác nhận vượt qua `100%` tiêu chí của **Cổng `Gate G0` (Cuối Tuần 2)**.

---

## 2. Bối cảnh Kinh doanh, Thị trường & Thực chứng Kỹ thuật (Tháng 12/2026)

### 2.1. Diễn biến Kỹ thuật Thực chứng từ `ADR-001` (11/2026) đến Hiện trạng Mã nguồn `v2.4` (12/2026)

Tại `ADR-001` (ngày `2026-11-02`), CTO đã thiết lập lộ trình Golive 2 cấp độ nhằm khóa các rủi ro bảo mật sơ khởi trên nền tảng Next.js 16 + PostgreSQL 17. Qua đợt kiểm toán độc lập toàn diện ở Bước 1.1–1.4 (tháng `12/2026`), hệ thống đã ghi nhận những bước tiến nền tảng rất đáng trân trọng: hoàn tất di trú CSDL sang **PostgreSQL 17 (`WorkingManager` chuẩn sắp xếp tiếng Việt ICU `vi-VN`)**, chuyển băm mật khẩu sang bất đồng bộ `promisify(scrypt)` kèm `tokenVersion`, mã hóa cấu hình `SystemSetting` bằng `AES-256-GCM` (`enc:v1:`), bật `httpOnly: true` cho cookie phiên, xác thực chữ ký HMAC cho Zalo Webhook, và đặc biệt là bổ sung mô-đun thuần hàm `src/lib/task-lifecycle.ts` xử lý trạng thái `CANCELLED` / `startedAt` có `10/10` unit tests xanh.

Tuy nhiên, kết quả đối chiếu mã nguồn thực tế (`CONFIRMED file:line`) cũng chỉ rõ việc thực thi `Phase G0` trước đó **mới đạt khoảng `65–70%` yêu cầu thiết kế, phát sinh lỗi hồi quy nghiệp vụ nghiêm trọng và bộc lộ sự đứt gãy sâu sắc giữa 5 bề mặt ứng dụng**:

1. **Năm điểm nghẽn `Critical:` chặn đứng khả năng thương mại hóa diện rộng:**
   - *Lỗ hổng kiểm soát truy cập API đính kèm (`OWASP A01`):* `POST /api/attachments` (`src/app/api/attachments/route.ts:95-114`) chỉ kiểm tra người dùng khi truyền `taskId`, bỏ trống hoàn toàn kiểm tra xác thực và tư cách thành viên khi truyền `projectId` hoặc `ticketId`. Song song đó, mới có `4/61` API routes (`6.5%`) bọc `withApiAuth`, khiến `57/61` routes chưa cưỡng chế cờ `mustChangePassword` và cho phép `VIEWER` sửa trái phép `internalNotes` tại `PATCH /api/tickets/[ticketId]` (`route.ts:72-106`).
   - *Lỗi hồi quy làm tê liệt upload minh chứng của khách hàng trên `/portal` (`OWASP A04 / Business Blocker`):* Việc chặn cứng `401 Unauthorized` trên `POST /api/upload` (`src/app/api/upload/route.ts:132-135`) trong khi `FileUploadZone` (`src/components/ui/file-upload-zone.tsx:67`) trên trang công khai `/portal` vẫn gọi thẳng vào đường dẫn này đã khiến khách hàng bên ngoài không thể đính kèm ảnh/video báo lỗi thiết bị.
   - *Khe hở Stored XSS qua liên kết Markdown thuần (`OWASP A03`):* Khi bình luận hoặc mô tả không chứa thẻ HTML (`isHtml === false`), `src/components/ui/rich-markdown.tsx:194-209` gán thẳng chuỗi URL trong cú pháp `[nhãn](javascript:...)` vào `<a href={linkUrl}>` không qua lọc giao thức, cho phép thực thi mã JavaScript cùng nguồn gốc nhân danh quản trị viên.
   - *Lỗ hổng thực thi lệnh cấp Hệ điều hành trên Electron Desktop (`OWASP A03/A05`):* `desktop/main.js:46` tắt cô lập `sandbox: false` và dòng `60-65` truyền URL không kiểm duyệt vào `shell.openExternal(url)`, đi kèm `windows-tools/KztekWorkApp.cs:80-108` gọi cứng `./node_modules/...` không thể phân phối độc lập cho máy trạm doanh nghiệp.
   - *Lỗi ngầm vận hành Container Production:* `docker-compose.yml:63` kiểm tra sức khỏe bằng lệnh `wget` vốn không tồn tại trên image `node:20-bookworm-slim` (`Dockerfile:58-80`), khiến container luôn báo `unhealthy`, đồng thời thiếu phân quyền `chown nextjs:nodejs /app/data` (`Dockerfile:75`).
2. **Nợ kiến trúc giao diện, hiệu năng quy mô lớn & lệch pha đa nền tảng:**
   - Truy vấn không giới hạn `prisma.task.findMany` tại `src/app/api/board/route.ts:41-45` và 4 bộ nhớ đệm trên RAM đơn tiến trình (`bus.ts`, `notification-queue.ts`, `rate-limit.ts`, `emailOutbox`) sẽ gây tràn bộ nhớ `OOM` khi vượt `10.000` công việc và làm mất thông báo khi chạy đa bản sao (`≥ 2` replicas); cờ `ignoreBuildErrors: true` (`next.config.ts:12`) đang che giấu lỗi lệch kiểu dữ liệu.
   - Chế độ giao diện Sáng (`Light Mode`) bị suy giảm tương phản nghiêm trọng ở nút chính (`--accent-hover: #FFAA80` chỉ đạt `1.78:1` tại `globals.css:39`), chữ tiêu đề trắng tàng hình trên nền sáng (`ticket-drawer.tsx:389`), lệch cơ chế kích hoạt lớp `.dark` (`theme-context.tsx:36`), và tồn tại 9 tệp giao diện phình to `1.018–2.297` dòng kèm hơn `825` dòng `!important`.
   - Trạm `/desktop` lọc sai trạng thái `"REVIEW"` thay vì `"IN_REVIEW"` (`desktop-split-view.tsx:69`) và đọc sai `st.isCompleted`; ứng dụng di động `mobile/KztekWorkManagement.Mobile/` vẫn dậm chân tại `WinExe net8.0` trên `Avalonia 11.0.10`, `0%` sử dụng `KztekComponentAvalonia` (**vi phạm trực tiếp Rule R9**), gộp chung DataTemplate (**vi phạm §20.4**), đặt Header cuộn trôi trong `ScrollViewer` (**vi phạm `GOTCHAS G012`**), lộ mật khẩu cứng trên `LoginView.axaml:58` và gãy cứng 2 API `404/405`.

### 2.2. Thời cơ Chiến lược & Kiến trúc "Hào Sâu Phòng Thủ Ba Trụ Cột" (2027–2029)

Dưới góc nhìn điều hành chiến lược 3 năm, việc chỉ dừng lại ở sửa lỗi để dùng nội bộ (như phạm vi `ADR-001`) sẽ bỏ lỡ một **khoảng trống thị trường trị giá hàng chục triệu USD tại Việt Nam và Đông Nam Á**. Hiện tại, các doanh nghiệp Công nghệ, Tích hợp Hệ thống (SI — bãi xe thông minh, kiểm soát an ninh, tòa nhà, giao thông), Cơ điện (MEP), Sản xuất công nghiệp và Khối Chính phủ/Ngân hàng đang bị kẹt giữa hai lựa chọn khiếm khuyết:

- **Các nền tảng SaaS Ngoại (`Linear`, `Jira`, `ClickUp`, `Asana`):** Chi phí sở hữu cộng dồn rất đắt đỏ (`25–55 USD/nhân sự/tháng` khi phải mua ghép Jira Software + Jira Service Management + Confluence + Tempo Timesheets); giao diện Jira/ClickUp nặng nề trễ `800–1.500ms`; Atlassian đã khai tử bản Server On-Premise tầm trung khiến khách hàng mất quyền tự chủ dữ liệu; và đặc biệt **hoàn toàn mù ngữ cảnh triển khai hiện trường Việt Nam** (không có Zalo OA/ZNS gốc, không có làm việc ngoại tuyến dưới hầm B3 kết hợp ảnh đóng dấu GPS/ký số nghiệm thu cảm ứng).
- **Các nền tảng Quản trị Nội địa & Khu vực (`Base.vn`, `Lark Suite`, `1Office`):** Base.vn phân mảnh thành hàng chục ứng dụng nhỏ rời rạc với kiến trúc UI cũ, thiếu hẳn luồng kỹ thuật R&D chuẩn mực (không có Command Palette `< 50ms`, không có đồ thị phụ thuộc `DAG` đường găng, không đồng bộ Git PR/Commit); trong khi Lark Suite là hệ sinh thái Cloud đóng của nước ngoài, không cung cấp gói **1-Click On-Premise LAN kèm AI Nội bộ (`0-byte Internet Egress`)** cho các đơn vị yêu cầu an ninh dữ liệu khắt khe.

![Hình 1: Tam giác Hào sâu phòng thủ ba trụ cột của KZTEK Work OS 3.0 và Ma trận đối sánh 3 phương án đầu tư kiến trúc cấp điều hành](images/adr-002-strategic-moat-and-options-matrix.png)

Để chiếm lĩnh trọn vẹn vùng độc tôn này (minh họa tại **Hình 1**), **KZTEK Work OS 3.0** xác lập **Hào Sâu Phòng Thủ Kép (Triple Unfair Competitive Moat)** không đối thủ nào trên thị trường hội tụ đủ:
1. **Moat #1 — Siêu Tốc độ `< 50ms` & Đa Góc Nhìn 60 FPS:** Giữ trọn cảm giác phản hồi tức thời chuẩn Linear (`Normalized Store + IndexedDB Delta Sync`, chuyển đổi ấm giữa 6 góc nhìn `P95 ≤ 35ms`, cuộn `10.000` dòng mượt `60 FPS` chuẩn `Auto-Size *` Rule R14) ngay cả khi mang chiều sâu quản trị WBS 4 tầng và biểu đồ Gantt đường găng của Jira/Asana.
2. **Moat #2 — Chuỗi Giá trị Khép kín Hiện trường Ngoại tuyến ↔ Kỹ thuật ↔ CSKH Zalo ZNS:** Nối liền mạch từ cổng khách hàng `/portal` (có đồng hồ `SLA` theo lịch nghỉ lễ VN) → Task kỹ thuật → Ứng dụng hiện trường **C# `.NET 8` Avalonia chuẩn `KztekComponentAvalonia` (Rule R9)** hoạt động ngoại tuyến hoàn toàn `4 giờ` dưới tầng hầm mất sóng, quét QR tủ thiết bị, đóng dấu ảnh `Skia GPS Watermark`, ký tên nghiệm thu cảm ứng xuất PDF → Tự động bắn **Zalo ZNS** mời khách chấm điểm `CSAT` (tự động `REOPEN` cả Ticket lẫn Task trong `< 2 giây` nếu `CSAT ≤ 2 sao`).
3. **Moat #3 — Trợ lý Trí tuệ Nhân tạo Tự chủ Dữ liệu (`Sovereign Air-Gapped AI Copilot`):** Vận hành linh hoạt cả Cloud LLM lẫn cụm mô hình nội bộ mạng LAN (`Ollama / vLLM` chạy `Qwen2.5-14B`, `BGE-M3`, `Faster-Whisper`) với cam kết kiểm chứng cấp gói tin **`0-byte` rò rỉ ra Internet**, kết hợp truy xuất ngữ nghĩa `pgvector` tiền lọc quyền hạn `FieldPolicyGuard` ngay trong câu lệnh SQL.

---

## 3. Thẩm định Cấp Điều Hành Của CTO (`Two-Eyes Executive Review` Bước 1.1 → 2.2)

Thực hiện nguyên tắc **Two-Eyes Principle** của KZTEK Multi-Agent Framework, CTO đã rà soát chéo toàn bộ 6 tập hồ sơ từ Product Manager, Business Analyst, UI/UX Designer, Tech Lead, Engineering Manager và Project Manager. Bảng dưới đây ghi nhận kết luận thẩm định độc lập và các chỉ đạo hiệu chỉnh cấp Điều hành của CTO:

| Hồ sơ Thẩm định | Đánh giá Chất lượng Chuyên môn | Điểm Đồng thuận Chiến lược & Điều kiện Ràng buộc Bổ sung của CTO |
|---|---|---|
| **1. PRD & BA Spec** (`Bước 1.1 & 1.2`) | **Xuất sắc (`9.5/10`):** Đối sánh trung thực 22 tiêu chí cạnh tranh; bóc tách khép kín 25 giao điểm `R1–R5 × A1–A5`, 12 Epics, 18 Business Rules (`BR-01..18`) và 12 kịch bản biên thực chiến (`EC-01..12`). | **Đồng thuận 100% tầm nhìn 6 trụ cột & biên giới `Non-Goals`.** *Ràng buộc của CTO:* Nghiêm cấm mở rộng phạm vi sang tính lương/thuế HRM-ERP hoặc tự xây Video Call; mọi tính năng nâng cao phải ẩn/hiện theo `Project Template` để bảo vệ sự tinh gọn cho dự án nhỏ. |
| **2. UI/UX Blueprint** (`Bước 1.3`) | **Xuất sắc (`9.4/10`):** Bắt trúng toàn bộ lỗi tương phản thực tế (`#FFAA80` `1.78:1`, `.dark`, `text-white`), thiết kế thuyết phục `Slide-Over Drawer 560px`, `Field Solar 16.2:1` và bố cục 6 `UserControl` Avalonia. | **Chuẩn y triết lý "Slide-Over Peek Drawer thay Modal quá khổ".** *Ràng buộc của CTO:* Quá trình gỡ bỏ `825+` dòng `!important` của PrimeReact ở `Wave 1` phải thực hiện cuốn chiếu theo từng component con (`Strangler Fig`), tuyệt đối không phá vỡ giao diện các trang quản trị đang chạy ổn định. |
| **3. Tech Audit & Target Arch** (`Bước 1.4`) | **Xuất sắc (`9.6/10`):** Kiểm chứng delta 11/2026 → 12/2026 chính xác tuyệt đối tới từng dòng code; thiết kế PostgreSQL 17 (`ltree`, `DAG DFS < 15ms`, `Partial Unique Timer`, `pgvector`) rất tinh gọn. | **Đánh giá rất cao sáng kiến `Dual-Mode Infrastructure Seam` (`CLUSTER` ↔ `ONPREM_SINGLE`).** Kiến trúc này giải quyết triệt để bài toán TCO cho khách hàng On-Premise nhỏ (không ép cài Redis/Kafka rời) mà vẫn mở đường scale ngang `1.000+ CCU` trên Cloud. |
| **4. Resource Plan & Escalation** (`Bước 2.1`) | **Rất chặt chẽ (`9.5/10`):** Định biên `4 Squads` (`11.5 FTE` + `0.5 PJM`), `Focus Factor = 80%`, quỹ dự phòng `156 MD (15%)` phân bổ nặng hơn ở `Wave 3 (18.7%)` cho AI/SSO là hoàn toàn thực tế. | **Phê duyệt toàn bộ 3 kiến nghị Escalation tại Mục 8.** *Chỉ đạo bổ sung của CTO:* Quỹ dự phòng `156 MD` là tài sản bảo hiểm tiến độ của toàn chương trình, chỉ được giải ngân cho rủi ro kỹ thuật/tích hợp, nghiêm cấm dùng để nhét thêm tính năng ngoài 12 Epics. |
| **5. Multi-App Master Plan** (`Bước 2.2`) | **Xuất sắc (`9.6/10`):** Khớp nối không sai lệch `1 Man-Day` trên ma trận 3 chiều (`5 Apps × 3 Trụ cột × 4 Waves = 1.040 MD`); chia sẵn 11 gói `PLAN-01 → PLAN-11` tuân thủ chuẩn Session Isolation R10/R12. | **Chuẩn y tỷ trọng đầu tư chiến lược:** Cụm lõi **`A1 Web (510 MD) + A2 PWA (88 MD) = 598 MD (57.5%)`** giữ đúng vai trò đầu tàu, kết hợp **`A4 Avalonia (182 MD — 17.5%)`**, **`A3 Desktop (130 MD — 12.5%)`** và **`A5 Portal (130 MD — 12.5%)`**. |

---

## 4. Các Phương Án Chiến Lược Đã Xem Xét (Strategic Options Analysis)

Trước khi phê duyệt khoản đầu tư `1.196 Net Man-Days`, CTO đã đặt lên bàn cân phân tích định lượng 3 phương án kiến trúc và đầu tư sản phẩm cho giai đoạn 2027–2029:

### 4.1. Phương án A: Bảo thủ Tối thiểu — Chỉ vá lỗi bảo mật và giữ nguyên Web Kanban đơn giản
- **Mô tả:** Chỉ đầu tư khoảng `140–160 Man-Days` trong `1.5 tháng` để xử lý các lỗi bảo mật `G0`, sửa lỗi hiển thị cơ bản trên `/desktop`, khai tử hẳn dự án `mobile/` C# Avalonia và giữ sản phẩm ở mức công cụ bảng việc Kanban nội bộ.
- **Ưu điểm:** Chi phí đầu tư ngắn hạn thấp nhất; rủi ro kỹ thuật thấp; sớm ổn định để phục vụ riêng nội bộ nhân sự văn phòng KZTEK.
- **Nhược điểm & Rủi ro Chiến lược:**
  - **Thất bại hoàn toàn về mặt thương mại:** Không có `Gantt / Đường găng`, không có `List Inline-Edit`, không có `Time Tracking / Chi phí`, không có `SLA / Zalo ZNS CSAT` và không có `Mobile Offline` công trường → **thua `100%` các gói thầu chuyển đổi số doanh nghiệp, SI/MEP và tập đoàn lớn**.
  - Chính đội ngũ triển khai hiện trường và Ban Giám đốc KZTEK vẫn phải tiếp tục mua/dùng chắp vá MS Project, Excel, Zalo cá nhân và Google Docs bên ngoài, gây đứt gãy dữ liệu điều hành.
- **Phán quyết của CTO:** **BÁC BỎ (`REJECTED`)** — Tiết kiệm ngắn hạn nhưng đánh mất vĩnh viễn cơ hội đưa sản phẩm lên vị thế dẫn đầu thị trường.

### 4.2. Phương án B: Tái thiết Cực đoan — Đập đi xây lại Microservices phân tán & Viết mới Native rời (Swift / Kotlin / C++)
- **Mô tả:** Đóng băng nhánh mã hiện tại để tách hệ thống thành `8–10` dịch vụ Microservices giao tiếp qua Kafka/RabbitMQ + CSDL riêng, đồng thời tuyển mới đội ngũ viết riêng ứng dụng iOS bằng Swift, Android bằng Kotlin và Desktop mới từ đầu.
- **Ưu điểm:** Cô lập tải độc lập tới quy mô hàng trăm nghìn người dùng đồng thời; tận dụng tối đa API gốc của từng hệ điều hành di động.
- **Nhược điểm & Rủi ro Chiến lược:**
  - **Cháy ngân sách & Mất đà thị trường:** Tổng chi phí vọt lên **`> 2.500 Man-Days` (`14–18 tháng`)**; trong suốt hơn 1 năm đầu không có sản phẩm thương mại mới ra thị trường.
  - **Phá hủy lợi thế độc tôn On-Premise LAN của KZTEK:** Vận hành cụm Kubernetes + Kafka + Redis + 8 CSDL tại phòng máy nội bộ của khách hàng nhà máy/tòa nhà quy mô `50–300` nhân sự là bất khả thi về chi phí phần cứng và nhân sự IT vận hành (**TCO tăng gấp `4–5 lần`**).
  - **Lãng phí tài sản công nghệ lõi của công ty:** Bỏ phí nền tảng Next.js 16 + PostgreSQL 17 sẵn có và đi ngược lại quy chuẩn bắt buộc **Rule R9 (`KztekComponentAvalonia` / `KztekComponent`)**, làm nhân ba chi phí bảo trì giao diện về dài hạn.
- **Phán quyết của CTO:** **BÁC BỎ (`REJECTED`)** — Over-engineering kinh điển, rủi ro đổ vỡ dự án cực cao và tự triệt tiêu lợi thế TCO On-Premise.

### 4.3. Phương án C (ĐƯỢC PHÊ DUYỆT): Modular Monolith PostgreSQL 17+ Thích Ứng Kép (`Dual-Mode`) + Hệ Sinh Thái Liên Thông 5 Bề Mặt Chuẩn Rule R9
- **Mô tả:** Kế thừa và nâng cấp trực tiếp nền tảng Next.js 16 + PostgreSQL 17 thành **Modular Monolith 8 Domain Modules** kết hợp **Dual-Mode Infrastructure Adapters** (`Cloud HA Redis/BullMQ/S3` ↔ `On-Premise Single-Server PG LISTEN/pg-boss`), đồng bộ hợp đồng `OpenAPI 3.1` xuyên suốt 5 bề mặt ứng dụng (`A1..A5`), chuẩn hóa `100%` C# Mobile trên `.NET 8` + `KztekComponentAvalonia` (Rule R9), tích hợp `Sovereign AI (Ollama LAN + Cloud)` và giải ngân có kiểm soát **`1.040 MD + 156 MD dự phòng = 1.196 Net MD`** qua **4 Làn sóng (`26 tuần`)**.
- **Ưu điểm vượt trội:**
  - **Tối ưu tuyệt đối ROI & Time-to-Market:** Khóa sạch rủi ro an ninh trong đúng `2 tuần` đầu (`Wave 0`), sau đó mỗi `8 tuần` (`Wave 1`, `Wave 2`, `Wave 3`) đều xuất xưởng một phiên bản thương mại hoàn chỉnh có thể bán và thu hồi vốn ngay.
  - **Một mã nguồn — Hai hình thái thương mại:** Cùng một kho mã vừa chạy mượt cụm Cloud SaaS `1.000+ CCU`, vừa đóng gói thành **1-Click On-Premise Appliance** gọn nhẹ chỉ gồm `app + postgres:17` (kèm tùy chọn GPU `Ollama` nội bộ) với chi phí hạ tầng phụ trợ bằng `0 đồng`.
  - **Bảo toàn giao dịch ACID & Nhân đôi năng suất đội ngũ:** Mọi chuỗi nghiệp vụ phức tạp (`Task DONE → Roll-up Epic → Đóng Ticket → Chốt SLA → Ghi TransactionalOutbox gửi Zalo ZNS`) diễn ra nhất quán tuyệt đối trong một giao dịch PostgreSQL 17; chia sẻ `100%` Domain Components giữa `A1` và `A3`, tự sinh DTO cho `A4` và phát huy tối đa thư viện nội bộ `KztekComponentAvalonia`.
- **Nhược điểm / Đánh đổi cần kiểm soát:**
  - Đòi hỏi kỷ luật kiến trúc rất nghiêm ngặt ở ranh giới giữa 8 Domain Modules và giới hạn kích thước tệp giao diện (`< 300 dòng/file`) để Modular Monolith không thoái hóa ngược thành God-Files.
  - Cần duy trì bộ kiểm thử hợp đồng tự động chạy song song trên cả 2 cấu hình hạ tầng (`CLUSTER` và `ONPREM_SINGLE`) trong CI/CD.
- **Phán quyết của CTO:** **PHÊ DUYỆT CHÍNH THỨC (`APPROVED`)** — Phương án duy nhất cân bằng hoàn hảo Tốc độ chiếm lĩnh thị trường, Hiệu quả vốn đầu tư (ROI), Chủ quyền dữ liệu On-Premise và Tuân thủ quy chuẩn công nghệ KZTEK.

---

## 5. Quyết Định Điều Hành Của CTO & 7 Mệnh Lệnh Chiến Lược (`DEC-01 → DEC-07`)

### 5.1. Khối Quyết Định Chuẩn CTO (`CTO Executive Decision Block`)

1. **Quyết định:** **CÓ — Phê duyệt Chính thức Phương án C (`KZTEK Work OS 3.0 Roadmap`)** kèm cơ chế giải ngân cuốn chiếu qua **4 Cổng Chặn Cứng (`Gate G0 → G3`)** và **6 Chốt Ngắt Mạch Kiến Trúc (`KS-01 → KS-06`)**.
2. **Lý do cốt lõi (Business & Technical Rationale):**
   Phương án C biến các thế mạnh sẵn có của phiên bản `v2.4` (tốc độ SWR `< 10ms`, PostgreSQL 17 `vi-VN`, cổng `/portal`, tích hợp Zalo OA/ZNS) thành một Hệ điều hành Quản trị Công việc – Hiện trường – CSKH hợp nhất có hào sâu phòng thủ không thể sao chép trước cả Linear/Jira/ClickUp lẫn Base.vn/Lark. Kiến trúc Modular Monolith kết hợp Dual-Mode Adapters và chuẩn `KztekComponentAvalonia` (Rule R9) giúp tiết kiệm trên `55%` chi phí đầu tư so với xây mới phân tán, giữ TCO vận hành On-Premise ở mức thấp nhất thị trường, đồng thời kiểm soát chặt rủi ro an ninh và hiệu năng thông qua `Wave 0` bắt buộc ở 2 tuần đầu tiên.
3. **Điều kiện kèm theo (Mandatory Conditions):**
   - Giải ngân theo từng Làn sóng: Chỉ mở khóa công số của `Wave N+1` khi Hội đồng Nghiệm thu (`EM + TL + QAL + UXR + DOCR`) ký biên bản xác nhận vượt `100%` chỉ số định lượng của `Gate GN`.
   - Tuân thủ tuyệt đối **7 Mệnh lệnh Điều hành (`DEC-01 → DEC-07`)** và kích hoạt tự động **6 Chốt Ngắt Mạch (`KS-01 → KS-06`)** quy định tại Mục 5.2 và Mục 6 dưới đây.
4. **Người chịu trách nhiệm thực thi trực tiếp (Theo đúng Chain of Command L1 → L2 → L3):**
   - **Cấp Quản lý trực thuộc CTO (`L2`):** `@engineering-manager` (chủ trì tổng thể nguồn lực `1.196 Net MD`, quỹ dự phòng `156 MD`, tiến độ 4 Squads và vận hành các cổng Gate) và `@product-manager` (kiểm soát phạm vi 12 Epics, chống phình đại tính năng và nghiệm thu giá trị thương mại).
   - **Cấp Trưởng nhóm Chuyên môn dưới quyền EM (`L3`):** `@project-manager` (điều phối nhịp Scrum 13 Sprints & 11 gói `PLAN-01..11`), `@tech-lead` (kiến trúc PostgreSQL 17, OpenAPI 3.1, bảo mật STRIDE, tuân thủ Rule R9), `@qa-lead` (kiểm thử tự động đa bề mặt, tải `k6`, quyền phủ quyết `VETO` Rule R5 & cổng `UXR`/`DOCR`), và `@devops-lead` (CI/CD, Docker Dual-Mode, GPU Lab `Ollama`, ký số bộ cài & sao lưu khôi phục).
5. **Mốc Review cấp Điều hành tiếp theo:**
   - **Gate G0 Executive Check:** `2026-12-18` *(Cuối Tuần 2 — Điều kiện tiên quyết mở khóa Wave 1)*.
   - **Gate G1 Executive Review:** `2027-02-12` *(Cuối Tuần 10 — Nghiệm thu Core Parity `< 50ms` & Mobile Avalonia chuẩn R9)*.
   - **Gate G2 Executive Review:** `2027-04-09` *(Cuối Tuần 18 — Nghiệm thu Field Offline hầm B3, Gantt & Zalo ZNS CSAT)*.
   - **Gate G3 GA Final Sign-off:** `2027-06-04` *(Cuối Tuần 26 — Ký duyệt phát hành thương mại `KZTEK Work OS 3.0 GA`)*.

### 5.2. Bảy Mệnh Lệnh Điều Hành Bắt Buộc Của CTO (`Executive Mandates DEC-01 → DEC-07`)

| Mã Lệnh | Lĩnh Vực Điều Hành | Nội Dung Phê Duyệt & Chỉ Đạo Ràng Buộc Cụ Thể Của CTO |
|---|---|---|
| **`DEC-01`** | **Phê duyệt Ngân sách `1.196 Net MD`, 4 Squads & Phòng Lab Đa Nền Tảng (Duyệt Escalation Mục 8 của EM)** | **1)** Chuẩn y tổng công suất đầu tư **`1.196 Net Man-Days`** trong `26 tuần` (`13 Sprints`), gồm **`1.040 MD` thực thi trực tiếp** và **`156 MD` quỹ dự phòng rủi ro (`15%`)**, vận hành bởi **4 Squads (`11.5 FTE` kỹ thuật + `0.5 FTE` PJM = `12` nhân sự)**. **2)** Bắt buộc dành trọn `Sprint 0 (80 MD)` cho `Wave 0` trước khi mở tính năng mới. **3)** **Cấp phép mua sắm & thủ tục ngay từ Tuần 2–3:** trang bị `02` điện thoại Android thực tế (Samsung + Xiaomi), `01` iPhone + `01` Mac mini build agent (`net8.0-ios`), chứng chỉ ký số doanh nghiệp (**Windows Code Signing + Apple Developer Program**), đăng ký tài khoản & duyệt mẫu tin **`Zalo ZNS` nghiệm thu** từ đầu `Sprint 1` (`RISK-EM-05`), và trang bị **`01` máy chủ Lab gắn GPU `≥ 16 GB VRAM`** cài đặt `Ollama` bàn giao cho Squad 1 chậm nhất cuối `Sprint 7` (Tuần 16). |
| **`DEC-02`** | **Kiến trúc Lõi PostgreSQL 17+ & Hạ tầng Thích ứng Kép (`Dual-Mode Seam`)** | Giữ vững kiến trúc **Modular Monolith 8 Domain Modules** trên PostgreSQL 17 (`ltree`, `unaccent`, `pg_trgm`, `pgvector`) trong tối thiểu `24 tháng` tới; **nghiêm cấm tách Microservices rời**. Bắt buộc hiện thực hóa 3 giao diện `IRealtimeBus`, `IDurableJobQueue`, `IStorageAdapter` điều khiển qua `INFRA_PROFILE`: bản Cloud/Cluster dùng `Redis 7 Pub/Sub + BullMQ + MinIO/S3`; bản On-Premise đơn lẻ dùng chính `PostgreSQL LISTEN/NOTIFY + pg-boss (FOR UPDATE SKIP LOCKED) + Local/MinIO` đảm bảo `0%` mất thông báo khi redeploy với chi phí hạ tầng tăng thêm bằng `0đ`. Mọi thay đổi API phải đi qua `src/contracts/*` (Zod → `openapi.json`) chốt trong `48 giờ` đầu mỗi Sprint. |
| **`DEC-03`** | **Chiến lược Tỷ trọng 5 Bề mặt & Hợp nhất Trạm Desktop (`A1, A2, A3, A5`)** | Khóa cứng cơ cấu phân bổ nguồn lực: cụm trọng tâm cốt lõi **`A1 Web Core (510 MD — 49.0%) + A2 Mobile PWA (88 MD — 8.5%) = 598 MD (57.5%)`** đi trước định hình chuẩn dữ liệu và tốc độ `< 50ms`; **`A3 Desktop (130 MD — 12.5%)`** bắt buộc xóa bỏ toàn bộ state `fetch` rời rạc trên `/desktop`, dùng chung `100%` `Normalized Store + SSE + TaskInspectorDrawer` với `A1`, bật cứng Electron `sandbox: true` + `safeOpenExternal`, bổ sung phím tắt toàn cục `Ctrl+Alt+Space` / `Ctrl+Alt+B`, và thay thế triệt để đoạn gọi `node_modules` trong `KztekWorkApp.cs` bằng bộ cài `.msi/.exe` ký số (mọi hộp thoại cấu hình WinForms phụ trợ bắt buộc dùng **`KztekComponent`** theo **Rule R9**). |
| **`DEC-04`** | **Tái Thiết Toàn Diện `A4 Native Mobile C# Avalonia` Chuẩn Rule R9 & §20.4 (`182 MD`)** | Nghiêm cấm vá tạm trên dự án `WinExe Avalonia 11.0.10` cũ. Tại `Wave 1–2`, Squad 3 tái cấu trúc thành Solution 4 projects `.NET 8` (`Mobile.Core`, `Mobile.Android`, `Mobile.iOS`, `Mobile.Windows` + `HeadlessTests`), nâng cấp và sử dụng **`100%` control từ thư viện `KztekComponentAvalonia` (Rule R9)**; các control mới (`SignaturePad`, `RichMarkdownViewer`) phải đóng gói chuẩn hóa đóng góp ngược vào thư viện chung (§20.2). Bắt buộc tách nhỏ tối thiểu 6 nhóm `UserControl` độc lập (§20.4), đặt Header cố định ngoài `ScrollViewer` (`GOTCHAS G012`), dùng Ping-Pong/tái sử dụng `SKBitmap` chống rác LOH khi khắc dấu `Skia GPS Watermark` (`G009`), lưu token trong `KeyStore/Keychain` và vận hành mượt `SQLite WAL OfflineMutationQueue` + `Chunked Upload 1MB`. |
| **`DEC-05`** | **Chủ quyền Dữ liệu & An toàn Tuyệt đối cho `Sovereign AI Copilot` (`EPIC-06`)** | Thiết kế mô-đun AI qua `IAIProviderAdapter` hỗ trợ song song `OllamaVllmLocalAdapter` (`Qwen2.5-14B`, `BGE-M3`, `Faster-Whisper` nội bộ LAN) và `CloudLlmAdapter`. Áp đặt **3 chốt an toàn AI bất biến**: **(a)** Khi bật `aiSecurityMode = LOCAL_ONLY`, lớp `SovereignEgressGuard` khóa cứng socket ở tầng mạng chỉ cho phép gọi tới `AI_LOCAL_ALLOWLIST_HOSTS` (`0-byte` ra Internet); **(b)** Truy vấn `pgvector HNSW` bắt buộc tiền lọc quyền `FieldPolicyGuard.buildAiWhereClause(user)` ngay trong mệnh đề `WHERE` của SQL để triệt tiêu `100%` nguy cơ rò rỉ dữ liệu chéo dự án/tài chính (`EC-05`); **(c)** Cấm tuyệt đối AI tự động ghi/sửa/xóa dữ liệu gốc — mọi đề xuất phải dừng ở `AiActionProposal` hiển thị qua `AiPreviewDiffCard` chờ người dùng xác nhận (`BR-12`), kèm `CircuitBreaker 8s` hạ cấp êm về bộ lọc từ khóa. |
| **`DEC-06`** | **Chống Hội chứng Phình đại Sản phẩm (`Anti-Bloat Progressive Disclosure`)** | Để ngăn chặn triệt để nguy cơ biến KZTEK Work OS 3.0 thành một phần mềm nặng nề kiểu ClickUp/Jira cổ điển: **(a)** Áp dụng **Modular Feature Flags gắn theo `WorkflowTemplate` dự án** (dự án nhỏ mặc định chỉ hiện `Kanban + List` sạch thoáng; các phân hệ `Gantt Baseline`, `Timesheet`, `SLA`, `Custom Fields`, `Automation` chỉ hiện khi bật theo mẫu ngành); **(b)** Bắt buộc tách gói mã tải lười `next/dynamic` cho `Gantt Canvas`, `Slash Editor`, `Visual Automation Builder` để không làm tăng kích thước JS tải lần đầu của `/board` và `/my-work`; **(c)** Mọi trạng thái tùy biến bắt buộc ánh xạ vào đúng `5 statusCategory` bất biến (`BR-18`). |
| **`DEC-07`** | **Kỷ luật Quản trị Dự phòng, Bảo vệ Đội ngũ & Đồng bộ 17 Tài liệu SDLC (Rule R13/R15)** | **1)** Quỹ dự phòng `156 MD` do `@engineering-manager` quản lý trực tiếp; mọi khoản trích dùng `≤ 10 MD` do EM quyết định, nếu phát sinh rủi ro cần rút `> 10 MD` trong một Wave phải trình CTO phê duyệt bằng văn bản. **2)** Duy trì nghiêm cơ chế `Rotating Shield Engineer` (`1` kỹ sư trực tuần luân phiên xử lý hỗ trợ bản `v2.4`) và `Sprint Scope Lock` (cấm chèn ngang yêu cầu lẻ giữa Sprint). **3)** Cập nhật cuốn chiếu `CODE-GRAPH.md` (Rule R3) và đủ bộ **17 tài liệu SDLC chuẩn KZTEK (`01_VS` → `17_Admin_Guide`)** kèm xuất `.docx/.pdf` (Rule R1, R13, R15) ngay trong từng Sprint, tuyệt đối không dồn nợ tài liệu sang cuối kỳ. |

---

## 6. Bốn Cổng Chặn Cứng (`Hard Governance Gates G0 → G3`) & Sáu Chốt Ngắt Mạch Kiến Trúc (`Kill-Switches`)

![Hình 2: Cơ chế giải ngân ngân sách 1.196 Net MD qua 4 cổng chặn cứng G0 đến G3 và 6 chốt ngắt mạch kiến trúc tự động trên CI/CD và Runtime](images/adr-002-governance-gates-and-kill-switches.png)

### 6.1. Quy Chế Vận Hành 4 Cổng Giải Ngân Cứng (`Stage-Gated Investment Governance`)

Không một Làn sóng tiếp theo nào được phép mở nhánh phát triển chính thức hoặc phát hành ra môi trường khách hàng nếu chưa có chữ ký đồng thuận (không ai thực thi quyền `VETO` theo Rule R4 & R5) tại bảng kiểm định dưới đây:

| Cổng Chặn & Thời Điểm | Khoản Ngân Sách Mở Khóa Tiếp Theo | Điều Kiện Kỹ Thuật, Bảo Mật & Hiệu Năng Bắt Buộc Đạt `100%` | Điều Kiện Giao Diện, Quy Chuẩn KZTEK & Tài Liệu (`R9 / R13 / R14 / R15`) | Hội Đồng Ký Duyệt & Quyền `VETO` |
|---|---|---|---|---|
| **`GATE G0`** *(Cuối Tuần 2 — Kết thúc `PLAN-01`)* | Mở khóa **Wave 1** (`320 MD` trực tiếp + `48 MD` dự phòng; các gói `PLAN-02..05`) | • Đóng sạch `5/5` lỗi `Critical:` (khóa `POST /api/attachments`, khử XSS Markdown link, bật Electron `sandbox + safeOpenExternal`, sửa Docker `node fetch healthcheck` + `chown /app/data`). • Upload khách hàng trên `/portal` qua `Scoped Public Upload Token` đạt `100% PASS`. • `61/61` API routes có `withApiAuth`; gỡ `ignoreBuildErrors: true`, CI `tsc --noEmit` = `0` lỗi. | • Nút cam Light Mode `#D94814` & `TicketDrawer` đạt tương phản `≥ 4.5:1`; đồng bộ lớp `.dark` `100%`. • Xóa sạch `window.confirm/alert`; vùng chạm Mobile Web `≥ 44×44px`; xóa mật khẩu cứng trên `LoginView.axaml`. | `TL` + `QAL` + `DOL` ký xác nhận; `EM` báo cáo CTO mở khóa Wave 1. (`QAL` có quyền `VETO` tuyệt đối). |
| **`GATE G1`** *(Cuối Tuần 10 — Kết thúc `PLAN-02..05`)* | Mở khóa **Wave 2** (`330 MD` trực tiếp + `38 MD` dự phòng; các gói `PLAN-06..08`) | • Chuyển đổi ấm giữa các góc nhìn trên dự án `1.000` công việc đạt **`P95 ≤ 35ms`**; cuộn bảng `KzVirtualTaskGrid` `10.000` dòng đạt **`60 FPS`**. • Chặn `100%` vòng lặp `DAG` trong `< 15ms`; FTS tiếng Việt bỏ dấu `< 15ms`. • Chạy thử `2` replicas không mất thông báo qua `TransactionalOutbox`; độ lệch dữ liệu `/board ↔ /desktop` = `0%`. | • Giải phẫu xong `5/5` God-Components Web (`< 300 dòng/file`); cột bảng đạt `Auto-Size *` chuẩn R14.3. • Solution `.NET 8` (`Android/iOS/Windows`) biên dịch sạch với **`100% KztekComponentAvalonia` (Rule R9)**, tách đủ 6 `UserControl` (§20.4), Header ngoài `ScrollViewer` (`G012`), sạch thẻ HTML thô. • Đã nộp hồ sơ Apple Dev & mẫu `Zalo ZNS`. | `EM` + `TL` + `QAL` + `UXR` + `DOCR` nghiệm thu đợt 1; trình **CTO** rà soát định kỳ. |
| **`GATE G2`** *(Cuối Tuần 18 — Kết thúc `PLAN-06..08`)* | Mở khóa **Wave 3** (`310 MD` trực tiếp + `58 MD` dự phòng; các gói `PLAN-09..11`) | • **Vượt bài diễn tập mất sóng hầm B3 `4 giờ`:** thực hiện ngoại tuyến `20` cập nhật + `10` ảnh đóng dấu GPS + `2` chữ ký khách hàng, khi có mạng tự động `Chunked Upload` & đồng bộ `100%` không nhân bản. • `0` MB/s rác LOH phát sinh khi xử lý ảnh `Skia` (`G009`). • Đồng hồ `TimeLog` đơn phiên sai số `0%`. • Chấm `CSAT ≤ 2 sao` tự `REOPEN` Ticket & Task trong `< 2 giây`. | • Chế độ ngoài nắng **`Field Solar` đạt tương phản `16.2:1`**, bo góc control không xén cạnh (`G008`). • Biểu đồ `Gantt Canvas` vẽ `1.000` thanh + `500` cạnh `DAG` đạt `≥ 58 FPS`. • Gửi biên bản PDF qua `Zalo ZNS` thật thành công. • Máy chủ GPU Lab `Ollama` đã sẵn sàng cho Wave 3. | `EM` + `PM` + `TL` + `QAL` + `UXR` nghiệm thu thực địa; trình **CTO** duyệt giải ngân Wave 3. |
| **`GATE G3 (GA)`** *(Cuối Tuần 26 — Kết thúc `PLAN-09..11`)* | Cấp phép **Phát hành Thương mại Chính thức `KZTEK Work OS 3.0 GA`** | • Bắt gói tin mạng `tcpdump` xác nhận **`0 byte` rò rỉ ra ngoài LAN** khi bật chế độ `Sovereign AI LOCAL_ONLY`. • Kiểm thử thâm nhập xác nhận `0%` rò rỉ dữ liệu chéo dự án/tài chính qua `pgvector RAG` & `FieldPolicyGuard`. • Tải `k6` **`1.000 CCU`** (`100.000+` tasks) đạt `P95 Mutation ≤ 50ms`, `API P95 < 120ms`. • Đạt `100%` `OWASP ASVS Level 2 / STRIDE` & diễn tập khôi phục `pg_dump` thành công. | • Cửa sổ `Ctrl+Alt+Space` bật `< 100ms`, cắt màn hình tạo Bug `Ctrl+Alt+B` `≤ 3s`, bộ cài `.msi/.exe` ký số chạy độc lập kèm WinForms `KztekComponent` (Rule R9). • Vượt cổng `/check-docs --strict` trọn bộ **17 tài liệu SDLC chuẩn R13 & R15** (`.md/.docx/.pdf`, `0` lỗi Critical). | Hội đồng toàn thể trình **CTO ký Lệnh Xuất Xưởng (`GA Release Sign-off`)**. |

### 6.2. Sáu Chốt Ngắt Mạch Kiến Trúc Tự Động (`Architectural Kill-Switches / Circuit-Breakers`)

Để đảm bảo các nguyên tắc sống còn không bị xói mòn dưới áp lực tiến độ hàng ngày, CTO yêu cầu `@tech-lead`, `@qa-lead` và `@devops-lead` cài đặt cứng **6 Chốt Ngắt Mạch Tự Động** sau đây ngay trong đường ống GitHub Actions CI và Runtime ứng dụng:

| Mã Chốt | Tên Chốt Ngắt Mạch Kiến Trúc | Ngưỡng Vi Phạm Kích Hoạt Ngắt Mạch (`Trigger Threshold`) | Hành Động Chặn Cứng Tức Thì (`Automated Enforcement Action`) | Cấp Chịu Trách Nhiệm Xử Lý |
|---|---|---|---|---|
| **`KS-01`** | **Performance & `< 50ms` Speed Kill-Switch** | Bất kỳ PR nào làm độ trễ chuyển đổi ấm giữa 6 góc nhìn vượt **`P95 > 50ms`** (trên tập chuẩn `1.000` tasks), tốc độ cuộn bảng `10.000` dòng tụt dưới **`55 FPS`**, hoặc gọi `prisma.task.findMany` không có giới hạn phân trang / `Delta Sync`. | **GitHub Actions CI đánh `FAIL` và khóa cứng nút `Merge PR`**; cấm gộp vào nhánh `main` cho tới khi tối ưu lại thuật toán ảo hóa hoặc chỉ mục PostgreSQL. | `@tech-lead` & `@qa-lead` |
| **`KS-02`** | **Zero-Trust Auth, XSS & Sandbox Kill-Switch** | Phát hiện route mới trong `src/app/api/**` không bọc `withApiAuth` (ngoài danh sách trắng công khai có kiểm chứng `Scoped Token`/HMAC), bật lại `ignoreBuildErrors: true`, dùng `dangerouslySetInnerHTML` bỏ qua `DOMPurify`, tắt `sandbox: false` trên Electron hoặc gọi `window.confirm/alert`. | **Trình quét tĩnh bảo mật trên CI chặn đứng lệnh Build Docker Image & MSI Installer**; thông báo đỏ tức thì về kênh `#sec-ops` cho Tech Lead và QA Lead. | `@tech-lead` & `@devops-lead` |
| **`KS-03`** | **KZTEK Rule R9 & Rule R14 UI Compliance Kill-Switch** | Phát hiện màn hình `.axaml` trên `A4` hoặc Form cấu hình `A3` khởi tạo control gốc chưa chuẩn hóa qua **`KztekComponentAvalonia` / `KztekComponent`**, đặt Header bên trong `ScrollViewer` (`G012`), thiếu `<kbd>` tooltip phím tắt, lệch căn giữa dọc hoặc bảng dữ liệu không co giãn `Auto-Size *`. | **Chặn xuất bản gói cài đặt `.apk / .ipa / .msi`**; tác tử `UX-UI Reflection` và `QA Lead` thực thi quyền **`VETO` (Rule R5)** trả ngược PR về Squad 2/3 sửa dứt điểm. | `@qa-lead` & `@tech-lead` |
| **`KS-04`** | **Sovereign AI `0-Egress` & Human-in-the-Loop Kill-Switch** | **(a) Runtime:** Ở chế độ `LOCAL_ONLY`, mô-đun AI mở kết nối ra địa chỉ IP/Domain nằm ngoài `AI_LOCAL_ALLOWLIST_HOSTS`, hoặc máy chủ `Ollama` lỗi/quá `8 giây` liên tiếp `3` lần. **(b) Code:** Bất kỳ hàm AI nào gọi thẳng `prisma.*.create/update/delete` bỏ qua `AiActionProposal` (`Preview Diff`) hoặc truy vấn `pgvector` thiếu `FieldPolicyGuard.buildAiWhereClause(user)`. | **(a) Runtime:** `SovereignEgressGuard` **hủy socket ngay lập tức (`0 byte` gửi đi)**, ghi cảnh báo mức `CRITICAL` vào `SecurityAuditLog`; `CircuitBreaker` tự động ngắt sang `LocalHeuristicAdapter` trong `120s`. **(b) CI:** Chặn cứng PR vi phạm. | `@tech-lead` (kiểm toán `security-audit-stride`) |
| **`KS-05`** | **Anti-Bloat God-File & Notification Storm Kill-Switch** | **(a) Code:** Tệp component UI mới vượt quá **`350` dòng**, hoặc dung lượng gói JS tải ban đầu của trang chính tăng `> 15%` do không tách `dynamic()`. **(b) Runtime:** Quy tắc tự động hóa kích hoạt dây chuyền vượt `hopCount > 3` hoặc phát sinh quá `1` tin `Zalo ZNS` trong `15 phút` cho cùng người nhận trên cùng đầu việc. | **(a) CI:** ESLint `max-lines` & Bundle Size Check chặn merge PR. **(b) Runtime:** Động cơ `AutomationEngine` tự động cắt vòng lặp tại bước thứ 4; `DigestCoalescer` khóa bắn ZNS lẻ và chuyển sang bản tin gộp miễn phí. | `@tech-lead` & `@product-manager` |
| **`KS-06`** | **SDLC 17-Document & `CODE-GRAPH` Drift Kill-Switch** | Tại thời điểm đóng Sprint / trình duyệt cổng `Gate G1, G2, G3`, lệnh kiểm tra `/check-docs --strict` phát hiện thiếu tài liệu, tài liệu quá hạn `> 14 ngày` trong bộ **17 tài liệu SDLC (Rule R13)**, thiếu bản xuất `.docx/.pdf` (Rule R1), còn ký hiệu LaTeX thô/sơ sài (Rule R15) hoặc chưa cập nhật `CODE-GRAPH.md` (Rule R3). | **`Documentation Reviewer` và `QA Lead` ban hành lệnh `BLOCK RELEASE`** — tuyệt đối không ký biên bản nghiệm thu đóng cổng Wave cho tới khi hồ sơ đồng bộ `100%`. | `@qa-lead` & `@devops-lead` |

---

## 7. Hệ quả Kiến trúc & Kinh doanh (Consequences)

### 7.1. Tác động Tích cực Chiến lược (Positive Consequences)
1. **Xác lập vị thế Độc tôn Thương mại (Market-Leader Positioning):** Đưa KZTEK từ đơn vị phát triển công cụ nội bộ trở thành nhà cung cấp **Enterprise & Field-to-Engineering Work OS** duy nhất tại Việt Nam thay thế trọn gói 4 phần mềm rời (`Jira + MS Project + Freshdesk + Notion`), giúp khách hàng doanh nghiệp tiết kiệm `50–70%` tổng chi phí bản quyền hàng năm.
2. **Bảo vệ tuyệt đối Uy tín An ninh & Chủ quyền Dữ liệu:** Khóa chặt 100% bề mặt tấn công OWASP Top 10 / STRIDE ngay từ Tuần 2 (`Wave 0`), đồng thời mở toang cánh cửa tiến vào các gói thầu Khối Chính phủ, Quốc phòng, Ngân hàng, Khu công nghiệp FDI nhờ kiến trúc **On-Premise 1-Server Appliance + Sovereign AI `0-byte Egress`**.
3. **Chấm dứt triệt để nợ phân mảnh Đa nền tảng:** Hợp đồng `OpenAPI 3.1` tự sinh mã kết hợp việc dùng chung Store trên Desktop và chuẩn hóa `100% KztekComponentAvalonia` (Rule R9) trên `.NET 8` Android/iOS đảm bảo mọi tính năng mới trong tương lai đều đồng bộ nhất quán trên cả 5 bề mặt ứng dụng với chi phí bảo trì thấp nhất.
4. **An toàn Vốn đầu tư Điều hành:** Cơ chế giải ngân theo 4 cổng `G0 → G3` và quỹ dự phòng `156 MD` tách bạch giúp Ban Điều hành kiểm soát hoàn toàn tiến độ theo từng chu kỳ 2 tuần, triệt tiêu rủi ro trượt dự án kéo dài không lối thoát.

### 7.2. Đánh đổi Có Chủ đích & Biện pháp Giảm thiểu (Trade-offs & Active Mitigations)
1. **Đánh đổi 2 tuần đầu tiên (`Sprint 0`) không có tính năng thương mại mới:** Toàn bộ 4 Squads (`80 MD`) phải dồn lực vá an ninh, khôi phục upload `/portal`, chuẩn hóa Design Tokens và dựng cổng CI.
   - *Giảm thiểu:* Đây là khoản đầu tư bắt buộc có ROI bảo vệ rủi ro cao nhất; ngay sau Tuần 2, tốc độ phát triển ở `Wave 1–3` sẽ tăng vọt nhờ không còn bị lỗi kiểu TypeScript và xung đột God-Components cản trở.
2. **Yêu cầu năng lực kỹ thuật cao ở đội ngũ C# Avalonia Mobile & Hạ tầng Kép:** Duy trì đồng thời 2 adapter (`Redis/BullMQ` và `PG LISTEN/pg-boss`) cũng như tối ưu Skia/SQLite trên Android/iOS đòi hỏi kỹ năng Senior vững vàng.
   - *Giảm thiểu:* Tổ chức Workshop chuẩn hóa `KztekComponentAvalonia` & §20.4 ngay trong Tuần 2, áp dụng cơ chế làm việc cặp đôi `Buddy Pairing` (`Bus Factor ≥ 2`) trong Squad 1 & Squad 3, và chạy `Contract Test Matrix` tự động trên GitHub Actions cho cả 2 profile hạ tầng sau mỗi PR.
3. **Phụ thuộc thời gian xét duyệt hành chính từ đối tác Apple & Zalo (`RISK-EM-05`):**
   - *Giảm thiểu:* Kích hoạt thủ tục pháp lý đăng ký Apple Developer và mẫu tin `Zalo ZNS` ngay từ đầu `Sprint 1` (sớm trước `8–10 tuần` so với mốc tích hợp `Wave 2`), song song sử dụng `Mock ZNS Provider` và `Avalonia Headless` để không làm chậm dù chỉ 1 ngày code của kỹ sư.

---

## 8. Phân Công Trách Nhiệm Thực Thi Theo Hệ Thống Chỉ Huy (`Chain-of-Command Execution Matrix`)

Tuân thủ nghiêm ngặt quy tắc phân cấp chỉ huy của KZTEK (CTO chỉ giao nhiệm vụ trực tiếp xuống cấp Quản lý `L2` và định hướng giám sát các Trưởng nhóm `L3`, tuyệt đối không nhảy cấp giao việc lẻ xuống `L4/L5`), trách nhiệm thực thi `ADR-002` được ấn định như sau:

| Vai Trò Chỉ Huy | Cấp Bậc | Trách Nhiệm Thực Thi Trọng Tâm & Đầu Ra Cam Kết Trước CTO |
|---|---|---|
| **`@engineering-manager`** | `L2 — Management` *(Báo cáo trực tiếp CTO)* | **Tổng Chỉ huy Thực thi Chương trình:** Điều phối tổng thể 4 Squads (`12` nhân sự) trong trần `1.196 Net MD`; kiểm soát chặt quỹ dự phòng `156 MD`; kích hoạt mua sắm thiết bị Lab Mobile & máy chủ GPU `Ollama` đúng hạn; chủ trì họp nghiệm thu `Gate G0 → G3` và báo cáo tiến độ Burn-up / Rủi ro hàng tuần lên CTO. |
| **`@product-manager`** | `L2 — Management` *(Báo cáo trực tiếp CTO)* | **Chủ sở hữu Chiến lược Sản phẩm & Giá trị Thương mại:** Bảo vệ biên giới phạm vi `12 Epics` và `Non-Goals`; thực thi kỷ luật `Sprint Scope Lock` và `Modular Feature Flags` chống phình đại giao diện; phối hợp cùng BA nghiệm thu nghiệp vụ `US-001..012` và chuẩn bị gói định giá thương mại theo từng Wave. |
| **`@project-manager`** | `L3 — Lead` *(Báo cáo EM)* | **Điều phối Tiến độ & Đường găng Liên Ứng dụng:** Mở tuần tự 11 gói kế hoạch thực thi `PLAN-01 → PLAN-11` từ ngày mai theo chuẩn `Rule R12`; giám sát hàng ngày 5 mắt xích đường găng và SLA bàn giao hợp đồng giữa các Squads (`DEP-01..06`); chủ trì thủ tục hành chính sớm cho Apple Developer & `Zalo ZNS`. |
| **`@tech-lead`** | `L3 — Lead` *(Báo cáo EM)* | **Kiến trúc sư Trưởng & Chốt chặn Kỹ thuật:** Chủ trì thiết kế chi tiết PostgreSQL 17, Dual-Mode Bus/Outbox, `OpenAPI 3.1` Codegen, `Sovereign AI Egress Guard` và `FieldPolicyGuard`; thực thi `Two-Eyes Code Review` + `security-audit-stride` trên mọi PR trọng yếu; cưỡng chế tuân thủ `100%` Rule R9 (`KztekComponentAvalonia` / `KztekComponent`) & §20.4. |
| **`@qa-lead`** | `L3 — Lead` *(Báo cáo EM)* | **Tổng Kiểm soát Chất lượng & Quyền Phủ quyết `VETO` (Rule R5):** Xây dựng và vận hành hệ thống kiểm thử tự động `Playwright`, `Avalonia.Headless.XUnit`, tải `k6 1.000 CCU` và kịch bản mất sóng hầm B3 `4 giờ`; điều phối nhánh `UX-UI Reflection` (kiểm định Rule R14 Light/Dark/Solar) và `Documentation Reviewer` (kiểm định 17 tài liệu SDLC chuẩn R13/R15). |
| **`@devops-lead`** | `L3 — Lead` *(Báo cáo EM)* | **Chủ trì Hạ tầng, CI/CD & Đóng gói Thương mại:** Sửa dứt điểm lỗi Docker ở `Sprint 0`; cài đặt 6 chốt ngắt mạch `KS-01..06` lên GitHub Actions; đóng gói 2 profile Docker Compose (`Appliance` & `HA Cluster`), dựng máy chủ GPU `Ollama` nội bộ, ký số bộ cài `.msi/.exe/.apk/.ipa` và diễn tập khôi phục CSDL định kỳ. |

---

## 9. Lịch Review Định Kỳ Cấp Điều Hành (`Executive Governance Cadence`)

- **Báo cáo Trạng thái Khẩn `Wave 0` (Daily Digest):** `17:00` hàng ngày từ `2026-12-07` đến `2026-12-18` cho tới khi khóa sạch `5/5` lỗ hổng `Critical:`.
- **Hội đồng Nghiệm thu `Gate G0` (Mở khóa Wave 1):** **Ngày `2026-12-18`** *(Tuần 2)*.
- **Hội đồng Nghiệm thu `Gate G1` (Chốt Core Parity `< 50ms` & Mobile Avalonia chuẩn R9 — Mở khóa Wave 2):** **Ngày `2027-02-12`** *(Tuần 10)*.
- **Hội đồng Nghiệm thu `Gate G2` (Chốt Field Offline hầm B3, Gantt & Zalo ZNS CSAT — Mở khóa Wave 3):** **Ngày `2027-04-09`** *(Tuần 18)*.
- **Hội đồng Nghiệm thu Xuất xưởng Thương mại `Gate G3 (Work OS 3.0 GA)`:** **Ngày `2027-06-04`** *(Tuần 26)*.
- **Đánh giá Hậu kiểm Thương mại & Tải Hạ tầng Quý 3/2027:** **Ngày `2027-09-30`** *(3 tháng sau GA — đối chiếu bộ chỉ số Bắc Đẩu `NSM`, tỷ lệ `DAU/MAU ≥ 80%` và `CSAT ≥ 4.7/5.0`)*.

---

## 10. Ký Duyệt Cấp Điều Hành (Executive Sign-off)

- **Người phê duyệt & Ban hành:** **Chief Technology Officer — CTO (L1 — Executive)**
- **Phán quyết cuối cùng:** **PHÊ DUYỆT CHÍNH THỨC PHƯƠNG ÁN C (`APPROVED WITH MANDATORY GATES G0 → G3 & KILL-SWITCHES KS-01 → KS-06`)**
- **Ngân sách được cấp phép:** **`1.040 Man-Days` Thực thi Trực tiếp + `156 Man-Days` Quỹ Dự phòng Rủi ro = `1.196 Net Man-Days` (`26 Tuần / 4 Squads`)** + **Ngân sách Trang bị Phòng Lab Mobile & Máy chủ GPU `Ollama` Nội bộ**
- **Ngày ký ban hành:** **`2026-12-04`**
