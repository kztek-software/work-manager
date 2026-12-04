---
step: 3.5
plan: ../PLAN-MASTER.md
agent: devops-lead
status: todo
completed_at:
deps: ["3.4"]
---

# STEP 3.5 — Thẩm định An toàn Migration PostgreSQL 17, Rollback SQL & Phê duyệt Bàn giao Gói `PLAN-02`

## Input nhận
- Toàn bộ hồ sơ kỹ thuật, kiểm toán bảo mật, QA Sign-off và cấu hình Dual-Mode Docker/CI từ Bước 3.1 đến Bước 3.4.

## Nhiệm vụ
Thực hiện thẩm định Two-Eyes của DevOps Lead trên Migration SQL PostgreSQL 17, Rollback script, cấu hình Dual-Mode (`On-Premise PG` ↔ `Cloud HA Redis/S3`) và đối soát 100% chỉ tiêu của `PLAN-02` (`A1-FEAT-02` & `A1-FEAT-03`); xuất bản `docs/deploy/DEPLOY-plan02-backbone-2026-12-04.md`, đóng `PLAN-MASTER.md` (`status: done`) và mở khóa cho các gói giao diện song song của Wave 1 (`PLAN-03`, `PLAN-04`, `PLAN-05`).

## Definition of Done
- [ ] Đối soát đạt `100% PASS` mọi tiêu chí nghiệm thu của `A1-FEAT-02` & `A1-FEAT-03` trong Master Plan.
- [ ] Xuất bản `docs/deploy/DEPLOY-plan02-backbone-2026-12-04.md` (+ `.docx`, `.pdf`).
- [ ] Đóng `STEP-3.5` và `PLAN-MASTER.md` (`status: done` + xuất đủ `.docx` & `.pdf`), commit bước cuối.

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
