---
step: 4.3
plan: ../PLAN-MASTER.md
agent: qa-engineer
status: done
completed_at: 2026-12-08T00:53:00Z
deps: [4.1]
---

# STEP 4.3 — Kiểm Thử E2E `GATE G3 GA`, Hồi Quy Toàn Hệ Thống (`G0 + PLAN-02 + G1 + G2 + G3`), Bảo Mật & Benchmark `100+` Dự Án (`:3018`) (`∥ 4.2`)

## Input nhận
- Handoff Payload từ `STEP-4.1`.
- `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (§7.3 tiêu chí cứng `GATE G3`).
- `tests/e2e/wave0-gate-g0.spec.ts`, `tests/e2e/plan02-backbone.spec.ts`, `tests/e2e/wave1-gate-g1.spec.ts`, `tests/e2e/wave2-gate-g2.spec.ts`.
- Lưu ý tách cổng chạy song song: **Bước `4.3` dùng duy nhất cổng `:3018`** (tuyệt đối không dùng `:3017` của Bước `4.2`), tắt sạch tiến trình máy chủ sau khi test xong.

## Nhiệm vụ
Viết & chạy bộ kiểm thử E2E, bảo mật, hiệu năng và hồi quy toàn diện trên môi trường PG17 thực địa tại cổng **`:3018`** (chạy song song `∥` với Bước `4.2`), dọn sạch toàn bộ dữ liệu kiểm thử (`COUNT([TEST]) = 0`).

## Definition of Done
- [x] Viết & chạy `tests/e2e/wave3-gate-g3-ga.spec.ts` PASS `5/5` (`100%`) trên cổng `:3018`.
- [x] Chạy trọn bộ hồi quy `G0 + PLAN-02 + G1 + G2 + G3` (`25` E2E), `Vitest` (`183/183`), `dotnet test --no-build` (`21/21`).
- [x] Benchmark `103` dự án đạt **`P95 = 15.35ms < 120ms`**; `0-byte Egress`; `0%` rò rỉ `FieldPolicyGuard`/`RAG`; `SecurityAuditLog` PG17 Trigger chặn `UPDATE/DELETE` (`42501`); `Remote Wipe` trả `403 ACCOUNT_DEACTIVATED`.
- [x] Vá dứt điểm 02 lỗi hồi quy Wave 0 (`QA-BUG-G3-01` P1 & `QA-BUG-G3-02` P2) ở Vòng 2 và tái chạy đạt **`229/229` (`100%`) PASS** (`25/25` E2E + `183/183` Vitest + `21/21` Avalonia Headless).
- [x] `COUNT([TEST]) = 0` trên toàn bộ bảng PG17; `PORT_3018_ACTIVE = 0`; Trigger bất biến `SecurityAuditLog` ở trạng thái `O` (Enabled).
- [x] Xuất bản `docs/qa/QA-REPORT-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}` chuẩn Rule R1.

## Đã làm
1. **Viết và chạy `tests/e2e/wave3-gate-g3-ga.spec.ts` (`5/5 PASS`):**
   - `TC-G3-01`: Sovereign AI Copilot (`LOCAL_ONLY`, `0-byte Egress`, chặn Cloud Metadata SSRF `TL-FIX-G3-01`, `/api/ai/nl-filter`, `/api/ai/wbs-decompose` `previewOnly: true`, `/api/portal/ai-deflect` `0%` lộ nội bộ, `/api/ai/rag/query` `0%` lộ chéo dự án).
   - `TC-G3-02`: `/automations` UI, tạo quy tắc `When-If-Then`, Dry-Run `SUCCESS`, chặn vòng lặp `hopCount = 4 > 3` (`LOOP_ABORTED`), `VIEWER` bị chặn `403`.
   - `TC-G3-03`: Benchmark `103` dự án đạt `avg = 13.44ms`, **`P95 = 15.35ms < 120ms`**; `FieldPolicyGuard` ẩn `costRate/budgetHours/estimatedCost` với `VIEWER`; Export `DOCX/PDF/XLSX` `200`; Company OKRs CRUD + Link; `/portfolio` & `/mobile` QR Hub (`kztek-work://onboard`).
   - `TC-G3-04`: `/security`, TOTP 2FA setup, SSO Anti-CSRF HMAC State (`TL-FIX-G3-02`), `SecurityAuditLog` SHA-256 `valid: true` + PG17 Trigger chặn `DELETE`/`UPDATE` (`42501`), Remote Wipe `403 ACCOUNT_DEACTIVATED`.
   - `TC-G3-05`: Smoke Crawl 11 tuyến đường chính đạt `0` HTTP 500 & `0` uncaught `pageerror`.
