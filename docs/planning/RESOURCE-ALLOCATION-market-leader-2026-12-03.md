# KẾ HOẠCH PHÂN BỔ NGUỒN LỰC KỸ THUẬT, ƯỚC LƯỢNG CÔNG SỐ ĐA CHIỀU & MA TRẬN ƯU TIÊN ĐẦU TƯ — KZTEK WORK OS 3.0

- **Mã tài liệu:** `RESOURCE-ALLOCATION-market-leader-2026-12-03`
- **Phiên bản:** `v1.0` — Trình CTO Thẩm Định Chiến Lược & Chuyển Giao Lập Master Plan Đa Ứng Dụng
- **Ngày ban hành:** `04/12/2026`
- **Người lập:** `Engineering Manager (L2 — Management)`
- **Cấp phê duyệt & điều phối tiếp theo:** `CTO (L1 — Bước 2.3)` • `Project Manager (L3 — Bước 2.2)`
- **Hồ sơ đầu vào liên thông:**
  - `docs/prd/PRD-market-leader-strategy-2026-12-03.md` *(Bước 1.1 — Product Manager)*
  - `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` *(Bước 1.2 — Business Analyst)*
  - `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` *(Bước 1.3 — UI/UX Designer)*
  - `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md` *(Bước 1.4 — Tech Lead)*
- **Mức độ ưu tiên chương trình:** `P1` *(Chiến lược Đột phá Top 1 Thị trường; riêng Wave 0 mang mức ưu tiên `P0` Chốt chặn An ninh & Khắc phục Hồi quy)*

---

## 1. Tóm Tắt Điều Hành & Quyết Định Đầu Tư Cấp Quản Lý Kỹ Thuật (Executive Resource Summary)

Trên cơ sở tổng hợp kết quả kiểm toán thực chiến mã nguồn tháng `12/2026` từ UI/UX Designer (Bước 1.3) và Tech Lead (Bước 1.4) cùng khung `12 Epics` nghiệp vụ (`EPIC-01 → EPIC-12`, `BR-01 → BR-18`, `EC-01 → EC-12`) từ Product Manager & Business Analyst (Bước 1.1–1.2), **Engineering Manager** xác lập phương án huy động nguồn lực, định biên tổ chức **4 Squads đa chức năng** và lộ trình giải ngân công số trong **26 tuần (6,5 tháng = 13 Sprints hai tuần)** nhằm đưa hệ sinh thái **KZTEK Work Management** từ phiên bản `v2.4` vươn lên vị thế **KZTEK Work OS 3.0 — Nền tảng Quản trị Công việc, Hiện trường & Dịch vụ Khách hàng Tự chủ AI Số 1 Thị trường**.

### 1.1. Năm Quyết Định Điều Phối Trọng Tâm Của Engineering Manager

1. **Thiết lập bắt buộc `Wave 0 (Hardening & Parity Gate — 2 tuần / Sprint 0, 80 Man-Days)` làm chốt chặn tiên quyết trước khi mở rộng tính năng:** Tuyệt đối không cho phép đội ngũ lao vào code tính năng mới khi còn tồn tại **5 điểm nghẽn `Critical:` đã xác nhận `file:line`** (lỗ hổng `POST /api/attachments` không kiểm tra phiên tại `src/app/api/attachments/route.ts:95-114`; hồi quy vỡ upload ảnh của khách hàng trên `/portal` trả mã `401` tại `src/app/api/upload/route.ts:132-135`; lỗ hổng Stored XSS qua liên kết `[nhãn](javascript:...)` tại `src/components/ui/rich-markdown.tsx:194-209`; lỗ hổng RCE giao thức Electron `shell.openExternal` kèm `sandbox: false` tại `desktop/main.js:46,60-65`; lỗi ngầm Docker Healthcheck gọi `wget` không tồn tại trên ảnh `node:20-bookworm-slim` tại `docker-compose.yml:63`), đồng thời phủ `withApiAuth` lên đủ `57/61` API routes còn thiếu, sửa dứt điểm lỗi tương phản Light Mode (`--accent-hover: #FFAA80` → `#D94814` đạt `4.62:1`, chữ trắng tàng hình tại `ticket-drawer.tsx:389`), đồng bộ lớp `.dark` trong `theme-context.tsx:36` và dựng cổng kiểm tra CI (`tsc --noEmit` gỡ `ignoreBuildErrors: true`, Vitest, Playwright).
2. **Định biên tinh nhuệ `12 Nhân sự` (`11.5 FTE` Kỹ thuật trực tiếp + `0.5 FTE` Project Manager điều phối):** Tổ chức thành **4 Squads chuyên trách liên thông** tạo ra tổng công suất gộp `1.495 Gross Man-Days` trong `26 tuần` (`130 ngày làm việc`). Áp dụng hệ số tập trung chuẩn công nghiệp **`Focus Factor = 80%`**, công suất ròng khả dụng đạt **`1.196 Net Man-Days`**, được phân bổ gồm **`1.040 Man-Days` thực thi trực tiếp** (`Wave 0 + 12 Epics`) và **`156 Man-Days` quỹ dự phòng rủi ro (`+15.0% Contingency Reserve`)** do Engineering Manager trực tiếp kiểm soát.
3. **Giữ đúng trọng tâm đầu tư theo phạm vi chiến lược đã chốt:** Nhóm ứng dụng lõi **`A1 Web App Core` (`510 MD` — `49.0%`) + `A2 Mobile Responsive Web PWA` (`88 MD` — `8.5%`) chiếm tổng cộng `598 / 1.040 Man-Days` (`57.5%`)**, đóng vai trò trái tim dữ liệu và chuẩn mực trải nghiệm `< 50ms`; từ đó lan tỏa hợp đồng kiểu dữ liệu tự động `OpenAPI 3.1` sang **`A4 Native Mobile C# Avalonia` (`182 MD` — `17.5%`)**, **`A3 Desktop Workstation` (`130 MD` — `12.5%`)** và **`A5 Customer Ticket Portal 2.0` (`130 MD` — `12.5%`)**.
4. **Tính đủ 100% chi phí trả nợ kiến trúc giao diện và hạ tầng kép (Không ước lượng thiếu nợ ngầm):** Đã hạch toán đầy đủ công số giải phẫu **5 God-Components Web** (`users/page.tsx`, `app-shell.tsx`, `task-dialog.tsx`, `settings/page.tsx`, `board-view.tsx` dài `1.515–2.297` dòng), xây dựng **Dual-Mode Infrastructure Adapters** (`Redis Pub/Sub + BullMQ` cho Cloud HA song hành cùng `PostgreSQL LISTEN/NOTIFY + pg-boss SKIP LOCKED` cho máy chủ On-Premise đơn lẻ không cần cài thêm dịch vụ rời), và bố trí **2 kỹ sư Senior C# .NET 8 Avalonia chuyên sâu** nắm vững thư viện nội bộ **`KztekComponentAvalonia` (Rule R9)** cùng quy tắc phân rã **6 nhóm `UserControl` độc lập (§20.4, `GOTCHAS G009/G012/G018`)**.
5. **Kỷ luật bàn giao cuốn chiếu theo 4 Làn sóng (`Wave 0 → Wave 3`) gắn với 4 Cổng Nghiệm thu Cứng (`Gate G0 → Gate G3`):** Mỗi làn sóng đều tạo ra gói sản phẩm có thể thương mại hóa và kiểm chứng độc lập, bảo vệ bởi quyền phủ quyết `VETO` của QA Lead (Rule R5), cổng thẩm định trực quan `UX-UI Reflection` (Rule R14) và cổng kiểm định đủ bộ **17 tài liệu SDLC chuẩn KZTEK** (Rule R13 & R15).

### 1.2. Bảng Tổng Hợp Các Chỉ Số Nguồn Lực Cốt Lõi Toàn Chương Trình

