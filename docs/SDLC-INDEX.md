# CHỈ MỤC QUẢN TRỊ 17 TÀI LIỆU VÒNG ĐỜI PHÁT TRIỂN PHẦN MỀM CHUẨN KZTEK (SDLC MASTER DOCUMENT INDEX — RULE R13 & R15)

- **Mã tài liệu:** `SDLC-INDEX`
- **Phiên bản:** `1.5` — Hoàn Tất Hạ Tầng, Cổng CI `GATE G2` (`167` tests) & Đủ Bộ Hồ Sơ Nghiệm Thu **Wave 2 (`PLAN-06 + PLAN-07 + PLAN-08 = 330 MD`)** — Sẵn Sàng Đóng Cổng `GATE G2` Tại Bước `4.6`
- **Phiên bản phần mềm:** `0.4.0-wave2-gate-g2` (`Wave 0 / Gate G0` + `Wave 1 / Gate G1` + Toàn Bộ `Wave 2 / Gate G2` — Đã Ký `QA-SIGNOFF GO`)
- **Ngày ban hành:** `2026-12-07`
- **Đơn vị thiết lập & cập nhật:** `DevOps & SDLC Governance (Wave 0 → Wave 1 Gate G1 → Bước 4.5 Wave 2 Gate G2)`
- **Đơn vị thẩm định độc lập:** `Documentation Reviewer (L4)` & `DevOps Lead (L3)`
- **Quy chuẩn áp dụng:** `Rule R1` (Xuất bản `.docx`/`.pdf`), `Rule R13` (Đủ 17 tài liệu tuần tự `01_VS` → `17_Admin_Guide`, độ trễ tối đa `≤ 14` ngày), `Rule R15` (Chống sơ sài tuyệt đối, Reverse Code-to-Doc, `100%` sơ đồ PNG, sạch LaTeX thô)

---

## 1. Mục Đích & Nguyên Tắc Kỷ Luật Quản Trị Tài Liệu (`Zero-Tolerance Governance`)

