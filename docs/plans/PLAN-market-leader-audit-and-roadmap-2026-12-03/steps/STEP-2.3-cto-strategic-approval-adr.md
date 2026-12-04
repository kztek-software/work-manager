---
step: 2.3
plan: ../PLAN-MASTER.md
agent: cto
status: done
completed_at: "2026-12-04 08:16"
deps: ["2.2"]
---

# STEP 2.3 — Thẩm định Chiến lược Cấp Điều hành (CTO) & Ban hành ADR-002

## Input nhận
- Bộ hồ sơ phân tích toàn diện Phase 1 (`PRD-market-leader-strategy`, `SPEC-feature-gap-and-epics`, `DESIGN-ui-ux-audit-and-blueprint`, `ARCH-AUDIT-comprehensive`), quyết định gốc `ADR-001-system-architecture-roadmap` và Kế hoạch Nguồn lực + Master Plan Đa Ứng dụng (Bước 2.1 `RESOURCE-ALLOCATION`, Bước 2.2 `MASTER-PLAN-multi-app-roadmap`).

## Nhiệm vụ
Thực hiện thẩm định độc lập cấp CTO (Two-Eyes Principle): đánh giá tính sắc bén của lợi thế cạnh tranh (Moat), tính khả thi kiến trúc & ROI của từng giai đoạn, chốt các quyết định kiến trúc trọng yếu (Web/Mobile Web Core vs Native Desktop vs Avalonia Mobile R9, Kiến trúc AI Copilot On-premise/Cloud hybrid, Realtime & Outbox) và ký ban hành `ADR-002-market-leader-product-roadmap.md`.

## Definition of Done
- [x] Xuất bản `docs/architecture/ADR-002-market-leader-product-roadmap.md` chuẩn format ADR (Context, Options Considered, Decision, Consequences, Governance Gates & Kill-Switches).
- [x] Chạy `python scripts/md_to_docx_kztek.py` theo Rule R1, cập nhật step file + `PLAN-MASTER.md` + git commit.

## Đã làm
1. **Thực hiện Two-Eyes Executive Review toàn diện trên 6 hồ sơ Bước 1.1 → 2.2 & kế thừa `ADR-001`:** Đối chiếu thực chứng mã nguồn tháng `12/2026` (xác nhận `5` lỗi `Critical:` còn tồn tại sau G0 và độ lệch đa bề mặt `/desktop`, `mobile/`), đánh giá tính khả thi ROI của ngân sách `1.196 Net MD` (`1.040 MD` trực tiếp + `156 MD` dự phòng) và đối sánh định lượng 3 phương án đầu tư chiến lược (`Phương án A` bảo thủ `~160 MD`, `Phương án B` tái thiết Microservices `> 2.500 MD`, `Phương án C` Modular Monolith Dual-Mode + 5 Apps).
2. **Thiết kế 2 sơ đồ chiến lược & quản trị chuẩn 300 DPI (`≤ 5.8" × 5.5"`, Rule R15.7/R15.8):** Xuất bản `docs/architecture/images/adr-002-strategic-moat-and-options-matrix.png` (`5.75" × 4.80"`) và `docs/architecture/images/adr-002-governance-gates-and-kill-switches.png` (`5.75" × 5.10"`), kiểm tra trực quan từng pixel không xén chữ hay lỗi font.
3. **Soạn thảo và ký ban hành `docs/architecture/ADR-002-market-leader-product-roadmap.md` (+ `.docx`, `.pdf`):** Xác lập Hào sâu phòng thủ 3 trụ cột (`< 50ms Speed` + `Offline Field/Zalo ZNS` + `Sovereign Air-Gapped Ollama AI`), ban hành **7 Mệnh lệnh Điều hành (`DEC-01 → DEC-07`)**, thiết lập **4 Cổng Chặn Giải Ngân (`Gate G0 → G3`)** và **6 Chốt Ngắt Mạch Kiến Trúc Tự Động (`KS-01 → KS-06`)**, phân công thực thi đúng sơ đồ phân cấp `L1 → L2 → L3`.

## Artifact
- `docs/architecture/ADR-002-market-leader-product-roadmap.md`
- `docs/architecture/ADR-002-market-leader-product-roadmap.docx`
- `docs/architecture/ADR-002-market-leader-product-roadmap.pdf`
- `docs/architecture/images/adr-002-strategic-moat-and-options-matrix.png`
- `docs/architecture/images/adr-002-governance-gates-and-kill-switches.png`

