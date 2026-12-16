---
task: github-integration-core
created: 2026-12-14
updated: 2026-12-14
status: in-progress
workflow: WF-FEATURE
priority: P1
---

# PLAN MASTER: Core kết nối GitHub công ty ↔ Project / Sprint / Task

## Mục tiêu
Xây "core" tích hợp GitHub (org của KZTEK) để mỗi **Task** tự gắn với **branch / commit / pull request** liên quan; **Project** gắn với một hoặc nhiều repository; **Sprint** tổng hợp tiến độ code (PR mở/merge, commit) từ task trong sprint. Core thiết kế độc lập để sau này mở rộng (GitLab, CI status, release).

## Nguyên tắc liên kết
- Định danh task: `{Project.key}-{Task.number}` (ví dụ `IPK-123`), không phân biệt hoa thường.
- Tự nhận diện mã task trong: tên branch (`feature/IPK-123-mo-ta`), message commit, tiêu đề / mô tả PR.
- Chỉ nhận mã của project **đã gắn với repo đó** (tránh bắt nhầm `ABC-1` vô nghĩa).
- Từ khóa đóng việc trong PR: `fixes|closes|resolves IPK-123` → khi PR merge mới chuyển trạng thái.
- Liên kết tay (dán URL PR/commit) cho trường hợp không đặt tên theo quy ước.

## Kiến trúc

```
GitHub (org) ──webhook (HMAC SHA-256)──► /api/integrations/github/webhook
                                           │ verify chữ ký + chống trùng X-GitHub-Delivery
                                           ▼
                                   GithubWebhookDelivery (lưu thô, PENDING)
                                           │ worker xử lý (trả 202 ngay, < 10s)
                                           ▼
                 parser mã task ─► upsert GitBranch / GitCommit / GitPullRequest
                                           │
                                           ├─► TaskGitLink (AUTO)
                                           ├─► Activity + chuyển trạng thái task (theo rule project)
                                           ├─► bus.publish(projectId) → board/task cập nhật realtime (SSE)
                                           └─► thông báo (Messtie/Discord, tùy cấu hình)

Đồng bộ bù (instrumentation.ts, mỗi 15 phút) + nút "Đồng bộ lại" ─► GitHub REST API (installation token)
```

### Xác thực: GitHub App (khuyến nghị) thay vì PAT
| | GitHub App | Personal Access Token |
|---|---|---|
| Gắn với cá nhân | Không (nghỉ việc không gãy) | Có |
| Quyền | Chi tiết, theo repo được cài | Rộng |
| Webhook | Cấp App, 1 chỗ cho cả org | Phải tạo từng repo |
| Rate limit | Cao hơn, theo installation | 5.000/giờ/user |

- Ký JWT RS256 bằng `jose` (đã có sẵn) → đổi lấy installation token (cache ~55 phút). Gọi REST bằng `fetch`, **không thêm Octokit**.
- Quyền App: Contents (**read & write** — cần write để tạo branch nhanh, Phase 5), Pull requests (read), Metadata (read); Events: `push` (gồm cả tạo/xóa branch qua `created`/`deleted`), `pull_request`, `pull_request_review`, `installation`, `installation_repositories`.
- Hỗ trợ GitHub Enterprise Server qua cấu hình `githubApiBaseUrl`.

## Mô hình dữ liệu (Prisma)

