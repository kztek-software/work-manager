# Hướng Dẫn Tích Hợp GitHub — KZTEK Work Management

Tích hợp nối organization GitHub của công ty (`kztek-software`) với dự án / sprint / task:

- Branch, commit, pull request có **mã task** (vd `TZ-12`) tự gắn vào task đó.
- Trạng thái task **tự chuyển** theo tiến độ code (tạo branch → đang làm, mở PR → chờ review, merge PR có từ khóa đóng → hoàn thành).
- Task, board, sprint, dự án hiển thị branch / PR / commit liên quan.
- Thông báo giao việc có link **"Nhận task và xử lý ngay"**: chuyển task sang *Đang làm* và tạo branch trên GitHub chỉ bằng 1 lần bấm.

Người thực hiện:

| Phần | Ai làm | Bao lâu 1 lần |
|---|---|---|
| 1–2. Tạo & cấu hình GitHub App | Owner organization GitHub + Admin hệ thống | 1 lần |
| 3. Gắn repository cho dự án | Người có quyền *Tích hợp GitHub* | Mỗi dự án |
| 4. Liên kết tài khoản GitHub | Từng thành viên | 1 lần / người |
| 5–6. Quy ước đặt tên & dùng hằng ngày | Lập trình viên | — |

---

## Phần 1 — Tạo GitHub App (Owner organization)

1. Vào **Organization → Settings → Developer settings → GitHub Apps → New GitHub App**.
2. Điền:
   - **GitHub App name**: vd `KZTEK Work Manager`.
   - **Homepage URL**: App Base URL của hệ thống.
   - **Callback URL** (mục *Identifying and authorizing users*): copy từ app, tab **Cài đặt → GitHub**, ô *Callback URL*. Dạng:
     ```
     https://<app-base-url>/api/integrations/github/oauth/callback
     ```
   - **Webhook → Active**: bật. **Webhook URL**: copy từ ô *Webhook URL* trong tab GitHub. Dạng:
     ```
     https://<app-base-url>/api/integrations/github/webhook
     ```
   - **Webhook secret**: tự sinh 1 chuỗi ngẫu nhiên dài (vd `openssl rand -hex 32`) — lưu lại để nhập vào app.
3. **Repository permissions**:
   | Quyền | Mức | Dùng để |
   |---|---|---|
   | Contents | **Read & write** | Đọc branch/commit; *write* để tạo branch nhanh |
   | Pull requests | Read | Đọc PR, review |
   | Metadata | Read (bắt buộc) | Thông tin repo |
4. **Subscribe to events**: `Push`, `Pull request`, `Pull request review`. (Sự kiện cài/gỡ App tự có.)
5. **Where can this GitHub App be installed?** → *Only on this account*. Bấm **Create GitHub App**.
6. Trên trang App vừa tạo:
   - Ghi lại **App ID**, **Client ID**.
   - **Generate a new client secret** → copy (chỉ hiện 1 lần).
   - **Private keys → Generate a private key** → tải file `.pem`.
7. Menu trái **Install App** → cài cho organization → chọn *All repositories* hoặc các repo cần dùng.

> ⚠️ Khi đổi quyền/sự kiện của App sau này, Owner phải vào **Organization → Settings → GitHub Apps → (App) → Review request** để chấp nhận, nếu không quyền mới chưa có hiệu lực.

> Server không có URL public? Vẫn dùng được: hệ thống tự đồng bộ 15 phút/lần qua API (commit trên mọi nhánh vẫn được nhận, chỉ chậm tối đa 15 phút và không có thông báo tức thì).

---

## Phần 2 — Nhập cấu hình vào hệ thống (Admin)

Cần quyền **Tích hợp GitHub** (`settings.github`). Vào **Cài đặt → GitHub**:

1. Bật tích hợp, nhập **Organization** (`kztek-software`), **App ID**, dán toàn bộ nội dung file **.pem** vào *Private key*, **Webhook secret**, **Client ID**, **Client secret**.
   - GitHub.com: để trống API URL / Web URL. GitHub Enterprise Server: API URL dạng `https://git.congty.vn/api/v3`.
2. Bấm **Lưu**. Các secret được mã hóa khi lưu và không bao giờ hiển thị lại — để trống ô nếu muốn giữ giá trị cũ.
3. Bấm **Kiểm tra kết nối**. Mọi dòng phải ✅: cài App cho organization, quyền Contents (Read & write), Pull requests (Read), các sự kiện Push / Pull request / Pull request review, webhook secret, Client ID / secret, repository đã gắn dự án. Dòng nào lỗi đều ghi rõ ảnh hưởng và cách sửa.
4. Mục **Trạng Thái, Webhook & Đồng Bộ** cho xem số webhook 24h, lỗi 24h, nhật ký 30 webhook gần nhất, nút **Đồng bộ ngay** và **Xử lý lại webhook lỗi**.

---

## Phần 3 — Gắn repository cho dự án

**Dự án → menu dự án → Repository GitHub của dự án → Gắn repository**.

- **Gắn / gỡ repo**: chỉ người có quyền **Tích hợp GitHub** (quản trị hệ thống) — tránh tự gắn repo private của nhóm khác. **Tự chuyển trạng thái** và **Đồng bộ lại**: người có quyền *Chỉnh sửa thông tin dự án*.

- Một dự án gắn được nhiều repo; một repo dùng chung được cho nhiều dự án.
- Khi gắn, hệ thống kéo về branch, PR đang mở và PR đã merge 90 ngày gần nhất để liên kết với task (không gửi thông báo cho các liên kết cũ này).
- **Tự chuyển trạng thái**: bật/tắt theo từng cặp dự án–repo. Tắt → vẫn liên kết và hiển thị, nhưng không đổi trạng thái task.
- **Đồng bộ lại**: kéo lại dữ liệu từ GitHub khi nghi bị thiếu.

---

## Phần 4 — Liên kết tài khoản GitHub (từng thành viên)

Menu tài khoản (góc dưới sidebar) → **Kết nối GitHub** → đăng nhập GitHub → **Authorize**.

Nhờ liên kết, hệ thống biết commit/PR nào của ai: lịch sử task ghi đúng người, không báo cho chính người vừa merge/review. Admin cũng có thể gán tay GitHub login cho thành viên.

---

## Phần 5 — Quy ước đặt tên (bắt buộc để tự liên kết)

**Mã task** = `{Mã dự án}-{số}` (vd `TZ-12`), không phân biệt hoa thường. Chỉ nhận mã của dự án **đã gắn với repo đó**.

| Ở đâu | Mẫu | Ví dụ |
|---|---|---|
| Tên branch | `feature/{MÃ}-{mô-tả}` · `fix/{MÃ}-{mô-tả}` (task loại Bug) | `feature/TZ-12-bo-loc-sprint` |
| Message commit (trên **bất kỳ nhánh nào**) | Có mã task ở bất kỳ đâu; số 0 đứng đầu vẫn nhận (`TZ-01` = `TZ-1`) | `TZ-12 thêm bộ lọc theo sprint`, `fix TZ-01 lỗi đăng nhập` |
| Tiêu đề / mô tả PR | Có mã task; thêm từ khóa đóng để tự hoàn thành | `TZ-12 Bộ lọc sprint` + mô tả `Closes TZ-12` |

**Từ khóa đóng việc** (giống GitHub): `close/closes/closed`, `fix/fixes/fixed`, `resolve/resolves/resolved`, đứng ngay trước mã; nhiều mã: `Fixes TZ-12, TZ-13 và TZ-14`.

Commit có mã task trên nhánh phụ → task sang *Đang làm*. Commit có từ khóa đóng (`fix TZ-01`) chỉ chuyển task sang *Hoàn thành* khi commit đó **lên nhánh chính** (push thẳng hoặc merge vào).

