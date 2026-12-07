---
step: 3.1
plan: ../PLAN-MASTER.md
agent: junior-developer
status: todo
completed_at: null
deps: ["2.1", "2.2"]
---

# STEP 3.1 — Giao Diện `PLAN-06` (`Interactive Gantt Canvas 60 FPS`, `Calendar`, `Workload Heatmap`, `Project Docs Slash Editor`, `Timesheet`, `Custom Fields` & Mobile Web `A2`)

## Input nhận
- `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (Kiến trúc UI `PLAN-06` + `A2` & File Ownership Matrix).
- Handoff Payload từ Bước `2.1` & `2.2` (các API `TimeLog`, `Timesheet`, `ProjectDoc`, `Custom Fields`, `Workflows`, `Recurring`).
- `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` (Design Tokens Light/Dark, Rule R14.1–R14.3).

## Nhiệm vụ
Triển khai toàn bộ giao diện & tương tác cho **`PLAN-06`** (`A1-UI-04`, `A1-UI-05`, `A1-UX-03` + `A2-FEAT/UI/UX-03`), đảm bảo **100% tệp component `< 280 dòng/file`**, **`0` `!important`**, và hỗ trợ đầy đủ Light/Dark mode (có thể chạy song song `∥` Bước `3.2` & `3.3` theo File Ownership Matrix):
1. **`Interactive Gantt Canvas 60 FPS` (`A1-UI-04`, `A1-UX-03`):**
   - Dựng khung chia đôi `Gantt View`: cây WBS 4 tầng bên trái đồng bộ cuộn dọc ảo hóa với lưới Ngày/Tuần/Tháng/Quý bên phải (tô mờ T7/CN/Lễ VN).
   - Lớp `<canvas>` HiDPI (`devicePixelRatio`) vẽ mượt `60 FPS` các mũi tên phụ thuộc `DAG`, đường găng viền đỏ rực `Critical Path`, và thanh bóng mờ `Baseline` (hiển thị độ trượt `Δ ngày`).
   - Tương tác kéo chấm tròn đuôi thanh A nối sang đầu thanh B: nếu tạo vòng lặp `EC-03` nháy đỏ chỉ rõ chu trình xung đột; khi hủy việc trung gian B bật hộp thoại hỏi nối bắc cầu `A → C` (`EC-06`).
2. **`Calendar View` & `Workload Heatmap` Cân Bằng Tải Kéo-Thả (`A1-UI-04`, `A1-UX-03`):**
   - Xây dựng `Calendar View` (Tháng/Tuần) kết nối `UnifiedViewSwitcher` và `Normalized Store`.
   - Xây dựng ma trận `Workload Heatmap` tô màu tải trọng tự động (`< 50%` Xám, `50–95%` Xanh lá, `96–110%` Vàng cam, `> 110%` Đỏ cảnh báo) hỗ trợ kéo-thả thanh công việc từ dòng nhân sự quá tải sang dòng nhân sự còn tải.
3. **`Project Docs Slash Editor` Nhúng `@Task` Sống (`A1-UI-05`, `A1-UX-03` — `US-005`):**
   - Không gian `Project Docs` 2 cột: cây thư mục trang bên trái + trình soạn thảo khối `Slash Editor` bên phải hỗ trợ gõ `/task` nhúng thẻ `@KZ-xxx` sống (tự đổi màu trạng thái `< 200ms` qua SSE) và khung xem lịch sử phiên bản + nút xuất `.docx/.pdf`.
   - Tương tác quét bôi đen câu văn bật thanh nổi `[+ Tạo Task từ dòng này]` trong `2 giây` sinh tự động `DocTaskLink` 2 chiều.
4. **`Weekly Timesheet` Grid, `Custom Fields`, `Status Migration Wizard` & `HTTP 409 Merge Dialog` (`A1-UI-05`, `A1-UX-03` — `EC-02`, `EC-12`):**
   - Bảng lưới `Weekly Timesheet` căn thẳng hàng số giờ `tabular-nums`, thanh trạng thái khóa sổ (`DRAFT → SUBMITTED → APPROVED` khóa cứng `isLocked = true`), kèm widget đồng hồ bấm giờ đơn phiên trên thanh đầu trang.
   - Bộ kết xuất & bộ lọc động `Custom Fields` (Số, Tiền tệ, Ngày, Nhãn chọn, Liên kết), `Status Migration Wizard` bắt buộc ánh xạ đủ `100%` việc cũ khi đổi quy trình (`EC-12`), và `HTTP 409 Merge Dialog` 2 cột khi có xung đột đồng thời (`EC-02`).
5. **Mobile Responsive Web `A2` (`A2-FEAT-03`, `A2-UI-03`, `A2-UX-03`):**
   - Khi mở góc nhìn Tiến độ (`Gantt / Calendar`) trên màn hình `< 640px`, tự động kết xuất **`Vertical Agenda Timeline`** gom nhóm đầu việc & `Milestone` theo ngày (mật độ chạm `Touch Density 52px`).
   - Bổ sung **`Quick Mobile Worklog`** (nhập nhanh giờ làm / bật dừng `Single Active Timer` trong `< 10 giây`, nén ảnh phía client `< 800 KB` & ghi chú âm thanh `MediaRecorder`) và **`1-Tap Tel / Zalo Sheet`** (3 nút lớn `48px`: `Gọi điện ngay`, `Nhắn tin/Gọi Zalo`, `Sao chép số`).

## Definition of Done
- [ ] Toàn bộ `Gantt Canvas 60 FPS`, `Calendar`, `Workload Heatmap`, `Project Docs Slash Editor @Task`, `Weekly Timesheet`, `Custom Fields`, `Status Migration Wizard`, `HTTP 409 Merge Dialog`, và Mobile Web `A2` (`Agenda`, `Quick Worklog`, `1-Tap Tel/Zalo`) tích hợp sạch vào `UnifiedViewSwitcher` & `Normalized Store`.
- [ ] `100%` tệp UI mới/sửa đạt `< 280 dòng/file`, `0` `!important` trong `globals.css`, `0` `window.confirm/alert`, chuẩn Rule R14.1–R14.3 trên cả Light & Dark mode.
- [ ] `tsc --noEmit = 0`, `npm run build = 0`, `Vitest` hiện hữu + unit tests mới PASS 100%.
- [ ] Cập nhật `STEP-3.1` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `src/components/gantt/*` (`gantt-view.tsx`, `gantt-canvas-layer.tsx`, `gantt-wbs-tree.tsx`, `gantt-dag-bridge-dialog.tsx`)
- `src/components/calendar/*`, `src/components/workload/*`
- `src/components/docs/*` (`project-docs-workspace.tsx`, `slash-editor.tsx`, `doc-task-mention-pill.tsx`)
- `src/components/timesheet/*`, `src/components/custom-fields/*`, `src/components/board/conflict-merge-dialog.tsx`
- `src/components/mobile/*` (`vertical-agenda-timeline.tsx`, `quick-mobile-worklog-sheet.tsx`, `field-contact-action-sheet.tsx`)

## Quyết định quan trọng
*(Sẽ ghi nhận sau khi hoàn thành)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Sẽ cập nhật)*
- watch_out: *(Sẽ cập nhật)*
- next_inputs: *(Sẽ cập nhật)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