Tài liệu này đóng vai trò **Sổ cái Kiểm soát Trung tâm (`Single Source of Truth Registry`)** cho toàn bộ **17 bộ hồ sơ vòng đời phát triển phần mềm (`SDLC`)** bắt buộc của thương hiệu **KZTEK**, xuyên suốt lộ trình `13 Sprints` (`Sprint 0 → Sprint 12`, tương ứng `4` cổng kiểm duyệt chất lượng `Gate G0 → Gate G3`) trên cả **5 bề mặt sản phẩm** (`A1` Web Core, `A2` Mobile Responsive PWA, `A3` Desktop `/desktop` & Electron, `A4` Mobile C# .NET 8 Avalonia, `A5` Customer Ticket Portal).

Mọi thành viên kỹ thuật và quản trị dự án phải tuân thủ 5 nguyên tắc bất di bất dịch sau:
1. **Bảo toàn thứ tự đánh số tuần tự `01 → 17` (`Chronological Indexing`):** Toàn bộ 17 đầu mục tài liệu bắt buộc giữ nguyên mã định danh từ `01_VS` đến `17_Admin_Guide` đúng theo trình tự hình thành của vòng đời dự án; nghiêm cấm đảo lộn thứ tự hoặc dùng các mã đánh số lịch sử đã bãi bỏ.
2. **Cập nhật cuốn chiếu trong cùng phiên làm việc (`Rule R8 & DEP-06`):** Bất kỳ thay đổi nào về yêu cầu nghiệp vụ, lược đồ cơ sở dữ liệu PostgreSQL 17, hợp đồng REST API, giao diện người dùng hay cấu hình triển khai đều phải cập nhật đồng bộ tài liệu đối ứng trước `17:00 Ngày thứ 8` của mỗi Sprint; không để độ lệch thời gian giữa mã nguồn và tài liệu vượt quá `14 ngày`.
3. **Đạt chuẩn Người nhận Mới Tinh (`Recipient Persona — Rule R15.3 & R15.11`):** Mỗi bộ tài liệu phải đủ độ sâu thực chiến để một kỹ sư, nhân viên vận hành hoặc quản trị viên mới tiếp nhận lần đầu có thể tự cài đặt, cấu hình và sử dụng trọn vẹn hệ thống mà không cần hướng dẫn miệng.
4. **Chuẩn hóa Trình bày & Hình ảnh Thương hiệu (`Rule R1 & R15.7–R15.10`):** `100%` kiến trúc và luồng xử lý phải kết xuất thành ảnh `.png` sắc nét (`≥ 300 DPI`, kích thước in `≤ 5.8" × 5.5"`), sử dụng ký hiệu toán học Unicode (`≥`, `≤`, `×`, `±`, `→`), cột diễn giải chiếm `35%–55%` chiều rộng bảng và xuất đủ cặp `.docx` + `.pdf`.
5. **Chốt chặn Cổng Chất lượng Tự động (`Document Quality Gate`):** Trình kiểm tra `check-sdlc-docs.py` và `lint-doc-quality.py` được thực thi định kỳ tại mỗi cổng `Gate G0 → Gate G3`; tại cổng phát hành thương mại `Gate G3`, lệnh `--strict` bắt buộc đạt **`17/17 OK` (`0 MISSING`, `0 OUTDATED`, `0 ERROR`)**.

![Hình 1: Khung quản trị tuần tự 17 tài liệu SDLC chuẩn KZTEK (01_VS → 17_Admin_Guide) theo 6 pha vòng đời và 4 cổng kiểm duyệt Gate G0 → Gate G3](images/sdlc-17-docs-gate-roadmap.png)
*Hình 1: Sơ đồ phân bổ 17 tài liệu SDLC chuẩn KZTEK theo 6 pha vòng đời phát triển và lộ trình khóa cổng kiểm duyệt Gate G0 → Gate G3.*

---

## 2. Bảng Chỉ Mục Chuẩn 17 Tài Liệu SDLC & Ánh Xạ Hồ Sơ Hiện Hữu (`Gate G0` + `Wave 1 / Gate G1` + Toàn Bộ `Wave 2 / Gate G2`)

Bảng dưới đây niêm yết chính xác thứ tự `01 → 17` theo quy chuẩn `Rule R13`, đối chiếu trực tiếp với các bộ hồ sơ chuyên môn đã được phê duyệt và xuất bản `.docx`/`.pdf` tính đến Bước `4.5` chuẩn bị đóng cổng **`Wave 2 / Gate G2` (`PLAN-06 + PLAN-07 + PLAN-08`, `2026-12-07`)**:

| TT & Mã Chuẩn | Tên Tài Liệu Chuẩn KZTEK (`VI / EN`) | Pha SDLC & Vai Trò Chủ Trì | Hồ Sơ Nền Tảng Đã Xuất Bản Trong Kho Lưu Trữ (`docs/`) | Trạng Thái Hiện Tại (`G0 + G1 + Wave 2 G2`) | Mốc Chuẩn Hóa Mã Tệp Đích (`01..17`) |
|---|---|---|---|---|---|
| **`01_VS`** | **Tài liệu Tầm nhìn & Phạm vi** (`Vision and Scope`) | Pha 1 (Khởi tạo) • `Product Manager` | `docs/prd/PRD-market-leader-strategy-2026-12-03.md` (+ `.docx`, `.pdf`) | **ĐÃ CÓ NỀN TẢNG** *(Đạt 100/100 DOC-REVIEW)* | Đồng bộ sang `docs/sdlc/01_VS_WorkOS.md` tại **`Gate G3`** |
| **`02_PMP`** | **Kế hoạch Quản lý Dự án** (`Project Management Plan`) | Pha 1 (Khởi tạo) • `Project Manager` | `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md`, `RESOURCE-ALLOCATION-market-leader-2026-12-03.md`, `PLAN-wave1-.../PLAN-MASTER.md` & `docs/plans/PLAN-wave2-gantt-field-sla-g2-2026-12-07/PLAN-MASTER.md` | **ĐÃ CÓ ĐẦY ĐỦ** *(13 Sprints, 1.040 MD, Wave 2 330 MD)* | Đồng bộ sang `docs/sdlc/02_PMP_WorkOS.md` tại **`Gate G3`** |
| **`03_BRD`** | **Tài liệu Yêu cầu Nghiệp vụ** (`Business Requirements Document`) | Pha 2 (Phân tích) • `Business Analyst` | `docs/prd/PRD-market-leader-strategy-2026-12-03.md` (Mục 1–6) & `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` | **ĐÃ CÓ NỀN TẢNG** *(12 GAPs, 6 Trụ cột, 3 Gói TM)* | Tách chuyên biệt `docs/sdlc/03_BRD_WorkOS.md` tại **`Gate G3`** |
| **`04_SRS`** | **Đặc tả Yêu cầu Phần mềm** (`Software Requirements Specification`) | Pha 2 (Phân tích) • `Business Analyst` | `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md`, `docs/specs/AC-task-lifecycle-updates.md` & đặc tả chi tiết `BR-06..18`, `EC-01..12` trong `TDD-wave2-gantt-field-sla-g2-2026-12-07.md` | **ĐÃ PHỦ `WAVE 2`** *(12 Epics, 12 US, 18 BR, 12 EC)* | Chuẩn hóa `docs/sdlc/04_SRS_WorkOS.md` tại **`Gate G3`** |
| **`05_RTM`** | **Ma trận Truy vết Yêu cầu** (`Requirements Traceability Matrix`) | Pha 2 (Phân tích) • `Business Analyst` & `QA Lead` | Ma trận `25` giao điểm trong `SPEC`, `QA-SIGNOFF-wave1-gate-g1-2026-12-06.md` (`10/10` G1) & Mục 2 ma trận đối soát `10/10` tiêu chí `GATE G2` (`A1..A5`) trong `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.md` | **ĐÃ PHỦ TRỌN `GATE G2`** *(10/10 tiêu chí `A1..A5`)* | Tách tệp độc lập `docs/sdlc/05_RTM_WorkOS.md` nối `BR ↔ API ↔ TC` tại **`Gate G3`** |
| **`06_HLD_SAD`** | **Thiết kế Kiến trúc Hệ thống** (`High-Level Design / System Architecture`) | Pha 3 (Thiết kế) • `Tech Lead` & `CTO` | `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md`, `ADR-001-system-architecture-roadmap.md` & `ADR-002-market-leader-product-roadmap.md` | **ĐÃ CÓ ĐẦY ĐỦ** *(Dual-Mode Seam, STRIDE, 7 DEC)* | Hợp nhất thành `docs/sdlc/06_HLD_SAD_WorkOS.md` tại **`Gate G3`** |
| **`07_DBDD`** | **Thiết kế Cơ sở Dữ liệu** (`Database Design Document`) | Pha 3 (Thiết kế) • `Tech Lead` & `Senior Dev` | `prisma/schema.prisma` (`37/37` bảng PG17), `prisma/migrations/20261204_plan02_wbs_dag_outbox_fts/migration.sql`, `prisma/migrations/20261207_wave2_gantt_field_sla_g2/{migration,down}.sql` & `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` | **ĐÃ NÂNG CẤP PG17 `WAVE 2`** *(37 bảng, `11` chỉ mục PG17)* | Hợp nhất chính thức thành `docs/sdlc/07_DBDD_WorkOS.md` tại **`Gate G3`** |
| **`08_API_Spec`** | **Đặc tả API & Phần cứng** (`API & Hardware Specification`) | Pha 3 (Thiết kế) • `Tech Lead` & `Senior Dev` | `public/openapi.json` (`OpenAPI 3.1.0`, `45` schemas / `26` paths, `src/contracts/*`), `docs/api/REST-API-SPECIFICATION.md` & `TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (`111/111` routes Zero-Trust) | **ĐÃ KHÓA `OPENAPI 3.1.0` `G2`** *(111 REST routes, `0` drift CI)* | Chuẩn hóa thành `docs/sdlc/08_API_Spec_WorkOS.md` tại **`Gate G3`** |
| **`09_UI_UX`** | **Đặc tả Giao diện Người dùng** (`UI / UX Specification`) | Pha 3 (Thiết kế) • `UI/UX Designer` & `UX/UI Reviewer` | `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md`, `UXR-wave0-gate-g0` (`30` ảnh), `UX-REFLECTION-wave1-gate-g1` (`12` ảnh) & `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md` (`24` ảnh Light/Dark `A1..A5` + `Field Solar 16.2:1`, `4/4` trục R1–R4 PASS) | **ĐÃ THẨM ĐỊNH `GATE G2`** *(4/4 trục R1–R4 PASS, `66` ảnh)* | Chuẩn hóa `docs/sdlc/09_UI_UX_WorkOS.md` tại **`Gate G3`** |
| **`10_Test_Plan`** | **Kế hoạch Kiểm thử Tổng thể** (`Master Test Plan`) | Pha 3 (Thiết kế) • `QA Lead` | `docs/qa/QA-SIGNOFF-wave0-gate-g0-2026-12-04.md`, `QA-SIGNOFF-plan02-backbone-2026-12-04.md`, `QA-SIGNOFF-wave1-gate-g1-2026-12-06.md` & `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.md` (5 tầng kiểm thử `GATE G2` + Diễn tập hầm B3 `4 giờ`) | **ĐÃ BAN HÀNH `GATE G2`** *(5 tầng kiểm thử + B3 Offline)* | Chuẩn hóa `docs/sdlc/10_Test_Plan_WorkOS.md` tại **`Gate G3`** |
| **`11_LLD_DDD`** | **Tài liệu Thiết kế Chi tiết** (`Low-Level Design / Domain-Driven Design`) | Pha 4 (Phát triển) • `Tech Lead` & `Senior Dev` | `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (+ 2 sơ đồ `300 DPI`), `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.md` (`OWASP 10/10`, `STRIDE 6/6`, `TL-FIX-G2-01..04`) cùng trọn bộ `TDD`/`REVIEW` `Wave 0 + Wave 1` | **ĐÃ CÓ ĐẦY ĐỦ `WAVE 0 + 1 + 2`** | Hợp nhất cuốn chiếu vào `docs/sdlc/11_LLD_DDD_WorkOS.md` tại **`Gate G3`** |
| **`12_Test_Cases`** | **Kịch bản Kiểm thử Chi tiết** (`Test Cases / Test Scripts`) | Pha 4 (Phát triển) • `QA Engineer` | `docs/qa/QA-REPORT-wave2-gate-g2-2026-12-07.md` (+ `QA-REPORT` `G0`, `PLAN-02`, `G1`) + **`167` bài test tự động** (`Vitest 131`, `Playwright 20` gồm `wave2-gate-g2.spec.ts`, `Avalonia.Headless 16` gồm diễn tập hầm B3 `4 giờ`) | **ĐÃ THỰC THI `167/167 PASS`** *(0% hồi quy)* | Mở rộng danh mục kịch bản vào `docs/sdlc/12_Test_Cases_WorkOS.md` tại **`Gate G3`** |
| **`13_TSR`** | **Báo cáo Kết quả Kiểm thử** (`Test Summary Report`) | Pha 4 (Phát triển) • `QA Lead` | `docs/qa/QA-REPORT-wave2-gate-g2-2026-12-07.md`, `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.md` (`GO / APPROVED`, `P0=P1=P2=0`, `COUNT([TEST])=0`) & bộ `QA-SIGNOFF` `G0 + PLAN-02 + G1` | **ĐÃ KÝ DUYỆT `GO / GATE G2`** *(167/167 PASS, `P0=P1=0`)* | Phát hành biên bản `docs/sdlc/13_TSR_WorkOS.md` tại **`Gate G3`** |
| **`14_Deployment`** | **Hướng dẫn Cài đặt & Triển khai** (`Deployment & Installation Guide`) | Pha 5 (Triển khai) • `DevOps Lead` & `DevOps Engineer` | `.github/workflows/ci-gate-g0.yml` (cổng CI `GATE G2` `167` tests + PG17 Wave 2 Migration + God-Component Guard `83` files `< 300` dòng), `.env.example` (Fail-Closed Wave 2: `GIT_WEBHOOK_SECRET`, `ZALO_ZNS_*`, `UPLOAD_CHUNK_MAX_MB`, `ENCRYPTION_KEY 64 hex`), `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf` — kèm `Safe Transactional DOWN Migration 1:1`) & bộ `INFRA` `G0 + PLAN-02` | **ĐÃ KHÓA CI & INFRA `GATE G2`** *(Chờ `DEPLOY-wave2` Bước `4.6`)* | Chuẩn hóa `docs/sdlc/14_Deployment_WorkOS.md` (gồm cả `Dual-Mode` & `.msi`) tại **`Gate G3`** |
| **`15_RN`** | **Ghi chú Phát hành** (`Release Notes`) | Pha 5 (Triển khai) • `Tech Lead` & `DevOps Lead` | `docs/deploy/DEPLOY-wave0-gate-g0-2026-12-04.md`, `DEPLOY-plan02-backbone-2026-12-04.md`, `DEPLOY-wave1-gate-g1-2026-12-06.md` & dự phòng `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.md` (Bước `4.6` `devops-lead`) | **ĐÃ PHÁT HÀNH `G0 + G1` • SẴN SÀNG `G2`** | Xuất bản `docs/sdlc/15_RN_WorkOS.md` chính thức tại **`Gate G3`** |
| **`16_User_Manual`** | **Tài liệu Hướng dẫn Sử dụng** (`User Manual / Guide`) | Pha 5 (Triển khai) • `Documentation Writer` & `BA` | Kho `66` ảnh thực địa chuẩn KZTEK: `30` ảnh `Wave 0` (`docs/ux-review/screenshots/2026-12-04/`) + `12` ảnh `Wave 1` (`docs/qa/images/wave1-g1/`) + `24` ảnh `Wave 2` Light/Dark (`docs/qa/images/wave2-g2/` — `Gantt`, `Timesheet`, `Docs`, `Portal SLA/CSAT`, `Desktop Timer`, `Mobile A2`) | **ĐÃ CÓ TƯ LIỆU ẢNH `66` MÀN HÌNH** *(Chốt UI Wave 2)* | Biên soạn toàn trình `docs/sdlc/16_User_Manual_WorkOS.md` tại **`Gate G3`** |
| **`17_Admin_Guide`** | **Hướng dẫn Quản trị & Vận hành** (`System Admin & Operations Guide`) | Pha 6 (Bảo trì 24/7) • `DevOps Lead` & `SysAdmin` | Quy trình vận hành `Dual-Mode On-Premise vs Cloud HA` + `Safe SQL Rollback 1:1` tại `INFRA-wave2-gate-g2-2026-12-07.md` & `INFRA-plan02-dualmode-and-migration-2026-12-04.md`, cấu hình Fail-Closed `Zalo ZNS` / `Git Webhook` trong `.env.example` | **ĐÃ CÓ RUNBOOK `WAVE 2 + ROLLBACK 1:1`** | Hoàn thiện `docs/sdlc/17_Admin_Guide_WorkOS.md` (`SSO`, `Ollama LAN`, `Backup`) tại **`Gate G3`** |

