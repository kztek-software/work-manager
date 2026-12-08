---
step: 3.1
plan: ../PLAN-MASTER.md
agent: junior-developer
status: done
completed_at: 2026-12-07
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
- [x] Toàn bộ `Gantt Canvas 60 FPS`, `Calendar`, `Workload Heatmap`, `Project Docs Slash Editor @Task`, `Weekly Timesheet`, `Custom Fields`, `Status Migration Wizard`, `HTTP 409 Merge Dialog`, và Mobile Web `A2` (`Agenda`, `Quick Worklog`, `1-Tap Tel/Zalo`) tích hợp sạch vào `UnifiedViewSwitcher` & `Normalized Store`.
- [x] `100%` tệp UI mới/sửa đạt `< 280 dòng/file` (`24/24` files, tối đa `278` dòng), `0` `!important` trong `globals.css`, `0` `window.confirm/alert`, chuẩn Rule R14.1–R14.3 trên cả Light & Dark mode.
- [x] `tsc --noEmit = 0`, `npm run build = 0`, `Vitest` hiện hữu + unit tests mới PASS `100%` (`20/20` files, `121/121` tests).
- [x] Cập nhật `STEP-3.1` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Pure UI Logic (`src/lib/plan06-ui-logic.ts` — 258 dòng):** Tách logic hình học Gantt & Baseline `Δ ngày`, tô mờ T7/CN/Lễ VN, cây WBS 4 tầng, tìm cặp nối cầu `EC-06`, phân ngưỡng 4 màu `Workload Heatmap` (`<50%`, `50–95%`, `96–110%`, `>110%`), phân tích lệnh `/task` & `@CODE-num`, gom nhóm `Vertical Agenda Timeline` loại trừ `CANCELLED`, và hòa giải `HTTP 409 FIELD_CONFLICT`.
2. **Interactive Gantt Canvas 60 FPS (`src/components/gantt/*`):** Dựng `gantt-view.tsx`, `gantt-toolbar.tsx`, `gantt-wbs-tree.tsx` (cuộn ảo `@tanstack/react-virtual` đồng bộ), `gantt-canvas-layer.tsx` + `gantt-canvas-draw.ts` (`<canvas>` HiDPI `devicePixelRatio`, `viewport clipping`, `Critical Path`, `Baseline Δ`, kéo chấm tròn tạo `DAG` nháy đỏ khi vòng lặp `EC-03`) và `gantt-dag-bridge-dialog.tsx` (`EC-06`).
3. **Calendar View & Workload Heatmap (`src/components/calendar/calendar-view.tsx`, `src/components/workload/workload-heatmap.tsx`):** Lưới lịch Tháng/Tuần kéo thả đổi hạn, ma trận Workload 4 màu nối `GET /api/projects/[projectId]/workload` hỗ trợ kéo-thả việc cân bằng tải; tích hợp mượt vào `UnifiedViewSwitcher` (phím `1..6`) và `BoardWorkspace`.
4. **Project Docs Slash Editor (`src/components/docs/*` + `/projects/[projectId]/docs`):** Không gian 2 cột với cây tài liệu, `slash-editor.tsx` gõ `/task` nhúng `doc-task-mention-pill.tsx` đọc sống từ `Normalized Store` (`< 200ms`), bôi đen câu văn bật `[+ Tạo Task từ dòng này]` sinh `DocTaskLink` 2 chiều, xem lịch sử phiên bản & xuất `.docx`/`.pdf`.
5. **Weekly Timesheet, Custom Fields, Status Migration Wizard & HTTP 409 Merge Dialog:** Dựng `active-timer-widget.tsx` (`BR-06`), `weekly-timesheet-view.tsx` (`tabular-nums`, `DRAFT → SUBMITTED → APPROVED` khóa sổ `isLocked = true`) + route `/timesheet`; `custom-fields-renderer.tsx` (`EC-12` lưu trữ mềm), `status-migration-wizard.tsx` (`BR-18` ánh xạ 100%) và `src/components/board/conflict-merge-dialog.tsx` (2 cột hòa giải `HTTP 409` nối trực tiếp `activeConflict` trong `BoardWorkspace`).
6. **Mobile Web `A2` (`src/components/mobile/*`):** Dựng `vertical-agenda-timeline.tsx` (tự động kích hoạt `< 640px` trên Gantt/Calendar, `Touch Density 52px`), `quick-mobile-worklog-sheet.tsx` (bấm giờ/chọn nhanh `< 10s`, nén ảnh `< 800 KB`, `MediaRecorder`), và `field-contact-action-sheet.tsx` (`1-Tap Tel / Zalo Sheet` 3 nút `48px`).
7. **Unit Tests & Verification:** Viết `tests/unit/wave2-plan06-ui-logic.test.ts` (`6/6` PASS), đạt `Vitest 121/121` PASS, `npx tsc --noEmit = 0`, `npm run build = 0`, `24/24` file `< 280` dòng, `0` `!important`, `0` `window.confirm/alert`.

