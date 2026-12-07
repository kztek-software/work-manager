import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import {
  SESSION_COOKIE_NAME,
  extractTokenFromRequestHeaders,
  getAuthSecretBytes,
} from "@/lib/auth-edge";

export const PUBLIC_API_EXACT_PATHS = new Set([
  "/api/health",
  "/api/auth/login",
  "/api/auth/logout",
  "/api/auth/register",
  "/api/tickets/public",
  "/api/upload/public-token",
  "/api/upload/public",
  "/api/integrations/zalo/webhook",
  "/api/integrations/messtie/webhook",
  "/api/portal/b2b/tickets",
  "/api/portal/faq",
  "/api/portal/ai-deflect",
  "/api/calendar/ical",
]);

export function isPublicApiPath(pathname: string): boolean {
  if (PUBLIC_API_EXACT_PATHS.has(pathname)) return true;
  if (pathname.startsWith("/api/auth/sso/")) return true;
  if (pathname.startsWith("/api/tickets/track/")) return true;
  if (pathname.startsWith("/api/tickets/public/")) return true;
  if (pathname.startsWith("/api/webhooks/git/")) return true;
  // Phục vụ tệp tĩnh qua rewrite /uploads/<name> -> /api/uploads/<name> (KHÔNG bao gồm /api/uploads/sessions/*)
  if (pathname.startsWith("/api/uploads/") && !pathname.startsWith("/api/uploads/sessions")) {
    return true;
  }
  return false;
}

export function isPublicPagePath(pathname: string): boolean {
  if (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/portal" ||
    pathname === "/manifest.json" ||
    pathname === "/favicon.ico"
  ) {
    return true;
  }
  if (pathname.startsWith("/portal/") || pathname.startsWith("/uploads/")) {
    return true;
  }
  return false;
}

function attachSecurityHeaders(res: NextResponse, pathname: string): NextResponse {
  if (!pathname.startsWith("/uploads/")) {
    res.headers.set("X-Frame-Options", "SAMEORIGIN");
  }
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(self)");
  res.headers.set("X-DNS-Prefetch-Control", "off");
  return res;
}

export async function handleSecurityMiddleware(req: NextRequest): Promise<NextResponse> {
  const { pathname } = req.nextUrl;

  // 1. Tài nguyên nội bộ Next.js và tệp tĩnh
  if (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/uploads/") ||
    pathname === "/favicon.ico" ||
    pathname === "/manifest.json"
  ) {
    return attachSecurityHeaders(NextResponse.next(), pathname);
  }

  // 2. Nhánh API (/api/*)
  if (pathname.startsWith("/api/")) {
    if (isPublicApiPath(pathname)) {
      return attachSecurityHeaders(NextResponse.next(), pathname);
    }

    const token =
      extractTokenFromRequestHeaders(req) || req.cookies.get(SESSION_COOKIE_NAME)?.value;

    if (!token) {
      return attachSecurityHeaders(
        NextResponse.json(
          {
            error: "Chưa đăng nhập hoặc phiên làm việc đã hết hạn",
            code: "UNAUTHENTICATED",
          },
          { status: 401 }
        ),
        pathname
      );
    }

    try {
      const { payload } = await jwtVerify(token, getAuthSecretBytes());
      if (!payload.sub) {
        return attachSecurityHeaders(
          NextResponse.json(
            {
              error: "Chưa đăng nhập hoặc phiên làm việc đã hết hạn",
              code: "UNAUTHENTICATED",
            },
            { status: 401 }
          ),
          pathname
        );
      }

      if (
        (pathname === "/api/admin" || pathname.startsWith("/api/admin/")) &&
        String(payload.role || "").toUpperCase() !== "ADMIN"
      ) {
        return attachSecurityHeaders(
          NextResponse.json(
            {
              error: "Chỉ Quản trị viên (ADMIN) mới có quyền truy cập tài nguyên này",
              code: "FORBIDDEN_ROLE",
            },
            { status: 403 }
          ),
          pathname
        );
      }

      return attachSecurityHeaders(NextResponse.next(), pathname);
    } catch {
      return attachSecurityHeaders(
        NextResponse.json(
          {
            error: "Chưa đăng nhập hoặc phiên làm việc đã hết hạn",
            code: "UNAUTHENTICATED",
          },
          { status: 401 }
        ),
        pathname
      );
    }
  }

  // 3. Nhánh Trang Giao diện (Page UI)
  if (isPublicPagePath(pathname)) {
    return attachSecurityHeaders(NextResponse.next(), pathname);
  }

  const cookieToken =
    req.cookies.get(SESSION_COOKIE_NAME)?.value || extractTokenFromRequestHeaders(req);

  if (!cookieToken) {
    return attachSecurityHeaders(NextResponse.redirect(new URL("/login", req.url)), pathname);
  }

  try {
    const { payload } = await jwtVerify(cookieToken, getAuthSecretBytes());
    if (!payload.sub) {
      return attachSecurityHeaders(NextResponse.redirect(new URL("/login", req.url)), pathname);
    }

    if (payload.mustChangePassword === true && pathname !== "/change-password") {
      return attachSecurityHeaders(
        NextResponse.redirect(new URL("/change-password", req.url)),
        pathname
      );
    }

    if (
      (pathname === "/admin" || pathname.startsWith("/admin/")) &&
      String(payload.role || "").toUpperCase() !== "ADMIN"
    ) {
      return attachSecurityHeaders(
        NextResponse.redirect(new URL("/?error=forbidden", req.url)),
        pathname
      );
    }

    return attachSecurityHeaders(NextResponse.next(), pathname);
  } catch {
    return attachSecurityHeaders(NextResponse.redirect(new URL("/login", req.url)), pathname);
  }
}

export async function middleware(req: NextRequest) {
  return handleSecurityMiddleware(req);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|uploads/|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|woff2?)$).*)",
  ],
};
