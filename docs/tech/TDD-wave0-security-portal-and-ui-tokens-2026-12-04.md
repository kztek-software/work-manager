# TECHNICAL DESIGN DOCUMENT (TDD): Thực Thi Gói PLAN-01 (Wave 0 / Gate G0) — Cứng Hóa An Ninh 61 APIs, Scoped Portal Upload, Chuẩn Hóa UI Tokens WCAG AA & Đồng Bộ 5 Bề Mặt

- **Mã tài liệu:** `TDD-wave0-security-portal-and-ui-tokens-2026-12-04`
- **Phiên bản:** `1.0` — Đặc tả Thực chiến Đóng băng Hợp đồng Kỹ thuật Cho Phase 2 & Phase 3 (`PLAN-01`)
- **Ngày ban hành:** `2026-12-04`
- **Người lập:** `Tech Lead (L3 — Lead)` — Báo cáo trực tiếp: `Engineering Manager (L2)`
- **Kế hoạch điều phối:** `docs/plans/PLAN-wave0-security-portal-and-ui-tokens-2026-12-04/PLAN-MASTER.md` *(Bước 1.1)*
- **Hồ sơ tham chiếu gốc:**
  - `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` *(15 gói công việc `Sprint 0 / Wave 0 — 80 MD`)*
  - `docs/architecture/ADR-002-market-leader-product-roadmap.md` *(Quyết định `DEC-01..07`, Cổng `Gate G0`, Chốt `KS-02` & `KS-03`)*
  - `docs/architecture/ARCH-AUDIT-comprehensive-2026-12-03.md` *(Kiểm toán OWASP Top 10 + STRIDE tháng 12/2026)*
  - `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` *(Từ điển Design Tokens WCAG 2.1 AA & Quy chuẩn Rule R9 / R14)*
  - `code-graph/CODE-GRAPH.md` *(v2.4)* & `_workspace/CONTEXT-HINTS.md`

---

## ASSUMPTIONS I'M MAKING

1. **Bảo toàn 100% logic hợp lệ đang nằm trong `git diff src/` hiện hữu:** Trên workspace hiện có 7 tệp API route thuộc nhóm Task Activity / Attachments / Subtasks / Comments / Board (`src/app/api/attachments/[id]/route.ts`, `src/app/api/attachments/route.ts`, `src/app/api/board/route.ts`, `src/app/api/projects/[projectId]/tasks/[taskId]/{attachments,comments,subtasks,subtasks/[subtaskId]}/route.ts`) cùng bộ kiểu Prisma sinh tự động (`src/generated/prisma/*`) đã bổ sung ghi nhật ký `Activity` trong `$transaction` và dùng chung `TASK_INCLUDE`. Bước 2.1 bắt buộc kế thừa nguyên vẹn phần nghiệp vụ hợp lệ này, nâng cấp vỏ bọc sang `withApiAuth` và vá dứt điểm nhánh `projectId` / `ticketId` còn bỏ ngỏ.
2. **Tương thích quy ước `src/middleware.ts` trên Next.js `16.3.1`:** Theo tài liệu nội bộ `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/middleware.md` và mã nguồn `node_modules/next/dist/build/index.js`, Next.js 16 đã đánh dấu `middleware.ts` là deprecated để chuyển dần sang `proxy.ts`, đồng thời **ném ngoại lệ dừng build nếu tồn tại song song cả hai tệp `src/middleware.ts` và `src/proxy.ts`**. Do `PLAN-MASTER.md`, `ADR-002 (KS-02)` và kịch bản QA Gate G0 chỉ định rõ đường dẫn `src/middleware.ts`, trong `Wave 0` ta khởi tạo duy nhất tệp `src/middleware.ts` với lõi hàm thuần `handleSecurityMiddleware(req)` để vừa chạy ổn định 100% trên Next.js `16.3.1`, vừa sẵn sàng đổi tên 1 dòng sang `src/proxy.ts` ở `Wave 1`.
3. **Fail-fast Secrets không làm gãy `next build` trong Docker / CI:** Lệnh `next build` chạy ở chế độ `NODE_ENV="production"` nhưng trong Dockerfile multi-stage (`stage builder`) và GitHub Actions CI sẽ không nạp khóa bí mật thật của môi trường vận hành. Do đó cơ chế kiểm tra `AUTH_SECRET` và `ENCRYPTION_KEY` bắt buộc đặt trong **hàm đọc lười có lưu đệm (`Lazy Memoized Getter`)** kèm điều kiện bỏ qua pha biên dịch tĩnh (`process.env.NEXT_PHASE === "phase-production-build"`), chỉ kích hoạt fail-fast ngay khi tiến trình máy chủ thực sự phục vụ request ở runtime production.
4. **Phạm vi `KztekComponentAvalonia` trong `Wave 0` (`A4-UI-01`) so với `Wave 1` (`A4-UI-02`):** Kiểm tra thực tế trên máy phát triển ghi nhận bộ mã nguồn thư viện `E:\KZTEK\Code_Git\5.BaseUI\KztekComponentAvalonia\KztekComponentAvalonia\KztekComponentAvalonia.csproj` đang nhắm tới **`Avalonia 12.1.2`**, trong khi `mobile/KztekWorkManagement.Mobile/KztekWorkManagement.Mobile.csproj` hiện tại đang ở **`Avalonia 11.0.10`** (`WinExe net8.0`). Đúng theo phân kỳ của `ADR-002 (DEC-04)` và `MASTER-PLAN`: tại `Wave 0` (`8 MD` cho `A4`), Bước 2.3 tập trung xóa mật khẩu cứng, chuẩn hóa `DynamicResource` trên `BrandTokens.axaml` / `AppStyles.axaml`, sửa lỗi chạm `ListBox` (`GOTCHAS G018`), đồng bộ 2 API gãy `405/404` và dựng `Avalonia.Headless.XUnit` (`11.0.10`); việc nâng cấp đồng bộ Solution 4 projects lên cùng phiên bản Avalonia với `KztekComponentAvalonia` sẽ thực hiện trọn vẹn tại `Wave 1` (`A4-FEAT-02` + `A4-UI-02`, `52 MD`).
5. **Cô lập tuyệt đối tập tệp giữa Bước 2.2 và Bước 2.3:** Để hai subagent `junior-developer` (Bước 2.2) và `senior-developer` (Bước 2.3) chạy song song (`2.2 ∥ 2.3`) không xảy ra bất kỳ xung đột ghi đè hay khóa `.git/index.lock` nào, ranh giới tệp được khóa cứng ở Mục 5.5 — Bước 2.2 chỉ chạm các tệp giao diện Web trong `src/**` (ngoài `src/app/api/**`) và `public/manifest.json`; Bước 2.3 chỉ chạm `desktop/**` và `mobile/**`.

→ *Các giả định kỹ thuật trên bám sát 100% kết quả kiểm tra thực địa trên workspace và quyết định `ADR-002` đã được CTO phê duyệt.*

---

## 1. Bối Cảnh Thực Địa, Kết Quả Kiểm Tra Tiên Quyết & Phạm Vi Goals / Non-Goals

### 1.1. Báo Cáo Khảo Sát Thực Địa Trước Thiết Kế (Mandatory Pre-Design Inspection)

Thực hiện quy tắc **Reverse Code-to-Doc (Rule R15.1)**, toàn bộ trạng thái thực tế của kho mã nguồn tại thời điểm mở Bước 1.1 đã được kiểm chứng bằng công cụ dòng lệnh với kết quả chính xác như sau:

| Hạng Mục Kiểm Tra Thực Tế | Lệnh / Đường Dẫn Đã Thực Thi | Kết Quả Thu Thập Chính Xác Trên Workspace | Chỉ Định Xử Lý Bắt Buộc Ở Phase 2 |
|---|---|---|---|
| **1. Thay đổi chưa commit (`git diff src/`)** | `git status --short src/` & `git diff src/` | Có **7 tệp API route** đang sửa dở hợp lệ và **4 tệp generated Prisma** (`startedAt`, `cancelledAt`, `cancelReason`). Ngoài ra thư mục gốc có các thay đổi `.gemini/*` không thuộc phạm vi ứng dụng. | **Bước 2.1:** Giữ nguyên logic `$transaction` + `Activity` + `TASK_INCLUDE` trên 7 tệp API, bọc thêm `withApiAuth` ra ngoài và khóa nhánh `projectId`/`ticketId` của `attachments/route.ts`. **Tuyệt đối không chạy `git checkout` xóa diff và không chạy `git add -A`.** |
| **2. Kiểm tra kiểu tĩnh (`tsc`)** | `npx next typegen` tiếp nối `npx tsc --noEmit` | Cả hai lệnh hiện trả về **`exit code = 0` (`0` lỗi nền)**. Tuy nhiên `next.config.ts:11-13` vẫn bật `ignoreBuildErrors: true`, và `.next/types/validator.ts:39-47` kiểm tra rất chặt chữ ký `(request: NextRequest, context: { params: Promise<ParamMap[Route]> })`. | **Bước 2.1:** Chuẩn hóa kiểu trả về của `withApiAuth<P>` tương thích 100% với `RouteHandlerConfig` của `.next/types/validator.ts`, gỡ bỏ `ignoreBuildErrors: true` tại `next.config.ts:11-13` và giữ vững `tsc --noEmit = 0` sau khi sửa đủ 65 routes + thêm Vitest. |
| **3. Tổng kiểm kê API Routes** | Quét đệ quy `src/app/api/**/route.ts` | Hiện có chính xác **61 tệp `route.ts`**, trong đó mới chỉ có **4 tệp** dùng `withApiAuth` (`auth/change-password`, `notifications/email-logs`, `users`, `users/[userId]`); 57 tệp còn lại dùng `requireUser`, `requireAuthUser`, `getSessionUser` rời rạc hoặc chưa có guard. | **Bước 2.1:** Áp dụng ma trận Mục 2.3 trên đủ **61/61 tệp hiện hữu** cộng **4 tệp mới** (`upload/public-token`, `upload/public`, `tickets/track/[code]`, `notifications/[notificationId]`) nâng tổng số lên **65 tệp `route.ts`** đạt chuẩn Zero-Trust. |
| **4. Quét `confirm()` / `alert()`** | Quét đệ quy `src/**/*.{ts,tsx}` | Phát hiện chính xác **35 lời gọi** `confirm(...)` / `alert(...)` trải trên **17 tệp giao diện** (nhiều hơn con số 4 tệp mẫu nêu tóm tắt trong báo cáo kiểm toán). | **Bước 2.2:** Xây dựng `KzConfirmPopover` + `useKzConfirm()` kết hợp thông báo Toast nội tuyến để thay thế sạch **35/35 vị trí trên cả 17 tệp**, đảm bảo trình quét tĩnh CI trả về `0` kết quả. |
| **5. Kiểm tra thư viện `KztekComponentAvalonia`** | Quét `E:\KZTEK` & `%USERPROFILE%\.nuget\packages` | Không có sẵn gói `.nupkg` trong NuGet cache cục bộ; có dự án nguồn tại `E:\KZTEK\Code_Git\5.BaseUI\KztekComponentAvalonia\...` nhưng đang dùng **`Avalonia 12.1.2`**, lệch major với `Mobile.csproj` hiện hành (**`Avalonia 11.0.10`**). | **Bước 2.3:** Không tự ý tham chiếu chéo DLL lệch phiên bản `12.1.2` vào project `11.0.10` ở Wave 0 gây vỡ biên dịch; thực hiện đúng phạm vi `A4-UI-01` (`DynamicResource`, xóa pass cứng ở cả XAML lẫn `LoginViewModel.cs:34-35`, sửa `G018`, dựng `HeadlessTests 11.0.10`). |

### 1.2. Mục Tiêu Trong Phạm Vi (`Goals`) & Ngoài Phạm Vi (`Non-Goals`) Của `PLAN-01` (`Wave 0`)

