import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, SessionUser } from "./auth";
import { hasPermission } from "./permissions-server";

export type RouteParamsContext<P extends Record<string, string> = Record<string, string>> = {
  params: Promise<P>;
};

export interface ApiAuthOptions {
  requiredRole?: string | string[];
  requiredPermission?: string;
  allowMustChangePassword?: boolean;
  /** Dành riêng cho OAuth Browser Redirect Callbacks (Discord/Zalo): chuyển hướng thay vì trả JSON khi lỗi phiên */
  onAuthErrorRedirect?: (
    req: NextRequest,
    reason: string,
    status: 401 | 403
  ) => Response | NextResponse;
}

export type AuthenticatedApiHandler<P extends Record<string, string> = Record<string, string>> = (
  req: NextRequest,
  context: RouteParamsContext<P>,
  user: SessionUser
) => Promise<Response | NextResponse> | Response | NextResponse;

/**
 * Higher-order Guard bảo vệ API Route tập trung (Zero-Trust Layer 2).
 * Tương thích tuyệt đối với RouteHandlerConfig trong .next/types/validator.ts (Next.js 16.3.1).
 */
export function withApiAuth<P extends Record<string, string> = Record<string, string>>(
  handler: AuthenticatedApiHandler<P>,
  options: ApiAuthOptions = {}
): (req: NextRequest, context?: RouteParamsContext<P>) => Promise<Response | NextResponse> {
  return async (req: NextRequest, context?: RouteParamsContext<P>) => {
    // 1. Kiểm tra session, isActive và tokenVersion hợp lệ từ DB
    const user = await getSessionUser(req);
    if (!user) {
      const msg = "Chưa đăng nhập hoặc phiên làm việc đã hết hạn";
      if (options.onAuthErrorRedirect) {
        return options.onAuthErrorRedirect(req, msg, 401);
      }
      return NextResponse.json(
        { error: msg, code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }

    // 2. Kiểm tra trạng thái kích hoạt của tài khoản
    if (user.isActive === false) {
      const msg = "Tài khoản của bạn đã bị khóa hoặc vô hiệu hóa";
      if (options.onAuthErrorRedirect) {
        return options.onAuthErrorRedirect(req, msg, 403);
      }
      return NextResponse.json(
        { error: msg, code: "ACCOUNT_INACTIVE" },
        { status: 403 }
      );
    }

    // 3. Cưỡng chế đổi mật khẩu khởi tạo (mustChangePassword)
    if (user.mustChangePassword && !options.allowMustChangePassword) {
      const msg = "Vui lòng đổi mật khẩu khởi tạo trước khi tiếp tục thao tác";
      if (options.onAuthErrorRedirect) {
        return options.onAuthErrorRedirect(req, msg, 403);
      }
      return NextResponse.json(
        {
          error: msg,
          code: "PASSWORD_CHANGE_REQUIRED",
        },
        { status: 403 }
      );
    }

    // 4. Kiểm tra requiredRole nếu có
    if (options.requiredRole) {
      const allowedRoles = Array.isArray(options.requiredRole)
        ? options.requiredRole
        : [options.requiredRole];
      const userRole = (user.role || "MEMBER").toUpperCase();
      const hasRole = allowedRoles.some((r) => r.toUpperCase() === userRole);
      if (!hasRole) {
        const msg = "Bạn không có quyền thực hiện thao tác này";
        if (options.onAuthErrorRedirect) {
          return options.onAuthErrorRedirect(req, msg, 403);
        }
        return NextResponse.json(
          {
            error: msg,
            code: "FORBIDDEN_ROLE",
          },
          { status: 403 }
        );
      }
    }

    // 5. Kiểm tra requiredPermission nếu có
    if (options.requiredPermission) {
      const permitted = await hasPermission(user.role, options.requiredPermission);
      if (!permitted) {
        const msg = "Bạn không đủ quyền hạn thực hiện thao tác này";
        if (options.onAuthErrorRedirect) {
          return options.onAuthErrorRedirect(req, msg, 403);
        }
        return NextResponse.json(
          {
            error: msg,
            code: "FORBIDDEN_PERMISSION",
          },
          { status: 403 }
        );
      }
    }

    const resolvedContext: RouteParamsContext<P> =
      context ?? ({ params: Promise.resolve({} as P) } as RouteParamsContext<P>);

    return handler(req, resolvedContext, user);
  };
}