2. **Chạy trọn bộ hồi quy toàn hệ sinh thái (`227/229 PASS`):**
   - `PLAN-02`: `6/6 PASS` (`FTS HTTP P95 = 12.23ms <= 15ms`, `DAG DFS P95 = 0.71ms`).
   - `Wave 1 G1`: `5/5 PASS` (`View Switch P95 = 47.6ms`, `60 FPS`).
   - `Wave 2 G2`: `4/4 PASS` (yêu cầu `GIT_WEBHOOK_SECRET`).
   - `Wave 3 G3`: `5/5 PASS`.
   - `Wave 0 G0`: `3/5 PASS` — phát hiện **`QA-BUG-G3-01` (P1)** tại `TC-G0-02` (`/uploads/portal-quarantine/*` thiếu CSP `sandbox` và `X-Frame-Options` là `SAMEORIGIN` thay vì `DENY` sau commit `a0ba28a`) và **`QA-BUG-G3-02` (P2)** tại `TC-G0-03` (`/my-work` filter `<select>` cao `18px < 44px` ở `390x844`).
   - `Vitest`: **`183/183 PASS`** (27 files, `4.04s`).
   - `Avalonia Headless`: **`21/21 PASS`** (`--no-build`, `1s`).
3. **Vòng 2 — Vá dứt điểm `QA-BUG-G3-01` (P1) & `QA-BUG-G3-02` (P2) & Tái Chạy Đạt `229/229 PASS` (2026-12-08):**
   - Vá `next.config.ts` bổ sung header cách ly cứng cho `/uploads/portal-quarantine/:path*` (`Content-Security-Policy: default-src 'none'; sandbox`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`).
   - Vá `src/app/my-work/my-work-kpi-and-filters.tsx` (`272` dòng) nâng 2 ô lọc `<select>` đạt `min-h-[44px]` trên mobile (`390×844` & `360×800`).
   - Tái chạy đủ 5 bộ Playwright E2E trên cổng `:3018`: **`25/25 PASS (58.7s)`** (`Wave 0 G0` `5/5`, `PLAN-02` `6/6`, `Wave 1 G1` `5/5`, `Wave 2 G2` `4/4`, `Wave 3 G3` `5/5` với Portfolio `103` dự án `P95 = 14.39ms < 120ms`).
   - Tái chạy `npx tsc --noEmit` (`Exit 0`), `npm run build` (`Exit 0`), `npx vitest run` (`27/27` files — **`183/183 PASS`**), `dotnet test --no-build` (**`21/21 PASS`**) → Tổng **`229/229 PASS (100%)`**.
4. **Vệ sinh thực địa:** `PORT_3018_ACTIVE = 0`, `TOTAL_TEST_RECORDS = 0` trên toàn bộ bảng PG17, cả 2 Trigger bất biến `SecurityAuditLog` đều `tgenabled = 'O'`.

## Artifact
- `tests/e2e/wave3-gate-g3-ga.spec.ts`
- `docs/qa/QA-REPORT-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`

## Quyết định quan trọng
- **Gỡ VETO — Đủ điều kiện ký `QA-SIGNOFF` (`GATE G3 — GA 3.0`):** Cả `QA-BUG-G3-01` (P1) lẫn `QA-BUG-G3-02` (P2) đều đã được vá tận gốc và tái kiểm chứng PASS `100%` (`229/229` tests, `P0 = P1 = P2 = P3 = 0`).

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Toàn bộ `229/229` tests đã PASS `100%` (`25/25` Playwright E2E gồm `G0 + PLAN-02 + G1 + G2 + G3`, `183/183` Vitest, `21/21` Avalonia Headless), Portfolio `103` dự án `P95 = 14.39ms < 120ms`, `0-byte Egress`, `COUNT([TEST]) = 0`, `PORT_3018_ACTIVE = 0`.
- watch_out: Không còn lỗi tồn đọng (`P0 = P1 = P2 = P3 = 0`). Lưu ý vận hành `QA-OBS-G3-01`: Production runtime yêu cầu khai báo `ENCRYPTION_KEY` (`>= 32` chars) và `GIT_WEBHOOK_SECRET`.
- next_inputs: `docs/qa/QA-REPORT-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`, `docs/qa/UX-REFLECTION-wave3-ga-2026-12-07.{md,docx,pdf}` bàn giao sang QA Lead (`Bước 4.4`) ký Sign-Off GA 3.0.

## Commit
- Hash: *(Chưa commit — tuân thủ quy tắc chạy song song Bước 4.2 ∥ 4.3)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
