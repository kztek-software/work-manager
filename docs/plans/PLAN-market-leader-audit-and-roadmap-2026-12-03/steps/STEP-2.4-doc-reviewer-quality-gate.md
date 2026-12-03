---
step: 2.4
plan: ../PLAN-MASTER.md
agent: documentation-reviewer
status: todo
completed_at:
deps: ["2.3"]
---

# STEP 2.4 — Kiểm định Độc lập Chất lượng Hồ sơ Tài liệu & Master Plan (Quality Gate)

## Input nhận
- Toàn bộ 7 tài liệu chuyên môn tạo ra từ Bước 1.1 đến Bước 2.3 cùng thư mục `docs/plans/PLAN-market-leader-audit-and-roadmap-2026-12-03/`.

## Nhiệm vụ
Thẩm định độc lập trên 5 trục: (1) Độ chính xác kỹ thuật & dẫn chứng code thật (Reverse Code-to-Doc), (2) Độ sâu nội dung chống sơ sài (Rule R15), (3) Độ phủ đầy đủ Yêu cầu User (Ưu/Nhược điểm + Đề xuất Top 1 + Plan chi tiết từng loại ứng dụng theo Tính năng/UI/UX), (4) Tuân thủ format thương hiệu & khử sạch LaTeX thô (`\ge`, `\to`...), (5) Kiểm tra sự tồn tại đầy đủ của cặp file `.docx` / `.pdf` cho toàn bộ tài liệu (Rule R1).

## Definition of Done
- [ ] Kiểm tra thực tế toàn bộ 7 tài liệu chính + `PLAN-MASTER.md` + các step files.
- [ ] Xuất bản `docs/qa/DOC-REVIEW-market-leader-roadmap-2026-12-03.md` cấp kết luận thẩm định (`APPROVED` hoặc yêu cầu khắc phục triệt để nếu có thiếu sót).
- [ ] Chạy `python scripts/md_to_docx_kztek.py` cho biên bản review và đảm bảo 100% file `.md` của plan đều có `.docx` hợp lệ, cập nhật step file + đóng `PLAN-MASTER.md` (`status: done`) + git commit.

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