## Quyết định quan trọng
- **Phê duyệt Phương án C & Tờ trình Escalation Mục 8 của EM (`DEC-01`):** Chuẩn y ngân sách `1.040 MD` trực tiếp + `156 MD` quỹ dự phòng = `1.196 Net MD` (`4 Squads / 12 nhân sự / 26 tuần`), bắt buộc khóa cứng `Wave 0 (80 MD)` ở 2 tuần đầu tiên và cấp phép trang bị ngay Phòng Lab thiết bị Android/iOS + Mac mini + Apple Dev + mẫu tin `Zalo ZNS` từ Tuần 2–3 cùng máy chủ GPU `≥ 16 GB VRAM` chạy `Ollama` trước cuối `Sprint 7`.
- **Chốt Kiến trúc Modular Monolith PostgreSQL 17+ Thích Ứng Kép & Chuẩn Rule R9 (`DEC-02, DEC-03, DEC-04`):** Cấm tách Microservices trong 24 tháng tới; chuẩn hóa `Dual-Mode Seam` (`Redis/BullMQ` cho Cloud HA ↔ `PG LISTEN/pg-boss` cho 1-Server On-Premise TCO `0đ`); giữ vững trọng tâm `A1 + A2 = 598 MD (57.5%)`, hợp nhất Store/SSE cho `A3` kèm WinForms `KztekComponent` (Rule R9), và tái cấu trúc `A4` thành 4 projects `.NET 8` dùng `100% KztekComponentAvalonia` (Rule R9) + tách 6 `UserControl` (§20.4, `G012`).
- **Áp đặt 4 Cổng Giải Ngân (`G0 → G3`) & 6 Chốt Ngắt Mạch Tự Động (`KS-01 → KS-06` — `DEC-05, DEC-06, DEC-07`):** Cấm merge PR làm trễ chuyển góc nhìn `> 50ms` (`KS-01`), thiếu `withApiAuth`/Sandbox (`KS-02`), vi phạm Rule R9/R14 (`KS-03`), rò rỉ `> 0 byte` ở chế độ `Sovereign AI LOCAL_ONLY` hoặc AI ghi thẳng CSDL bỏ qua `AiPreviewDiffCard` & tiền lọc SQL `FieldPolicyGuard` (`KS-04`), phát sinh God-File `> 350 dòng` / bão ZNS (`KS-05`), hoặc thiếu đồng bộ bộ 17 tài liệu SDLC (`KS-06`).

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất trọn bộ **7 hồ sơ chiến lược – nghiệp vụ – thiết kế – kiến trúc – nguồn lực – kế hoạch thực thi – quyết định điều hành CTO** của đợt kiểm toán & quy hoạch lộ trình **KZTEK Work OS 3.0** (Bước 1.1 → Bước 2.3), bao gồm `ADR-002-market-leader-product-roadmap` (`.md`, `.docx`, `.pdf` + 2 sơ đồ PNG 300 DPI) với 7 lệnh điều hành `DEC-01..07`, 4 cổng `G0..G3` và 6 chốt ngắt mạch `KS-01..06`. Bước 2.4 (`documentation-reviewer`) đóng vai trò kiểm định chất lượng độc lập (Quality Gate), tuyệt đối không viết lại lộ trình hay tính lại công số.
- watch_out: (1) Thẩm định độc lập cả **7 tập tài liệu chính** vừa xuất bản trong plan này theo đủ **5 trục kiểm định chuẩn `documentation-reviewer`** + đóng vai *Recipient Persona* (nhân sự/cấp quản lý mới đọc vào phải hiểu và thực thi được ngay theo Rule R15.11): kiểm tra tính nhất quán số liệu chéo (`1.040 MD` + `156 MD` = `1.196 Net MD`, `A1:510`, `A2:88`, `A3:130`, `A4:182`, `A5:130`, `12 Epics`, `13 Sprints`, `11 gói PLAN-*`), dẫn chứng `file:line` thật, không còn LaTeX thô (`\ge`, `\to`), không `<br>` vỡ bảng, 100% sơ đồ là ảnh `.png ≤ 5.8" × 5.5"` sắc nét, và đủ cặp `.docx` + `.pdf` hợp lệ theo Rule R1; (2) Giữ nghiêm Read-Only trên source code ứng dụng; khi commit Bước 2.4 chỉ `git add` đúng file báo cáo `docs/qa/DOC-REVIEW-market-leader-roadmap-2026-12-03.*`, ảnh (nếu có) và 2 file plan (`STEP-2.4` + `PLAN-MASTER.md`), cấm `git add -A` và cấm `git push`.
- next_inputs: Kiểm định trực tiếp 7 bộ hồ sơ (`.md`, `.docx`, `.pdf` và thư mục `images/` tương ứng): (1) `docs/prd/PRD-market-leader-strategy-2026-12-03.md`, (2) `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md`, (3) `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md`, (4) `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md`, (5) `docs/planning/RESOURCE-ALLOCATION-market-leader-2026-12-03.md`, (6) `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md`, và (7) `docs/architecture/ADR-002-market-leader-product-roadmap.md`; xuất bản báo cáo nghiệm thu tại `docs/qa/DOC-REVIEW-market-leader-roadmap-2026-12-03.md` (+ `.docx`, `.pdf`).

## Commit
- Hash: 94fec83
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