---

## 3. Lộ Trình Hoàn Thiện & Khóa Cổng Kiểm Định Từ `Gate G0` Đến `Gate G3`

Để tránh dồn khối lượng biên soạn tài liệu vào tuần cuối cùng của dự án (`RISK-EM-08`), lộ trình chuẩn hóa sang thư mục định danh `docs/sdlc/01_VS..17_Admin_Guide` được chia đều thành 4 chặng kiểm soát cứng:

| Cổng Nghiệm Thu | Thời Điểm Chốt | Đầu Mục SDLC Bắt Buộc Hoàn Tất / Cập Nhật Mới | Chỉ Tiêu Định Lượng Để Vượt Cổng (`Exit Criteria`) |
|---|---|---|---|
| **`GATE G0`** *(Cuối `Sprint 0` — Tuần 2)* | `2026-12-04` *(ĐÃ ĐÓNG)* | Khởi tạo `docs/SDLC-INDEX.md`; khóa đủ bộ hồ sơ nền tảng của `Wave 0` (`PRD`, `SPEC`, `DESIGN`, `ARCH-AUDIT`, `MASTER-PLAN`, `ADR-002`, `TDD`, `REVIEW-STRIDE`, `UXR`, `QA-REPORT`, `QA-SIGNOFF`, `INFRA`, `DEPLOY`). | `100%` tài liệu đợt `Wave 0` có đủ cặp `.docx` & `.pdf` hợp lệ (`Rule R1`), `0` lỗi định dạng LaTeX / bảng biểu / ảnh tràn trang. |
| **`GATE G1`** *(Cuối `Sprint 4` — Tuần 10)* | `2026-12-07` *(ĐÃ ĐÓNG)* | Khóa trọn bộ hồ sơ `Wave 1` (`PLAN-02 → PLAN-05`): `TDD-wave1-ui`, `REVIEW-wave1-g1-stride-audit`, `UX-REFLECTION-wave1-gate-g1` (`12` ảnh), `QA-REPORT-wave1-gate-g1`, `QA-SIGNOFF-wave1-gate-g1` (`125/125 PASS`), cổng CI `GATE G1` (`God-Component Guard < 300 dòng`), và biên bản phê duyệt phát hành `DEPLOY-wave1-gate-g1-2026-12-06`. | `10/10` tiêu chí `GATE G1` đạt `PASS`; `125/125` tests xanh; `0` `!important`; `49/49` files `< 300` dòng; `100%` hồ sơ Wave 1 đủ `.docx`/`.pdf` — **Đã mở khóa Wave 2 (`PLAN-06..08`)**. |
| **`GATE G2`** *(Cuối `Sprint 8` — Tuần 18)* | `2026-12-07` *(SẴN SÀNG ĐÓNG TẠI BƯỚC `4.6`)* | Khóa trọn bộ hồ sơ `Wave 2` (`PLAN-06 → PLAN-08`): `TDD-wave2-gantt-field-sla-g2`, `REVIEW-wave2-g2-stride-audit`, `UX-REFLECTION-wave2-gate-g2` (`24` ảnh Light/Dark), `QA-REPORT-wave2-gate-g2`, `QA-SIGNOFF-wave2-gate-g2` (`167/167 PASS`, `GO`), cổng CI `GATE G2` (`167` tests + PG17 Wave 2 Migration + God-Component Guard `83` files), `INFRA-wave2-gate-g2` (kèm `Safe Transactional DOWN Migration 1:1`), và dự phòng `DEPLOY-wave2-gate-g2` (Bước `4.6`). | `10/10` tiêu chí `GATE G2` đạt `PASS`; `167/167` tests xanh; `111/111` Zero-Trust routes; `OpenAPI 3.1.0` `45` schemas / `26` paths `0-drift`; `0/83` file UI ≥ `300` dòng; `P0=P1=P2=0`, `COUNT([TEST])=0`. |
| **`GATE G3`** *(Cuối `Sprint 12` — Tuần 26)* | Phát hành Thương mại `Work OS 3.0 GA` | Đồng bộ toàn diện cả `17/17` bộ tài liệu với `Sovereign AI Ollama 0-Egress`, `pgvector RAG`, `2FA/OIDC/LDAP SSO`, bộ cài doanh nghiệp `.msi` và diễn tập khôi phục thảm họa. | Chạy `check-sdlc-docs.py --strict --review` và `lint-doc-quality.py docs/sdlc/ --strict` đạt **`PASSED 100%` (`17/17 OK`, `0 MISSING`, `0 OUTDATED`, `0 ERROR`)**. |