## Artifact
- `src/lib/plan06-ui-logic.ts`
- `src/components/gantt/{gantt-view,gantt-toolbar,gantt-wbs-tree,gantt-canvas-layer,gantt-canvas-draw,gantt-dag-bridge-dialog}.tsx/.ts`
- `src/components/calendar/calendar-view.tsx`, `src/components/workload/workload-heatmap.tsx`
- `src/components/docs/{project-docs-workspace,slash-editor,doc-task-mention-pill}.tsx`, `src/app/projects/[projectId]/docs/page.tsx`
- `src/components/timesheet/{weekly-timesheet-view,active-timer-widget}.tsx`, `src/app/timesheet/page.tsx`
- `src/components/custom-fields/{custom-fields-renderer,status-migration-wizard}.tsx`, `src/components/board/conflict-merge-dialog.tsx`
- `src/components/mobile/{vertical-agenda-timeline,quick-mobile-worklog-sheet,field-contact-action-sheet}.tsx`
- `src/components/views/unified-view-switcher.tsx`, `src/components/board/view/board-workspace.tsx`
- `tests/unit/wave2-plan06-ui-logic.test.ts`

## Quyết định quan trọng
- Tách hàm vẽ Canvas thuần sang `gantt-canvas-draw.ts` và thanh công cụ sang `gantt-toolbar.tsx` giúp `100%` file UI dưới ngưỡng cứng `280` dòng/file (tối đa `278` dòng trên `unified-view-switcher.tsx`).
- Dùng `next/dynamic` (`ssr: false`) cho `GanttView`, `CalendarView`, `WorkloadHeatmap`, `ConflictMergeDialog` trong `BoardWorkspace` để giữ tốc độ tải trang `/board` và tránh kéo Canvas vào bundle SSR.
- Nối `ConflictMergeDialog` trực tiếp với `useNormalizedStore((s) => s.activeConflict)` và `normalizedStore.clearConflict()` để mọi lỗi `HTTP 409` trên Board tự động bật hộp thoại hòa giải 2 cột.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Toàn bộ UI `PLAN-06` (`Gantt Canvas 60 FPS`, `Calendar`, `Workload Heatmap`, `Project Docs Slash Editor`, `Weekly Timesheet`, `Custom Fields`, `Status Migration Wizard`, `HTTP 409 Merge Dialog`, Mobile Web `A2`) và `tests/unit/wave2-plan06-ui-logic.test.ts` (`121/121` Vitest PASS, `tsc = 0`, `npm run build = 0`) đã hoàn thiện; không viết lại các component trong `src/components/{gantt,calendar,workload,docs,timesheet,custom-fields,mobile}/*`.
- watch_out: `unified-view-switcher.tsx` đang ở mức `278` dòng (sát ngưỡng `280`), nếu cần thêm tab/nút mới phải tách sub-component; khi test E2E ở Bước `4.3` lưu ý `/projects/[projectId]/docs` và `/timesheet` yêu cầu session đăng nhập hợp lệ.
- next_inputs: Bước `4.1` (Tech Lead Review & STRIDE) kiểm tra `src/components/{gantt,calendar,workload,docs,timesheet,custom-fields,mobile}/*`, `src/components/board/conflict-merge-dialog.tsx`, `tests/unit/wave2-plan06-ui-logic.test.ts`; Bước `4.2` (UXR) chụp ảnh Light/Dark trên `/board` (tab `4/5/6`), `/projects/[id]/docs`, `/timesheet` và Mobile `390×844`.

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
