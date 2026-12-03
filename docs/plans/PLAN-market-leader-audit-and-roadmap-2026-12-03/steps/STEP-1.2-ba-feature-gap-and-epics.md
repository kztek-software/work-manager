---
step: 1.2
plan: ../PLAN-MASTER.md
agent: business-analyst
status: done
completed_at: 2026-12-04 00:38
deps: ["1.1"]
---

# STEP 1.2 — Ma trận Khoảng trống Tính năng (Feature Gap) & Danh mục Epics đa ứng dụng

## Input nhận
- Đầu ra chiến lược từ Bước 1.1 (`docs/prd/PRD-market-leader-strategy-2026-12-03.md`) và Handoff Payload của Product Manager (`GAP-01 → GAP-12`, 6 Trụ cột `P1 → P6`, `US-STRAT-01 → US-STRAT-05`).

## Nhiệm vụ
Phân rã chi tiết Ma trận Tính năng Hiện có vs Khoảng trống Nghiệp vụ (Feature Gap Matrix) theo 5 nhóm người dùng (Executive/PMO, Project Lead/Scrum Master, Developer/Member, Kỹ sư Hiện trường, Khách hàng Portal) và 5 bề mặt ứng dụng; đặc tả danh mục Epics, User Stories trọng tâm & Acceptance Criteria cấp cao.

## Definition of Done
- [x] Xuất bản `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` bao phủ đầy đủ các khoảng trống nghiệp vụ (Multiple Views: Gantt/Timeline/Table/Calendar/Workload, Task Dependencies & Subtask Hierarchy, Time Tracking & SLA Engine, Automation No-Code Rules, Docs/Wiki Knowledge Base, AI Copilot, Field Ops Check-in, Omnichannel).
- [x] Mỗi Epic gắn rõ với loại ứng dụng đích (Web Core, Mobile Web, Desktop, Mobile Native Avalonia, Portal) và có Acceptance Criteria đo lường được.
- [x] Chạy `python scripts/md_to_docx_kztek.py` theo Rule R1 và cập nhật step file + `PLAN-MASTER.md` + git commit.

## Đã làm
- Đối chiếu Read-Only các quy tắc vòng đời, phân quyền và DTO hiện hành trong `prisma/schema.prisma`, `src/lib/task-lifecycle.ts`, `src/app/desktop/page.tsx`, `mobile/KztekWorkManagement.Mobile/Models/TaskItem.cs` và `Services/ApiService.cs` để xác lập Ma trận 25 giao điểm nghiệp vụ (`5 Vai trò R1–R5 × 5 Bề mặt A1–A5`) kèm bảng kiểm chứng 7 hạng mục đứt gãy hợp đồng dữ liệu đa nền tảng (`Cross-Surface Parity Audit`).
- Quy hoạch và đặc tả đầy đủ **12 Epics chuẩn hóa (`EPIC-01 → EPIC-12`)** ánh xạ khép kín từ `GAP-01 → GAP-12` và 6 Trụ cột `P1 → P6`, phân bổ vào 3 làn sóng triển khai (`Wave 1 P0`, `Wave 2 P1`, `Wave 3 P2`) kèm KPI nghiệm thu định lượng.
- Biên soạn chi tiết **12 User Stories trọng tâm (`US-001 → US-012`)** theo chuẩn BDD (`Given / When / Then`), **18 Quy tắc Nghiệp vụ cốt lõi (`BR-01 → BR-18`)** và **12 Kịch bản Biên thực chiến (`EC-01 → EC-12`)** xử lý triệt để rớt mạng công trường khi upload ảnh nghiệm thu, xung đột sửa đồng thời, chu trình phụ thuộc vòng tròn `DAG`, lịch nghỉ lễ Quốc gia trong `SLA/Gantt` và bảo mật cấp trường dữ liệu (`Field-Level RBAC`).
- Thiết kế và xuất 2 sơ đồ luồng nghiệp vụ độ phân giải cao `.png` chuẩn Rule R15 (`docs/specs/images/end-to-end-field-ticket-to-sprint-flow.png` và `docs/specs/images/epic-hierarchy-and-automation-flow.png`), nhúng vào đặc tả và xuất bản thành công trọn bộ `.md`, `.docx`, `.pdf`.

## Artifact
- `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md`
- `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.docx`
- `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.pdf`
- `docs/specs/images/end-to-end-field-ticket-to-sprint-flow.png`
- `docs/specs/images/epic-hierarchy-and-automation-flow.png`

