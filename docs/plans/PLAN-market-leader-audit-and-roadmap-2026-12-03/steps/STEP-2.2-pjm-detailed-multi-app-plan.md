---
step: 2.2
plan: ../PLAN-MASTER.md
agent: project-manager
status: done
completed_at: 2026-12-04 08:05
deps: ["2.1"]
---

# STEP 2.2 — Lập Master Implementation Plan Chi tiết cho Từng Loại Ứng dụng (Tính năng, UI, UX)

## Input nhận
- Đầu ra từ Bước 1.1–1.4 và Kế hoạch Nguồn lực & Ưu tiên từ Bước 2.1 (`docs/planning/RESOURCE-ALLOCATION-market-leader-2026-12-03.md`).

## Nhiệm vụ
Xây dựng **Master Implementation Plan chi tiết thực thi** (`docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md`) cấu trúc rành mạch theo **từng loại ứng dụng**:
1. **Web App Core (Next.js 16 Desktop Browser)** — Trọng tâm số 1
2. **Mobile Responsive Web (Trình duyệt di động)** — Trọng tâm số 1
3. **Desktop Application (Workstation `/desktop` PWA + Native Electron/Windows Client)**
4. **Native Mobile Application (C# .NET 8 Avalonia Android/iOS chuẩn `KztekComponentAvalonia` R9)**
5. **Customer Ticket Portal (`/portal`) & Hệ sinh thái Tích hợp / AI Platform**

Trong mỗi loại ứng dụng, tách bạch chi tiết kế hoạch hành động theo đủ **3 chiều: (A) Tính năng (Features), (B) Giao diện (UI), (C) Trải nghiệm người dùng (UX)**, kèm bảng phân kỳ Sprints/Waves, thứ tự phụ thuộc (Dependencies), deliverables cụ thể và tiêu chí nghiệm thu (DoD/KPIs).

## Definition of Done
- [x] Xuất bản `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` đầy đủ, chi tiết thực chiến, có thể dùng ngay để mở các `PLAN-*` thực thi code ở các sprint tiếp theo.
- [x] Đủ 5 loại ứng dụng × 3 trụ cột (Tính năng, UI, UX) + Lộ trình tổng thể theo Sprint/Milestone.
- [x] Chạy `python scripts/md_to_docx_kztek.py` theo Rule R1, cập nhật step file + `PLAN-MASTER.md` + git commit.

## Đã làm
1. **Thiết kế Kiến trúc Điều hành Chương trình Chuyển đổi `KZTEK Work OS 3.0` (`26 tuần / 13 Sprints / 4 Waves`):**
   - Thiết lập nhịp vận hành **Agile Dual-Track** cho 4 Squads (`11.5 FTE kỹ thuật + 0.5 FTE PJM`): chốt hợp đồng `OpenAPI 3.1 + Zod` trong 48 giờ đầu mỗi Sprint để các Squad phát triển song song, kết hợp cơ chế `Rotating Shield Engineer` bảo vệ đội ngũ khỏi việc phát sinh của bản `v2.4` (`RISK-EM-07`).
   - Đối soát cân đối tuyệt đối `100%` ngân sách **`1.040 Man-Days` trực tiếp** (+ `156 MD` dự phòng = `1.196 Net MD`) theo cả 3 chiều: **5 Bề mặt (`A1: 510`, `A2: 88`, `A3: 130`, `A4: 182`, `A5: 130`) × 3 Trụ cột (`Features: 548 MD — 52.7%`, `UI: 284 MD — 27.3%`, `UX: 208 MD — 20.0%`) × 4 Làn sóng (`W0: 80`, `W1: 320`, `W2: 330`, `W3: 310`)**.
2. **Bóc tách Kế hoạch Thực thi Chi tiết Riêng biệt cho Từng Loại Ứng dụng (`Chương 2 → Chương 6`) × Đủ 3 Trụ cột (`Tính năng – UI – UX`):**
   - **Chương 2 — Loại 1 (`A1` Web App Core — `510 MD`):** `Features (280 MD)` từ cứng hóa `withApiAuth` 61 routes, PG17 `ltree` 4 tầng + `DAG DFS < 15ms`, Dual-Mode Bus/Outbox, `TimeLog/Timesheet`, `ProjectDoc`, `Sovereign AI Ollama + pgvector` tiền lọc RBAC đến `Portfolio 100+` & `2FA/SSO/AuditLog`; `UI (138 MD)` từ `.dark` + `#D94814 (4.62:1)`, gỡ `825+ !important`, tách 5 God-Components `< 280 dòng` đến `KzVirtualTaskGrid Auto-Size *` R14, `Canvas Gantt 60 FPS`, `Calendar`, `Workload`, `Visual Builder`; `UX (92 MD)` từ `Normalized Store + IndexedDB < 50ms`, `Slide-Over Peek Drawer (560px)` thay Modal `96vw`, phím `J/K`, `Bulk Edit + Undo Ctrl+Z 8s` đến `AI Preview Diff`.
   - **Chương 3 — Loại 2 (`A2` Mobile Responsive Web PWA — `88 MD`):** `Features (36 MD)` gồm `Service Worker`, `Web Push VAPID`, `Quick Worklog/Voice Note`, `Executive Digest`; `UI (28 MD)` chuẩn hóa vùng chạm `≥ 44×44px`, `Bottom Nav 5 nút` có `Việc của tôi` + nút nổi `[+] Tạo nhanh`, `Vertical Agenda Timeline`; `UX (24 MD)` gồm `Swipe Right/Left` có rung phản hồi và `1-Tap Tel / Zalo` cho `contactPhone`.
   - **Chương 4 — Loại 3 (`A3` Desktop Workstation — `130 MD`):** `Features (64 MD)` khóa lỗ hổng RCE Electron (`sandbox + safeOpenExternal`), nối `useTabCache + SSE` xóa lệch `"IN_REVIEW"`/`st.done`/9 trường thiếu, gỡ phụ thuộc `node_modules` trong `KztekWorkApp.cs`, đóng gói ký số `NSIS/MSI` + WinForms chuẩn **`KztekComponent` (Rule R9)**; `UI (36 MD)` gồm `3-Pane Multi-Tab IDE`, `Floating Mini-Timer`, `Taskbar Overlay Badge`; `UX (30 MD)` gồm `Ctrl+Alt+Space (< 100ms)` và `Ctrl+Alt+B` tạo Bug trong `3 giây`.
   - **Chương 5 — Loại 4 (`A4` Native Mobile C# .NET 8 Avalonia — `182 MD`):** `Features (96 MD)` tách 4 projects (`Core/Android/iOS/Windows`), khôi phục 2 API `404/405`, `SQLite WAL OfflineMutationQueue` + `Chunked Resumable Upload 1MB` + `Idempotency-Key`, quét `QR`, `SkiaWatermarkProcessor` GPS + `TickCount64` không rác LOH (`G009`), `Whisper Voice-to-Task`; `UI (50 MD)` áp dụng **100% `KztekComponentAvalonia` (Rule R9)**, phân rã **6 `UserControl` (§20.4)**, ghim Header ngoài `ScrollViewer` (`G012`), sạch thẻ HTML thô và chế độ ngoài nắng **`Field Solar 16.2:1`** (`G008`); `UX (36 MD)` xóa `TextBox` enum thô thay bằng `KzSegmentedPills`, `Zero-Network Field UX` dưới hầm B3 và ký nghiệm thu cảm ứng.
   - **Chương 6 — Loại 5 (`A5` Customer Ticket Portal 2.0 & Omnichannel — `130 MD`):** `Features (72 MD)` khôi phục upload bằng `Scoped Public Upload Token`, `SLA Engine` theo `WorkingCalendar` nghỉ lễ VN, Biên bản PDF qua `Zalo ZNS`, khảo sát `CSAT ≤ 2 sao` tự `REOPEN`, `B2B Portal`, `Git PR Webhook` & `AI Smart Deflection`; `UI (32 MD)` sửa chữ trắng tàng hình `ticket-drawer.tsx:389`, chuyển sang ngăn kéo trượt `620px`, `Visual SLA Stepper 5 Bước`; `UX (26 MD)` trải nghiệm `Zero-Login Magic Tracking` từ Zalo ZNS nghiệm thu `< 15 giây`.
3. **Lập Lịch Trình Phân Kỳ 13 Sprints (`Sprint 0 → Sprint 12`), Chuỗi Đường Găng, Ma trận Phụ thuộc Chéo (`DEP-01 → DEP-06`), 4 Cổng Chất lượng (`Gate G0 → G3`) và Hàng đợi 11 Gói Thực thi (`PLAN-01 → PLAN-11` tổng cộng đúng `1.040 MD`) sẵn sàng mở code ngay ngày mai.**
4. **Vẽ 3 biểu đồ lộ trình trực quan `.png` 300 DPI (`5.8" × 5.3"`, chuẩn Rule R15 `≤ 5.8" × 5.5"`)** và xuất bản đầy đủ `.docx` + `.pdf` (0 lỗi, 0 thẻ `<br>`, 0 ký hiệu LaTeX thô).

## Artifact
- `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md`
- `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.docx`
- `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.pdf`
- `docs/planning/images/five-apps-three-pillars-execution-matrix.png`
- `docs/planning/images/master-13-sprint-gantt-and-gates.png`
- `docs/planning/images/execution-plan-queue-dependency-dag.png`

## Quyết định quan trọng
1. **Khóa cứng lịch `Sprint 0 (Wave 0 — 80 MD)` với cổng chặn bắt buộc `Gate G0`:** Toàn bộ 4 Squads tập trung 100% trong 2 tuần đầu để dứt điểm 5 lỗi/hồi quy `Critical:`, phủ `withApiAuth` 61 routes, gỡ `ignoreBuildErrors: true` và sửa lỗi tương phản Light Mode trước khi mở nhánh tính năng Wave 1.
2. **Đẩy thủ tục hành chính bên thứ ba lên đầu `Sprint 1` (Tuần 3 — đi trước 8 tuần theo `RISK-EM-05`):** Lên lịch chính thức khởi tạo chứng chỉ **Apple Developer / TestFlight** (cho `A4`) và đăng ký phê duyệt mẫu tin **`Zalo ZNS` nghiệm thu** (cho `A5`) ngay từ sáng đầu Tuần 3, song song dùng `Mock ZNS Provider` để không chặn đường găng phát triển của kỹ sư.
3. **Phân rã sẵn 11 gói thực thi độc lập (`PLAN-01 → PLAN-11`) chuẩn Session Isolation (`Rule R10/R12`):** Chia nhỏ lộ trình 26 tuần thành 11 kế hoạch thực thi vừa tầm kiểm soát (`42–168 MD/gói`, tổng khớp đúng `1.040 MD`), có thể chạy song song giữa 4 Squads trong từng Làn sóng nhờ cơ chế khóa hợp đồng `OpenAPI 3.1` ở 48 giờ đầu Sprint.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất **Master Implementation Plan** (`docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` + `.docx`/`.pdf` + 3 sơ đồ PNG 300 DPI) bóc tách chi tiết `58` Work Packages cho từng ứng dụng `A1 (510 MD)`, `A2 (88 MD)`, `A3 (130 MD)`, `A4 (182 MD)`, `A5 (130 MD)` theo đủ 3 trụ cột (`Features: 548 MD`, `UI: 284 MD`, `UX: 208 MD` = `1.040 MD`), lịch trình 13 Sprints (`Sprint 0 → Sprint 12`), 4 cổng `Gate G0 → G3` và hàng đợi 11 gói `PLAN-01 → PLAN-11`. Bước 2.3 (`cto`) không cần lập lại bảng Sprint Backlog hay tính lại công số `Man-Days`.
- watch_out: (1) Ở Bước 2.3 (`cto`), tập trung thẩm định cấp Điều hành (Two-Eyes Review) toàn bộ chuỗi chiến lược thương mại – kiến trúc đích – ngân sách đầu tư (`1.040 MD + 156 MD dự phòng = 1.196 Net MD`, phòng Lab thiết bị Mobile & máy chủ GPU `Ollama` nội bộ từ Mục 8 `RESOURCE-ALLOCATION`) và ban hành quyết định kiến trúc chính thức **`docs/architecture/ADR-002-market-leader-product-roadmap.md`**; (2) Giữ nghiêm chế độ Read-Only đối với mã nguồn ứng dụng, chỉ `git add` đúng file của Bước 2.3, cấm `<br>` trong bảng Markdown và cấm ký hiệu LaTeX thô (`\ge`, `\to` → dùng Unicode `≥`, `≤`, `→`, `×`).
- next_inputs: `cto` (Bước 2.3) đọc Tờ trình Escalation tại Mục 8 của `docs/planning/RESOURCE-ALLOCATION-market-leader-2026-12-03.md`, Chương 1, 7 & 8 của `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md`, Mục 4–5 của `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md` và Mục 3–5 của `docs/prd/PRD-market-leader-strategy-2026-12-03.md`.

## Commit
- Hash: 0b8fb5c
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