- **Mục tiêu bắt buộc đạt `100%` (`Goals — Gate G0`):**
  1. Đóng sập toàn bộ **5 lỗ hổng và lỗi hồi quy mức `Critical:`**: (a) Khóa xác thực & phân quyền trên cả 3 nhánh `taskId` / `projectId` / `ticketId` của `POST /api/attachments`; (b) Khôi phục luồng đính kèm ảnh/video/tài liệu của khách hàng trên `/portal` bằng cơ chế **`Scoped Public Upload Token` + vùng cách ly `portal-quarantine` + kiểm định `Magic Bytes`**; (c) Lọc trắng giao thức liên kết trong `RichMarkdown` chặn đứng `javascript:` / `data:` / `vbscript:`; (d) Bật `sandbox: true`, `contextIsolation: true` và `safeOpenExternal` trong `desktop/main.js`; (e) Sửa `Dockerfile` (`chown /app/data`) và `docker-compose.yml` (`node fetch` healthcheck) ở Bước 3.5.
  2. Dựng tầng cổng bảo mật `src/middleware.ts` gắn Security Headers toàn cục, cưỡng chế điều hướng `/change-password` khi `mustChangePassword === true`, và phủ `withApiAuth` lên toàn bộ các API nội bộ (chặn cứng tài khoản `VIEWER` sửa `CustomerTicket`).
  3. Khôi phục 2 API đang gãy trên ứng dụng di động C# Avalonia: bổ sung `GET /api/projects/[projectId]/tasks/[taskId]` (`405 → 200 OK`) và `PATCH /api/notifications/[notificationId]` đồng bộ với `DomainServices.cs:191` (`404 → 200 OK`).
  4. Chuẩn hóa hệ thống Design Tokens đạt tương phản **WCAG 2.1 AA (`≥ 4.5:1`)** ở cả Light Mode (`#D94814`, `#5B5478`) lẫn Obsidian Dark (`.dark` + `data-theme`), tách màu `danger` (`#DC2626`), sửa chữ trắng tàng hình trên `TicketDrawer` và `/portal/tickets/[trackingCode]`, xóa sạch `35` lệnh `confirm/alert`, đưa bảng `users/page.tsx` về chuẩn `100% Auto-Size *` (Rule R14.3), nâng vùng chạm Mobile Web `≥ 44×44px` và đồng bộ Light/Dark + hộp thoại `cancelReason` trên `/desktop`.
  5. Xóa sạch mật khẩu ghi cứng trong `LoginView.axaml` và `LoginViewModel.cs`, chuyển màu HEX cứng sang `DynamicResource`, sửa lỗi chạm `ListBox` (`GOTCHAS G018`), gỡ `ignoreBuildErrors: true` đạt `tsc --noEmit = 0` và vận hành xanh bộ kiểm thử tự động `Vitest + Playwright + Avalonia.Headless` trên GitHub Actions CI.
- **Ngoài phạm vi của `PLAN-01` (`Non-Goals` — Để dành cho `Wave 1..3` theo `ADR-002`):**
  1. Chưa thay đổi lược đồ bảng nghiệp vụ PostgreSQL 17 cho WBS 4 tầng (`ltree`), đồ thị `DAG`, `TimeLog`, `ProjectDoc` hay `pgvector` (thuộc `Wave 1–3`).
  2. Chưa giải phẫu hoàn toàn 5 God-Components Web xuống `< 280 dòng/file` và chưa gỡ toàn bộ `825` dòng `!important` của PrimeReact (thuộc `Wave 1 — A1-UI-02`).
  3. Chưa tái cấu trúc `mobile/` thành Solution 4 projects (`Android/iOS/Windows/Core`) dùng `Avalonia 12.1.2` + `KztekComponentAvalonia` hay `SQLite Offline Queue` (thuộc `Wave 1–2 — DEC-04`).

---

## 2. Kiến Trúc Zero-Trust `src/middleware.ts`, Fail-Fast Secrets & Ma Trận Phân Loại Đủ `61/61` API Routes

![Hình 1: Kiến trúc bảo mật Zero-Trust Middleware, ma trận định tuyến 65 API Endpoints và luồng cách ly Scoped Portal Upload trong Wave 0](images/wave0-zero-trust-middleware-and-upload-flow.png)

### 2.1. Thiết Kế Chi Tiết `src/middleware.ts` & Chiến Lược Tương Thích Next.js 16

1. **Nguyên tắc phân tách trách nhiệm giữa `src/middleware.ts` và `withApiAuth`:**
   - **Tầng 1 — `src/middleware.ts` (Network & Header Boundary, không gọi Prisma DB):**
     - Đính kèm bộ **Security Headers chuẩn OWASP** lên mọi phản hồi trang Web và API:
       - `X-Frame-Options: SAMEORIGIN` (riêng `/uploads/*` giữ `DENY` từ `next.config.ts`)
       - `X-Content-Type-Options: nosniff`
       - `Referrer-Policy: strict-origin-when-cross-origin`
       - `Permissions-Policy: camera=(self), microphone=(self), geolocation=(self)`
       - `X-DNS-Prefetch-Control: off`
     - Kiểm tra sơ bộ chữ ký JWT (`jwtVerify` bằng thư viện `jose` tương thích cả Edge lẫn Node runtime):
       - Với **Request điều hướng Trang (`!pathname.startsWith("/api/")`)**: Nếu đường dẫn không thuộc danh sách trang công khai (`/login`, `/portal`, `/portal/...`, `/manifest.json`, `/favicon.ico`, `/uploads/...`) mà thiếu cookie `flowboard_session` hợp lệ → `NextResponse.redirect(new URL("/login", req.url))`. Nếu payload JWT có cờ `mustChangePassword === true` và người dùng đang truy cập trang khác ngoài `/change-password` → `NextResponse.redirect(new URL("/change-password", req.url))`.
       - Với **Request gọi API (`pathname.startsWith("/api/")`)**: Nếu đường dẫn không nằm trong **Danh sách trắng 9 API Công khai / Đặc biệt (`PUBLIC_API_ROUTES`)** và không mang Cookie phiên cũng như không có header `Authorization: Bearer <token>` → trả ngay `401 Unauthorized` JSON `{ error: "Chưa đăng nhập hoặc phiên làm việc đã hết hạn", code: "UNAUTHENTICATED" }` ngay tại biên mạng mà không tốn kết nối CSDL.
   - **Tầng 2 — `withApiAuth` trong `src/lib/api-guard.ts` (Database State & RBAC Enforcement):**
     - Truy vấn CSDL (kèm bộ đệm ngắn hạn trong phạm vi request hoặc kiểm tra trực tiếp) để đối chiếu **`user.isActive === true`**, **`payload.tokenVersion === user.tokenVersion`** (thu hồi tức thì phiên cũ sau khi đổi mật khẩu/khóa tài khoản), cưỡng chế **`user.mustChangePassword === false`** từ trạng thái thực tế trong DB (kể cả khi JWT cũ chưa kịp làm mới), và kiểm tra `requiredRole` / `requiredPermission`.
     - **Mở rộng `createJwtToken` tại `src/lib/auth.ts:56-70`:** Bổ sung trường `mustChangePassword: boolean` vào payload JWT lúc đăng nhập và lúc đổi mật khẩu thành công để `src/middleware.ts` có thể điều hướng tức thì trên trình duyệt mà không cần đọc DB.

2. **Chữ ký chuẩn của `src/middleware.ts` và `src/lib/api-guard.ts`:**

```ts
// File: src/middleware.ts
import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { getAuthSecretBytes, SESSION_COOKIE_NAME } from "@/lib/auth-edge";

export const PUBLIC_API_EXACT_PATHS = new Set([
  "/api/health",
  "/api/auth/login",
  "/api/auth/logout",
  "/api/auth/register",
  "/api/tickets/public",
  "/api/upload/public-token",
  "/api/upload/public",
  "/api/integrations/zalo/webhook",
]);

export function isPublicApiPath(pathname: string): boolean {
  if (PUBLIC_API_EXACT_PATHS.has(pathname)) return true;
  if (pathname.startsWith("/api/tickets/track/")) return true;
  return false;
}

export async function handleSecurityMiddleware(req: NextRequest): Promise<NextResponse> {
  // 1. Cho qua tài nguyên tĩnh, gắn Security Headers chuẩn cho mọi response hợp lệ
  // 2. Nhánh /api/*: nếu !isPublicApiPath(pathname) -> xác thực sơ bộ JWT (Cookie hoặc Bearer); sai/thiếu -> 401 JSON
  // 3. Nhánh Page UI: chặn khách chưa đăng nhập về /login; nếu payload.mustChangePassword && pathname !== "/change-password" -> redirect /change-password
}

export async function middleware(req: NextRequest) {
  return handleSecurityMiddleware(req);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|uploads/|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|woff2?)$).*)"],
};
```

```ts
// File: src/lib/api-guard.ts — Tương thích tuyệt đối với .next/types/validator.ts (Next.js 16.3.1)
export type RouteParamsContext<P extends Record<string, string> = Record<string, string>> = {
  params: Promise<P>;
};

export interface ApiAuthOptions {
  requiredRole?: string | string[];
  requiredPermission?: string;
  allowMustChangePassword?: boolean;
  /** Dành riêng cho OAuth Browser Redirect Callbacks (Discord/Zalo): chuyển hướng thay vì trả JSON khi lỗi phiên */
  onAuthErrorRedirect?: (req: NextRequest, reason: string, status: 401 | 403) => Response | NextResponse;
}

export type AuthenticatedApiHandler<P extends Record<string, string> = Record<string, string>> = (
  req: NextRequest,
  context: RouteParamsContext<P>,
  user: SessionUser
) => Promise<Response | NextResponse> | Response | NextResponse;

export function withApiAuth<P extends Record<string, string> = Record<string, string>>(
  handler: AuthenticatedApiHandler<P>,
  options: ApiAuthOptions = {}
): (req: NextRequest, context: RouteParamsContext<P>) => Promise<Response | NextResponse>;
```

> **Lưu ý kỹ thuật quan trọng cho Bước 2.1:** Tách hằng số `SESSION_COOKIE_NAME = "flowboard_session"` và hàm `getAuthSecretBytes()` sang module nhẹ không phụ thuộc `pg`/`prisma` (`src/lib/auth-edge.ts`, rồi re-export từ `src/lib/auth.ts`) để `src/middleware.ts` không bao giờ kéo theo driver `pg` native vào bundle Middleware.

### 2.2. Đặc Tả Fail-Fast `AUTH_SECRET` & `ENCRYPTION_KEY` An Toàn Cho `next build`

Để xóa bỏ hoàn toàn khóa dự phòng ghi cứng ở môi trường vận hành thật (`OWASP A02`) mà **không làm gãy lệnh `npm run build` trong `Dockerfile` hoặc CI khi chưa truyền biến môi trường runtime**, Bước 2.1 triển khai chính xác cơ chế sau:

1. **Hàm nhận diện pha biên dịch tĩnh (`isNextBuildPhase` trong `src/lib/auth-edge.ts`):**
   ```ts
   const DEV_FALLBACK_AUTH_SECRET = "flowboard-dev-secret-change-me-in-production";
   const INSECURE_KNOWN_SECRETS = new Set([
     DEV_FALLBACK_AUTH_SECRET,
     "changeme",
     "kztek-default-encryption-secret-change-in-production-32b",
   ]);

   export function isNextBuildPhase(): boolean {
     return (
       process.env.NEXT_PHASE === "phase-production-build" ||
       process.env.NEXT_PHASE === "phase-export"
     );
   }

   let cachedAuthSecretBytes: Uint8Array | null = null;

   export function getAuthSecretBytes(): Uint8Array {
     if (cachedAuthSecretBytes) return cachedAuthSecretBytes;

     const raw = process.env.AUTH_SECRET?.trim();
     const isProdRuntime = process.env.NODE_ENV === "production" && !isNextBuildPhase();

     if (isProdRuntime) {
       if (!raw || raw.length < 32 || INSECURE_KNOWN_SECRETS.has(raw)) {
         throw new Error(
           "[FATAL_SECURITY_CONFIG] Biến môi trường AUTH_SECRET bị thiếu, dùng giá trị mặc định hoặc ngắn hơn 32 ký tự trên môi trường Production!"
         );
       }
     }

     const effective = raw && raw.length > 0 ? raw : DEV_FALLBACK_AUTH_SECRET;
     cachedAuthSecretBytes = new TextEncoder().encode(effective);
     return cachedAuthSecretBytes;
   }
   ```
2. **Tối ưu hóa & Fail-Fast tại `src/lib/crypto-secrets.ts:20-23`:**
   - Gỡ bỏ việc gọi `crypto.scryptSync(secret, "kztek-work-salt-v1", 32)` lặp lại ở mỗi lần mã hóa/giải mã.
   - Bổ sung biến đệm cấp module `let cachedEncryptionKey: Buffer | null = null;` và hàm `resetCryptoCacheForTests()` phục vụ Vitest.
   - Khi `process.env.NODE_ENV === "production" && !isNextBuildPhase()`: nếu `process.env.ENCRYPTION_KEY` không được khai báo, ngắn hơn `32` ký tự hoặc trùng khóa mặc định cũ → ném ngay ngoại lệ `[FATAL_SECURITY_CONFIG] Biến môi trường ENCRYPTION_KEY không hợp lệ trên môi trường Production!`.
   - Khóa dẫn xuất `32 bytes` chỉ tính toán đúng **01 lần duy nhất** trong suốt vòng đời tiến trình Node.js.
