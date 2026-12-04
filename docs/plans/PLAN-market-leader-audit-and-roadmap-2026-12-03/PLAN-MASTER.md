---
task: market-leader-audit-and-roadmap
created: 2026-12-04
updated: 2026-12-04
status: done
workflow: WF-FEATURE
priority: P1
---

# PLAN MASTER: Phân Tích Toàn Diện Hệ Sinh Thái Ứng Dụng & Quy Hoạch Lộ Trình Đột Phá Top 1 Thị Trường (Tính Năng, UI, UX)

> File này CHỈ chứa tổng quan + trạng thái. Chi tiết từng bước (mô tả đầy đủ, Handoff Payload, artifact chi tiết) nằm ở `steps/STEP-[N.M]-[tên].md` tương ứng — xem cột "Step file" bên dưới.

## Mô tả
Thực hiện đợt kiểm toán toàn diện (Read-Only đối với source code), đối sánh cạnh tranh trực diện với các nền tảng quản lý công việc hàng đầu thị trường (Linear, Jira, ClickUp, Asana, Lark/Base.vn), chỉ rõ **Ưu điểm cốt lõi** và **Nhược điểm / Điểm nghẽn thực tế** trên toàn bộ hệ sinh thái **KZTEK Work Management**. Trên cơ sở đó, đề xuất chiến lược cải tiến đột phá để vươn lên vị thế **sản phẩm đứng đầu thị trường** (All-in-One Enterprise Work OS: Agile/R&D + Vận hành kỹ thuật hiện trường + CSKH Omnichannel + AI-Native Copilot), và lập **Master Implementation Plan chi tiết thực thi** cho từng loại ứng dụng (**Web App Core**, **Mobile Responsive Web**, **Desktop Workstation PWA & Native Client**, **Native Mobile App C# Avalonia**, **Customer Ticket Portal & Integrations**) trên cả 3 trục **Tính năng – UI – UX**.

## Nguồn yêu cầu
- Yêu cầu gốc: "Phân tích toàn diện ứng dụng hiện tại, phân tích ưu điểm nhược điểm. Đưa ra đề xuất cải tiến để trở thành sản phẩm đứng đầu thị trường về ứng dụng quản lý công việc. Sau đó lên Plan chi tiết thực hiện cho việc phát triển, cải tiến cho từng loại ứng dụng từ tính năng, UI, UX"
- Scope đã chốt (Pre-0a): Read-Only Code Audit + Chiến lược Top 1 toàn phân khúc + Master Plan chi tiết theo từng loại ứng dụng (trọng tâm cốt lõi Web App & Mobile Responsive Web Next.js 16, liên thông đầy đủ Desktop, Mobile C# Avalonia, Customer Portal) | Priority: `P1`.
- Workflow: `WF-FEATURE` (Discovery, Product/UI-UX/Architecture Audit & Multi-App Master Planning kết hợp chuẩn `WF-ARCH`)
- Agent chain: `PRODUCT MANAGER` → `BUSINESS ANALYST` → (`UI/UX DESIGNER` ∥ `TECH LEAD`) → `ENGINEERING MANAGER` → `PROJECT MANAGER` → `CTO` → `DOCUMENTATION REVIEWER`

## Phases & Steps

> **Session isolation (GEMINI.md §16.5):** Mỗi bước ⬜/🔄 PHẢI chạy tách session — LOCAL dùng `invoke_subagent`. Subagent tự tạo/cập nhật step file riêng, xuất DOCX/PDF (Rule R1), commit đúng các file thuộc bước đó (KHÔNG `git add -A`, KHÔNG `git push`), rồi cập nhật đúng 1 dòng status ở bảng dưới đây.

### Phase 1: Phân tích Toàn diện Hiện trạng (Ưu/Nhược điểm) & Đề xuất Đột phá Top 1 Thị trường
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 1.1 | Phân tích toàn diện sản phẩm hiện tại dưới góc nhìn Nghiệp vụ & Thị trường; đối sánh trực diện Linear, Jira, ClickUp, Asana, Lark/Base.vn; lập PRD Chiến lược Đột phá Top 1 Thị trường | `product-manager` | ✅ | `steps/STEP-1.1-pm-market-audit-and-prd.md` | 2026-12-04 00:19 |
| 1.2 | Phân rã Ma trận Khoảng trống Nghiệp vụ (Feature Gap Matrix) theo từng vai trò & từng loại ứng dụng; định nghĩa danh mục Epics, User Stories trọng tâm & Acceptance Criteria cấp cao | `business-analyst` | ✅ | `steps/STEP-1.2-ba-feature-gap-and-epics.md` | 2026-12-04 00:38 |
| 1.3 | *(Song song `∥` với 1.4)* Kiểm toán chuyên sâu UI & UX trên 5 loại ứng dụng theo quy chuẩn KZTEK R14 & SaaS chuẩn quốc tế; chỉ rõ Ưu/Nhược điểm trải nghiệm & thiết kế Kiến trúc UI/UX + Design System thế hệ mới | `ui-ux-designer` | ✅ | `steps/STEP-1.3-ux-audit-and-design-blueprint.md` | 2026-12-04 01:02 |
| 1.4 | *(Song song `∥` với 1.3)* Kiểm toán chuyên sâu Kiến trúc Kỹ thuật, Hiệu năng, CSDL PostgreSQL 17, Bảo mật OWASP/STRIDE (cập nhật sau G0 & Task Lifecycle 2026-12-01) và Đồng bộ API đa nền tảng (`file:line` thật); đề xuất Kiến trúc Đích | `tech-lead` | ✅ | `steps/STEP-1.4-tl-technical-architecture-audit.md` | 2026-12-04 01:01 |

### Phase 2: Lập Plan Thực thi Chi tiết cho Từng Loại Ứng dụng (Tính năng, UI, UX) & Phê duyệt Chiến lược
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 2.1 | Ước lượng nguồn lực (`man-days`), phân bổ đội ngũ, lập ma trận ưu tiên đầu tư (Quick Wins → Competitive Parity → Market-Leader Moat) & quản trị rủi ro triển khai | `engineering-manager` | ✅ | `steps/STEP-2.1-em-resource-and-priority-plan.md` | 2026-12-04 07:07 |
| 2.2 | Lập **Master Implementation Plan chi tiết thực thi** tách bạch cho **5 loại ứng dụng** (Web App Core, Mobile Responsive Web, Desktop App, Native Mobile C# Avalonia, Customer Ticket Portal) theo đủ **3 trục (Tính năng / UI / UX)**, chia Phases/Sprints, dependencies & KPI nghiệm thu | `project-manager` | ✅ | `steps/STEP-2.2-pjm-detailed-multi-app-plan.md` | 2026-12-04 08:05 |
| 2.3 | Thẩm định cấp điều hành (CTO Two-Eyes Review): rà soát chiến lược thương mại & kiến trúc đích, chốt lộ trình đầu tư vươn lên vị thế Top 1 thị trường và ban hành `ADR-002` | `cto` | ✅ | `steps/STEP-2.3-cto-strategic-approval-adr.md` | 2026-12-04 08:16 |
| 2.4 | Kiểm định độc lập chất lượng hồ sơ tài liệu (5 trục nội dung, cấu trúc, độ chi tiết thực chiến chống sơ sài R15, dẫn chứng code thật và xuất bản `.docx`/`.pdf` theo Rule R1) | `documentation-reviewer` | ✅ | `steps/STEP-2.4-doc-reviewer-quality-gate.md` | 2026-12-04 08:33 |

## Artifacts dự kiến (tổng)
- [x] `docs/prd/PRD-market-leader-strategy-2026-12-03.md` (+ `.docx`, `.pdf`)
- [x] `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` (+ `.docx`, `.pdf`)
- [x] `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` (+ `.docx`, `.pdf`)
- [x] `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md` (+ `.docx`, `.pdf`)
- [x] `docs/planning/RESOURCE-ALLOCATION-market-leader-2026-12-03.md` (+ `.docx`, `.pdf`)
- [x] `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (+ `.docx`, `.pdf`)
- [x] `docs/architecture/ADR-002-market-leader-product-roadmap.md` (+ `.docx`, `.pdf`)
- [x] `docs/qa/DOC-REVIEW-market-leader-roadmap-2026-12-03.md` (+ `.docx`, `.pdf`)

## Blockers
Không có

## Quyết định / Ghi chú tổng
- **Chế độ Read-Only đối với Source Code:** Tuyệt đối KHÔNG chỉnh sửa mã nguồn ứng dụng (`src/`, `prisma/`, `mobile/`, `desktop/`, `windows-tools/`) trong phạm vi plan này; chỉ tạo/cập nhật tài liệu phân tích, thiết kế, lộ trình và plan files.
- **Chuẩn bằng chứng thực tế (`CONFIRMED`):** Mọi nhận định ưu điểm, nhược điểm kỹ thuật hay UI/UX phải khảo sát trực tiếp codebase hiện hành (cập nhật tới tháng 12/2026 sau gói bảo mật G0 và Task Lifecycle `CANCELLED`/`startedAt`), kèm dẫn chứng đường dẫn file thực tế.
- **Git Hygiene bắt buộc:** Workspace hiện có thay đổi unstaged ở `src/` và `.gemini/`. Khi commit mỗi bước, subagent CHỈ `git add` đúng các file tài liệu và file plan thuộc bước đó — TUYỆT ĐỐI KHÔNG `git add .` / `git add -A` và KHÔNG `git push`.
- **Quy tắc xuất bản R1 & R15:** Mọi file `.md` tạo/sửa phải chạy `python scripts/md_to_docx_kztek.py <duong-dan-file.md>` ngay trong bước đó; cấm viết sơ sài, cấm dùng ký hiệu LaTeX thô trong tài liệu xuất DOCX/PDF (dùng Unicode `≥`, `≤`, `→`, `×`).

## Lịch sử cập nhật
| Ngày | Cập nhật | Agent |
|------|----------|-------|
| 2026-12-04 | User xác nhận plan (`ok`), khởi tạo `PLAN-MASTER.md` và 8 step files | task-planner |
| 2026-12-04 00:19 | Hoàn thành Bước 1.1: Kiểm toán sản phẩm 5 bề mặt, đối sánh 22 tiêu chí & xuất bản `PRD-market-leader-strategy-2026-12-03` (`.md`/`.docx`/`.pdf`) | product-manager |
| 2026-12-04 00:38 | Hoàn thành Bước 1.2: Phân rã Ma trận 25 giao điểm (`R1–R5 × A1–A5`), 12 Epics, 12 User Stories, 18 BR & 12 EC trong `SPEC-feature-gap-and-epics-2026-12-03` (`.md`/`.docx`/`.pdf`) | business-analyst |
| 2026-12-04 01:02 | Hoàn thành Bước 1.3 (`∥`): Kiểm toán UI/UX 5 ứng dụng (`file:line` thật) & thiết kế `DESIGN-ui-ux-audit-and-blueprint-2026-12-03` kèm 3 sơ đồ PNG 300 DPI | ui-ux-designer |
| 2026-12-04 01:01 | Hoàn thành Bước 1.4 (`∥`): Kiểm toán Kiến trúc/OWASP/STRIDE 12/2026 & thiết kế `ARCH-AUDIT-comprehensive-2026-12-03` kèm 3 sơ đồ PNG 300 DPI | tech-lead |
| 2026-12-04 07:07 | Hoàn thành Bước 2.1: Định biên 4 Squads (`11.5 FTE`), ước lượng `1.040 MD` (+`156 MD` dự phòng), ma trận RICE & xuất bản `RESOURCE-ALLOCATION-market-leader-2026-12-03` kèm 3 biểu đồ PNG 300 DPI | engineering-manager |
| 2026-12-04 08:05 | Hoàn thành Bước 2.2: Lập Master Implementation Plan 5 ứng dụng (`A1..A5`) × 3 trụ cột (`Features/UI/UX`), lộ trình 13 Sprints, 11 gói `PLAN-*` & 3 biểu đồ PNG 300 DPI | project-manager |
| 2026-12-04 08:16 | Hoàn thành Bước 2.3: Thẩm định cấp điều hành (CTO Two-Eyes), phê duyệt Phương án C (`1.196 Net MD`), 7 lệnh `DEC-01..07`, 4 cổng `G0..G3`, 6 Kill-Switches & xuất bản `ADR-002` kèm 2 sơ đồ PNG 300 DPI | cto |
| 2026-12-04 08:33 | Hoàn thành Bước 2.4 & Đóng Plan (`status: done`): Kiểm định độc lập 5 trục + Recipient Persona trên 7 hồ sơ (`108/108 file:line`, `20/20 PNG 300 DPI`, `0` LaTeX), cấp chứng nhận `APPROVED — PASS 100%` tại `DOC-REVIEW-market-leader-roadmap-2026-12-03` (`.md`/`.docx`/`.pdf`) | documentation-reviewer |

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
**Cách đọc nhanh:** đọc MASTER trước → nếu cần chi tiết bước cụ thể mới mở step file tương ứng.