Không đặt đúng quy ước? Trong task → khối **Phát triển (GitHub)** → dán **mã commit** (SHA, tối thiểu 7 ký tự, vd `a1b2c3d`) hoặc link PR / commit / branch để **liên kết tay**. Với mã commit, hệ thống tự tìm trong các repo của dự án; nếu trùng ở nhiều repo thì cần dán link commit đầy đủ.

---

## Phần 6 — Hoạt động hằng ngày

### Tự chuyển trạng thái

| Sự kiện GitHub | Trạng thái task |
|---|---|
| Tạo/push branch có mã task, hoặc commit có mã task | → **Đang làm** |
| Mở PR (không phải draft) | → **Chờ review** |
| Merge PR vào nhánh chính **và** có từ khóa đóng; hoặc commit có từ khóa đóng lên nhánh chính | → **Hoàn thành** |
| PR đóng không merge | Chỉ ghi lịch sử |

Trạng thái **chỉ đi tới, không lùi** (task đã Hoàn thành không bị kéo về Chờ review).

### Nhận task và tạo branch nhanh

Khi được giao 1 task thuộc dự án đã gắn repo, tin Email / Zalo / Discord có link **"Nhận task và xử lý ngay"**:

1. Bấm link → đăng nhập (nếu chưa) → trang xác nhận. Mở link **không** tự làm gì (an toàn khi Zalo/Discord tạo preview).
2. Dự án nhiều repo → **chọn repository**. Kiểm tra/sửa **tên branch** và **Tạo từ nhánh** (mặc định nhánh chính, gõ để tìm nhánh khác).
3. Bấm **Bắt đầu làm & tạo branch** → task sang *Đang làm*, branch được tạo trên GitHub, trang hiện lệnh:
   ```
   git fetch origin && git checkout feature/TZ-12-bo-loc-sprint
   ```

Link dùng **1 lần**, hết hạn sau **7 ngày**, chỉ người được giao bấm được; giao lại cho người khác thì link cũ hết hiệu lực. Branch đã tồn tại → dùng lại, không tạo lại.

### Xem tiến độ code

- **Task**: khối *Phát triển (GitHub)* — branch, PR (trạng thái, review, +/−), commit gần nhất, nút sao chép tên branch.
- **Board**: chip PR (mở / đã merge) và số commit trên thẻ.
- **Sprint**: số PR mở / đã merge / chờ review; cảnh báo task Hoàn thành mà còn PR mở, hoặc PR đã merge mà task chưa Hoàn thành.
- **Dự án**: hoạt động code 30 ngày, PR mở quá lâu.

### Thông báo

Người được giao nhận thông báo (trong app, Zalo, Discord — theo tùy chọn *Đổi trạng thái*) khi PR của task **được merge** hoặc **bị yêu cầu sửa**. Không báo cho chính người merge/review và không báo cho dữ liệu kéo về khi đồng bộ.

---

## Xử lý sự cố

| Hiện tượng | Kiểm tra |
|---|---|
| Kiểm tra kết nối báo thiếu quyền / sự kiện | Owner chấp nhận *Review request* của App (Phần 1, lưu ý ⚠️) |
| Nhật ký webhook trống | Webhook URL trong App đúng chưa, server có truy cập được từ Internet không; GitHub App → *Advanced → Recent Deliveries* |
| Webhook lỗi 401 | Webhook secret trong App và trong hệ thống không khớp |
| Có webhook nhưng task không đổi | Repo đã gắn dự án chưa; mã task đúng dự án chưa; *Tự chuyển trạng thái* có bật; task có đang ở trạng thái sau rồi không |
| Không thấy link "Nhận task và xử lý ngay" | Dự án chưa gắn repo, hoặc giao nhiều task cùng lúc (chỉ có ở tin giao 1 task) |
| Tạo branch báo không có quyền | App thiếu quyền Contents *Read & write* hoặc chưa được cài cho repo đó |