3. **Làm sạch thông tin nhạy cảm trên `GET /api/health` (`src/app/api/health/route.ts:37`):**
   - Khi câu lệnh `SELECT 1` xuống PostgreSQL thất bại, tuyệt đối không trả `err.message` (chứa IP/port/tên bảng nội bộ) ra JSON công khai; chỉ ghi `console.error("[HEALTHCHECK_DB_ERR]", err)` phía máy chủ và trả `{ status: "error", database: "disconnected", timestamp: new Date().toISOString() }` với HTTP `503`.

### 2.3. Ma Trận Phân Loại Toàn Diện `61/61` API Routes Hiện Hữu + `4` Routes Mới (`= 65` Endpoints)

Bảng định tuyến chuẩn dưới đây liệt kê **không sót bất kỳ tệp `route.ts` nào** trong thư mục `src/app/api/**` (đối soát khớp `61` tệp hiện có trên đĩa cứng + `4` tệp khởi tạo mới trong Wave 0 = `65` tệp). Trình kiểm thử tự động trong `tests/unit/api-auth-coverage.test.ts` ở Bước 2.1 sẽ quét cây thư mục `src/app/api/**/route.ts` và đối chiếu trực tiếp với ma trận này (Chốt ngắt mạch **`KS-02`**):

#### Nhóm A — Danh Sách Trắng Public / Scoped Token / HMAC Routes (`9` tệp = `5` hiện hữu + `3` mới; không dùng `withApiAuth`, bắt buộc có cơ chế bảo vệ riêng)

> *Lưu ý đếm đối soát:* Trong `61` tệp hiện hữu có `5` tệp thuộc Nhóm A (`health`, `auth/login`, `auth/logout`, `auth/register`, `tickets/public`, `integrations/zalo/webhook` — thực tế là **6 tệp hiện hữu** cộng **3 tệp mới** = **9 tệp Nhóm A**, và **55 tệp hiện hữu** cộng **1 tệp mới** `notifications/[notificationId]` = **56 tệp Nhóm B bọc `withApiAuth`**, tổng cộng **61 hiện hữu + 4 mới = 65 tệp**).

| STT | Đường Dẫn Tệp `route.ts` | Trạng Thái | Phương Thức | Cơ Chế Bảo Vệ Đặc Thù Thay Thế `withApiAuth` & Ràng Buộc An Ninh |
|---:|---|---|---|---|
| A-01 | `src/app/api/health/route.ts` | Hiện hữu (`#01/61`) | `GET` | Liveness & DB Probe cho Docker / Load Balancer (`SELECT 1`). **Sửa Wave 0:** Ẩn hoàn toàn `err.message` nội bộ khi DB lỗi (`HTTP 503`). |
| A-02 | `src/app/api/auth/login/route.ts` | Hiện hữu (`#02/61`) | `POST` | Xác thực `scryptAsync` chống timing-attack + khóa kép Rate-limit theo `IP` (`10/phút`) kết hợp `IP + email` (`5/phút`), cấp JWT chứa `tokenVersion` & `mustChangePassword`. |
| A-03 | `src/app/api/auth/logout/route.ts` | Hiện hữu (`#03/61`) | `POST` | Xóa cookie `flowboard_session` (`maxAge: 0`); cho phép gọi kể cả khi token đã hết hạn hoặc `mustChangePassword === true`. |
| A-04 | `src/app/api/auth/register/route.ts` | Hiện hữu (`#04/61`) | `POST` | Endpoint khóa chính sách tự đăng ký công khai: trả cứng `403 Forbidden` (`Registration is closed`), không chạm CSDL. |
| A-05 | `src/app/api/tickets/public/route.ts` | Hiện hữu (`#05/61`) | `GET`, `POST` | Cổng khách hàng gửi phiếu báo lỗi: Rate-limit `5 req/phút/IP`, kiểm định Zod, chỉ chấp nhận `attachments[].fileUrl` bắt đầu bằng `/uploads/portal-quarantine/`. |
| A-06 | `src/app/api/tickets/track/[code]/route.ts` | **Mới (`+1`)** | `GET`, `POST` | Tra cứu tiến độ & gửi phản hồi công khai của khách theo mã `^TK-\d{8}-[A-Z0-9]{4,8}$`: Rate-limit `30 GET/phút` & `5 POST/phút/IP`; cắt sạch `internalNotes` và `comments(isInternalOnly=true)` (`BR-16`); ép cứng `isStaff: false, isInternalOnly: false`. |
| A-07 | `src/app/api/upload/public-token/route.ts` | **Mới (`+2`)** | `POST`, `GET` | Cấp `Scoped Public Upload Token` (JWT HS256 sống `15m`, `scope: "portal_ticket_upload"`, `maxFiles: 5`, `ipHash`); kiểm tra cùng Origin/Referer + Rate-limit `10 token/10 phút/IP`. Hỗ trợ cả `POST` (chuẩn) và `GET` alias. |
| A-08 | `src/app/api/upload/public/route.ts` | **Mới (`+3`)** | `POST` | Nhận tệp đính kèm từ `/portal`: bắt buộc header `X-Public-Upload-Token`, khớp `ipHash`, Rate-limit `10 tệp/10 phút/IP`, kiểm tra `Magic Bytes` nhị phân, lưu cô lập vào `public/uploads/portal-quarantine/`. |
| A-09 | `src/app/api/integrations/zalo/webhook/route.ts` | Hiện hữu (`#06/61`) | `POST` | Xác thực chữ ký `HMAC-SHA256` (`x-zevent-signature`) bằng `timingSafeEqual`; bổ sung kiểm tra cửa sổ thời gian `timestamp ± 300s` (nếu payload có timestamp) chống Replay Attack. |

#### Nhóm B — Authenticated Routes Bọc `withApiAuth` (`56` tệp = `55` hiện hữu + `1` mới; cưỡng chế `isActive`, `tokenVersion` & `mustChangePassword`)