```prisma
// SystemSetting – thêm
enableGithub            Boolean @default(false)
githubApiBaseUrl        String? // mặc định https://api.github.com (GHES: https://<host>/api/v3)
githubOrg               String?
githubAppId             String?
githubAppPrivateKey     String? @db.Text // mã hóa crypto-secrets
githubWebhookSecret     String? @db.Text // mã hóa crypto-secrets
githubInstallationId    String?
githubClientId          String?          // OAuth của App để user tự liên kết tài khoản
githubClientSecret      String? @db.Text

// User – thêm
githubLogin    String?   @unique
githubUserId   String?   @unique
githubLinkedAt DateTime?

model GitRepository {
  id            String  @id @default(cuid())
  githubId      String  @unique   // repo id (bền khi đổi tên repo)
  fullName      String            // org/repo
  defaultBranch String  @default("main")
  isPrivate     Boolean @default(true)
  isActive      Boolean @default(true) // App còn được cài cho repo này
  projects      ProjectRepository[]
  branches      GitBranch[]
  commits       GitCommit[]
  pullRequests  GitPullRequest[]
}

model ProjectRepository {          // N-N: project dùng nhiều repo, repo dùng chung nhiều project
  projectId    String
  repositoryId String
  autoTransition Boolean @default(true)  // bật rule tự chuyển trạng thái
  @@id([projectId, repositoryId])
}

model GitBranch      { id, repositoryId, name, headSha, deletedAt?, createdAt  @@unique([repositoryId, name]) }
model GitCommit      { id, repositoryId, sha, message(Text), authorLogin?, authorEmail?, userId?, url, committedAt  @@unique([repositoryId, sha]) }
model GitPullRequest { id, repositoryId, number, title, state(OPEN|CLOSED|MERGED), draft, headRef, baseRef,
                       authorLogin?, userId?, url, reviewState?(APPROVED|CHANGES_REQUESTED|PENDING),
                       openedAt, mergedAt?, closedAt?, additions?, deletions?  @@unique([repositoryId, number]) }

model TaskGitLink {
  id        String @id @default(cuid())
  taskId    String
  kind      String // BRANCH | COMMIT | PULL_REQUEST
  branchId  String?  commitId String?  prId String?
  source    String @default("AUTO") // AUTO | MANUAL
  closing   Boolean @default(false) // PR có "fixes KEY-n"
  createdById String?
  @@unique([taskId, kind, branchId, commitId, prId])
  @@index([taskId])
}

model GithubWebhookDelivery {
  id          String @id @default(cuid())
  deliveryId  String @unique   // X-GitHub-Delivery → chống xử lý trùng
  event       String
  payload     String @db.Text  // xóa sau 30 ngày
  status      String @default("PENDING") // PENDING | DONE | FAILED | IGNORED
  attempts    Int    @default(0)
  error       String? @db.Text
  receivedAt  DateTime @default(now())
  processedAt DateTime?
  @@index([status, receivedAt])
}
```

## Rule tự chuyển trạng thái (mặc định, chỉnh theo project)
| Sự kiện GitHub | Task |
|---|---|
| Tạo branch có mã task | TODO/BACKLOG → IN_PROGRESS |
| Mở PR (không draft) | → IN_REVIEW |
| PR merge vào default branch **và** có từ khóa đóng | → DONE (+ `completedAt`) |
| PR đóng không merge | Chỉ ghi Activity, không lùi trạng thái |

- **Không bao giờ lùi trạng thái** (DONE không bị kéo về IN_REVIEW).
- Mọi thay đổi ghi `Activity` với `detail` dẫn link GitHub. `actorId` = user đã liên kết GitHub; nếu không có → user hệ thống "GitHub Bot" (seed).

## Quyết định đã chốt
- Link "Bắt đầu làm" (Phase 5): **bắt buộc đăng nhập** (user chốt 2026-12-14).
- Tạm mặc định cho Phase 1 (đổi được): hỗ trợ cả GitHub.com và GHES qua `githubApiBaseUrl`; dùng GitHub App; nhận webhook **và** đồng bộ bù 15 phút; auto-transition bật mặc định, tắt được theo từng cặp project–repo.

## Phases & Steps

### Phase 0: Chốt quyết định (Leader + user)
| # | Bước | Agent | Status |
|---|------|-------|--------|
| 0.1 | Chốt các câu hỏi ở mục "Cần quyết" bên dưới | leader | ⬜ |

### Phase 1: Core kết nối (backend, chưa UI)
| # | Bước | Agent | Status |
|---|------|-------|--------|
| 1.1 | Schema Prisma (các model trên) + `db push` + seed user "GitHub Bot" | dev | ✅ 2026-12-14 |
| 1.2 | `src/lib/github/config.ts` (đọc/giải mã setting), `auth.ts` (JWT App + cache installation token), `client.ts` (fetch có xử lý rate limit `X-RateLimit-*`, phân trang, retry 5xx) | dev | ✅ 2026-12-14 |
| 1.3 | `src/lib/github/task-ref.ts`: parser mã task + từ khóa đóng; unit test bằng script (nhiều định dạng, chữ thường, mã không thuộc project) | dev + tester | ✅ 2026-12-14 |
| 1.4 | Webhook `/api/integrations/github/webhook`: đọc `req.text()` thô, verify `X-Hub-Signature-256` bằng `timingSafeEqual`, chống trùng delivery, lưu rồi trả 202 | dev | ✅ 2026-12-14 |
| 1.5 | `src/lib/github/processor.ts`: xử lý push / pull_request / review / create / delete / installation_repositories → upsert + TaskGitLink + rule trạng thái + Activity + `bus.publish` | dev | ✅ 2026-12-14 |
| 1.6 | Worker trong `instrumentation.ts`: xử lý delivery PENDING/FAILED (retry tối đa 5, backoff), đồng bộ bù 15 phút, dọn payload > 30 ngày | dev | ✅ 2026-12-14 |
| 1.7 | Backfill: khi gắn repo vào project → kéo branch + PR mở + PR merge 90 ngày gần nhất | dev | ✅ 2026-12-14 |

