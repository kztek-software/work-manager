---
step: 2.2
plan: ../PLAN-MASTER.md
agent: project-manager
status: todo
completed_at:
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
- [ ] Xuất bản `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` đầy đủ, chi tiết thực chiến, có thể dùng ngay để mở các `PLAN-*` thực thi code ở các sprint tiếp theo.
- [ ] Đủ 5 loại ứng dụng × 3 trụ cột (Tính năng, UI, UX) + Lộ trình tổng thể theo Sprint/Milestone.
- [ ] Chạy `python scripts/md_to_docx_kztek.py` theo Rule R1, cập nhật step file + `PLAN-MASTER.md` + git commit.

## Đã làm


## Artifact
- 

## Quyết định quan trọng


## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: 
- watch_out: 
- next_inputs: 

## Commit
- Hash: 
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