| STT | Đường Dẫn Tệp `route.ts` | Nguồn | HTTP Methods | Cấu Hình `withApiAuth` & Quyền RBAC / Dự Án Bắt Buộc | Ghi Chú Bảo Toàn `git diff` / Sửa Đổi Trọng Tâm |
|---:|---|---|---|---|---|
| B-01 | `src/app/api/auth/change-password/route.ts` | `#07/61` | `POST` | `withApiAuth(..., { allowMustChangePassword: true })` | Giữ nguyên logic tăng `tokenVersion + 1` và cấp lại session mới có `mustChangePassword: false`. |
| B-02 | `src/app/api/auth/me/route.ts` | `#08/61` | `GET` | `withApiAuth(..., { allowMustChangePassword: true })` | Cho phép đọc hồ sơ phiên hiện tại để giao diện `/change-password` biết tên/email người dùng đang đăng nhập. |
| B-03 | `src/app/api/account/discord/route.ts` | `#09/61` | `GET`, `DELETE` | `withApiAuth` (mặc định chặn `mustChangePassword`) | Liên kết / hủy liên kết tài khoản Discord cá nhân của chính `user.id`. |
| B-04 | `src/app/api/account/notification-preferences/route.ts` | `#10/61` | `GET`, `PATCH` | `withApiAuth` | Đọc và lưu tùy chọn nhận thông báo 4 kênh của chính `user.id`. |
| B-05 | `src/app/api/account/zalo/route.ts` | `#11/61` | `GET`, `POST`, `DELETE` | `withApiAuth` | Quản lý liên kết Zalo cá nhân của chính `user.id`. |
| B-06 | `src/app/api/admin/projects/route.ts` | `#12/61` | `GET` | `withApiAuth(..., { requiredRole: "ADMIN" })` | Quản trị danh sách toàn bộ dự án hệ thống (đã loại trừ `CANCELLED` trong thống kê). |
| B-07 | `src/app/api/attachments/route.ts` | `#13/61` | `POST` | `withApiAuth` + kiểm tra quyền sửa trên cả 3 nhánh (`taskId` / `projectId` / `ticketId`; cấm `VIEWER`) | **BẢO TOÀN `git diff`** nhánh `taskId` (`$transaction` + `Activity` + `publish`), đồng thời **VÁ LỖ HỔNG `Critical:`** ở nhánh `projectId` và `ticketId` (xem Mục 3.3). |
| B-08 | `src/app/api/attachments/[id]/route.ts` | `#14/61` | `DELETE` | `withApiAuth` + quyền xóa (`ADMIN`, uploader, hoặc `OWNER/MANAGER` dự án; cấm `VIEWER`) | **BẢO TOÀN `git diff`** (`requireProjectTaskAccess` + `$transaction` + `ATTACHMENT_REMOVED` + `publish`), nâng cấp vỏ ngoài lên `withApiAuth<{ id: string }>`. |
| B-09 | `src/app/api/board/route.ts` | `#15/61` | `GET` | `withApiAuth` + `resolveBoardProjects(user)` | **BẢO TOÀN `git diff`** dùng `TASK_INCLUDE` chuẩn từ `src/lib/task-activity.ts`; bỏ `requireUser` trần. |
| B-10 | `src/app/api/board/stream/route.ts` | `#16/61` | `GET` | `withApiAuth` + kiểm tra quyền đọc từng `projectId` đăng ký trên kênh Multiplexed SSE | Chuẩn hóa trả `401/403` JSON trước khi mở `ReadableStream`. |
| B-11 | `src/app/api/integrations/discord/oauth/callback/route.ts` | `#17/61` | `GET` | `withApiAuth(..., { onAuthErrorRedirect })` | Giữ hành vi redirect về trang trước kèm `?discord_oauth=error` nếu phiên hết hạn hoặc chưa đổi mật khẩu. |
| B-12 | `src/app/api/integrations/discord/test-send/route.ts` | `#18/61` | `POST` | `withApiAuth(..., { requiredRole: "ADMIN" })` | Chỉ `ADMIN` được phép kích hoạt bắn thử thông báo cấu hình Discord hệ thống. |
| B-13 | `src/app/api/integrations/notion/route.ts` | `#19/61` | `POST` | `withApiAuth` + kiểm tra quyền `tasks.create` / thành viên dự án | Thay `requireUser` trần bằng `withApiAuth` chống rò lỗi `500` khi thiếu phiên. |
| B-14 | `src/app/api/integrations/zalo/oauth/callback/route.ts` | `#20/61` | `GET` | `withApiAuth(..., { requiredRole: "ADMIN", onAuthErrorRedirect })` | Chỉ `ADMIN` được kết nối Zalo OA hệ thống; giữ redirect an toàn chống Open-Redirect. |
| B-15 | `src/app/api/integrations/zalo/test-send/route.ts` | `#21/61` | `POST` | `withApiAuth(..., { requiredRole: "ADMIN" })` | Chỉ `ADMIN` được phép gửi tin nhắn kiểm tra Zalo OA. |
| B-16 | `src/app/api/me/stats/route.ts` | `#22/61` | `GET` | `withApiAuth` | Thống kê cá nhân của `user.id` (giữ nguyên bộ lọc loại trừ `CANCELLED`). |
| B-17 | `src/app/api/my-work/route.ts` | `#23/61` | `GET` | `withApiAuth` | Tổng hợp công việc đa dự án của `user.id`. |
| B-18 | `src/app/api/notifications/route.ts` | `#24/61` | `GET`, `PATCH`, `DELETE` | `withApiAuth` (chỉ thao tác trên `userId: user.id`) | Nâng cấp `PATCH` hỗ trợ linh hoạt `{ action: "read_all" }` hoặc `{ id, read?: boolean }` truyền qua `req`. |
| B-19 | `src/app/api/notifications/[notificationId]/route.ts` | **Mới (`+4`)** | `PATCH` | `withApiAuth<{ notificationId: string }>` (chỉ cập nhật thông báo thuộc `user.id`) | **Sửa lỗi `404` trên Mobile `DomainServices.cs:191`** (`PATCH api/notifications/{id}`), trả `{ ok: true, unreadCount }` (xem Mục 3.5). |
| B-20 | `src/app/api/notifications/email-logs/route.ts` | `#25/61` | `GET`, `POST`, `DELETE` | `withApiAuth(..., { requiredPermission: "email.config" })` | Đã có `withApiAuth`; rà soát đồng bộ kiểu `RouteParamsContext`. |
| B-21 | `src/app/api/projects/route.ts` | `#26/61` | `GET`, `POST` | `GET`: `withApiAuth`; `POST`: `withApiAuth` + kiểm tra `projects.create` | Thay `requireUser()` bằng `withApiAuth`, truyền `req` đầy đủ hỗ trợ Mobile Bearer JWT. |
| B-22 | `src/app/api/projects/[projectId]/route.ts` | `#27/61` | `GET`, `PATCH`, `DELETE` | `withApiAuth<{ projectId: string }>` + kiểm tra thành viên / `projects.edit` / `projects.delete` | Giữ hỗ trợ tra cứu kép theo `id` hoặc `key` dự án. |
| B-23 | `src/app/api/projects/[projectId]/ai/suggest/route.ts` | `#28/61` | `POST` | `withApiAuth<{ projectId: string }>` + thành viên dự án có quyền sửa (`!VIEWER`) | Chặn `VIEWER` gọi gợi ý tạo việc sửa dữ liệu dự án. |
| B-24 | `src/app/api/projects/[projectId]/attachments/route.ts` | `#29/61` | `GET`, `POST`, `DELETE` | `GET`: thành viên dự án; `POST`/`DELETE`: quyền sửa dự án (`!VIEWER`) | Bọc `withApiAuth<{ projectId: string }>`, kiểm tra chặt quyền thành viên dự án. |
| B-25 | `src/app/api/projects/[projectId]/dashboard/route.ts` | `#30/61` | `GET` | `withApiAuth<{ projectId: string }>` + thành viên dự án hoặc `ADMIN` | Đồng bộ kiểm tra quyền đọc dự án chuẩn xác. |
| B-26 | `src/app/api/projects/[projectId]/labels/route.ts` | `#31/61` | `GET`, `POST` | `GET`: thành viên dự án; `POST`: quyền sửa (`!VIEWER`) | Bọc `withApiAuth<{ projectId: string }>`. |
| B-27 | `src/app/api/projects/[projectId]/labels/[labelId]/route.ts` | `#32/61` | `PATCH`, `DELETE` | `withApiAuth<{ projectId: string; labelId: string }>` + quyền sửa (`!VIEWER`) | Ngăn chặn IDOR bằng điều kiện `where: { id: labelId, projectId }`. |
| B-28 | `src/app/api/projects/[projectId]/members/route.ts` | `#33/61` | `GET`, `POST`, `PATCH`, `DELETE` | `GET`: thành viên; `POST`/`PATCH`/`DELETE`: `ADMIN` hoặc `OWNER/MANAGER` (`members.manage`) | Bọc `withApiAuth<{ projectId: string }>`. |
| B-29 | `src/app/api/projects/[projectId]/notion/import/route.ts` | `#34/61` | `POST` | `withApiAuth<{ projectId: string }>` + quyền tạo task (`!VIEWER`) | Giữ nguyên tích hợp `task-lifecycle.ts`. |
| B-30 | `src/app/api/projects/[projectId]/reports/route.ts` | `#35/61` | `GET` | `withApiAuth<{ projectId: string }>` + thành viên dự án hoặc `ADMIN` | Giữ nguyên công thức loại trừ `CANCELLED`. |
| B-31 | `src/app/api/projects/[projectId]/sprints/route.ts` | `#36/61` | `GET`, `POST` | `GET`: thành viên; `POST`: quyền quản lý Sprint (`!VIEWER`) | Bọc `withApiAuth<{ projectId: string }>`. |
| B-32 | `src/app/api/projects/[projectId]/sprints/[sprintId]/route.ts` | `#37/61` | `PATCH`, `DELETE` | `withApiAuth<{ projectId: string; sprintId: string }>` + quyền quản lý Sprint (`!VIEWER`) | Xác minh `sprint.projectId === projectId`. |
| B-33 | `src/app/api/projects/[projectId]/stream/route.ts` | `#38/61` | `GET` | `withApiAuth<{ projectId: string }>` + thành viên dự án hoặc `ADMIN` | Cổng SSE theo dự án đơn lẻ. |
| B-34 | `src/app/api/projects/[projectId]/tasks/route.ts` | `#39/61` | `GET`, `POST` | `GET`: thành viên; `POST`: quyền tạo task (`!VIEWER`) | Bọc `withApiAuth<{ projectId: string }>`, giữ nguyên `$transaction` + retry `P2002` sinh `Task.number`. |
| B-35 | `src/app/api/projects/[projectId]/tasks/[taskId]/route.ts` | `#40/61` | **`GET` (Mới)**, `PATCH`, `DELETE` | `withApiAuth<{ projectId: string; taskId: string }>` + `requireProjectTaskAccess` | **Bổ sung handler `GET` trả `200 OK` `{ task }` sửa lỗi `405` trên Mobile `TaskDetailViewModel`** (xem Mục 3.5). |
| B-36 | `src/app/api/projects/[projectId]/tasks/[taskId]/attachments/route.ts` | `#41/61` | `GET`, `POST`, `DELETE` | `withApiAuth<{ projectId: string; taskId: string }>` + `requireProjectTaskAccess` | **BẢO TOÀN `git diff`** (`$transaction` + `ATTACHMENT_ADDED` / `ATTACHMENT_REMOVED`), thay `requireAuthUser` bằng `withApiAuth`. |
| B-37 | `src/app/api/projects/[projectId]/tasks/[taskId]/comments/route.ts` | `#42/61` | `GET`, `POST` | `withApiAuth<{ projectId: string; taskId: string }>` + `requireProjectTaskAccess` | **BẢO TOÀN `git diff`** (`activityLimit`, `only=activity`, `$transaction` + `COMMENTED`), bọc `withApiAuth`. |
| B-38 | `src/app/api/projects/[projectId]/tasks/[taskId]/subtasks/route.ts` | `#43/61` | `POST` | `withApiAuth<{ projectId: string; taskId: string }>` + `requireProjectTaskAccess(..., { requireEdit: true })` | **BẢO TOÀN `git diff`** (`$transaction` + `SUBTASK_ADDED`), thay `requireUser` bằng `withApiAuth`. |
| B-39 | `src/app/api/projects/[projectId]/tasks/[taskId]/subtasks/[subtaskId]/route.ts` | `#44/61` | `PATCH`, `DELETE` | `withApiAuth<{ projectId: string; taskId: string; subtaskId: string }>` + `requireProjectTaskAccess(..., { requireEdit: true })` | **BẢO TOÀN `git diff`** (chống log giả khi `done` không đổi + `$transaction` + `SUBTASK_*`), bọc `withApiAuth`. |
| B-40 | `src/app/api/projects/[projectId]/tickets/route.ts` | `#45/61` | `GET`, `POST` | `GET`: thành viên dự án; `POST`: quyền sửa (`!VIEWER`) | Bọc `withApiAuth<{ projectId: string }>`. |
| B-41 | `src/app/api/projects/[projectId]/tickets/[ticketId]/route.ts` | `#46/61` | `GET`, `PATCH` | `GET`: thành viên (ẩn `internalNotes` nếu `VIEWER`); `PATCH`: cấm `VIEWER` (`403`) | Bọc `withApiAuth<{ projectId: string; ticketId: string }>`, đồng bộ quy tắc cấm `VIEWER` sửa Ticket. |
| B-42 | `src/app/api/projects/[projectId]/tickets/[ticketId]/convert/route.ts` | `#47/61` | `POST` | `withApiAuth<{ projectId: string; ticketId: string }>` + quyền tạo task (`!VIEWER`) | Giữ nguyên bảo toàn `contactName`, `contactPhone` và `attachments` khi chuyển thành Task. |
| B-43 | `src/app/api/roles/route.ts` | `#48/61` | `GET`, `POST` | `GET`: `withApiAuth`; `POST`: `withApiAuth(..., { requiredPermission: "roles.manage" })` | Chỉ `ADMIN` / vai trò có `roles.manage` mới tạo được Custom Role. |
| B-44 | `src/app/api/roles/[roleKey]/route.ts` | `#49/61` | `PATCH`, `DELETE` | `withApiAuth<{ roleKey: string }>(..., { requiredPermission: "roles.manage" })` | Cấm xóa/sửa vai trò hệ thống bất biến `ADMIN`, `OWNER`. |
| B-45 | `src/app/api/system/config/route.ts` | `#50/61` | `GET`, `POST` | `GET`: `withApiAuth`; `POST`: `withApiAuth(..., { requiredRole: "ADMIN" })` | Giữ nguyên cơ chế che mật khẩu `getMaskedSystemConfigAsync()` và mã hóa `enc:v1:`. |
| B-46 | `src/app/api/tasks/[taskId]/route.ts` | `#51/61` | `GET`, `PATCH`, `DELETE` | `withApiAuth<{ taskId: string }>` + `requireProjectTaskAccess` từ `task.projectId` | Route alias dùng cho `/desktop` và truy cập nhanh theo `taskId`. |
| B-47 | `src/app/api/teams/route.ts` | `#52/61` | `GET`, `POST` | `GET`: `withApiAuth` (ẩn email nội bộ nếu `user.role === "VIEWER"`); `POST`: `requiredRole: "ADMIN"` | Khắc phục rò rỉ danh sách email nhân sự cho `VIEWER` (`OWASP A01`). |
| B-48 | `src/app/api/teams/[teamId]/route.ts` | `#53/61` | `PATCH`, `DELETE` | `withApiAuth<{ teamId: string }>(..., { requiredRole: "ADMIN" })` | Chỉ `ADMIN` được sửa/xóa nhóm chuyên môn. |
| B-49 | `src/app/api/tickets/route.ts` | `#54/61` | `GET`, `POST` | `GET`: `withApiAuth` (ẩn `internalNotes` nếu `VIEWER`); `POST`: cấm `VIEWER` | Thay `requireUser` bằng `withApiAuth`. |
| B-50 | `src/app/api/tickets/[ticketId]/route.ts` | `#55/61` | `GET`, `PATCH` | `GET`: `withApiAuth<{ ticketId: string }>`; `PATCH`: **chặn cứng `VIEWER` trả `403 Forbidden`** | Tách hẳn luồng khách tra cứu công khai sang `A-06 (/api/tickets/track/[code])` để khóa chặt IDOR nội bộ (xem Mục 3.3). |
| B-51 | `src/app/api/tickets/[ticketId]/comments/route.ts` | `#56/61` | `POST` | `withApiAuth<{ ticketId: string }>` + cấm `VIEWER` đăng `isInternalOnly` hoặc bình luận nhân danh Staff | Khách hàng bên ngoài dùng `POST /api/tickets/track/[code]` (`A-06`); cổng này chỉ dành cho nhân sự đã đăng nhập. |
| B-52 | `src/app/api/tickets/[ticketId]/dispatch/route.ts` | `#57/61` | `PATCH` | `withApiAuth<{ ticketId: string }>` + chỉ `ADMIN` hoặc `OWNER/MANAGER` dự án đích | Chặn `VIEWER` điều phối trái phép phiếu khách hàng. |
| B-53 | `src/app/api/upload/route.ts` | `#58/61` | `POST` | `withApiAuth` + cấm `VIEWER` tải tệp rác hàng loạt nếu không có quyền tham gia dự án | Giữ nguyên cổng upload nội bộ cho nhân sự đã đăng nhập (`25MB` ảnh/tài liệu, `100MB` video). |
| B-54 | `src/app/api/users/route.ts` | `#59/61` | `GET`, `POST` | `withApiAuth(..., { requiredRole: "ADMIN" })` | Đã bọc `withApiAuth`; giữ nguyên và kiểm tra chữ ký kiểu. |
| B-55 | `src/app/api/users/[userId]/route.ts` | `#60/61` | `PATCH`, `DELETE` | `withApiAuth<{ userId: string }>(..., { requiredRole: "ADMIN" })` | Đã bọc `withApiAuth`; điều chỉnh generic `RouteParamsContext<{ userId: string }>`. |
| B-56 | `src/app/api/users/[userId]/send-credentials/route.ts` | `#61/61` | `POST` | `withApiAuth<{ userId: string }>(..., { requiredRole: "ADMIN" })` | Bọc `withApiAuth` thay cho `getSessionUser` thủ công, khóa chặt quyền cấp lại mật khẩu tạm. |

---

## 3. Đặc Tả Hợp Đồng API An Ninh: `Scoped Public Upload Token`, Khóa `Attachments/Tickets`, Khử XSS & Đồng Bộ Mobile

### 3.1. Đặc Tả `Scoped Public Upload Token` & Cổng Upload Khách Hàng `/portal` (`A5-FEAT-01`)