### Phase 2: Cấu hình & liên kết (UI quản trị)
| # | Bước | Agent | Status |
|---|------|-------|--------|
| 2.1 | Thiết kế UI: tab Settings "GitHub", mục "Repositories" trong project, khối "Phát triển" trong task drawer, badge trên card | des | 🟡 code xong, chờ test với GitHub App thật |
| 2.2 | Quyền mới `settings.github` (thêm vào `SETTINGS_SECTION_PERMISSIONS`); gắn/gỡ repo dùng quyền có sẵn `projects.edit` | dev | 🟡 code xong, chờ test với GitHub App thật |
| 2.3 | Settings panel GitHub: nhập App ID / private key / webhook secret, nút "Kiểm tra kết nối", danh sách repo đã cài App, log delivery (giống email-logs) | dev | 🟡 code xong, chờ test với GitHub App thật |
| 2.4 | Project → Repositories: chọn repo của org, bật/tắt auto-transition, nút "Đồng bộ lại" | dev | 🟡 code xong, chờ test với GitHub App thật |
| 2.5 | Tài khoản → "Kết nối GitHub" (OAuth của App, giống Discord) + admin gán tay `githubLogin` | dev | 🟡 code xong, chờ test với GitHub App thật |

### Phase 3: Hiển thị trên Task / Sprint / Project
> Đã làm: 3.1 khối "Phát triển (GitHub)" ở cột phải task dialog (`task-dev-panel.tsx`, API `/api/projects/[id]/tasks/[taskId]/git`);
> 3.2 chip PR + số commit trên thẻ board (`task-git-summary.ts`, gắn vào 4 `taskInclude`);
> 3.3 khối GitHub trong dialog chi tiết sprint (tính ở client từ task); 3.4 "Hoạt động code 30 ngày" + PR mở quá N ngày
> trong dialog Repository của dự án (API `/api/projects/[id]/git-activity`, chỉ tính commit/PR có gắn task);
> 3.5 job `TASK_GIT_EVENT`: PR merge / bị yêu cầu sửa → in-app + Zalo + Discord cho người được giao
> (theo tùy chọn "Đổi trạng thái", không báo khi đồng bộ bù, không báo cho chính người merge/review).
| # | Bước | Agent | Status |
|---|------|-------|--------|
| 3.1 | Task drawer – khối "Phát triển": branch, PR (trạng thái, review, +/-), commit gần nhất; nút **Sao chép tên branch** `feature/IPK-123-<slug>`; liên kết tay bằng URL; gỡ liên kết MANUAL | dev | ✅ 2026-12-15 |
| 3.2 | Board card: icon PR (mở / merged) + số commit | dev | ✅ 2026-12-15 |
| 3.3 | Sprint: số PR mở / merged / chờ review, task DONE nhưng còn PR mở (cảnh báo), task có PR merge nhưng chưa DONE | dev | ✅ 2026-12-15 |
| 3.4 | Project: hoạt động code 30 ngày, PR mở lâu > N ngày | dev | ✅ 2026-12-15 |
| 3.5 | Thông báo (tùy chọn): PR của task được merge / bị request changes → Messtie/Discord cho assignee | dev | ✅ 2026-12-15 |

### Phase 5: "Bắt đầu làm" từ thông báo (tạo branch nhanh)
Người được giao việc bấm link trong thông báo (Email / Zalo KZ-Messtie / Discord DM) → hệ thống **chuyển task sang IN_PROGRESS + tạo branch trên GitHub + gửi thông báo kết quả**.

