---
step: 1.1
plan: ../PLAN-MASTER.md
agent: product-manager
status: done
completed_at: 2026-12-04 00:19
deps: []
---

# STEP 1.1 — Phân tích Thị trường, Ưu/Nhược điểm Sản phẩm & Chiến lược Top 1

## Input nhận
- Yêu cầu gốc của User & Scope đã chốt (Pre-0a): Phân tích toàn diện ứng dụng KZTEK Work Management hiện tại (ưu/nhược điểm), đối sánh thị trường toàn phân khúc (All-in-One Enterprise Work OS: R&D/Agile + Field Operations + CSKH + AI), đề xuất chiến lược dẫn đầu thị trường.
- Context hints từ `_workspace/CONTEXT-HINTS.md` và `code-graph/CODE-GRAPH.md`.

## Nhiệm vụ
Khảo sát toàn bộ tính năng hiện có của hệ sinh thái KZTEK Work Management (Web App, Mobile Responsive Web, Desktop Workstation/Electron, Mobile C# Avalonia, Customer Ticket Portal, Integrations), phân tích sâu Ưu điểm cốt lõi & Nhược điểm nghiệp vụ, đối sánh trực diện với Linear, Jira, ClickUp, Asana, Lark/Base.vn và lập PRD Chiến lược Đột phá Top 1 Thị trường.

## Definition of Done
- [x] Khảo sát đầy đủ các phân hệ thực tế trong codebase (`src/app/`, `desktop/`, `mobile/`, `windows-tools/`, `prisma/schema.prisma`).
- [x] Xuất bản `docs/prd/PRD-market-leader-strategy-2026-12-03.md` đầy đủ: Kiểm kê 5 bề mặt ứng dụng, 10 Ưu điểm cốt lõi & 12 Khoảng trống cốt tử (`GAP-01 → GAP-12`), Bảng đối sánh cạnh tranh 22 tiêu chí trên 7 cột, Định vị khác biệt hóa & 6 Trụ cột Đột phá (`P1 → P6`) kèm 2 biểu đồ PNG trực quan chuẩn R15, Đề xuất cải tiến 3 trục (Tính năng – UI – UX) cho từng loại ứng dụng, Goals/Non-Goals, Bắc Đẩu KPIs và Quản trị rủi ro.
- [x] Chạy `python scripts/md_to_docx_kztek.py` cho file PRD (`.docx` + `.pdf`) và các file `.md` cập nhật theo Rule R1 (không dùng LaTeX thô, dùng Unicode `≥`, `≤`, `→`, `×`).
- [x] Điền đầy đủ kết quả, Handoff Payload (3 key), commit đúng file của bước 1.1 và cập nhật `PLAN-MASTER.md`.

## Đã làm
- Khảo sát Read-Only toàn diện 21 Prisma models (`prisma/schema.prisma`), 57 REST API routes (`src/app/api/**`) và mã nguồn trên cả 5 bề mặt ứng dụng: Web App Core (`app-shell.tsx`, `board-view.tsx`, `my-work-view.tsx`, `sprints`, `dashboard`, `reports`, `my-stats`, `settings`, `notion`), Mobile Responsive Web, Desktop App (`/desktop` Split-View + `SmartWorkCalculator` + `desktop/main.js` Electron + `windows-tools/KztekWorkApp.cs` WinForms launcher), Native Mobile C# Avalonia (`KztekWorkManagement.Mobile.csproj`, `Models/TaskItem.cs`, 9 màn hình MVVM + `/mobile` simulator), và Customer Ticket Portal (`/portal`, `TicketDrawer`, Zalo OA/ZNS, Discord, SMTP, AI `src/lib/ai.ts`).
- Thiết kế và xuất 2 sơ đồ chiến lược độ phân giải cao `.png` theo chuẩn Rule R15 (cấm sơ đồ ASCII/Mermaid thô, kích thước nằm gọn trang A4): `docs/prd/images/market-positioning-quadrant.png` và `docs/prd/images/six-pillars-architecture.png`.
- Biên soạn `docs/prd/PRD-market-leader-strategy-2026-12-03.md` và xuất bản thành công sang `.docx` và `.pdf` theo chuẩn thương hiệu KZTEK.

## Artifact
- `docs/prd/PRD-market-leader-strategy-2026-12-03.md`
- `docs/prd/PRD-market-leader-strategy-2026-12-03.docx`
- `docs/prd/PRD-market-leader-strategy-2026-12-03.pdf`
- `docs/prd/images/market-positioning-quadrant.png`
- `docs/prd/images/six-pillars-architecture.png`

## Quyết định quan trọng
- **Định vị KZTEK Work OS 3.0 (All-in-One Sovereign Enterprise & Field-to-Engineering Work OS):** Không chạy đua bắt chước đơn lẻ Jira hay Base.vn, mà chiếm lĩnh vùng giao thoa độc tôn kết hợp 4 sức mạnh: Tốc độ `< 50ms` & Keyboard-first của Linear + Chiều sâu Agile/Dependencies/Portfolio của Jira/Asana + Nghiệp vụ hiện trường/CSKH Ticket nối Zalo OA/ZNS bản địa + AI Copilot tự chủ chạy được cả Cloud lẫn Local LLM (`Ollama`) trên hạ tầng On-Premise LAN.
- **Chống hội chứng phình đại ("Anti-ClickUp Bloat"):** Mọi tính năng nâng cao (Gantt, Time Tracking, SLA, Custom Fields, Automation) bắt buộc thiết kế theo cơ chế Modular Feature Flags gắn với `Project Template` (Progressive Disclosure), giữ độ trễ chuyển đổi góc nhìn `≤ 50ms`.
- **Phân tầng ưu tiên 5 bề mặt (`P0 → P1 → P2`):** `P0` tập trung xóa lệch pha dữ liệu giữa `/desktop` và C# Avalonia với Web Core + bổ sung List Inline-Edit, 4 tầng phân cấp & Dependencies; `P1` mở rộng Gantt/Calendar, Time Tracking, Docs/Wiki, Offline Mobile & SLA Portal; `P2` bứt phá bằng AI Agentic Copilot, No-Code Automation, GPS/Watermark nghiệm thu hiện trường & Executive Portfolio OKRs.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất kiểm kê 21 bảng Prisma + 57 API routes + 5 bề mặt ứng dụng, phân tích 10 Ưu điểm & 12 Khoảng trống cốt tử (`GAP-01 → GAP-12`), và đối sánh 22 tiêu chí với Linear, Jira, ClickUp, Asana, Lark/Base.vn trong `docs/prd/PRD-market-leader-strategy-2026-12-03.md`. BA (Bước 1.2), UX (Bước 1.3) và TL (Bước 1.4) sử dụng trực tiếp mã `GAP-01 → GAP-12` và 6 Trụ cột (`P1 → P6`), không cần khảo sát lại thị trường từ đầu.
- watch_out: (1) Tuyệt đối giữ chế độ Read-Only đối với source code (`src/`, `prisma/`, `mobile/`, `desktop/`, `windows-tools/`) và chỉ `git add` đúng file của bước mình; (2) `KztekWorkManagement.Mobile.csproj` thực tế hiện đang là `WinExe` `net8.0` (`Avalonia.Desktop`), thiếu target Android/iOS, chưa dùng `KztekComponentAvalonia` (Rule R9), `TaskItem.cs` thiếu `StartedAt`/`CancelReason`/`ContactName`/`ContactPhone` và gãy 2 API contract (`404/405`); (3) `/desktop` (`src/app/desktop/page.tsx`) chưa dùng `useTabCache` và chưa nối SSE; (4) Không dùng `<br>` trong ô bảng Markdown hay ký hiệu LaTeX thô vì `md_to_docx_kztek.py` sẽ in thô ra Word, và mọi sơ đồ phải xuất ra `.png` theo Rule R15.
- next_inputs: Đọc `docs/prd/PRD-market-leader-strategy-2026-12-03.md` (đặc biệt Mục 3.2 `GAP-01 → GAP-12`, Mục 5 `6 Trụ cột`, Mục 6 `Đề xuất theo 5 bề mặt` và Mục 7.3 `US-STRAT-01 → US-STRAT-05`) để BA lập `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` phân rã Role-based Feature Gap Matrix, danh mục Epics chuẩn hóa, User Stories và Acceptance Criteria (`Given/When/Then`).

## Commit
- Hash: f3081a3
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