#### 1. Module Mã Hóa & Kiểm Chứng Token (`src/lib/public-upload-token.ts` — Mới)
- **Thuật toán ký:** `HS256` qua thư viện `jose` (`SignJWT` / `jwtVerify`), dùng khóa dẫn xuất tách biệt `HKDF/SHA-256(getAuthSecretBytes(), "kztek-portal-upload-v1")` để token upload công khai **không bao giờ dùng chung khóa ký trực tiếp với phiên đăng nhập `flowboard_session`**.
- **Cấu trúc Claims bắt buộc (`PublicUploadTokenPayload`):**
  ```ts
  export interface PublicUploadTokenPayload {
    scope: "portal_ticket_upload";
    maxFiles: 5;
    ipHash: string; // sha256(clientIp + ":portal-v1").slice(0, 32)
    jti: string;    // UUIDv4 định danh phiên upload trên form /portal
    iat: number;
    exp: number;    // iat + 15 * 60 (15 phút)
  }
  ```
- **Bộ đếm số tệp theo `jti` (`in-memory Map` có TTL tự dọn `15 phút`):** Ngăn khách hàng dùng 1 token tải quá `5` tệp bằng nhiều request rời rạc (`consumePublicUploadQuota(jti, fileCount, maxFiles = 5)`).

#### 2. Hợp Đồng API Cấp Token: `POST /api/upload/public-token` (kèm alias `GET`)
- **Tệp thực thi:** `src/app/api/upload/public-token/route.ts`
- **Kiểm soát đầu vào & Rate-Limit:**
  - Nếu có header `Origin`, xác minh cùng host với `req.nextUrl.host` (chống website bên thứ ba gọi trộm).
  - Rate-limit theo IP: `checkRateLimit("pub_upload_tok:" + clientIp, { maxRequests: 10, windowMs: 10 * 60 * 1000 })` (`10 lần / 10 phút / IP`).
- **Response `200 OK`:**
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresInSeconds": 900,
    "maxFiles": 5,
    "maxImageOrPdfBytes": 15728640,
    "maxVideoBytes": 52428800
  }
  ```
- **Hỗ trợ phương thức kép:** Xuất `export async function POST(req: NextRequest)` làm phương thức chuẩn và `export const GET = POST;` để tương thích ngược tuyệt đối với mọi lời gọi kiểm thử.

#### 3. Hợp Đồng API Tải Tệp Cách Ly: `POST /api/upload/public`
- **Tệp thực thi:** `src/app/api/upload/public/route.ts`
- **Chuỗi 6 chốt kiểm định bắt buộc theo thứ tự:**
  1. **Rate-limit theo IP:** `10 requests / 10 phút / IP` (`checkRateLimit("pub_upload_bin:" + clientIp, { maxRequests: 10, windowMs: 10 * 60 * 1000 })`).
  2. **Xác thực Header `X-Public-Upload-Token`:** Đọc `req.headers.get("x-public-upload-token")`; thiếu hoặc hết hạn → `401 Unauthorized`; `payload.scope !== "portal_ticket_upload"` hoặc `payload.ipHash !== hashClientIp(clientIp)` → `403 Forbidden`.
  3. **Giới hạn số lượng & kích thước nghiêm ngặt:** Tối đa `5` tệp trên cùng 1 `jti`; dung lượng ảnh/PDF tối đa **`15 MB`** (`15 × 1024 × 1024`), video tối đa **`50 MB`** (`50 × 1024 × 1024`). Vượt ngưỡng → `413 Payload Too Large` hoặc `400 Bad Request` kèm thông báo tiếng Việt rõ ràng.
  4. **Danh sách trắng đuôi tệp & Kiểm định chữ ký nhị phân `Magic Bytes` (`validatePublicUploadMagicBytes`):**
     - Chỉ cho phép đúng **7 định dạng an toàn** phục vụ minh chứng sự cố khách hàng (cấm toàn bộ `.exe`, `.svg`, `.html`, `.js`, `.zip`, `.docx` có macro):
       - **PNG (`.png`):** `89 50 4E 47 0D 0A 1A 0A` (8 bytes đầu)
       - **JPEG (`.jpg`, `.jpeg`):** `FF D8 FF` (3 bytes đầu)
       - **GIF (`.gif`):** `47 49 46 38 37 61` (`GIF87a`) hoặc `47 49 46 38 39 61` (`GIF89a`)
       - **WEBP (`.webp`):** bytes `0..3 = "RIFF"` (`52 49 46 46`) VÀ bytes `8..11 = "WEBP"` (`57 45 42 50`)
       - **PDF (`.pdf`):** bytes `0..4 = "%PDF-"` (`25 50 44 46 2D`) VÀ quét nhanh buffer từ chối nếu chứa chuỗi nguy hiểm `/JavaScript` hoặc `/JS` nhúng trong PDF!
       - **MP4 (`.mp4`):** bytes `4..7 = "ftyp"` (`66 74 79 70`)
       - **WEBM (`.webm`):** bytes `0..3 = 1A 45 DF A3` (EBML Matroska/WebM header)
     - Mọi tệp đổi tên giả mạo (ví dụ `malware.exe` hoặc `xss.svg` đổi tên thành `anh-loi.png`) bị bác bỏ cứng với **`HTTP 400`** (`code: "INVALID_FILE_SIGNATURE"`).
  5. **Lưu trữ cách ly (`Quarantine Isolation`):**
     - Ghi vào thư mục tách biệt `public/uploads/portal-quarantine/` với tên ngẫu nhiên `${Date.now()}-${crypto.randomUUID()}${canonicalExt}` (ép đuôi `canonicalExt` suy ra từ Magic Bytes, không dùng chuỗi đuôi thô từ người gửi).
     - Đường dẫn trả về: `fileUrl: "/uploads/portal-quarantine/<savedFileName>"` (vẫn nằm dưới `/uploads/:path*` nên tự động hưởng trọn bộ header `Content-Security-Policy: default-src 'none'; sandbox`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` từ `next.config.ts:34-40`).
  6. **Cơ chế tự dọn dẹp tệp mồ côi (`cleanupOrphanedQuarantineFiles`):**
     - Viết hàm bất đồng bộ không chặn luồng (chạy tối đa 1 lần mỗi `30 phút` khi có request vào `/api/upload/public` hoặc `/api/tickets/public`): quét `public/uploads/portal-quarantine/`, tìm các tệp có `mtime` cũ hơn **`2 giờ`** (`7.200 giây`) và kiểm tra `prisma.attachment.count({ where: { fileUrl } }) === 0` → xóa sạch khỏi đĩa cứng để chống tấn công làm đầy ổ đĩa.

#### 4. Kết Nối Mượt Với `FileUploadZone` & Trang `/portal`
- Trong `src/components/ui/file-upload-zone.tsx`:
  - Mở rộng `FileUploadZoneProps` thêm thuộc tính tùy chọn `uploadMode?: "authenticated" | "public-portal"` (mặc định `"authenticated"` để **không ảnh hưởng bất kỳ nơi nào đang dùng trong nội bộ `TaskDialog`, `NewTaskDialog`, `AllProjects`**).
  - Khi `uploadMode === "public-portal"`: component giữ `tokenRef` lưu `{ token, expiresAt }`. Trước khi gửi `FormData`, nếu chưa có token hoặc còn `< 60 giây` hết hạn → gọi `POST /api/upload/public-token`, sau đó gửi `POST /api/upload/public` kèm header `X-Public-Upload-Token: token`. Nếu gặp `401` do hết hạn giữa chừng, tự xin lại token mới 1 lần và gửi lại mượt mà.
- Trong `src/app/portal/page.tsx`:
  - Truyền `uploadMode="public-portal"` và `maxFiles={5}` vào `<FileUploadZone />`, cập nhật `helperText="Hỗ trợ PNG, JPG, GIF, WebP, PDF (tối đa 15MB) và video MP4, WebM (tối đa 50MB) — tối đa 5 tệp"`.

---

### 3.2. Khóa Chặt `POST /api/attachments`, `PATCH /api/tickets/[ticketId]` & Tách Cổng Tra Cứu `/api/tickets/track/[code]`

1. **Vá lỗ hổng `Critical:` trên `POST /api/attachments` (`src/app/api/attachments/route.ts`):**
   - Bọc toàn bộ handler bằng `export const POST = withApiAuth(async (req, _ctx, user) => { ... })` — loại bỏ hoàn toàn khả năng gọi ẩn danh (`user === null`).
   - Kiểm định `fileUrl` bằng Zod: chỉ chấp nhận đường dẫn nội bộ hợp lệ bắt đầu bằng `/uploads/` và không chứa `..` (`/^\/uploads\/[a-zA-Z0-9/_.-]+$/`), chặn đứng chèn URL lừa đảo bên ngoài.
   - Phân nhánh kiểm tra quyền rõ ràng trên cả **3 trường hợp**:
     - **Nhánh 1 (`taskId` có giá trị):** **Giữ nguyên 100% logic `git diff` sẵn có** (`requireProjectTaskAccess(user, targetProjectId, taskId, { requireEdit: true })` + `$transaction` tạo `Attachment` & `Activity` `ATTACHMENT_ADDED` + `publish` SSE).
     - **Nhánh 2 (`projectId` có giá trị, không có `taskId`):** Gọi `checkUserPermission(user.id, "projects.edit", projectId, user.role)` hoặc kiểm tra `ProjectMember` có vai trò khác `VIEWER` (`ADMIN | OWNER | MANAGER | MEMBER`). Nếu là `VIEWER` hoặc không thuộc dự án → trả `403 Forbidden`.
     - **Nhánh 3 (`ticketId` có giá trị, không có `taskId`):** Truy vấn `ticket = await prisma.customerTicket.findUnique({ where: { id: ticketId } })`. Nếu không tồn tại → `404`. Nếu `user.role === "VIEWER"` → trả `403 Forbidden`. Nếu `ticket.projectId` có giá trị và `user.role !== "ADMIN"`, kiểm tra người dùng là thành viên có quyền sửa của dự án đó (`role !== "VIEWER"`).
2. **Chặn cứng `VIEWER` sửa Ticket tại `PATCH /api/tickets/[ticketId]` & `PATCH /api/projects/[projectId]/tickets/[ticketId]`:**
   - Bọc bằng `withApiAuth<{ ticketId: string }>`.
   - Kiểm tra ngay đầu hàm: nếu `user.role.toUpperCase() === "VIEWER"` → trả ngay `NextResponse.json({ error: "Tài khoản Người xem (VIEWER) không có quyền cập nhật phiếu hỗ trợ hoặc ghi chú nội bộ", code: "FORBIDDEN_VIEWER" }, { status: 403 })`.
   - Nếu Ticket đã gắn `projectId` và `user.role !== "ADMIN"`, kiểm tra thêm `ProjectMember` của `user.id` trong dự án đó không phải `VIEWER` (nếu là thành viên cấp dự án với role `VIEWER` cũng trả `403`).
3. **Tách bạch Cổng Tra Cứu Công Khai `GET & POST /api/tickets/track/[code]` (`BR-16`):**
   - Tạo `src/app/api/tickets/track/[code]/route.ts`:
     - Chỉ chấp nhận `code` khớp biểu thức chính quy mã tra cứu `^TK-\d{8}-[A-Z0-9]{4,10}$` (tuyệt đối không tra cứu bằng `id` CUID nội bộ để chống dò quét IDOR).
     - `GET`: Rate-limit `30 req/phút/IP`. Lấy dữ liệu qua `getTicketByTrackingCode(code)`, **xóa triệt để** các khóa nội bộ (`internalNotes`, `convertedTaskId`, email nhân viên nội bộ) và chỉ giữ các `comments` có `isInternalOnly === false`.
     - `POST`: Rate-limit `5 req/phút/IP`. Cho phép khách hàng gửi phản hồi bổ sung với `isStaff: false` và `isInternalOnly: false` cố định cứng ở phía máy chủ.
   - Khóa `GET /api/tickets/[ticketId]` và `POST /api/tickets/[ticketId]/comments` bằng `withApiAuth` dành riêng cho nhân sự nội bộ; đồng thời cập nhật 2 dòng `fetch` trong `src/app/portal/tickets/[trackingCode]/page.tsx` (`dòng 64` và `dòng 99`) trỏ sang `/api/tickets/track/${encodeURIComponent(trackingCode)}` ngay ở cuối Bước 2.1 trước khi bàn giao sang Bước 2.2.

---

### 3.3. Khử Triệt Để Stored XSS Giao Thức Liên Kết Tại `src/components/ui/rich-markdown.tsx`