**Luồng**
```
Thông báo giao việc ──link──► GET /quick-start/{token}      (trang xác nhận, KHÔNG thực hiện gì)
                                   │ chưa đăng nhập → /login?next=... rồi quay lại
                                   │ kiểm tra: token còn hạn, user hiện tại = assignee
                                   ▼
                     [Bắt đầu làm & tạo branch]  (chọn repo nếu project gắn > 1 repo; sửa được tên branch)
                                   │ POST /api/tasks/{taskId}/quick-start
                                   ▼
  1. GitHub: lấy SHA default branch → POST /git/refs  (422 "đã tồn tại" → dùng lại branch, không lỗi)
  2. Task: TODO/BACKLOG → IN_PROGRESS (không lùi nếu đã ở trạng thái sau), ghi Activity, TaskGitLink(BRANCH, MANUAL)
  3. bus.publish → board cập nhật realtime
  4. Thông báo: trang kết quả hiện lệnh `git fetch origin && git checkout feature/IPK-123-slug` (nút sao chép);
     người liên quan nhận thông báo đổi trạng thái như khi đổi tay (in-app / email / Zalo / Discord theo cấu hình),
     nhóm Zalo quản trị nhận sự kiện TASK_STATUS. (Đã bỏ ý gửi lại lệnh checkout qua kênh riêng — trang kết quả đã có.)
  5. Đánh dấu token đã dùng
```

**Bổ sung 2026-12-15:** dự án gắn nhiều repository → trang xác nhận bắt buộc chọn repository (không chọn sẵn);
có ô **"Tạo từ nhánh"** (mặc định nhánh chính, gợi ý tối đa 500 nhánh lấy từ GitHub qua
`POST /api/tasks/{taskId}/quick-start/branches`, gõ tay được nhánh khác). Nhánh gốc không tồn tại → báo lỗi, token được trả lại.
Branch mới đã có sẵn → giữ nguyên, không tạo lại từ nhánh gốc.

**Vì sao GET chỉ hiện trang xác nhận:** Zalo/Discord tự mở link để tạo preview, máy quét bảo mật mail cũng tự truy cập link → nếu GET thực hiện luôn thì task bị đổi trạng thái và branch bị tạo khi người dùng chưa bấm.

**Token** (giống `PasswordResetToken`):
```prisma
model TaskQuickActionToken {
  id        String    @id @default(cuid())
  tokenHash String    @unique   // sha256, token thô chỉ nằm trong link
  taskId    String
  userId    String              // assignee tại thời điểm gửi
  action    String    @default("START_WITH_BRANCH")
  expiresAt DateTime            // 7 ngày
  usedAt    DateTime?
  createdAt DateTime  @default(now())
  @@index([taskId])
}
```
- Bị vô hiệu khi task đổi assignee (kiểm tra Task.assigneeId lúc bấm) hoặc bị xóa (cascade). Trang login đã hỗ trợ `?from=` để quay lại link sau khi đăng nhập. Có rate limit theo user (`rate-limit.ts`).
- Vẫn bắt buộc đăng nhập: token chỉ xác định việc cần làm, không thay cho phiên đăng nhập (giữ đúng chuẩn sau đợt bảo mật G0).

**Tên branch:** `{feature|fix}/{KEY}-{number}-{slug}`; dùng `fix/` cho task type BUG, `feature/` cho loại còn lại; slug lấy từ tiêu đề (bỏ dấu tiếng Việt, tối đa 40 ký tự).

**Gắn link vào đâu:** chỉ gắn vào thông báo giao 1 việc (`handleTaskAssigned` trong `src/lib/notification-queue.ts`), và chỉ khi GitHub đã bật + project đã gắn repo:
- Email (`sendTaskAssignedEmail` trong `src/lib/mail.ts`): nút cam **"Bắt đầu làm & tạo branch"** cạnh nút xem việc.
- Zalo (KZ-Messtie 1-1): thêm dòng `▶ Bắt đầu làm: <link>`.
- Discord DM: thêm dòng link tương tự.
- Không gắn vào thông báo giao hàng loạt hay tin nhóm quản trị (không có người nhận cụ thể).

| # | Bước | Agent | Status |
|---|------|-------|--------|
| 5.1 | Model `TaskQuickActionToken` + `src/lib/github/quick-start.ts` (tạo/kiểm tra token, sinh tên branch, `createBranch` idempotent) | dev | 🟡 code xong, chờ db push + GitHub App thật |
| 5.2 | API `POST /api/tasks/[taskId]/quick-start` (đăng nhập + assignee + token, thực hiện 4 việc trong transaction phần DB; lỗi GitHub → không đổi trạng thái, trả lỗi rõ ràng) | dev | 🟡 code xong, chờ db push + GitHub App thật |
| 5.3 | Trang `/quick-start/[token]`: xác nhận → kết quả (lệnh checkout, link branch trên GitHub, link task); tối ưu cho trình duyệt trong app Zalo trên mobile | des + dev | 🟡 code xong, chờ db push + GitHub App thật |
| 5.4 | Gắn link vào email / Messtie / Discord trong `handleTaskAssigned`; tin phản hồi lệnh checkout qua cùng kênh | dev | 🟡 code xong, chờ db push + GitHub App thật |
| 5.5 | Test: bấm 2 lần, token hết hạn, người khác bấm, đổi assignee sau khi gửi, branch đã tồn tại, GitHub lỗi/hết quota, preview link không làm đổi trạng thái | tester | ⬜ |