| Chỉ tiêu Quản trị Nguồn lực | Giá trị Định biên Chốt | Cơ sở Tính toán & Ý nghĩa Điều hành Thực tế |
|---|---|---|
| **Tổng thời gian lộ trình chuẩn** | **26 Tuần (6,5 Tháng)** | Chia thành `13 Sprints` (mỗi Sprint `2 tuần = 10 ngày làm việc`): `Wave 0 (2w)` → `Wave 1 (8w)` → `Wave 2 (8w)` → `Wave 3 (8w)`. |
| **Quy mô đội ngũ tham gia** | **12 Nhân sự (11.5 FTE Kỹ thuật + 0.5 FTE PJM)** | Gồm `11` nhân sự kỹ thuật toàn thời gian (`100%`), `01` UI/UX Designer (`50%`) và `01` Project Manager (`50%` quản trị tiến độ chương trình). |
| **Tổng công suất gộp (`Gross Capacity`)** | **1.495,0 Gross Man-Days** | Tính trên đội ngũ thực thi kỹ thuật: `11.5 FTE × 130 ngày làm việc = 1.495 Man-Days`. |
| **Hệ số tập trung (`Velocity Focus Factor`)** | **80% (`0.80`)** | Khấu trừ `20%` thời gian họp Sprint, đào tạo chéo, review PR định kỳ, hỗ trợ vận hành v2.4 và nghỉ phép tiêu chuẩn. |
| **Tổng công suất ròng (`Net Capacity`)** | **1.196,0 Net Man-Days** | `1.495 × 0.80 = 1.196 Man-Days` (`92 Net Man-Days / Sprint 2 tuần`). |
| **Nỗ lực thực thi trực tiếp (`Planned Effort`)** | **1.040,0 Man-Days (`52.0 Person-Months`)** | Phân bổ trực tiếp cho `WP-00 (Wave 0)` và `12 Epics (EPIC-01 → EPIC-12)` trên đủ 7 chuyên môn và 5 bề mặt ứng dụng. |
| **Quỹ dự phòng rủi ro (`Contingency Buffer`)** | **156,0 Man-Days (`+15.0%` trên Effort)** | `1.196 − 1.040 = 156 Man-Days` (dành xử lý phát sinh thiết bị Android/iOS thực tế, tinh chỉnh AI RAG nội bộ và di trú dữ liệu lớn). |

---

## 2. Cơ Cấu Tổ Chức Đội Ngũ Kỹ Thuật & Định Biên Chuyên Môn (Squad & Specialty Topology)

Để tránh điểm nghẽn phụ thuộc chéo khi phát triển đồng thời 5 bề mặt ứng dụng (`A1 → A5`), đội ngũ kỹ thuật được tổ chức theo mô hình **4 Squads Đa Chức Năng Chuyên Trách (`Cross-Functional Feature/Platform Squads`)** đặt dưới sự điều phối thống nhất của Engineering Manager và chuẩn kiến trúc chung của Tech Lead.

![Hình 1: Cơ cấu tổ chức 4 Squads đa chức năng, tầng quản trị chương trình và phương trình cân đối công suất 1.196 Net Man-Days](images/squad-topology-and-governance.png)

### 2.1. Bảng Định Biên Nhân Sự, Cấp Bậc, Tỷ Lệ Tham Gia & Phạm Vi Trách Nhiệm

| Squad Phụ Trách | Vai Trò & Cấp Bậc (KZTEK Chain) | Số Lượng | Tỷ Lệ (`FTE`) | Công Suất Ròng (`26w`) | Trách Nhiệm Kỹ Thuật & Bề Mặt Chuyên Trách Trọng Tâm |
|---|---|---:|---:|---:|---|
| **Tầng Quản trị Chương trình** | **Project Manager** (`L3 — Lead`) | 01 | `50%` (`0.5`) | *Quản trị (52 MD)* | Lập Master Plan đa ứng dụng, điều phối 13 Sprints, kiểm soát đường găng liên Squad, theo dõi Burn-up và báo cáo tuần cho EM/CTO *(tách riêng khỏi quỹ code `1.196 MD`)*. |
| **Squad 1: Core Platform, Data & Sovereign AI** | **Tech Lead / Principal Architect** (`L3 — Lead`) | 01 | `100%` (`1.0`) | `104 MD` | Chủ trì kiến trúc PostgreSQL 17 (`ltree`, `DAG`, `Outbox`), Dual-Mode Bus (`Redis` ↔ `PG LISTEN`), `FieldPolicyGuard`, kiểm soát `OpenAPI 3.1` và duyệt PR cuối (`Two-Eyes`). |
| **Squad 1: Core Platform, Data & Sovereign AI** | **Senior Backend & Systems Dev** (`L4 — Senior IC`) | 01 | `100%` (`1.0`) | `104 MD` | Phủ `withApiAuth` 61 routes, `Scoped Upload Token`, `BullMQ`/`pg-boss` workers, `TimeLog`, `SLA Engine`, `Custom Workflows`, `2FA/OIDC/LDAP SSO` và `SecurityAuditLog`. |
| **Squad 1: Core Platform, Data & Sovereign AI** | **Senior AI & Data Engineer** (`L4 — Senior IC`) | 01 | `100%` (`1.0`) | `104 MD` | Wave 0–1 xây FTS tiếng Việt (`unaccent + tsvector`), `OpenAPI` codegen, `Excel/Jira` I/O; Wave 2–3 chủ trì `IAIProviderAdapter`, `Ollama/vLLM`, `pgvector HNSW` RAG và `Whisper`. |
| **Squad 2: Web Core, Design System & Portal** | **Senior Frontend Dev — Perf** (`L4 — Senior IC`) | 01 | `100%` (`1.0`) | `104 MD` | Kiến trúc `Normalized Store + IndexedDB Delta Sync`, bảng ảo hóa `KzVirtualTaskGrid 60 FPS` chuẩn `Auto-Size *`, `Interactive Gantt Canvas`, `Workload Heatmap` và tách God-Components. |
| **Squad 2: Web Core, Design System & Portal** | **Senior Fullstack Web Dev** (`L4 — Senior IC`) | 01 | `100%` (`1.0`) | `104 MD` | Xây dựng `TaskInspectorDrawer`, `Project Docs Slash Editor` + `@Task` Backlinks, `Visual Automation Builder`, `Executive Portfolio & OKRs` và `Portal 2.0` (`Zalo ZNS` + `CSAT`). |
| **Squad 2: Web Core, Design System & Portal** | **Junior Frontend Developer** (`L5 — Junior IC`) | 01 | `100%` (`1.0`) | `104 MD` | Chuẩn hóa Design Tokens Light/Dark, sửa lỗi tương phản WCAG AA, `Mobile Responsive PWA (A2)` Bottom Bar & Swipe, `Saved Views`, ô `Custom Fields` và gắn đầy đủ `<kbd>` R14. |
| **Squad 2: Web Core, Design System & Portal** | **UI/UX Designer** (`L4 — Senior IC`) | 01 | `50%` (`0.5`) | `52 MD` | Đồng hành tinh chỉnh Design Tokens đa nền tảng, prototype tương tác chi tiết cho Gantt/Automation/Field Solar Mode, phối hợp nghiệm thu giao diện cùng `UX-UI Reflection`. |
| **Squad 3: Desktop & Mobile Avalonia** | **Senior C# .NET 8 Avalonia Lead** (`L4 — Senior IC`) | 01 | `100%` (`1.0`) | `104 MD` | Chuyên gia nắm vững **`KztekComponentAvalonia` (Rule R9)** & quy tắc tách **6 nhóm `UserControl` (§20.4, G012/G018)**: kiến trúc `Mobile.Core/Android/iOS`, `SQLite OfflineMutationQueue`, `Chunked Upload`. |
| **Squad 3: Desktop & Mobile Avalonia** | **Senior X-Platform Client Dev** (`L4 — Senior IC`) | 01 | `100%` (`1.0`) | `104 MD` | Cứng hóa Electron Sandbox (`A3`), hợp nhất `/desktop` 3-Pane IDE, `Global Quick-Capture` (`Ctrl+Alt+Space`), `Screen-Clipping` (`Ctrl+Alt+B`), bộ cài `NSIS/MSI` + WinForms `KztekComponent`; đồng phát triển Camera QR/GPS `SkiaWatermark` (G009) & Ký số cảm ứng trên `A4`. |
| **Squad 4: QA Automation & DevSecOps** | **QA Lead & Sec/Perf Architect** (`L3 — Lead`) | 01 | `100%` (`1.0`) | `104 MD` | Xây dựng khung `Playwright E2E`, kiểm thử tải `k6` (`1.000 CCU`), `Avalonia.Headless.XUnit`, kiểm toán `security-audit-stride` (OWASP ASVS L2) và thực thi quyền `VETO` chất lượng (Rule R5). |
| **Squad 4: QA Automation & DevSecOps** | **QA Eng & UX-UI Reflection** (`L5 / L4`) | 01 | `100%` (`1.0`) | `104 MD` | Thực thi kịch bản BDD `US-001 → US-012` trên cả 5 ứng dụng, kiểm thử trực quan Light/Dark/Field Solar theo 3 tiêu chí Rule R14, giả lập mất mạng hầm B3 `4 giờ` và đóng mở `CSAT`. |
| **Squad 4: QA Automation & DevSecOps** | **DevOps & SDLC Docs Engineer** (`L4 / L5`) | 01 | `100%` (`1.0`) | `104 MD` | Sửa `Dockerfile` slim healthcheck, thiết lập GitHub Actions CI Gate + OpenAPI Codegen, đóng gói Docker Compose Dual-Mode (`Appliance` vs `HA Cluster`) + GPU `Ollama`, duy trì đủ **17 tài liệu SDLC** chuẩn R13/R15 *(báo cáo chuyên môn lên DevOps Lead)*. |
| **TỔNG CỘNG ĐỘI NGŨ KỸ THUẬT** | **12 Nhân sự Kỹ thuật (4 Squads)** | **12** | **`11.5 FTE`** | **`1.196 MD`** | **`1.040 MD` phân bổ trực tiếp cho Wave 0 + 12 Epics; `156 MD` dự phòng rủi ro (`+15.0%`).** |