Tại `src/components/ui/rich-markdown.tsx:194-209`, nhánh phân tích liên kết Markdown `[text](url)` hiện gán trực tiếp `href={linkUrl}` không qua kiểm duyệt. Bước 2.1 bổ sung hàm lọc trắng giao thức thuần túy (xuất `export` để Vitest kiểm thử trực tiếp 100% vector tấn công):

```ts
// File: src/components/ui/rich-markdown.tsx
const SAFE_LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

/**
 * Kiểm duyệt URL liên kết Markdown theo danh sách trắng giao thức.
 * Chặn triệt để javascript:, data:, vbscript:, file:, blob: kể cả khi chèn ký tự điều khiển / khoảng trắng / HTML entities.
 */
export function sanitizeMarkdownLinkHref(rawUrl: string): string | null {
  const cleaned = rawUrl.replace(/[\u0000-\u001F\u007F\s]+/g, "").trim();
  if (!cleaned) return null;

  // Cho phép đường dẫn nội bộ tương đối (/board, #section) nhưng chặn protocol-relative //evil.com
  if ((cleaned.startsWith("/") && !cleaned.startsWith("//")) || cleaned.startsWith("#")) {
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned);
    if (SAFE_LINK_PROTOCOLS.has(parsed.protocol.toLowerCase())) {
      return cleaned;
    }
    return null;
  } catch {
    return null;
  }
}
```
- Khi `sanitizeMarkdownLinkHref(linkUrl)` trả về `null` (ví dụ `[Bấm xem](javascript:fetch('/api/users',...))` hoặc `[Tệp](data:text/html;base64,...)`), component **kết xuất thành thẻ `<span>` văn bản thuần không có `href`** (`<span className="text-muted underline decoration-dotted">{linkText}</span>`), vô hiệu hóa `100%` khả năng thực thi mã độc.

---

### 3.4. Đặc Tả 2 API Khôi Phục Ứng Dụng Mobile C# Avalonia (`405 → 200` & `404 → 200`)

Đối chiếu trực tiếp mã nguồn `mobile/KztekWorkManagement.Mobile/Services/DomainServices.cs`:

1. **API 1 — Chi tiết Công việc: `GET /api/projects/[projectId]/tasks/[taskId]` (`DomainServices.cs:74-82`):**
   - Hiện trạng: `src/app/api/projects/[projectId]/tasks/[taskId]/route.ts` mới chỉ có `PATCH` và `DELETE`, khiến Mobile gọi `GET api/projects/{projectId}/tasks/{taskId}` bị lỗi `405 Method Not Allowed`.
   - Đặc tả bổ sung handler `GET`:
     ```ts
     export const GET = withApiAuth<{ projectId: string; taskId: string }>(
       async (_req, { params }, user) => {
         const { projectId, taskId } = await params;
         const access = await requireProjectTaskAccess(user, projectId, taskId);
         if (!access.ok) return access.response;

         const task = await prisma.task.findFirst({
           where: { id: taskId, projectId },
           include: {
             ...TASK_INCLUDE,
             creator: { select: { id: true, name: true, avatarColor: true } },
             comments: {
               include: { author: { select: { id: true, name: true, email: true, avatarColor: true } } },
               orderBy: { createdAt: "asc" },
             },
           },
         });
         if (!task) {
           return NextResponse.json({ error: "Không tìm thấy task" }, { status: 404 });
         }
         return NextResponse.json({ task }, { status: 200 });
       }
     );
     ```
   - Khớp chính xác `100%` với `res.TryGetValue("task", out var task)` trong `DomainServices.cs:77`, trả kèm cả `subtasks` và `comments` cho màn hình `TaskDetailViewModel`.
2. **API 2 — Đánh dấu Đọc Thông báo: `PATCH /api/notifications/[notificationId]` (`DomainServices.cs:189-193`):**
   - Hiện trạng: `DomainServices.cs:191` gọi `_apiService.PatchAsync<object>($"api/notifications/{notificationId}", new { read = true })`, trong khi máy chủ chỉ có `PATCH /api/notifications` (nhận `{ id }` trong body) nên trả `404 Not Found`.
   - Đặc tả giải pháp kép tương thích cả Web lẫn Mobile:
     - Tạo mới `src/app/api/notifications/[notificationId]/route.ts` bọc `withApiAuth<{ notificationId: string }>`: nhận `{ read?: boolean }` (mặc định `true`), chạy `prisma.notification.updateMany({ where: { id: notificationId, userId: user.id }, data: { read: body.read ?? true } })`, đếm lại `unreadCount` và trả `200 OK` `{ ok: true, unreadCount }`.
     - Đồng thời giữ nguyên và bọc `withApiAuth` cho `PATCH /api/notifications/route.ts` (hỗ trợ `{ action: "read_all" }` và `{ id, read }`) cho chuông thông báo trên Web.

---

## 4. Đặc Tả Kiểm Soát Kiểu Tĩnh `tsc --noEmit`, Gỡ `ignoreBuildErrors: true` & Bộ Kiểm Thử `Vitest`

### 4.1. Kết Quả Chốt `tsc --noEmit` & Ràng Buộc Kiểu `RouteHandlerConfig` Trên Next.js `16.3.1`

1. **Hiện trạng đã kiểm chứng:** Chạy thực tế `npx next typegen` và `npx tsc --noEmit` trên cây mã hiện tại cho kết quả **`0` lỗi biên dịch**.
2. **Cạm bẫy kiểu tiềm ẩn khi gỡ `ignoreBuildErrors: true` và bọc 56 routes bằng `withApiAuth`:**
   - Khi gỡ khối `typescript: { ignoreBuildErrors: true }` tại `next.config.ts:11-13`, lệnh `next build` tự động sinh `.next/types/validator.ts` để ép kiểu từng `route.ts` theo bảng ánh xạ `ParamMap[Route]`:
     - Route tĩnh (VD `/api/board`): `context` có kiểu `{ params: Promise<{}> }`.
     - Route động 1 tham số (VD `/api/tickets/[ticketId]`): `context` có kiểu `{ params: Promise<{ ticketId: string }> }`.
     - Route động 2–3 tham số (VD `/api/projects/[projectId]/tasks/[taskId]/subtasks/[subtaskId]`): `context` có kiểu `{ params: Promise<{ projectId: string; taskId: string; subtaskId: string }> }`.
   - **Quy tắc bắt buộc khi viết `withApiAuth` ở Bước 2.1:**
     - Với route không có tham số đường dẫn: viết `export const GET = withApiAuth(async (req, _ctx, user) => { ... })` (mặc định `P = Record<string, string>`, tương thích ngược với `Promise<{}>`).
     - Với route có tham số động: **bắt buộc truyền đúng tên khóa khớp 100% tên thư mục `[...]`**, ví dụ `withApiAuth<{ projectId: string; taskId: string }>`. Nếu đặt lệch tên (VD `{ id: string }` trên thư mục `[ticketId]`), `.next/types/validator.ts` sẽ báo lỗi `Type ... is not assignable to RouteHandlerConfig` và chặn đứng build!
3. **Cấu hình `tsconfig.json` và `vitest.config.ts`:**
   - Cài đặt gói phát triển `vitest` vào `devDependencies` trong `package.json` và khai báo scripts:
     - `"typecheck": "next typegen && tsc --noEmit"`
     - `"test": "vitest run"`
     - `"test:watch": "vitest"`
   - Trong `vitest.config.ts`, cấu hình `resolve.alias: { "@": path.resolve(__dirname, "./src") }` và `environment: "node"` để chạy mượt cả test hiện có `tests/unit/task-lifecycle.test.ts` lẫn 4 bộ test mới của Wave 0:
     1. `tests/unit/api-auth-coverage.test.ts` (quét AST/văn bản toàn bộ `src/app/api/**/route.ts`, đảm bảo `100%` tệp ngoài danh sách 9 tệp `PUBLIC_API_ALLOWLIST` đều gọi `withApiAuth` — hiện thực hóa chốt **`KS-02`**).
     2. `tests/unit/public-upload-security.test.ts` (kiểm thử token `15m`, lệch `ipHash`, vượt quota `5` tệp, và giả mạo Magic Bytes `.exe/.svg/.html` sang `.png/.pdf/.mp4`).
     3. `tests/unit/rich-markdown-xss.test.ts` (kiểm thử chặn `javascript:`, `JavaScript:`, `&#106;avascript:`, `data:text/html`, `vbscript:`, `//evil.com` và giữ nguyên `https://`, `mailto:`, `tel:`, `/board`).
     4. `tests/unit/env-failfast.test.ts` (kiểm thử `getAuthSecretBytes()` và `getEncryptionKey()` ném lỗi ở runtime production khi thiếu khóa, nhưng cho qua khi `NEXT_PHASE === "phase-production-build"`).

---

## 5. Đặc Tả Design Tokens WCAG AA, UI/UX Đa Bề Mặt, Electron Sandbox, Avalonia Fixes & Bảng Khóa Ranh Giới File

### 5.1. Chuẩn Hóa Design Tokens WCAG 2.1 AA, Web Core, PWA & Portal UI (Bước 2.2 — `junior-developer`)

1. **Đồng bộ kép `.dark` + `data-theme` (`src/lib/theme-context.tsx:34-40`):**
   - Trong `useEffect` cập nhật giao diện trên `document.documentElement`:
     ```ts
     const root = document.documentElement;
     root.setAttribute("data-theme", theme);
     root.classList.toggle("dark", theme === "dark");
     root.style.colorScheme = theme;
     ```
   - Khôi phục tức thì hiệu lực của `100%` lớp `dark:*` trên toàn dự án (`tailwind.config.ts` dùng `darkMode: ["class"]`).
2. **Nâng cấp Bảng màu WCAG 2.1 AA & Tách Biến thể `Danger` (`src/app/globals.css` & `src/components/ui/button.tsx`):**
   - Trong `src/app/globals.css` khối `[data-theme="light"]`:
     - Đổi `--accent: #D94814` (hoặc giữ `--accent: #D94814` cho nền nút chữ trắng, `--accent-hover: #B83B0E`, bổ sung `--kz-accent-strong: #D94814` đạt tỷ lệ tương phản **`4.62 : 1` ≥ `4.5 : 1` AA** với chữ `#FFFFFF`; chấm dứt hoàn toàn mã `#FFAA80` chỉ đạt `1.78 : 1`).
     - Tăng độ đậm chữ phụ `--muted: #5B5478` (`6.15 : 1` trên nền sáng `#FFFFFF` / `#F7F6FB`).
     - Bổ sung biến ngữ nghĩa `--danger: #DC2626`, `--danger-hover: #B91C1C` (Light) và `--danger: #DC2626`, `--danger-hover: #EF4444` (Dark — tương phản chữ trắng `4.83 : 1`).
   - Trong `src/components/ui/button.tsx:15`: Đổi biến thể `danger` từ `bg-accent text-white hover:bg-accent-hover` sang `bg-[var(--danger)] text-white hover:bg-[var(--danger-hover)] shadow-sm`, đồng thời đảm bảo mọi biến thể nút có `inline-flex items-center justify-center` căn giữa dọc tuyệt đối (Rule R14.1).
   - Tại `src/app/projects/[projectId]/dashboard/page.tsx:57-65` và `reports/page.tsx:135-142`: Chuyển `tooltipStyle` của biểu đồ Recharts sang dùng biến CSS động `backgroundColor: "var(--surface-2)", borderColor: "var(--line)", color: "var(--foreground)"`.
3. **Sửa dứt điểm chữ trắng tàng hình trên `TicketDrawer` & Trang Tra Cứu Portal (`A5-UI-01`):**
   - Tại `src/components/tickets/ticket-drawer.tsx` (`dòng 389, 458, 475` và các tiêu đề con): Thay `text-white` gán cứng trên nền `bg-surface` bằng `text-foreground` (chỉ giữ `text-white` trên các huy hiệu có nền đặc đậm như `bg-[#D94814]` hoặc `bg-[#251C53]`).
   - Tại `src/app/portal/tickets/[trackingCode]/page.tsx` (`dòng 314-315` và khối trạng thái): Chuyển `from-emerald-950/40 text-emerald-400` sang cặp màu thích ứng sáng/tối `bg-emerald-500/10 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-500/30`.