## Quyết định quan trọng
- **Chuẩn hóa cây phân cấp 4 tầng & công thức cuộn tiến độ (`BR-01`, `BR-02`):** Giữ vững bất biến loại trừ `CANCELLED` của `src/lib/task-lifecycle.ts` trên toàn bộ 5 bề mặt; tiến độ `Epic / Story` tự cuộn theo trọng số `Story Points` (hoặc `estimatedHours`) của các phần tử con có `status ≠ CANCELLED`, đồng thời chặn vòng lặp đồ thị phụ thuộc bằng `DFS` (`EC-03`).
- **Chiến lược chống mất dữ liệu và chống xung đột đa thiết bị (`EC-01`, `EC-02`, `EC-11`):** Bắt buộc kết hợp `SQLite OfflineMutationQueue` + `Chunked Resumable Upload` + `Idempotency-Key (72h)` cho Mobile hiện trường và kiểm soát đồng thời lạc quan cấp trường (`Field-Level Merge` trên cột `version`) giữa Web/Desktop và Mobile; phân biệt rõ `401 TOKEN_EXPIRED` (giữ hàng đợi chờ đăng nhập lại) với `403 ACCOUNT_DEACTIVATED` (xóa sạch bộ nhớ đệm bảo mật).
- **Bảo mật cấp trường dữ liệu & Chủ quyền AI (`BR-11`, `BR-18`, `EC-05`):** Mọi trạng thái tùy chỉnh (`Custom Workflow`) phải ánh xạ về 5 nhóm gốc để bảo toàn báo cáo toàn công ty; phân quyền `Field-Level Masking` thực thi ngay tại Backend Serializer cho cả REST, SSE, Xuất Excel và ngữ cảnh nạp vào AI Copilot (hỗ trợ chế độ `LOCAL_ONLY` qua `Ollama` nội bộ).

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất phân rã Ma trận 25 giao điểm (`R1–R5 × A1–A5`), bảng đối chiếu 7 điểm lệch pha hợp đồng đa bề mặt, 12 Epics chuẩn hóa (`EPIC-01 → EPIC-12`), 12 User Stories (`US-001 → US-012`), 18 Quy tắc nghiệp vụ (`BR-01 → BR-18`) và 12 Edge Cases (`EC-01 → EC-12`) trong `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md`. `ui-ux-designer` (Bước 1.3) và `tech-lead` (Bước 1.4) tham chiếu trực tiếp các mã `EPIC-01..12`, `US-001..012`, `BR-01..18`, `EC-01..12` mà không cần định nghĩa lại yêu cầu nghiệp vụ.
- watch_out: (1) Giữ nghiêm chế độ Read-Only với source code (`src/`, `prisma/`, `mobile/`, `desktop/`, `windows-tools/`) và chỉ `git add` đúng file của bước mình (cấm `git add -A` và cấm `git push`); (2) Mọi thiết kế bảng dữ liệu và nút/phím tắt ở Bước 1.3 phải tuân thủ cứng KZTEK Rule R14 (`inline-flex items-center`, đủ hotkey/tooltip, cột bảng `Auto-Size *`), còn kiến trúc Mobile C# Avalonia ở Bước 1.3 & 1.4 bắt buộc dùng `KztekComponentAvalonia` theo Rule R9 và xử lý đủ 2 lỗi API `404/405` + 5 trường thiếu trong `TaskItem.cs`; (3) Không dùng `<br>` trong ô bảng Markdown, không dùng LaTeX thô (`\ge`, `\to` → dùng `≥`, `≤`, `→`, `×`), mọi sơ đồ kiến trúc/wireflow phải vẽ thành ảnh `.png` sắc nét kích thước tối đa `5.8" × 5.5"` theo Rule R15.
- next_inputs: Đọc `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` (đặc biệt Mục 2.2 `Cross-Surface Parity Audit`, Mục 3 `EPIC-01 → EPIC-12`, Mục 5 `BR-01 → BR-18`, Mục 6 `EC-01 → EC-12` và Mục 7.2 `Đầu vào riêng cho UX 1.3 & TL 1.4`) kết hợp Mục 6 của `docs/prd/PRD-market-leader-strategy-2026-12-03.md`.

## Commit
- Hash: 7aa41fc
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