---

## 4. Quy Trình Vận Hành Kiểm Tra Tự Động Cổng Tài Liệu (`Verification Commands`)

Trước khi đóng bất kỳ cổng phát hành nào (`Gate G1 → Gate G3`), `DevOps Engineer` và `Documentation Reviewer` thực thi tuần tự 3 lệnh kiểm định dưới đây từ thư mục gốc của dự án:

```powershell
# 1. Đặt bảng mã UTF-8 chuẩn trên môi trường Windows PowerShell
$env:PYTHONIOENCODING = "utf-8"

# 2. Quét sự tồn tại, thứ tự mã 01..17 và độ trễ <= 14 ngày so với commit code mới nhất
python C:/Users/Admin/.gemini/scripts/check-sdlc-docs.py --docs-dir docs --max-drift-days 14

# 3. Kiểm tra chất lượng nội dung, định dạng bảng biểu, sạch LaTeX và độ nét ảnh >= 300 DPI
python C:/Users/Admin/.gemini/scripts/lint-doc-quality.py docs/SDLC-INDEX.md --strict
```

---

## 5. Lịch Sử Cập Nhật (`Revision History`)

| Phiên Bản | Ngày Cập Nhật | Tác Giả & Vai Trò | Nội Dung Thay Đổi Chi Tiết |
|---|---|---|---|
| `1.0` | `2026-12-04` | `DevOps Engineer (L5)` | Khởi tạo lần đầu bảng chỉ mục chuẩn 17 tài liệu SDLC (`01_VS` → `17_Admin_Guide`) theo `Rule R13` & `Rule R15`, ánh xạ trọn bộ hồ sơ `Wave 0 / Gate G0` và khóa lộ trình nghiệm thu tại `Gate G1`, `Gate G2`, `Gate G3`. |
| `1.1` | `2026-12-04` | `DevOps Engineer (L5)` | Cập nhật chỉ mục cho gói nền móng `Wave 1 Backbone (PLAN-02)` giữ nguyên thứ tự `01..17`: liên kết `TDD-plan02`, `REVIEW-plan02-stride-audit`, `public/openapi.json` (`OpenAPI 3.1.0`), `QA-REPORT-plan02-backbone`, `QA-SIGNOFF-plan02-backbone` (`82/82 PASS`), `INFRA-plan02-dualmode-and-migration` và dự phòng `DEPLOY-plan02-backbone`. |
| `1.2` | `2026-12-05` | `DevOps Lead (L3)` | Khóa sổ hoàn tất gói `PLAN-02` tại Bước 3.5: ghi nhận chính thức biên bản phê duyệt phát hành `docs/deploy/DEPLOY-plan02-backbone-2026-12-04.md` (+ `.docx`, `.pdf`) và đồng bộ `INFRA-plan02-dualmode-and-migration-2026-12-04.md` lên `v1.1` (`1:1 Rollback Symmetry`). |
| `1.3` | `2026-12-07` | `DevOps Engineer (L5)` | Cập nhật trọn bộ hồ sơ `Wave 1 — GATE G1` (`PLAN-03 + PLAN-04 + PLAN-05`) giữ nguyên thứ tự chuẩn `01..17` (`Rule R13`): ghi nhận `TDD-wave1-ui`, `REVIEW-wave1-g1-stride-audit`, `UX-REFLECTION-wave1-gate-g1` (`12` ảnh Light/Dark), `QA-REPORT-wave1-gate-g1`, `QA-SIGNOFF-wave1-gate-g1` (`125/125 PASS`, `GO`), cổng CI `GATE G1` (`wave1-gate-g1.spec.ts` + God-Component Guard `< 300` dòng + `0` `!important`), `.env.example` Fail-Closed và dự phòng `DEPLOY-wave1-gate-g1` cho Bước `4.6`. |
| `1.4` | `2026-12-07` | `DevOps Lead (L3)` | Khóa sổ hoàn tất Cổng **`GATE G1`** tại Bước `4.6`: ghi nhận chính thức biên bản phê duyệt phát hành `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf`), xác nhận `10/10` tiêu chí `GATE G1` đạt `PASS`, đóng `PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06` (`status: done`) và mở khóa **Wave 2 (`PLAN-06`, `PLAN-07`, `PLAN-08` = `330 MD`)**. |
| `1.5` | `2026-12-07` | `DevOps Engineer (L5)` | Cập nhật trọn bộ hồ sơ **`Wave 2 — GATE G2`** (`PLAN-06 + PLAN-07 + PLAN-08 = 330 MD`) tại Bước `4.5` giữ nguyên thứ tự chuẩn `01..17` (`Rule R13`): ghi nhận `TDD-wave2-gantt-field-sla-g2`, `REVIEW-wave2-g2-stride-audit`, `UX-REFLECTION-wave2-gate-g2` (`24` ảnh Light/Dark + `Field Solar 16.2:1`), `QA-REPORT-wave2-gate-g2`, `QA-SIGNOFF-wave2-gate-g2` (`167/167 PASS`, `GO`), cổng CI `GATE G2` (`167` tests + PG17 Wave 2 Migration + God-Component Guard `83` files), `.env.example` Fail-Closed Wave 2, `INFRA-wave2-gate-g2-2026-12-07` (kèm SQL Rollback đối xứng `1:1`) và dự phòng `DEPLOY-wave2-gate-g2` cho Bước `4.6`. |