### 2.2. Nguyên Tắc Phối Hợp Liên Squad & Chống Nghẽn Cổ Chai (`Anti-Bottleneck Operating Model`)

1. **Contract-First trước mỗi Sprint (`Ngày 1–2 của Sprint`):** `Squad 1 (Core-AI)` và `Tech Lead` chốt lược đồ Zod trong `src/contracts/*` và xuất tự động đặc tả `openapi.json` ngay trong 48 giờ đầu Sprint. Nhờ đó, `Squad 2 (Web)` và `Squad 3 (Desktop/Avalonia)` sinh tự động DTO TypeScript & C# (`NSwag/Kiota`) để phát triển giao diện song song mà không phải chờ API viết xong mới ghép nối.
2. **Chia sẻ 100% Domain Components giữa `A1` và `A3`:** Mọi nâng cấp của `Squad 2` trên `KzVirtualTaskGrid`, `TaskInspectorDrawer`, `SlashWysiwygEditor` được đóng gói dạng thành phần độc lập dùng chung trực tiếp cho `/desktop` của `Squad 3`, triệt tiêu hoàn toàn chi phí bảo trì hai bản giao diện song trùng.
3. **Cơ chế Cặp Đôi Bảo Vệ Tri Thức (`Buddy Pairing` cho C# Avalonia & AI):** Trong `Squad 3`, cả 2 kỹ sư Senior đều làm việc chéo trên kho mã `KztekWorkManagement.Mobile` và `desktop/` để loại bỏ rủi ro phụ thuộc một cá nhân (`Bus Factor ≥ 2`). Tương tự trong `Squad 1`, `Senior Backend Dev` và `Senior AI & Data Engineer` review chéo toàn bộ pipeline `Outbox` và `pgvector RAG`.

---

## 3. Ước Lượng Effort Chi Tiết (`Man-Days`) Đa Chiều: Chuyên Môn × Làn Sóng × 5 Bề Mặt Ứng Dụng

![Hình 2: Biểu đồ phân bổ 1.040 Man-Days theo 4 Làn sóng, 7 Chuyên môn kỹ thuật và tỷ trọng đầu tư trên 5 bề mặt ứng dụng A1 đến A5](images/effort-breakdown-by-app-and-wave.png)

### 3.1. Bảng Bóc Tách Công Số Chi Tiết Cho `Wave 0` & `12 Epics` Theo 7 Chuyên Môn Kỹ Thuật

*Đơn vị tính: **Man-Days (`MD`)** thực thi trực tiếp (chưa cộng `15%` quỹ dự phòng rủi ro; `1 Person-Month = 20 Man-Days`). Cột cuối ghi rõ cách phân bổ công số vào từng làn sóng đối với các Epic trải dài qua hai giai đoạn.*

| Mã Gói / Epic | Hạng Mục Thực Thi Trọng Tâm (Tổng Hợp Nghiệp Vụ, Kiến Trúc & UI/UX) | BE & PG17 | Web & PWA UI | Desktop (`A3`) | Mobile C# (`A4`) | AI & RAG | QA & Sec | DevOps & Docs | **Tổng (`MD`)** | Phân Kỳ Làn Sóng (`W0 → W3`) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **WP-00** | **Wave 0 — Chốt chặn An ninh, Khôi phục Upload `/portal`, Auth 61 Routes, Tokens & Tách God-UI gốc:** Khóa `POST /api/attachments`, Scoped Token `POST /api/upload/public`, chặn XSS `RichMarkdown`, bật Electron `sandbox + safeOpenExternal`, sửa Docker `healthcheck` + `chown /app/data`, dựng `middleware.ts`, gỡ `ignoreBuildErrors`, đồng bộ `.dark`, nâng cam `#D94814` & sửa chữ trắng `ticket-drawer`, khởi tách khung `app-shell`/`users`. | 18 | 24 | 6 | 6 | 0 | 14 | 12 | **80** | `W0: 80` |
| **EPIC-01** | **Phân cấp 4 Tầng (`ltree`) & Phụ thuộc `DAG` + Đường găng:** Mở rộng `parentId`, `hierarchyPath ltree`, nâng cấp `Subtask` đủ trường, cuộn tiến độ tự động loại trừ `CANCELLED`, kiểm tra chu trình `DFS < 15ms` và tính `Critical Path`. | 20 | 18 | 4 | 6 | 0 | 10 | 4 | **62** | `W1: 62` |
| **EPIC-02** | **Đa Góc Nhìn `< 50ms` & `Slide-Over Drawer`:** Bộ đệm `IndexedDB Delta Sync`, `UnifiedViewSwitcher`, `KzVirtualTaskGrid Auto-Size *` + `Bulk Edit` + `Undo 8s`, `TaskInspectorDrawer` (tách hoàn chỉnh `task-dialog`/`board-view`), `Swimlanes`, `Mobile PWA Bottom Bar/Swipe` (`W1`); `Interactive Gantt Canvas` + `Auto-Schedule` + `Baseline`, `Calendar 2 chiều`, `Workload Heatmap` (`W2`). | 18 | 62 | 8 | 0 | 0 | 18 | 6 | **112** | `W1: 68` • `W2: 44` |
| **EPIC-03** | **Time Tracking, Đồng hồ Đơn phiên & `Timesheet` Khóa sổ:** Bảng `TimeLog` (`Partial Unique Index` 1 phiên chạy toàn hệ thống), bấm giờ Header/Mobile/Desktop, ma trận `Weekly Timesheet` phê duyệt khóa sổ và hạch toán `Billable Cost Rate`. | 16 | 20 | 6 | 8 | 0 | 10 | 4 | **64** | `W2: 64` |
| **EPIC-04** | **Động cơ `SLA`, Việc Định kỳ & `No-Code Automation Builder`:** Lịch làm việc trừ ngày lễ VN (`WorkingCalendar`), leo thang cảnh báo `SLA` `75% / 100%`, `Recurring Tasks` (`W2`); trình dựng trực quan `When – If – Then`, `12` mẫu dựng sẵn và chốt chặn chống lặp `hopCount ≤ 3` (`W3`). | 24 | 24 | 0 | 0 | 0 | 12 | 6 | **66** | `W2: 26` • `W3: 40` |
| **EPIC-05** | **Kho Tri thức Dự án (`Project Docs / SOP Wiki`) Liên kết 2 Chiều:** Cây tài liệu đa cấp, trình soạn thảo khối `Slash Editor`, nhúng thẻ `@Task` sống, quét chọn văn bản tạo Task kèm `Backlink`, lịch sử phiên bản, xuất `.docx/.pdf` và gói đọc `SOP` ngoại tuyến. | 14 | 26 | 4 | 6 | 0 | 8 | 4 | **62** | `W2: 62` |
| **EPIC-06** | **Trợ lý `Sovereign AI Copilot` (`Cloud + Ollama LAN` & RBAC Vector RAG):** Lớp `IAIProviderAdapter`, chốt chặn `0-byte Egress` cho `Ollama/vLLM`, bảng `AiDocumentChunk pgvector HNSW` tiền lọc SQL theo quyền `FieldPolicyGuard`, `AI Ticket Triage`, lọc tự nhiên `Ctrl+K`, bóc tách `WBS`, dự báo rủi ro Sprint, `Whisper Voice-to-Task`, `CircuitBreaker 8s` & `Preview Diff`. | 14 | 18 | 4 | 8 | 48 | 14 | 8 | **114** | `W3: 114` |
| **EPIC-07** | **Đồng bộ Trạm `Desktop Workstation` & Đặc quyền Hệ điều hành:** Xóa state rời trong `/desktop`, hợp nhất `3-Pane Multi-Tab IDE` dùng chung Store/SSE/Inspector (`W1`); phím tắt toàn cục `Ctrl+Alt+Space` (`Quick-Capture`), `Ctrl+Alt+B` (`Screen-Clipping Annotator`), `Floating Timer`, đóng gói `NSIS/MSI` & trình cấu hình WinForms chuẩn `KztekComponent` (`W3`). | 6 | 12 | 34 | 0 | 0 | 10 | 8 | **70** | `W1: 30` • `W3: 40` |
| **EPIC-08** | **Tái kiến trúc `Native Mobile C# Avalonia` (`.NET 8`, Rule R9 & Công cụ Hiện trường):** Tách 4 projects (`Core/Android/iOS/Windows`), chuyển 100% sang `KztekComponentAvalonia` (R9), phân rã 6 `UserControl` (§20.4, G012/G018), `MyWorkView`, sửa 2 API `404/405` (`W1`); `SQLite OfflineMutationQueue`, `Chunked Resumable Upload`, quét `QR`, đóng dấu ảnh `Skia GPS Watermark` (G009) & ký số nghiệm thu PDF (`W2`). | 14 | 4 | 0 | 68 | 4 | 16 | 8 | **114** | `W1: 54` • `W2: 60` |
| **EPIC-09** | **Customer Ticket Portal 2.0 (`SLA`, `Zalo ZNS`, `CSAT` & `B2B Portal`):** Đồng bộ tự động 2 chiều `Task ↔ CustomerTicket` và chuyển `TicketDrawer` sang ngăn kéo trượt phải (`W1`); thanh tiến trình 5 bước nối liền, đồng hồ `SLA` kép, gửi biên bản nghiệm thu qua `Zalo ZNS`, chấm `CSAT 1–5 sao` (tự `REOPEN` khi `≤ 2 sao`), tài khoản `B2B` & kho `Public FAQ` (`W2`). | 18 | 22 | 0 | 0 | 4 | 10 | 4 | **58** | `W1: 18` • `W2: 40` |
| **EPIC-10** | **Trung tâm Chỉ huy Danh mục (`Executive Portfolio`), `OKRs` & Điều phối Tải trọng:** Bảng tổng hợp sức khỏe `100+` dự án (`GREEN / AMBER / RED`), cây mục tiêu `Company OKRs` tự động cuộn từ dự án/Epic, bản đồ nhiệt công suất nhân sự toàn công ty và xuất báo cáo giao ban 1 chạm. | 16 | 26 | 2 | 2 | 0 | 8 | 4 | **58** | `W3: 58` |
| **EPIC-11** | **`Custom Fields JSONB`, Quy trình Mẫu Ngành, `Git PR` & `Excel/Jira` I/O:** Tìm kiếm toàn văn tiếng Việt bỏ dấu (`unaccent + tsvector`), sinh DTO `OpenAPI 3.1` và nhập/xuất 2 chiều `Excel/CSV` (`W1`); trường động `JSONB GIN`, `4` mẫu quy trình ngành + `Status Migration Wizard`, Webhook `GitHub/GitLab` và công cụ di trú từ `Jira/Trello/Asana` (`W2`). | 24 | 24 | 2 | 0 | 0 | 10 | 4 | **64** | `W1: 30` • `W2: 34` |
| **EPIC-12** | **Hạ tầng Kép Đa Chế Độ, `Field-Level RBAC`, `2FA/SSO` & `Audit Log`:** Kiến trúc kép `IRealtimeBus` (`Redis Pub/Sub` ↔ `PG LISTEN/NOTIFY`) + `TransactionalOutbox` (`BullMQ` ↔ `pg-boss`) + `Digest Coalescer`, hòa giải xung đột `Field-Level Merge` và `S3/MinIO Adapter` (`W1`); che trường nhạy cảm `FieldPolicyGuard`, `TOTP 2FA`, `OIDC/SAML/LDAP SSO` & `SecurityAuditLog` bất biến (`W3`). | 44 | 16 | 4 | 4 | 0 | 18 | 30 | **116** | `W1: 58` • `W3: 58` |
| **TỔNG (`MD`)** | **Toàn bộ Chương trình Thực thi Trực tiếp (`Wave 0 + 12 Epics`)** | **246** | **296** | **74** | **108** | **56** | **158** | **102** | **1.040** | **`W0:80 • W1:320 • W2:330 • W3:310`** |
| **TỶ TRỌNG** | **Cơ cấu phần trăm nỗ lực theo chuyên môn kỹ thuật (`% / 1.040 MD`)** | **23.7%** | **28.5%** | **7.1%** | **10.4%** | **5.4%** | **15.2%** | **9.8%** | **100.0%** | **Cộng thêm `+156 MD` Dự phòng = `1.196 MD`** |

### 3.2. Bảng Cân Đối Công Số Theo Từng Làn Sóng (`Wave 0 → Wave 3`) & Quỹ Dự Phòng Rủi Ro

| Làn Sóng Triển Khai | Khung Thời Gian | BE & PG17 | Web & PWA UI | Desktop (`A3`) | Mobile C# (`A4`) | AI & RAG | QA & Sec | DevOps & Docs | **Effort Trực Tiếp** | **Dự Phòng Rủi Ro** | **Tổng Công Suất Ròng** |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Wave 0: Hardening & Parity Gate** | Tuần 1–2 (`Sprint 0`) | 18 | 24 | 6 | 6 | 0 | 14 | 12 | **80 MD** | `12 MD (15.0%)` | **92 MD** |
| **Wave 1: Core Competitive Parity** | Tuần 3–10 (`Sprint 1–4`) | 80 | 96 | 24 | 40 | 0 | 47 | 33 | **320 MD** | `48 MD (15.0%)` | **368 MD** |
| **Wave 2: Omnichannel & Field Moat** | Tuần 11–18 (`Sprint 5–8`) | 84 | 100 | 14 | 50 | 8 | 52 | 22 | **330 MD** | `38 MD (11.5%)` | **368 MD** |
| **Wave 3: Sovereign AI & Executive OS** | Tuần 19–26 (`Sprint 9–12`) | 64 | 76 | 30 | 12 | 48 | 45 | 35 | **310 MD** | `58 MD (18.7%)` | **368 MD** |
| **TỔNG CỘNG TOÀN CHƯƠNG TRÌNH** | **26 Tuần (`13 Sprints`)** | **246** | **296** | **74** | **108** | **56** | **158** | **102** | **1.040 MD** | **156 MD (`15.0%`)** | **1.196 MD** |

> **Giải trình kỹ thuật về phân bổ Quỹ dự phòng (`156 MD`):** Ở `Wave 3`, Engineering Manager chủ động nâng quỹ dự phòng lên `58 MD` (`18.7%` nỗ lực trực tiếp) nhằm hấp thụ biến thiên thực tế khi tích hợp đa máy chủ danh bạ doanh nghiệp (`LDAP / Active Directory / SAML`) và hiệu chỉnh độ chính xác truy xuất `pgvector Hybrid RAG` tiếng Việt trên các dòng GPU nội bộ khác nhau của khách hàng On-Premise.

### 3.3. Bảng Tổng Hợp Tỷ Trọng Đầu Tư Theo 5 Loại Ứng Dụng (`A1 → A5`)

Bảng dưới đây quy chiếu toàn bộ `1.040 Man-Days` (bao gồm cả công số Backend API, CSDL, AI, Kiểm thử và Đóng gói phục vụ trực tiếp cho từng bề mặt) sang **5 Loại Ứng Dụng mục tiêu**, làm cơ sở ngân sách trực tiếp để **Project Manager (Bước 2.2)** lập kế hoạch chi tiết theo 3 trục *Tính năng – UI – UX* cho từng ứng dụng:

| Mã Bề Mặt | Loại Ứng Dụng & Công Nghệ Nền Tảng | Wave 0 (`MD`) | Wave 1 (`MD`) | Wave 2 (`MD`) | Wave 3 (`MD`) | **Tổng Đầu Tư (`MD`)** | **Tỷ Trọng (`%`)** | Vai Trò Chiến Lược & Hạng Mục Trọng Điểm Nhận Đầu Tư |
|---|---|---:|---:|---:|---:|---:|---:|---|
| **`A1`** | **Web App Core** (`Next.js 16 App Router` + Lõi API/DB/AI trung tâm) | 42 | 156 | 146 | 166 | **510 MD** | **49.0%** | **Trọng tâm cốt lõi số 1:** Nắm giữ 6 góc nhìn `< 50ms`, cây WBS 4 tầng + `DAG`, `Slide-Over Drawer`, `Gantt Canvas`, `Timesheet`, `Docs Wiki`, `Automation Builder`, `Sovereign AI Copilot` và `Executive Portfolio`. |
| **`A2`** | **Mobile Responsive Web** (`Zero-Install Companion PWA`) | 8 | 34 | 30 | 16 | **88 MD** | **8.5%** | **Trọng tâm cốt lõi số 2 (`A1 + A2 = 57.5%`):** Thanh điều hướng đáy 5 nút vùng ngón cái, cử chỉ vuốt ngang thẻ, `Vertical Agenda Timeline`, gọi nhanh `tel:/Zalo` 1 chạm và `Web Push VAPID`. |
| **`A3`** | **Desktop Workstation** (`/desktop` 3-Pane IDE + `Electron` & `WinForms`) | 10 | 42 | 24 | 54 | **130 MD** | **12.5%** | **Trạm điều hành năng suất cao:** Cứng hóa Electron Sandbox, hợp nhất Store/SSE 3 khung đa tab, phím tắt toàn hệ điều hành `Ctrl+Alt+Space` / `Ctrl+Alt+B`, `Floating Timer` và bộ cài `NSIS/MSI` + WinForms `KztekComponent`. |
| **`A4`** | **Native Mobile App** (`C# .NET 8 Avalonia` — Android / iOS / Windows) | 8 | 62 | 80 | 32 | **182 MD** | **17.5%** | **Vũ khí tác chiến công trường độc tôn:** Chuẩn hóa 100% `KztekComponentAvalonia` (Rule R9), tách 6 `UserControl` (§20.4), `SQLite OfflineMutationQueue`, `Chunked Upload`, quét `QR`, đóng dấu ảnh `GPS` và ký nghiệm thu cảm ứng. |
| **`A5`** | **Customer Ticket Portal 2.0 & Omnichannel Connectors** | 12 | 26 | 50 | 42 | **130 MD** | **12.5%** | **Cầu nối dịch vụ khách hàng khép kín:** Khôi phục upload `Scoped Token`, đồng bộ 2 chiều `Ticket ↔ Task`, đồng hồ `SLA` kép, nghiệm thu `Zalo ZNS`, khảo sát `CSAT` tự mở lại phiếu, `Public FAQ`, `AI Smart Deflection` & `Git Webhook`. |
| **TỔNG** | **Hệ Sinh Thái Hợp Nhất KZTEK Work OS 3.0 (5 Bề Mặt)** | **80** | **320** | **330** | **310** | **1.040 MD** | **100.0%** | **Đảm bảo tính nhất quán 100% dữ liệu, phân quyền và ngôn ngữ thiết kế xuyên suốt cả 5 ứng dụng.** |

---

## 4. Ma Trận Ưu Tiên Đầu Tư RICE & Lộ Trình Bàn Giao Giá Trị 4 Giai Đoạn (`Wave 0 → Wave 3`)

### 4.1. Công Thức Định Lượng RICE Minh Bạch

Để loại bỏ hoàn toàn cảm tính khi sắp xếp thứ tự đầu tư giữa các phòng ban, mọi gói công việc được chấm điểm theo công thức chuẩn **RICE**:

- **Công thức tính:** `Điểm RICE = (Reach × Impact × Confidence) / Effort_PM`
  - **`Reach (R)` — Độ phủ người dùng:** Số lượng người dùng hoạt động và khách hàng đầu cuối chịu tác động trực tiếp mỗi quý trên quy mô tham chiếu chuẩn `1.000 Active Seats` (`450 → 1.000` người dùng).
  - **`Impact (I)` — Mức độ tác động chiến lược:** Thang chuẩn Intercom (`3.0 = Tác động sinh tử / Đột phá cốt lõi`; `2.0 = Tác động cao`; `1.0 = Tác động trung bình`).
  - **`Confidence (C)` — Độ tin cậy ước lượng:** Từ `0.80 (80%)` đến `1.00 (100%)` dựa trên mức độ rõ ràng của dẫn chứng mã nguồn `CONFIRMED file:line` từ Bước 1.3 & 1.4.
  - **`Effort_PM (E)` — Chi phí nguồn lực theo Tháng-Người:** Quy đổi chính xác `Effort_PM = Tổng Man-Days / 20`.

![Hình 3: Bảng xếp hạng điểm ưu tiên RICE cho 13 gói công việc và lộ trình thực thi đồng bộ 4 Squads qua 26 tuần kèm 4 cổng nghiệm thu G0–G3](images/rice-priority-and-squad-roadmap.png)

### 4.2. Bảng Chấm Điểm RICE & Quyết Định Phân Kỳ Thực Thi Toàn Danh Mục

| Hạng RICE | Mã Gói | Tên Gói Công Việc / Epic | Reach (`R`) | Impact (`I`) | Conf. (`C`) | Effort (`PM`) | **Điểm RICE** | Phân Loại Ma Trận Đầu Tư & Lý Do Xếp Làn Sóng (`Wave`) |
|---:|---|---|---:|---:|---:|---:|---:|---|
| **Gate #0** *(750.0)* | **WP-00** | **Chốt chặn An ninh, Upload `/portal`, Auth 61 Routes & UI Tokens** | 1.000 | 3.0 | 1.00 | 4.00 *(80 MD)* | **750.0** | **Mandatory Blocker Gate (`Wave 0`):** Dù điểm RICE xếp thứ 2 sau `EPIC-01`, được áp quyền ưu tiên tuyệt đối chạy đầu tiên để khóa 5 lỗ hổng/hồi quy `Critical:` và chuẩn hóa nền móng trước khi xây cao tầng. |
| **#1** | **EPIC-01** | **Phân cấp Công việc 4 Tầng (`ltree`) & Đồ thị Phụ thuộc `DAG`** | 900 | 3.0 | 0.95 | 3.10 *(62 MD)* | **827.4** | **High-Impact Quick Foundation (`Wave 1`):** Điểm RICE cao nhất toàn danh mục; mở khóa quản trị hợp đồng lớn và là điều kiện tiên quyết cho cả `List Grid`, `Gantt` lẫn `Portfolio`. |
| **#2** | **EPIC-09** | **Customer Ticket Portal 2.0 (`SLA`, `Zalo ZNS`, `CSAT` & `B2B`)** | 800 | 2.0 | 0.95 | 2.90 *(58 MD)* | **524.1** | **Commercial Differentiator (`Wave 1` Sync + `Wave 2` SLA/ZNS):** Chi phí vừa phải nhưng tạo giá trị thương mại tức thì với luồng đồng bộ 2 chiều và nghiệm thu Zalo ZNS bản địa. |
| **#3** | **EPIC-02** | **Đa Góc Nhìn `< 50ms` (`List Grid *`, `Drawer`, `Gantt`, `Workload`)** | 950 | 3.0 | 0.95 | 5.60 *(112 MD)* | **483.5** | **Core Competitive Parity (`Wave 1` List/Drawer + `Wave 2` Gantt/Cal):** Chạm tới 95% thao tác hàng ngày của PM và kỹ sư; chia 2 nhịp để bàn giao sớm `List Grid *` ngay trong tháng thứ 2. |
| **#4** | **EPIC-11** | **`Custom Fields`, Quy trình Mẫu Ngành, `Git PR` & `Excel/Jira` I/O** | 800 | 2.0 | 0.95 | 3.20 *(64 MD)* | **475.0** | **Adoption & Migration Enabler (`Wave 1` FTS/Excel + `Wave 2` WF/Git):** Xóa bỏ rào cản chuyển đổi dữ liệu từ Excel/Jira và tự động hóa luồng code R&D. |
| **#5** | **EPIC-12** | **Hạ tầng Kép (`Redis/PG`), `Field RBAC`, `2FA/SSO` & `Audit Log`** | 1.000 | 3.0 | 0.90 | 5.80 *(116 MD)* | **465.5** | **Enterprise Scale Backbone (`Wave 1` Bus/Outbox + `Wave 3` SSO/Audit):** Đặt nền `Outbox` ở Wave 1 để không mất thông báo, hoàn thiện `SSO/2FA/Audit` ở Wave 3 phục vụ đấu thầu tập đoàn lớn. |
| **#6** | **EPIC-03** | **Time Tracking, Đồng hồ Đơn phiên & Phê duyệt `Timesheet`** | 750 | 2.0 | 0.90 | 3.20 *(64 MD)* | **421.9** | **Project Financials Parity (`Wave 2`):** Cung cấp dữ liệu giờ công thực tế chính xác để nuôi báo cáo chi phí hợp đồng và `Workload`. |
| **#7** | **EPIC-05** | **Kho Tri thức Dự án (`Project Docs / SOP Wiki`) Liên kết 2 Chiều** | 700 | 2.0 | 0.90 | 3.10 *(62 MD)* | **406.5** | **Knowledge Retention (`Wave 2`):** Biến biên bản họp thành `Task` sống và cung cấp nguồn tri thức chuẩn cho cả kỹ sư hiện trường lẫn `AI RAG` ở Wave 3. |
| **#8** | **EPIC-10** | **Trung tâm Chỉ huy `Executive Portfolio`, `OKRs` & Tải trọng** | 450 | 3.0 | 0.85 | 2.90 *(58 MD)* | **395.7** | **C-Level Deal Closer (`Wave 3`):** Dù `Reach` chỉ tập trung ở nhóm Lãnh đạo/PMO, mang `Impact = 3.0` quyết định ký hợp đồng; xếp ở Wave 3 vì cần dữ liệu `WBS + TimeLog + SLA` từ Wave 1–2. |
| **#9** | **EPIC-04** | **Động cơ `SLA`, Việc Định kỳ & `No-Code Automation Builder`** | 750 | 2.0 | 0.85 | 3.30 *(66 MD)* | **386.4** | **Operational Leverage (`Wave 2` SLA/Recurring + `Wave 3` Visual Builder):** Đưa phần lõi `SLA Engine` vào chạy sớm ở Wave 2, sau đó mở giao diện kéo chọn quy tắc ở Wave 3. |
| **#10** | **EPIC-06** | **Trợ lý `Sovereign AI Copilot` (`Cloud + Ollama LAN` & RAG)** | 850 | 3.0 | 0.80 | 5.70 *(114 MD)* | **357.9** | **Strategic Unfair Moat (`Wave 3`):** Vũ khí định vị thương hiệu AI Tự chủ On-Premise; đặt ở Wave 3 sau khi kho dữ liệu `Docs`, `Ticket`, `FTS` và `FieldPolicyGuard` đã hoàn chỉnh. |
| **#11** | **EPIC-07** | **Trạm `Desktop` 3-Pane Sync, `Quick-Capture` & `Screen-Clipping`** | 600 | 2.0 | 0.90 | 3.50 *(70 MD)* | **308.6** | **Power-User Productivity (`Wave 1` Sync + `Wave 3` OS Hotkeys/MSI):** Giải quyết ngay lỗi lệch dữ liệu `/desktop` ở Wave 1; bổ sung đặc quyền cắt màn hình toàn cục và bộ cài MSI ở Wave 3. |
| **#12** | **EPIC-08** | **Native Mobile `C# Avalonia` (Rule R9, Offline, QR, GPS & Ký số)** | 650 | 3.0 | 0.85 | 5.70 *(114 MD)* | **290.8** | **Strategic Field Moat Override (`Wave 1` Core R9 + `Wave 2` Offline/GPS):** Đẩy sớm lên Wave 1–2 (không lùi xuống Wave 3) vì đây là hào sâu hiện trường độc nhất vô nhị tách biệt KZTEK khỏi Linear/Jira. |

### 4.3. Chi Tiết Giá Trị Bàn Giao & Cổng Nghiệm Thu (`Go/No-Go Gates`) Của 4 Làn Sóng

1. **Wave 0 (Tuần 1–2 | `Sprint 0` | `80 MD`): Chốt Chặn An Ninh, Khắc Phục Hồi Quy `/portal` & Chuẩn Hóa Nền Tảng**
   - ** Mục tiêu bàn giao:** Đưa hệ thống về trạng thái an toàn tuyệt đối và đồng nhất nền tảng mã nguồn.
   - **Cổng nghiệm thu `Gate G0` (Cuối Tuần 2 — Điều kiện bắt buộc để mở Wave 1):** `0` lỗ hổng `Critical/High`; upload ảnh của khách trên `/portal` qua `Scoped Public Upload Token` đạt `100% PASS`; `61/61` API routes có kiểm tra xác thực/quyền minh bạch; `tsc --noEmit` báo `0` lỗi kiểu (đã xóa `ignoreBuildErrors: true`); tương phản nút cam `#D94814` và `TicketDrawer` ở Light Mode đạt `≥ 4.5:1`; container Docker khởi chạy trạng thái `healthy` xanh.
2. **Wave 1 (Tuần 3–10 | `Tháng 1–2 / Sprint 1–4` | `320 MD`): Đạt Chuẩn Cạnh Tranh Cốt Lõi & Đồng Bộ Đa Bề Mặt (`Core Competitive Parity`)**
   - **Mục tiêu bàn giao:** Thay thế hoàn toàn Trello, Jira cơ bản và bảng Excel rời bằng cây công việc 4 tầng + `DAG`, `List Grid Auto-Size *` sửa nhanh `< 50ms`, `Slide-Over Inspector Drawer`, đồng bộ tức thì `/desktop` và bản dựng đầu tiên của `C# Avalonia Mobile` chạy thật trên Android/iOS/Windows theo chuẩn `KztekComponentAvalonia` (Rule R9).
   - **Cổng nghiệm thu `Gate G1` (Cuối Tuần 10):** Chuyển qua lại `Kanban ↔ List Grid` trên dự án `1.000` công việc đạt `P95 ≤ 35ms`; chặn `100%` phụ thuộc vòng tròn; tách xong toàn bộ 5 God-Components Web (`< 300 dòng/file`); ứng dụng `Avalonia` biên dịch sạch với `100%` control `KztekComponentAvalonia`, tách đủ 6 nhóm `UserControl` (§20.4), không lộ thẻ HTML thô.
3. **Wave 2 (Tuần 11–18 | `Tháng 3–4 / Sprint 5–8` | `330 MD`): Xuất Sắc Vận Hành Đa Kênh & Tác Chiến Hiện Trường (`Omnichannel & Field Operations Excellence`)**
   - **Mục tiêu bàn giao:** Chinh phục phân khúc doanh nghiệp Triển khai Công trình (SI/MEP), Sản xuất & Dịch vụ Bảo trì với `Interactive Gantt` (Đường găng + Baseline), `Calendar`, `Workload`, `Time Tracking & Timesheet`, `SLA Engine`, `Project Docs Wiki`, `Custom Fields/Workflows`, `Portal 2.0` (`Zalo ZNS` + `CSAT`) và trọn bộ vũ khí công trường ngoại tuyến trên `Avalonia Mobile` (`SQLite Offline Queue` + `QR` + `Skia GPS Watermark` + `Digital Sign-off`).
   - **Cổng nghiệm thu `Gate G2` (Cuối Tuần 18):** Giả lập mất mạng hoàn toàn `4 giờ` (chế độ Máy bay) thực hiện `20` cập nhật + `10` ảnh GPS + `2` chữ ký khách hàng và đồng bộ thành công `100%` không nhân bản khi có sóng; chấm `CSAT ≤ 2 sao` tự động `REOPEN` cả Ticket lẫn Task trong `< 2 giây`.
4. **Wave 3 (Tuần 19–26 | `Tháng 5–6 / Sprint 9–12` | `310 MD`): Hào Sâu Thống Lĩnh Thị Trường (`Market-Leader Unfair Moat`)**
   - **Mục tiêu bàn giao:** Hoàn tất định vị Top 1 Thị trường với `Sovereign AI Copilot` chạy song song Cloud và Air-Gapped `Ollama` nội bộ + `pgvector` RBAC Hybrid RAG + `Voice-to-Task`, trình dựng `No-Code Automation Builder`, công cụ Desktop `Quick-Capture` (`Ctrl+Alt+Space`) & `Screen-Clipping` (`Ctrl+Alt+B`), trung tâm `Executive Portfolio & OKRs`, cùng khiên bảo mật doanh nghiệp `2FA / SSO OIDC-LDAP / Immutable Audit Log`.
   - **Cổng nghiệm thu `Gate G3` (Cuối Tuần 26 — Phát hành thương mại `KZTEK Work OS 3.0 GA`):** Kiểm chứng bắt gói tin mạng xác nhận `0 byte` rò rỉ ra Internet ở chế độ `Sovereign Local Only`; vượt qua `100%` kiểm toán `OWASP ASVS Level 2 / STRIDE`; chịu tải `1.000 CCU` đạt `P95 Mutation ≤ 50ms`; hoàn tất thẩm định đủ **17 tài liệu SDLC** không lỗi Critical (Rule R13 & R15).

---

## 5. Giả Định Tốc Độ (`Velocity Assumptions`), Quản Trị Rủi Ro Nguồn Lực & Kế Hoạch Hóa Giải

### 5.1. Các Giả Định Định Lượng Về Năng Suất & Môi Trường Thực Thi (`Velocity & Capacity Assumptions`)

1. **Định mức vận tốc chuẩn mỗi Sprint (`Sprint Velocity Baseline`):** Mỗi Sprint kéo dài `10 ngày làm việc`. Với `11.5 FTE × 0.80 Focus Factor`, vận tốc cam kết tối đa của toàn chương trình là **`80–84 Man-Days` công việc tính năng trực tiếp / Sprint**, dành lại `8–12 Man-Days / Sprint` cho xử lý phản hồi review, kiểm thử hồi quy chéo và dự phòng.
2. **Hạ tầng thiết bị kiểm thử thực tế sẵn sàng từ Tuần 2:** Công ty trang bị sẵn cho `Squad 3` và `Squad 4`: `02` điện thoại Android tầm trung/phổ thông (Samsung + Xiaomi chạy Android 12–14 để kiểm thử chế độ tiết kiệm pin ngầm), `01` iPhone + Mac mini build agent cho đích `net8.0-ios`, và `01` máy chủ nội bộ gắn card GPU (`≥ 16 GB VRAM`, ví dụ RTX 4060 Ti / L4) cài sẵn `Ollama` (`Qwen2.5-14B`, `BGE-M3`, `Faster-Whisper`) từ đầu Tháng 4 (trước khi bước vào Wave 3).
3. **Đóng băng phạm vi trong Sprint (`Sprint Scope Lock`):** Mọi yêu cầu tùy biến phát sinh từ khách hàng lẻ trong quá trình phát triển phải đi qua hội đồng `PM + EM` chấm điểm RICE và chỉ được xếp vào các Sprint kế tiếp hoặc dùng quỹ dự phòng nếu là lỗi `P0`, tuyệt đối không xé lẻ mạch làm việc của kỹ sư giữa Sprint.

### 5.2. Ma Trận Quản Trị Rủi Ro Nguồn Lực, Kỹ Thuật Vận Hành & Phương Án Giảm Thiểu

| Mã Rủi Ro | Mô Tả Rủi Ro Nguồn Lực & Vận Hành Triển Khai | Mức Độ (`Xác Suất × Tác Động`) | Kịch Bản Phòng Ngừa Chủ Động & Phương Án Ứng Phó Của Engineering Manager |
|---|---|---|---|
| **RISK-EM-01** | **Thiếu hụt / Quá tải cục bộ nhân sự Senior C# thành thạo đồng thời Avalonia `.NET 8` Mobile và thư viện nội bộ `KztekComponentAvalonia` (Rule R9).** | **Cao × Cao** | Tổ chức buổi **Workshop Chuyển giao Chuẩn `KztekComponentAvalonia` & §20.4** ngay trong Tuần 2 (`Wave 0`); ghép cặp cố định 2 kỹ sư Senior của `Squad 3` cùng xây dựng bộ khung 6 `UserControl` mẫu ở Sprint 1 và đóng gói các control mới (`SignaturePad`, `RichMarkdownView`) vào thư viện chung để tái sử dụng mượt mà ở Wave 2. |
| **RISK-EM-02** | **Xung đột hợp nhất mã nguồn (`Merge Hell`) khi vừa tách 5 God-Components lớn trên Web vừa thêm tính năng mới ở Wave 1.** | **Cao × Cao** | Xếp việc định nghĩa khung tách module (`app-shell`, `users`, `task-dialog`) ngay từ cuối `Wave 0` và tuần đầu `Sprint 1` theo chiến lược **Strangler Fig** (tách vỏ bọc giữ nguyên props trước, nâng cấp tính năng bên trong các file con `< 300 dòng` sau); cấm mở PR chạm quá `15` files một lúc. |
| **RISK-EM-03** | **Trượt tiến độ ở các hạng mục giao diện độ phức tạp cao (`Interactive Gantt Canvas` kéo nối DAG và `Slash Block Editor`).** | **Trung bình × Cao** | Phân công đích danh `Senior Frontend Dev — Perf` làm bản mẫu kỹ thuật (`Technical Spike 3 ngày`) ở cuối Wave 1 để chốt kiến trúc vẽ `<canvas>` kết hợp `@tanstack/react-virtual` trước khi đưa toàn đội vào code chính thức ở Sprint 5. |
| **RISK-EM-04** | **Chi phí duy trì song song kiến trúc Hạ tầng Kép (`Redis/BullMQ` cho Cloud HA ↔ `PG LISTEN/pg-boss` cho On-Premise đơn lẻ) làm tăng gấp đôi khối lượng kiểm thử.** | **Trung bình × Trung bình** | Yêu cầu `Tech Lead` thiết kế giao diện trừu tượng `IRealtimeBus` và `IDurableJobQueue` có bộ kiểm thử hợp đồng dùng chung (`Contract Test Matrix` trong GitHub Actions chạy tự động trên cả 2 profile Docker Compose sau mỗi PR). |
| **RISK-EM-05** | **Độ trễ phê duyệt tài khoản Zalo OA / Mẫu tin `Zalo ZNS` hoặc tài khoản Apple Developer (`iOS`) từ bên thứ ba hành chính.** | **Trung bình × Cao** | Giao `Project Manager` và `DevOps` khởi tạo thủ tục đăng ký chứng chỉ Apple Developer / TestFlight và duyệt mẫu tin `Zalo ZNS` nghiệm thu ngay từ **Tuần 3 (đầu Wave 1)** — đi trước `8 tuần` so với thời điểm tích hợp ở Wave 2; trong lúc chờ duyệt dùng sẵn `Mock ZNS Provider` tương thích 100% payload. |
| **RISK-EM-06** | **Rủi ro rò rỉ dữ liệu chéo dự án qua tìm kiếm ngữ nghĩa Vector RAG (`pgvector`) hoặc ảo giác AI tự ý sửa dữ liệu.** | **Thấp × Rất cao** | Áp dụng kỷ luật kiến trúc cứng từ Bước 1.4: kiểm tra tự động bằng bộ unit test bảo mật xác nhận mệnh đề `WHERE project_id = ANY(...)` của `FieldPolicyGuard` luôn gắn cứng vào mọi câu truy vấn RAG (`EC-05`), và mọi hành động ghi của AI bắt buộc dừng ở `AiActionProposal` chờ người dùng bấm duyệt (`BR-12`). |
| **RISK-EM-07** | **Áp lực hỗ trợ khách hàng đang chạy bản `v2.4` làm gián đoạn đội ngũ phát triển `Work OS 3.0`.** | **Cao × Trung bình** | Áp dụng cơ chế **Luân phiên Kỹ sư Trực chiến (`Rotating Shield Engineer` — 1 người/tuần nằm trong 20% khấu trừ Focus Factor)** nhận xử lý mọi yêu cầu hỗ trợ v2.4, bảo vệ `100%` sự tập trung sâu cho các thành viên còn lại trong Squad. |
| **RISK-EM-08** | **Tồn đọng hồ sơ tài liệu vào phút chót khiến bản phát hành bị chặn bởi cổng kiểm định `R13 / R15`.** | **Trung bình × Cao** | Cập nhật cuốn chiếu bộ **17 tài liệu SDLC** và `CODE-GRAPH.md` ngay trong từng Sprint theo Rule R3, R8, R13; chèn bước thẩm định sớm của `Documentation Reviewer` vào cuối mỗi Wave (`G1`, `G2`, `G3`) thay vì dồn toàn bộ tới tuần thứ 26. |

---

## 6. Hệ Thống Cổng Chất Lượng Bắt Buộc (`Mandatory Engineering Quality Gates`)

Không bất kỳ tính năng hay bản dựng nào trong lộ trình 26 tuần được phép gộp nhánh chính (`main`) hoặc phát hành tới khách hàng nếu chưa vượt qua đủ **5 chốt chặn chất lượng độc lập** sau đây:

1. **Chốt chặn Tự động Hóa PR (`/verify-pr` & Contract Gate):** `100%` Pull Request bắt buộc vượt qua `tsc --noEmit` (`0` lỗi), `ESLint`, `dotnet build -warnaserror`, bộ kiểm thử đơn vị `Vitest` / `xUnit` và kiểm tra đồng bộ lược đồ `OpenAPI 3.1` trước khi gửi Tech Lead review.
2. **Chốt chặn Kiến trúc & An ninh (`Tech Lead + STRIDE Security Gate`):** Mọi thay đổi chạm tới xác thực, phân quyền `FieldPolicyGuard`, upload tệp, Webhook, CSDL hoặc AI RAG bắt buộc chạy danh mục kiểm tra `security-audit-stride` (chặn cứng nếu còn bất kỳ lỗi nhóm rủi ro cao).
3. **Chốt chặn Thẩm định Giao diện Thực tế (`UX-UI Reflection Gate` — Rule R9 & R14):** Chạy ứng dụng thật (Web/Electron ở cả `Light Mode` & `Obsidian Dark` trên 3 độ phân giải; C# Avalonia qua thiết bị thật & `Avalonia Headless` ở cả `Field Solar Mode`) để xác nhận: (a) `100%` nút/icon/text căn giữa dọc; (b) đủ phím tắt + `<kbd>` tooltip cho tác vụ lặp lại; (c) cột bảng dữ liệu `Auto-Size *` lấp kín khung ngang; (d) `100%` màn hình C# Mobile dùng `KztekComponentAvalonia` và ghim Header ngoài `ScrollViewer` (`G012`).
4. **Chốt chặn Hiệu năng & Quyền Phủ quyết QA (`QA Lead Sign-off & Veto` — Rule R5):** Kiểm chứng tự động bằng Playwright & `k6` đảm bảo chuyển đổi góc nhìn ấm `≤ 35–50ms`, cuộn bảng `10.000` dòng mượt `60 FPS` và `0` lỗi mức độ `P0 / P1` tồn đọng.
5. **Chốt chặn Hồ sơ Tài liệu Chuẩn KZTEK (`Document Quality Gate` — Rule R1, R13, R15):** Kiểm tra `/check-docs --strict` đảm bảo cập nhật đồng bộ đủ **17 tài liệu SDLC** đánh số chuẩn `01 → 17`, xuất đầy đủ `.docx` / `.pdf` sắc nét, không dùng LaTeX thô và đạt mức chi tiết để nhân sự mới tự vận hành được ngay.

---

## 7. Lệnh Giao Việc Chính Thức Của Engineering Manager Cho Các Lead Trực Thuộc (`L2 → L3 Delegation`)

Tuân thủ nghiêm ngặt sơ đồ phân cấp chỉ huy (`Chain of Command` — Engineering Manager chỉ giao việc qua các cấp Lead `L3`, không giao nhảy cấp xuống Senior/Junior IC), dưới đây là **4 Lệnh Giao Việc Chính Thức** để kích hoạt kế hoạch thực thi chi tiết từ Bước 2.2 trở đi:

```
[TASK] Priority: P1 (Chiến lược Top 1 — kèm P0 cho Sprint 0 / Wave 0)
Đến: @project-manager
Mục tiêu: Lập Master Implementation Plan thực thi chi tiết (MASTER-PLAN-multi-app-roadmap-2026-12-03.md) tách bạch cho từng loại ứng dụng trong 5 bề mặt (A1 Web Core, A2 Mobile Responsive Web, A3 Desktop Workstation, A4 Native Mobile C# Avalonia, A5 Customer Portal & Connectors) trên cả 3 trục (Tính năng / UI / UX) | Scope: 26 tuần / 13 Sprints (Wave 0 -> Wave 3), khớp chính xác trần ngân sách 1.040 Man-Days trực tiếp + 156 Man-Days dự phòng và định biên 4 Squads tại tài liệu này | Deadline: Ngay tại Bước 2.2
Definition of Done: (1) Bóc tách rõ backlog thực thi Tính năng - UI - UX riêng cho từng ứng dụng A1..A5 không viết gộp chung chung; (2) Lập lịch trình chi tiết 13 Sprints (Sprint 0 -> Sprint 12), sơ đồ phụ thuộc đường găng liên ứng dụng và bảng KPI nghiệm thu từng cổng G0..G3; (3) Xuất bản đủ .md, .docx, .pdf kèm sơ đồ Gantt/Roadmap trực quan .png chuẩn R15.
Phụ thuộc: Hoàn tất Bước 2.1 (RESOURCE-ALLOCATION-market-leader-2026-12-03.md) | Báo cáo: Weekly & tại mỗi cổng Wave Gate
```

```
[TASK] Priority: P0 (Wave 0) -> P1 (Wave 1-3)
Đến: @tech-lead
Mục tiêu: Chủ trì thực thi kỹ thuật Squad 1, chuẩn hóa hợp đồng OpenAPI 3.1 toàn hệ sinh thái và kiểm soát kiến trúc 4 Waves | Scope: Khóa dứt điểm 5 lỗi Critical ở Wave 0 + phủ withApiAuth 61 routes; thiết kế migration PostgreSQL 17 (ltree, DAG, Outbox, FTS, pgvector), Dual-Mode Bus (Redis <-> PG LISTEN) và giám sát tuân thủ cứng KztekComponentAvalonia (R9) + tách UserControl (§20.4) trên A4 | Deadline: Theo mốc từng Sprint (Gate G0 tại Tuần 2)
Definition of Done: 100% PR qua cổng tsc --noEmit + OpenAPI Codegen + Two-Eyes Code Review; hoàn tất Technical Design chi tiết trước mỗi Wave và cập nhật CODE-GRAPH.md đúng hạn.
Phụ thuộc: Phê duyệt ADR-002 của CTO ở Bước 2.3 | Báo cáo: Daily (trong Wave 0) & Bi-weekly (Wave 1-3)
```

```
[TASK] Priority: P0 (Wave 0) -> P1 (Wave 1-3)
Đến: @qa-lead
Mục tiêu: Thiết lập hệ thống kiểm thử tự động đa bề mặt, kiểm toán bảo mật và thực thi cổng UX-UI Reflection / Document Gate | Scope: Xây dựng bộ test Playwright E2E (A1, A2, A3, A5), Avalonia.Headless.XUnit + kịch bản mất sóng hầm B3 4 giờ (A4), k6 Load Test 1.000 CCU và thẩm định 17 tài liệu SDLC | Deadline: Đồng bộ theo 4 cổng Gate G0 (Tuần 2), G1 (Tuần 10), G2 (Tuần 18), G3 (Tuần 26)
Definition of Done: Ban hành Test Plan phủ 100% US-001..012, BR-01..18 và EC-01..12; thực thi nghiêm quyền VETO (Rule R5) nếu còn bất kỳ lỗi P0/P1, lỗi lệch chuẩn R14/R9 hoặc tài liệu sơ sài vi phạm R15.
Phụ thuộc: Lịch trình Sprint từ @project-manager | Báo cáo: Weekly Quality Scorecard
```

```
[TASK] Priority: P0 (Wave 0) -> P1 (Wave 1-3)
Đến: @devops-lead
Mục tiêu: Chuẩn hóa đường ống CI/CD, sửa lỗi container hiện hữu và đóng gói triển khai Kép (Cloud HA Cluster & 1-Click On-Premise Appliance) | Scope: Sửa ngay Docker Healthcheck + quyền thư mục /app/data ở Wave 0; thiết lập GitHub Actions CI Gate; xây dựng 2 profile Docker Compose (Appliance đơn lẻ & Cluster Redis/MinIO), tích hợp container GPU Ollama nội bộ và bộ cài đặt ký số Windows NSIS/MSI + Android/iOS | Deadline: CI/Docker chuẩn hóa xong ở Tuần 2 (Gate G0); bộ đóng gói Appliance & Mobile Store hoàn tất theo Gate G1-G3
Definition of Done: Thời gian chạy CI < 8 phút; cài đặt On-Premise mới hoàn tất trong < 10 phút kèm kiểm tra Egress 0-byte cho chế độ Sovereign AI; tự động sao lưu & diễn tập khôi phục CSDL thành công.
Phụ thuộc: Thông số adapter hạ tầng từ @tech-lead | Báo cáo: Weekly Ops & Security Status
```

---

## 8. Đề Xuất Escalation Trình CTO Phê Duyệt Chiến Lược (`L2 → L1 Escalation for Step 2.3`)

Theo quy chế phân quyền tại `.gemini/agents/engineering-manager.md` (các quyết định ngân sách nguồn lực lớn `> 1.000 Man-Days`, sắm phần cứng GPU/Mobile test lab và chốt kiến trúc nền tảng thuộc thẩm quyền phê duyệt của CTO), Engineering Manager kính trình **CTO (Bước 2.3)** xem xét thông qua và ban hành **`ADR-002`** cho 3 nội dung trọng yếu:

1. **Phê duyệt Tổng ngân sách Nguồn lực `1.196 Net Man-Days` (`11.5 FTE` Kỹ thuật + `0.5 FTE` PJM trong `26 tuần`):** Bao gồm quyết định bắt buộc dành `2 tuần` đầu tiên cho **`Wave 0 (80 MD)`** để khóa sạch rủi ro an ninh và hồi quy trước khi mở rộng tính năng thương mại.
2. **Phê duyệt Kiến trúc Tham chiếu KZTEK Work OS 3.0:** Chốt mô hình **Modular Monolith + Dual-Mode Infrastructure Adapters** (`Redis/BullMQ` ↔ `PG LISTEN/pg-boss`), **Sovereign AI Air-Gapped Adapter** (`Ollama/vLLM` + `pgvector` tiền lọc RBAC) và tái cấu trúc **Multi-Target `.NET 8` Avalonia** chuẩn `KztekComponentAvalonia` (Rule R9).
3. **Phê duyệt Ngân sách Hạ tầng Phòng Lab Kiểm thử Đa nền tảng (từ Tuần 2):** Cấp quyền trang bị thiết bị kiểm thử Android/iOS thực tế, chứng chỉ ký số doanh nghiệp (Windows Code Signing + Apple Developer) và máy chủ GPU nội bộ chạy thử nghiệm `Ollama` phục vụ kiểm định thực chiến trước khi bàn giao cho khách hàng.

---

## 9. Xác Nhận & Phê Duyệt Hồ Sơ Nguồn Lực

- **Lập & Ký duyệt phân bổ cấp Quản lý Kỹ thuật:** `Engineering Manager (L2)` — Ngày `04/12/2026`
- **Chuyển giao lập kế hoạch thực thi chi tiết (Bước 2.2):** `Project Manager (L3)`
- **Trình thẩm định & phê duyệt cấp Điều hành (Bước 2.3):** `CTO (L1)`
