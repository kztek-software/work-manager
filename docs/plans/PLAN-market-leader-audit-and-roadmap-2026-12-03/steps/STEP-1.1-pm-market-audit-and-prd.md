---
step: 1.1
plan: ../PLAN-MASTER.md
agent: product-manager
status: todo
completed_at:
deps: []
---

# STEP 1.1 — Phân tích Thị trường, Ưu/Nhược điểm Sản phẩm & Chiến lược Top 1

## Input nhận
- Yêu cầu gốc của User & Scope đã chốt (Pre-0a): Phân tích toàn diện ứng dụng KZTEK Work Management hiện tại (ưu/nhược điểm), đối sánh thị trường toàn phân khúc (All-in-One Enterprise Work OS: R&D/Agile + Field Operations + CSKH + AI), đề xuất chiến lược dẫn đầu thị trường.
- Context hints từ `_workspace/CONTEXT-HINTS.md` và `code-graph/CODE-GRAPH.md`.

## Nhiệm vụ
Khảo sát toàn bộ tính năng hiện có của hệ sinh thái KZTEK Work Management (Web App, Mobile Responsive Web, Desktop Workstation/Electron, Mobile C# Avalonia, Customer Ticket Portal, Integrations), phân tích sâu Ưu điểm cốt lõi & Nhược điểm nghiệp vụ, đối sánh trực diện với Linear, Jira, ClickUp, Asana, Lark/Base.vn và lập PRD Chiến lược Đột phá Top 1 Thị trường.

## Definition of Done
- [ ] Khảo sát đầy đủ các phân hệ thực tế trong codebase (`src/app/`, `desktop/`, `mobile/`, `prisma/schema.prisma`).
- [ ] Xuất bản `docs/prd/PRD-market-leader-strategy-2026-12-03.md` đầy đủ: Phân tích SWOT/Ưu-Nhược điểm hiện trạng, Bảng đối sánh cạnh tranh 6 nền tảng, Định vị khác biệt hóa (Unique Value Proposition & Moat), Hệ trụ cột đột phá Top 1 thị trường, KPI đo lường thành công.
- [ ] Chạy `python scripts/md_to_docx_kztek.py` cho file PRD và các file `.md` cập nhật theo Rule R1 (không dùng LaTeX thô).
- [ ] Điền đầy đủ kết quả, Handoff Payload (3 key), commit đúng file của bước 1.1 và cập nhật `PLAN-MASTER.md`.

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