4. **Thay thế sạch `35/35` lời gọi `window.confirm` / `alert` & Chuẩn hóa `<kbd>` Tooltips (`A1-UX-01`, Rule R14.2):**
   - Xây dựng component dùng chung `src/components/ui/kz-confirm-popover.tsx` cung cấp `KzConfirmDialogProvider` + hook bất đồng bộ `const confirmAction = useKzConfirm()` và `const notifyToast = useKzNotify()` (hỗ trợ phím tắt `<kbd>Enter</kbd>` xác nhận, `<kbd>Esc</kbd>` hủy bỏ, nút xác nhận màu đỏ `--danger` khi hành động mang tính xóa/hủy).
   - Bọc Provider vào `AppShell` / `RootLayout` và thay thế trọn vẹn **35 vị trí** trên 17 tệp đã quét thực tế:
     `dashboard/page.tsx` (`2`), `settings/page.tsx` (`4`), `sprints/page.tsx` (`1`), `users/page.tsx` (`3`), `discord-link-modal.tsx` (`1`), `zalo-link-modal.tsx` (`1`), `label-manager-dialog.tsx` (`3`), `task-attachment-gallery.tsx` (`1`), `task-dialog.tsx` (`4`), `desktop-scratchpad.tsx` (`1`), `email-log-modal.tsx` (`1`), `member-dialog.tsx` (`1`), `project-attachment-gallery.tsx` (`2`), `sprint-detail-dialog.tsx` (`6`), `ticket-drawer.tsx` (`1`), `app-shell.tsx` (`2`).
   - Gắn đầy đủ chỉ dẫn phím tắt `<kbd>` trong Tooltip / nút bấm cho các hành động lặp lại trên `AppShell`, `BoardView`, `/desktop` (`Alt+C`, `Alt+S`, `Ctrl+K`, `?`) theo Rule R14.2.
5. **Đưa bảng `users/page.tsx` về chuẩn `100% Auto-Size *` (`Rule R14.3`):**
   - Tại `src/app/projects/[projectId]/users/page.tsx:1208-1214`: Sửa tổng tỷ lệ cột đang bị tràn `108%` (`26+18+22+18+8+8+8`) về bố cục `tableLayout: "fixed"`, `width: "100%"`, trong đó các cột phụ có độ rộng cố định hợp lý và cột chính (`Thành viên / Email`) co giãn linh hoạt tự động lấp khít `100%` khung nhìn mà không sinh thanh cuộn ngang thừa.
6. **Nâng vùng chạm Mobile Web `≥ 44×44px`, Chuẩn hóa `manifest.json` & Đồng bộ `/desktop` (`A2-FEAT/UI-01`, `A3-FEAT/UI-01`):**
   - Tại `src/components/app-shell.tsx:1297` và `src/app/board/board-view.tsx:1139, 1476`: Nâng kích thước nút Hamburger, nút Lọc di động và dải chip chọn cột trên viewport `< 640px` lên tối thiểu `min-h-[44px] min-w-[44px]` căn giữa dọc (Rule R14.1).
   - Nâng cấp `public/manifest.json`: Đảm bảo `display: "standalone"`, `theme_color: "#251C53"`, `background_color: "#090B10"`, `purpose: "any maskable"` cho bộ icon `192×192` / `512×512` và khai báo `shortcuts` mở nhanh `/my-work` ("Việc của tôi") và `/board` ("Bảng công việc"); bổ sung `viewportFit: "cover"` tại `src/app/layout.tsx`.
   - Tại `src/app/desktop/page.tsx` & `src/components/desktop/*`:
     - Xóa bỏ màu tối gán cứng `bg-[#1A1438] border-[#312564]` và `bg-zinc-900/70`, chuyển sang biến ngữ nghĩa `bg-surface`, `border-line`, `text-foreground` đồng bộ Light/Dark.
     - Sửa lỗi đổi trạng thái sang `"CANCELLED"` không gửi `cancelReason`: Khi người dùng chọn hủy công việc trên `/desktop`, bật hộp thoại bắt buộc nhập lý do hủy (`3–1.000` ký tự kèm 4 chip gợi ý nhanh giống `BoardView`) rồi mới gọi `PATCH /api/tasks/[taskId]` với `{ status: "CANCELLED", cancelReason }`; đồng thời sửa lọc sai `"REVIEW"` → `"IN_REVIEW"` và `st.isCompleted` → `st.done` trên `desktop-split-view.tsx`.

---

### 5.2. Cứng Hóa Native Electron (`A3`) & Khắc Phục Mobile C# .NET 8 Avalonia (`A4`) (Bước 2.3 — `senior-developer`)

#### 1. Cứng Hóa An Ninh Electron & System Tray Single-Instance (`desktop/main.js`, `desktop/preload.js`, `desktop/tray-manager.js`)
- **Bật cô lập tiến trình hoàn toàn tại `desktop/main.js:42-48`:**
  ```js
  webPreferences: {
    preload: path.join(__dirname, "preload.js"),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    webSecurity: true,
  }
  ```
- **Hàm kiểm duyệt giao thức `safeOpenExternal(rawUrl)` chống RCE cục bộ (`OWASP A03`):**
  ```js
  const ALLOWED_EXTERNAL_PROTOCOLS = new Set(["https:", "http:", "mailto:"]);

  function safeOpenExternal(rawUrl) {
    try {
      const parsed = new URL(String(rawUrl));
      if (!ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol.toLowerCase())) {
        console.warn(`[SECURITY_BLOCKED] Từ chối mở giao thức không an toàn: ${parsed.protocol}`);
        return false;
      }
      shell.openExternal(parsed.toString());
      return true;
    } catch {
      console.warn("[SECURITY_BLOCKED] URL bên ngoài không hợp lệ");
      return false;
    }
  }
  ```
- Áp dụng `safeOpenExternal` cho cả `mainWindow.webContents.setWindowOpenHandler` lẫn sự kiện `will-navigate` (chặn điều hướng cửa sổ chính ra khỏi `SERVER_URL`), đồng thời xác thực `route` trong `ipcMain.on("navigate-route")` chỉ chấp nhận đường dẫn tương đối bắt đầu bằng `/` (không chứa `//` hay giao thức ngoài).
- Hoàn thiện vòng đời `System Tray Single-Instance` trong `desktop/main.js` và `desktop/tray-manager.js`: Nhấp đúp biểu tượng khay đánh thức cửa sổ ngay lập tức, menu chuột phải có mục `Mở KZTEK Work` và `Thoát hoàn toàn` (`app.isQuiting = true; app.quit()`).

#### 2. Xóa Mật Khẩu Ghi Cứng, Chuẩn Hóa `DynamicResource`, Sửa `GOTCHAS G018` & Dựng `Avalonia.Headless` (`mobile/`)
- **Xóa triệt để thông tin tài khoản/mật khẩu mặc định ghi cứng (`OWASP A07`):**
  1. Trong `mobile/KztekWorkManagement.Mobile/Views/LoginView.axaml:57-59`: Xóa hoàn toàn dòng `<TextBlock Text="Hỗ trợ tài khoản: admin@kztek.net (Mật khẩu: Kztek@2026)" ... />`, thay bằng dòng hướng dẫn an toàn `"Liên hệ Quản trị viên hệ thống CNTT nội bộ nếu bạn chưa được cấp tài khoản."`.
  2. Trong `mobile/KztekWorkManagement.Mobile/ViewModels/LoginViewModel.cs:34-35`: Đổi giá trị khởi tạo `private string _email = string.Empty;` và `private string _password = string.Empty;` (tuyệt đối không điền sẵn `"admin@kztek.net"` và `"admin"`).
- **Chuyển đổi mã màu nền HEX cứng sang `DynamicResource` (`A4-UI-01`):**
  - Mở rộng `Styles/BrandTokens.axaml` bổ sung đầy đủ các khóa ngữ nghĩa: `KzInputBackground`, `KzNavBackground`, `KzSubtleSurface`, `KzDangerBackground`, `KzDangerBorder`, `KzDangerForeground`, `KzOnAccentForeground`.
  - Cập nhật `Styles/AppStyles.axaml` (`TextBox.kz-input` dòng `59`, `Button` dòng `13, 29`) và toàn bộ các tệp `Views/*.axaml` (`LoginView.axaml:13,20,44-46`, `MainView.axaml:16,20,28,70`, `TaskDetailView.axaml:25,29,112`, `KanbanBoardView.axaml:86,90,101`, `TicketsView.axaml:59`, `ProjectsView.axaml:22`, `DashboardView.axaml`, `CreateTaskView.axaml`, `SettingsView.axaml`) sao cho **không còn bất kỳ thuộc tính `Background` / `BorderBrush` bề mặt nào gán mã HEX tĩnh `#FFFFFF`, `#F8FAFC`, `#E2E8F0` trong các tệp View `.axaml`**.
- **Sửa lỗi chạm danh sách theo `GOTCHAS G018` & Đồng bộ Model:**
  - Trên `KanbanBoardView.axaml` / `.axaml.cs`, `TicketsView.axaml` / `.axaml.cs` và `NotificationsView.axaml` / `.axaml.cs`: Chuẩn hóa cơ chế chọn/chạm mở mục trên `ListBox` qua thuộc tính binding hai chiều `SelectedItem` hoặc trích xuất `e.Source` lên `Visual` tìm `ListBoxItem.DataContext` (tuyệt đối không đọc `((Control)sender).DataContext` vốn trả về ViewModel cha thay vì phần tử con theo `GOTCHAS G018`), kèm căn giữa dọc `VerticalContentAlignment="Center"` trên các nút thao tác (Rule R14.1).
  - Bổ sung các trường còn thiếu vào `Models/TaskItem.cs` (`StartedAt`, `CancelledAt`, `CancelReason`, `ContactName`, `ContactPhone`) để giải tuần tự JSON khớp 100% với payload `GET /api/projects/[projectId]/tasks/[taskId]` mới mở ở Bước 2.1.
- **Khởi tạo Dự án Kiểm thử Tự động `KztekWorkManagement.Mobile.HeadlessTests`:**
  - Tạo thư mục `mobile/KztekWorkManagement.Mobile.HeadlessTests/KztekWorkManagement.Mobile.HeadlessTests.csproj` (`net8.0`, dùng `Avalonia.Headless.XUnit` phiên bản **`11.0.10`** khớp chính xác với `KztekWorkManagement.Mobile.csproj`, cùng `xunit` và `Microsoft.NET.Test.Sdk`) và tệp `mobile/KztekWorkManagement.sln` gom cả 2 projects.
  - Viết tối thiểu 4 bài kiểm thử Headless thực tế: (1) Render `LoginView` xác nhận không chứa chuỗi mật khẩu cứng và khởi tạo Email/Password rỗng; (2) Render `KanbanBoardView` với 30 `TaskItem` và kích hoạt chọn phần tử kiểm chứng không lỗi null `G018`; (3) Kiểm chứng từ điển `BrandTokens.axaml` nạp đầy đủ `DynamicResource`; (4) Kiểm thử `TaskService.GetTaskDetailAsync` & `NotificationService.MarkAsReadAsync` với `HttpMessageHandler` giả lập khớp hợp đồng API mới.

---

### 5.3. BẢNG KHÓA RANH GIỚI FILE TUYỆT ĐỐI GIỮA BƯỚC 2.1, 2.2 VÀ 2.3 (`0.0%` Xung Đột Song Song)

![Hình 2: Luồng thực thi tuần tự - song song Phase 2 và ma trận khóa cứng ranh giới tệp đảm bảo 0% xung đột giữa Bước 2.2 và Bước 2.3](images/wave0-phase2-parallel-file-boundaries.png)

Đây là **Hợp đồng Khóa Tệp Bắt buộc (Strict File Ownership Matrix)**. Bất kỳ subagent nào ở Phase 2 sửa sang tệp nằm ngoài cột sở hữu của mình đều bị coi là vi phạm kỷ luật kiến trúc:

| Bước & Agent Thực Thi | Trình Tự Chạy | Danh Sách Tệp / Thư Mục ĐƯỢC PHÉP Tạo Hoặc Sửa | Danh Sách Tệp / Thư Mục CẤM TUYỆT ĐỐI Đụng Tới | Quy Tắc Git & Xuất Tài Liệu |
|---|---|---|---|---|
| **Bước 2.1** (`senior-developer`) | Chạy **trước tiên**, tuần tự ngay sau Bước 1.1 (`deps: ["1.1"]`) | • `src/middleware.ts` • `src/lib/auth-edge.ts` (mới), `src/lib/auth.ts`, `src/lib/api-guard.ts`, `src/lib/crypto-secrets.ts`, `src/lib/public-upload-token.ts` (mới), `src/lib/rate-limit.ts`, `src/lib/permissions-server.ts`, `src/lib/task-activity.ts` • Toàn bộ `src/app/api/**` (`61` tệp hiện hữu + `4` tệp mới = `65` routes) • `src/generated/prisma/*` (chỉ stage phần hợp lệ khớp schema) • `src/components/ui/file-upload-zone.tsx`, `src/components/ui/rich-markdown.tsx` • `src/app/portal/page.tsx` & 2 dòng URL fetch tại `src/app/portal/tickets/[trackingCode]/page.tsx` • `next.config.ts`, `package.json`, `package-lock.json`, `vitest.config.ts`, `tests/unit/*.test.ts` • `steps/STEP-2.1-sd-backend-auth-portal-tsc.md` & `PLAN-MASTER.md` | • `desktop/**` • `mobile/**` • `src/lib/theme-context.tsx`, `src/app/globals.css`, `src/components/ui/button.tsx` • Các trang giao diện `src/app/projects/**`, `src/app/board/**`, `src/app/desktop/**` • `.gemini/**` | Chạy `npx next typegen`, `npx tsc --noEmit` (`= 0`) và `npx vitest run` (`PASS 100%`), cập nhật `STEP-2.1` + `PLAN-MASTER.md` (`--no-pdf`), `git add` đúng danh sách file của Bước 2.1 và `git commit` trước khi kết thúc. |
| **Bước 2.2** (`junior-developer`) | **Chạy song song (`∥`) với Bước 2.3** sau khi Bước 2.1 đã commit (`deps: ["2.1"]`) | • `src/lib/theme-context.tsx`, `src/app/globals.css`, `src/app/layout.tsx` • `src/components/ui/button.tsx`, `src/components/ui/kz-confirm-popover.tsx` (mới) • `src/components/tickets/ticket-drawer.tsx` • `src/app/portal/tickets/[trackingCode]/page.tsx` (giao diện Light/Dark) • `src/app/projects/[projectId]/{users,dashboard,reports,settings,sprints}/page.tsx` • `src/app/board/board-view.tsx`, `src/components/app-shell.tsx` • `src/components/{board,sprint,project,account,notifications}/*.tsx` (thay `confirm/alert` & `<kbd>`) • `src/app/desktop/page.tsx` & `src/components/desktop/*.tsx` • `public/manifest.json` • `steps/STEP-2.2-jd-web-pwa-portal-ui-tokens.md` | • **CẤM chạm `desktop/**` và `mobile/**`** • **CẤM chạm `src/app/api/**`, `src/middleware.ts`, `next.config.ts`, `package.json`** • **CẤM chạm `code-graph/**` và `PLAN-MASTER.md`** (để tránh race condition với Bước 2.3) • `.gemini/**` | Chạy kiểm tra `npx tsc --noEmit` (`= 0`) và quét `confirm/alert = 0`; cập nhật `STEP-2.2` + chạy `md_to_docx_kztek.py --no-pdf`; **KHÔNG chạy `git commit` và KHÔNG sửa `PLAN-MASTER.md`** để tránh khóa `.git/index.lock` khi chạy song song với 2.3 (Dispatcher sẽ gom commit sau khi cả 2 nhánh hoàn tất). |
| **Bước 2.3** (`senior-developer`) | **Chạy song song (`∥`) với Bước 2.2** sau khi Bước 2.1 đã commit (`deps: ["2.1"]`) | • `desktop/main.js`, `desktop/preload.js`, `desktop/tray-manager.js` • Toàn bộ `mobile/KztekWorkManagement.Mobile/**` • Dự án mới `mobile/KztekWorkManagement.Mobile.HeadlessTests/**` & `mobile/KztekWorkManagement.sln` • `steps/STEP-2.3-sd-electron-avalonia-codegraph.md` • *(Pha chốt sau khi hợp nhất 2.2 theo điều phối của Dispatcher)*: `code-graph/CODE-GRAPH.md` (+ `.docx`, `.pdf`) | • **CẤM chạm bất kỳ tệp nào trong `src/**` và `public/**`** • **CẤM chạm `package.json`, `next.config.ts`, `tsconfig.json`** • **CẤM chạm `PLAN-MASTER.md`** trong lúc đang chạy song song với 2.2 • `.gemini/**` | Chạy `dotnet build` (`0` lỗi) và `dotnet test mobile/KztekWorkManagement.sln` (`PASS 100%`); cập nhật `STEP-2.3` (`--no-pdf`). Sau khi 2.2 xong, thực thi `/verify-pr` tổng và cập nhật `code-graph/CODE-GRAPH.md` (Rule R3). |

---

### 5.4. Ma Trận Rủi Ro Kỹ Thuật Wave 0 & Biện Pháp Giảm Thiểu Chủ Động

| Mã Rủi Ro | Mô Tả Rủi Ro Kỹ Thuật Thực Tế | Mức Độ | Cơ Chế Phòng Ngừa Đã Thiết Kế Cứng Trong TDD |
|---|---|---|---|
| **RISK-W0-01** | Gỡ `ignoreBuildErrors: true` làm phát sinh lỗi kiểu ở `.next/types/validator.ts` khi bọc `withApiAuth` trên các route động lồng nhau. | Cao | Định nghĩa generic `RouteParamsContext<P>` trong `src/lib/api-guard.ts` khớp 1-1 với chữ ký `RouteHandlerConfig` của Next.js `16.3.1` và chạy `npx next typegen && npx tsc --noEmit` ngay cuối Bước 2.1. |
| **RISK-W0-02** | Kiểm tra fail-fast `AUTH_SECRET` / `ENCRYPTION_KEY` đặt ở cấp module top-level làm vỡ bước `RUN npm run build` trong `Dockerfile` (vốn chạy với `NODE_ENV=production` nhưng chưa có biến runtime). | Cao | Chuyển sang hàm đọc lười `getAuthSecretBytes()` / `getEncryptionKey()` có kiểm tra `isNextBuildPhase()` (`NEXT_PHASE === "phase-production-build"`), kiểm chứng bằng `tests/unit/env-failfast.test.ts`. |
| **RISK-W0-03** | Ghi đè làm mất code ghi nhật ký `Activity` và `$transaction` đang nằm sẵn (unstaged) trên 7 tệp API route trong `src/app/api/**`. | Trung bình | Liệt kê đích danh cả 7 tệp trong Mục 1.1 và Mục 2.3 (B-07, B-08, B-09, B-36..B-39), yêu cầu giữ nguyên phần thân giao dịch và chỉ nâng cấp vỏ xác thực + khóa nhánh `projectId`/`ticketId`. |
| **RISK-W0-04** | Xung đột khóa tệp `.git/index.lock` hoặc Microsoft Word COM khi Bước 2.2 và Bước 2.3 chạy song song (`2.2 ∥ 2.3`). | Trung bình | Khóa ranh giới tệp `0.0%` giao nhau (Mục 5.3), cả hai nhánh song song chỉ xuất `--no-pdf` cho step file riêng và nhường thao tác cập nhật `PLAN-MASTER.md` + `git commit` cho Dispatcher sau khi hội tụ. |
| **RISK-W0-05** | Lệch phiên bản major giữa `KztekComponentAvalonia` trên máy (`Avalonia 12.1.2`) và dự án Mobile hiện hữu (`Avalonia 11.0.10`). | Thấp | Giữ đồng nhất `Avalonia 11.0.10` cho cả `Mobile.csproj` và `HeadlessTests.csproj` trong Wave 0; lên lịch nâng cấp đồng bộ toàn bộ Solution 4 projects lên `12.1.2` + `KztekComponentAvalonia` ở đầu Wave 1 (`DEC-04`). |

---

### 5.5. Bảng Phân Rã Đầu Việc Thực Thi (`Task Breakdown` — Liên Thông Phase 2 & Phase 3)

| Mã Bước | Hạng Mục Công Việc Kỹ Thuật Cụ Thể | Chủ Trì (`Owner`) | Ước Lượng | Phụ Thuộc | Tiêu Chí Nghiệm Thu Đầu Ra (`Exit Criteria`) |
|---|---|---|---|---|---|
| **Bước 2.1** | Thực thi lõi Backend An ninh: `auth-edge.ts` + `src/middleware.ts`, bọc `withApiAuth` đủ `56` routes + khóa 9 public routes (`65` tổng), `Scoped Public Upload Token` + `portal-quarantine` Magic Bytes, khóa `POST /api/attachments` & `PATCH /api/tickets/[id]`, khử XSS `rich-markdown.tsx`, mở 2 API Mobile (`GET` Task & `PATCH` Notification), gỡ `ignoreBuildErrors` & viết 4 bộ `Vitest`. | `senior-developer` | `3.0 ngày` (Tương đương cụm `A1/A5/A4-FEAT-01`) | `Bước 1.1` | `npx next typegen && npx tsc --noEmit` = `0` lỗi; `npx vitest run` xanh `100%` (bao gồm `task-lifecycle` + 4 suite mới); bảo toàn 100% diff hợp lệ. |
| **Bước 2.2** | *(Chạy song song `∥` 2.3)* Chuẩn hóa UI/UX Web, PWA, Portal & `/desktop`: đồng bộ `.dark` + `data-theme`, màu `#D94814` AA (`4.62:1`) & `danger #DC2626`, sửa chữ trắng `ticket-drawer.tsx`, dựng `KzConfirmPopover` xóa sạch `35/35` lệnh `confirm/alert`, gắn `<kbd>` R14.2, bảng `users/page.tsx` `100% Auto-Size *` R14.3, vùng chạm Mobile `≥ 44px` + `manifest.json`, đồng bộ Light/Dark & `cancelReason` trên `/desktop`. | `junior-developer` | `2.5 ngày` (`A1/A2/A3/A5-UI/UX-01`) | `Bước 2.1` | `0` lệnh `confirm/alert` trong `src/`; `npx tsc --noEmit` = `0`; tương phản Light & Dark đạt `≥ 4.5:1`; bảng `users` không tràn ngang. |
| **Bước 2.3** | *(Chạy song song `∥` 2.2)* Cứng hóa Electron (`sandbox: true`, `contextIsolation: true`, `safeOpenExternal`, single-instance Tray) & sửa Mobile C# Avalonia (xóa mật khẩu cứng ở `LoginView.axaml` + `LoginViewModel.cs`, chuyển HEX sang `DynamicResource`, sửa `ListBox` `G018`, đồng bộ `TaskItem.cs`, dựng `HeadlessTests` `dotnet test` PASS); chạy `/verify-pr` & cập nhật `CODE-GRAPH.md`/`.pdf`. | `senior-developer` | `2.0 ngày` (`A3-FEAT/UX-01`, `A4-FEAT/UI/UX-01`) | `Bước 2.1` | `dotnet build` & `dotnet test` đạt `0` lỗi / `100% PASS`; Electron chặn `file://` & `javascript:`; `/verify-pr` toàn `PASS` + `CODE-GRAPH.pdf` xuất sạch. |
| **Bước 3.1** | Review mã nguồn toàn diện PR Wave 0 (SOLID, Clean Code, Rule R9/R14) và chạy kiểm toán `/security-audit-stride` (OWASP Top 10 + STRIDE). | `tech-lead-exec` | `0.5 ngày` | `Bước 2.2`, `Bước 2.3` | Xuất bản `REVIEW-wave0-stride-audit-2026-12-04.md` (`.docx/.pdf`), `0` lỗi mức `Critical:` hoặc Required chưa đóng. |
| **Bước 3.2 ∥ 3.3** | Chạy ứng dụng thật trên PostgreSQL 17: `ux-ui-reflection` chụp screenshot Light/Dark 5 bề mặt phản biện 4 trục R1–R4 **song song** với `qa-engineer` chạy `Vitest + Playwright (A2/A5) + Avalonia.Headless` & kiểm thử thâm nhập thực tế. | `ux-ui-reflection` `∥` `qa-engineer` | `1.5 ngày` | `Bước 3.1` | Screenshot thật đủ 5 bề mặt đạt chuẩn R14 & WCAG AA; `100%` kịch bản E2E tự động PASS. |
| **Bước 3.4 → 3.6** | `qa-lead` ký Sign-off P0 → `devops-engineer` sửa `Dockerfile` (`chown /app/data`), `docker-compose.yml` (`node fetch` healthcheck), dựng `.github/workflows/ci-gate-g0.yml` & `docs/SDLC-INDEX.md` (Rule R13) → `devops-lead` ký nghiệm thu đóng **Cổng `GATE G0`**. | `qa-lead` → `devops-engineer` → `devops-lead` | `1.5 ngày` | `Bước 3.2`, `Bước 3.3` | Container Docker lên `healthy` xanh `< 20s`; CI Gate G0 hoạt động tự động; mở khóa chính thức `Wave 1`. |