### Phase 4: Kiểm thử & nghiệm thu
> Bảo mật (4.3) đã sửa: cache khóa giải mã + chặn sớm request thiếu header + rate limit 300/phút/IP ở webhook (M1);
> đọc body theo stream, cắt ở 5 MB (M2); gắn/gỡ repo chỉ quyền `settings.github` (M3); đổi API URL / Web URL phải nhập lại
> private key / client secret (M4); VIEWER không gắn/gỡ liên kết Git (L1); chặn `\` trong returnTo OAuth (L2).
> Backlog: L3 thông điệp lỗi OAuth lấy từ URL, L4 GET cấu hình chỉ cho `settings.github`, L5 thu hồi token OAuth,
> L6 dùng `sender.login` làm actor của push, L7 cấm khóa mã hóa mặc định ở production, L8 phát lại webhook sau 30 ngày.
| # | Bước | Agent | Status |
|---|------|-------|--------|
| 4.1 | Test webhook bằng payload mẫu (chữ ký đúng/sai, gửi trùng, repo không gắn project, mã task sai) | tester | ✅ 2026-12-15 (23/23, gồm body > 5 MB và chunked) |
| 4.2 | Test thật với 1 repo nội bộ: branch → PR → review → merge, kiểm tra trạng thái + realtime | tester | 🟡 2026-12-15: branch/commit/PR/review/PR đóng đạt 8/8 bằng payload thật GitHub phát lại (webhook URL public không tới được máy local); merge vào nhánh chính → DONE chưa test live |
| 4.3 | Review bảo mật: lộ secret ra client, quyền xem commit của repo private (chỉ thành viên project), rate limit webhook | leader | ✅ 2026-12-15: sửa M1–M4, L1, L2; L3–L8 để backlog |
| 4.4 | Tài liệu `docs/integrations/github-integration-guide.md` (tạo GitHub App, quy ước đặt tên branch/commit) + nâng version | dev | ✅ 2026-12-15 (v1.1.0) |

## Bảo mật & vận hành
- Private key / webhook secret / client secret mã hóa bằng `crypto-secrets`; API settings chỉ trả về cờ "đã cấu hình", không trả giá trị.
- Webhook public: bắt buộc chữ ký HMAC; từ chối body > 5 MB; chỉ nhận event trong danh sách.
- Commit/PR chỉ hiển thị cho người có quyền xem project (dùng `board-access` / `project-scope` hiện có).
- Lưu tối thiểu: message commit, không lưu diff/nội dung file.
- Xử lý idempotent: webhook + đồng bộ bù chạy chồng nhau vẫn không tạo trùng (unique key).

## Cần quyết trước khi làm
1. Công ty dùng **GitHub.com (Organization)** hay **GitHub Enterprise Server** tự host?
2. Server work-manager có **URL public** để GitHub gọi webhook không? Nếu không → chỉ chạy đồng bộ định kỳ (trễ tối đa 15 phút) hoặc dùng relay.
3. Đồng ý dùng **GitHub App** (cần owner org tạo/cài App)?
4. Có bật **tự chuyển trạng thái** mặc định không, hay chỉ hiển thị liên kết?
5. Quy ước tên branch bắt buộc (`feature|fix|hotfix/KEY-n-slug`) — có áp dụng toàn công ty?
6. Link "Bắt đầu làm" (Phase 5): giữ bắt buộc đăng nhập (khuyến nghị) hay cho phép thực hiện chỉ bằng token để thao tác 1 chạm trên Zalo mobile?

## Ước lượng
Phase 1: 4–5 ngày · Phase 2: 3 ngày · Phase 3: 3–4 ngày · Phase 4: 2 ngày · Phase 5: 2–3 ngày → **~3 tuần** cho 1 dev. Thứ tự làm: 1 → 2 → 5 → 3 → 4 (Phase 5 chỉ cần core Phase 1 + gắn repo ở 2.4).
