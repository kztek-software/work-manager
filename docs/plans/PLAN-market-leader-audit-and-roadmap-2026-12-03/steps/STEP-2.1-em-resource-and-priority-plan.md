---
step: 2.1
plan: ../PLAN-MASTER.md
agent: engineering-manager
status: done
completed_at: 2026-12-04 07:07
deps: ["1.3", "1.4"]
---

# STEP 2.1 — Kế hoạch Nguồn lực, Ước lượng Effort & Ma trận Ưu tiên Đầu tư

## Input nhận
- Toàn bộ kết quả kiểm toán & đề xuất từ Phase 1: PRD Chiến lược (1.1), Feature Gap & Epics (1.2), UI/UX Audit & Blueprint (1.3), Technical Architecture Audit (1.4).

## Nhiệm vụ
Tổng hợp khối lượng công việc kỹ thuật và thiết kế trên cả 5 loại ứng dụng, ước lượng effort (`man-days`) theo từng chuyên môn (Frontend Next.js, Backend/DB/AI, UI/UX, C# Avalonia/Desktop, QA, DevOps), xây dựng ma trận ưu tiên RICE / Impact-vs-Effort chia làm 4 giai đoạn chiến lược và lập kế hoạch quản trị rủi ro nguồn lực.

## Definition of Done
- [x] Xuất bản `docs/planning/RESOURCE-ALLOCATION-market-leader-2026-12-03.md` chi tiết theo chuẩn quản lý kỹ thuật.
- [x] Phân bổ rõ effort theo từng loại ứng dụng và từng giai đoạn (Foundation Hardening → Core UX & Multi-View Parity → Omnichannel Desktop/Mobile Sync → AI-Native & Enterprise Moat).
- [x] Chạy `python scripts/md_to_docx_kztek.py` theo Rule R1, cập nhật step file + `PLAN-MASTER.md` + git commit.

## Đã làm
1. **Định biên tổ chức 4 Squads đa chức năng (`12 Nhân sự` = `11.5 FTE Kỹ thuật` + `0.5 FTE PJM` trong `26 tuần / 13 Sprints`):**
   - `Squad 1 (Core Platform, Data & Sovereign AI — 3.0 FTE)`: Tech Lead, Senior Backend Dev, Senior AI & Data Engineer.
   - `Squad 2 (Web Core, Design System & Portal — 3.5 FTE)`: Senior Frontend Perf Dev, Senior Fullstack Web Dev, Junior Frontend Dev, UI/UX Designer (`0.5 FTE`).
   - `Squad 3 (Cross-Platform Desktop & Native Mobile Avalonia — 2.0 FTE)`: Senior C# `.NET 8` Avalonia Lead (nắm vững `KztekComponentAvalonia` Rule R9 & tách `UserControl` §20.4) + Senior Cross-Platform Client Dev (Electron/WinForms `KztekComponent` & Avalonia Mobile).
   - `Squad 4 (QA Automation, UX Gate & DevSecOps — 3.0 FTE)`: QA Lead, QA Engineer / UX-UI Reflection, DevOps & SDLC Docs Engineer.
2. **Bóc tách chi tiết công số đa chiều (`1.495 Gross MD × 80% Focus Factor = 1.196 Net MD` = `1.040 MD Thực thi trực tiếp` + `156 MD Dự phòng rủi ro 15.0%`):**
   - Chia theo **7 chuyên môn**: `BE & PG17 (246 MD — 23.7%)`, `Web/PWA UI (296 MD — 28.5%)`, `Desktop (74 MD — 7.1%)`, `Mobile C# R9 (108 MD — 10.4%)`, `AI/RAG (56 MD — 5.4%)`, `QA/Sec (158 MD — 15.2%)`, `DevOps/Docs (102 MD — 9.8%)`.
   - Chia theo **4 Làn sóng (`Wave 0 → Wave 3`)**: `Wave 0: 80 MD (+12 Buffer)` → `Wave 1: 320 MD (+48 Buffer)` → `Wave 2: 330 MD (+38 Buffer)` → `Wave 3: 310 MD (+58 Buffer)`.
   - Chia theo **5 Bề mặt ứng dụng (`A1 → A5`)**: `A1 Web Core: 510 MD (49.0%)` + `A2 Mobile PWA: 88 MD (8.5%)` *(trọng tâm cốt lõi `57.5%`)*, `A4 Mobile C# Avalonia: 182 MD (17.5%)`, `A3 Desktop Workstation: 130 MD (12.5%)`, `A5 Customer Portal 2.0: 130 MD (12.5%)`.
3. **Xây dựng Ma trận Ưu tiên RICE minh bạch, 8 Rủi ro Nguồn lực/Vận hành (`RISK-EM-01 → RISK-EM-08`), 5 Cổng Chất lượng (`G0 → G3`), 4 Lệnh Giao việc chuẩn `L2 → L3` (`@project-manager`, `@tech-lead`, `@qa-lead`, `@devops-lead`) và Tờ trình Escalation lên CTO (Bước 2.3).**
4. **Vẽ 3 sơ đồ trực quan `.png` 300 DPI chuẩn Rule R15 (`≤ 5.8" × 5.5"`)** tại `docs/planning/images/` và xuất bản thành công `.docx` + `.pdf`.

## Artifact
- `docs/planning/RESOURCE-ALLOCATION-market-leader-2026-12-03.md`
- `docs/planning/RESOURCE-ALLOCATION-market-leader-2026-12-03.docx`
- `docs/planning/RESOURCE-ALLOCATION-market-leader-2026-12-03.pdf`
- `docs/planning/images/squad-topology-and-governance.png`
- `docs/planning/images/effort-breakdown-by-app-and-wave.png`
- `docs/planning/images/rice-priority-and-squad-roadmap.png`

## Quyết định quan trọng
1. **Áp đặt quyền ưu tiên tuyệt đối cho `Wave 0 (Tuần 1–2 / Sprint 0 — 80 MD)` làm chốt chặn tiên quyết (`Gate G0`):** Bắt buộc xử lý xong 5 lỗi/hồi quy `Critical:` (`POST /api/attachments` thiếu auth, vỡ upload `/portal` `401`, XSS `RichMarkdown`, Electron `openExternal + sandbox`, Docker `wget` healthcheck), phủ `withApiAuth` lên đủ `61` routes, gỡ `ignoreBuildErrors`, sửa lỗi tương phản Light Mode (`#D94814`, `ticket-drawer.tsx:389`) và đồng bộ `.dark` trước khi triển khai 12 Epics.
2. **Chốt định biên `1.040 MD` trực tiếp + `156 MD` quỹ dự phòng (`+15.0%`) trên 4 Squads (`11.5 FTE` Kỹ thuật):** Tính đủ công số tách 5 God-Components Web (`< 300 dòng/file`), xây dựng Dual-Mode Bus/Queue (`Redis/BullMQ` ↔ `PG LISTEN/pg-boss`) và bố trí 2 kỹ sư Senior C# chuyên trách `KztekComponentAvalonia` (Rule R9) + tách 6 `UserControl` (§20.4) để triệt tiêu rủi ro `Bus Factor = 1`.
3. **Ưu tiên chiến lược đẩy `EPIC-08` (Mobile Avalonia R9 & Field Offline) lên `Wave 1–2` dù điểm RICE thuần xếp sau nhóm Web:** Khẳng định hiện trường ngoại tuyến + QR + GPS + Ký số cảm ứng là hào sâu phòng thủ độc tôn tách biệt KZTEK khỏi Linear/Jira, đồng thời dành quỹ dự phòng cao nhất (`58 MD` — `18.7%`) cho `Wave 3` để hấp thụ rủi ro tích hợp `Ollama` GPU nội bộ và `SSO/LDAP`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất định biên 4 Squads (`12 nhân sự` = `11.5 FTE kỹ thuật + 0.5 FTE PJM`), bảng bóc tách `1.040 Man-Days` trực tiếp (+ `156 MD` dự phòng = `1.196 Net MD`) theo 7 chuyên môn × 4 Waves (`W0: 80`, `W1: 320`, `W2: 330`, `W3: 310`) × 5 bề mặt ứng dụng (`A1: 510`, `A2: 88`, `A3: 130`, `A4: 182`, `A5: 130`), bảng chấm điểm RICE minh bạch cho `WP-00 + EPIC-01..12` và 3 biểu đồ PNG 300 DPI trong `docs/planning/RESOURCE-ALLOCATION-market-leader-2026-12-03.md`. Không tính lại định biên FTE hay đổi tổng trần `1.040 MD`.
- watch_out: (1) Ở Bước 2.2 (`project-manager`), **Master Implementation Plan** bắt buộc tách bạch rõ ràng kế hoạch thực thi cho **từng loại ứng dụng trong 5 bề mặt (`A1`, `A2`, `A3`, `A4`, `A5`)** và trong mỗi ứng dụng phải bóc tách đủ **3 trục (`Tính năng / UI / UX`)** khớp đúng ngân sách `Man-Days` của từng bề mặt (`A1: 510, A2: 88, A3: 130, A4: 182, A5: 130`) và 13 Sprints (`Sprint 0 → Sprint 12`); (2) Giữ nguyên `Sprint 0 (Wave 0 — 80 MD)` ở 2 tuần đầu với cổng chặn cứng `Gate G0`; (3) Lên lịch sớm thủ tục chứng chỉ Apple Developer & mẫu `Zalo ZNS` ngay từ đầu `Wave 1 (Tuần 3)` theo `RISK-EM-05`; (4) Tuyệt đối không dùng `<br>` trong ô bảng Markdown và không dùng ký hiệu LaTeX thô.
- next_inputs: `project-manager` (Bước 2.2) và `cto` (Bước 2.3) đọc trực tiếp Mục 2, 3, 4, 6, 7 & 8 của `docs/planning/RESOURCE-ALLOCATION-market-leader-2026-12-03.md` kết hợp Mục 3–4 của `SPEC-feature-gap-and-epics-2026-12-03.md`, Mục 4–6 của `DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` và Mục 5 của `ARCH-AUDIT-comprehensive-2026-12-03.md`.

## Commit
- Hash: 6486716
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
