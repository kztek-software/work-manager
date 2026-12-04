import { NextRequest, NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { exchangeZaloAuthCode, ZaloApiError } from "@/lib/zalo/client";
import { getAppBaseUrl } from "@/lib/system-config";

function buildZaloRedirect(
  req: NextRequest,
  status: "connected" | "error",
  message?: string
): NextResponse {
  const rawState = req.nextUrl.searchParams.get("state") || "";
  const projectId = /^[a-zA-Z0-9_-]+$/.test(rawState) ? rawState : "";
  const url = new URL(`/projects/${projectId || "unknown"}/settings`, getAppBaseUrl());
  url.searchParams.set("zalo_oauth", status);
  if (message) url.searchParams.set("zalo_oauth_message", message);
  return NextResponse.redirect(url);
}

export const GET = withApiAuth(
  async (req: NextRequest) => {
    const code = req.nextUrl.searchParams.get("code");
    const oauthError = req.nextUrl.searchParams.get("error");
    if (oauthError) {
      return buildZaloRedirect(req, "error", `Zalo từ chối cấp quyền: ${oauthError}`);
    }
    if (!code) {
      return buildZaloRedirect(req, "error", "Thiếu tham số code từ Zalo callback");
    }

    try {
      await exchangeZaloAuthCode(code);
      return buildZaloRedirect(req, "connected");
    } catch (error) {
      const message =
        error instanceof ZaloApiError
          ? error.message
          : "Lỗi không xác định khi đổi mã xác thực";
      console.error("Lỗi khi xử lý Zalo OAuth callback:", error);
      return buildZaloRedirect(req, "error", message);
    }
  },
  {
    requiredRole: "ADMIN",
    onAuthErrorRedirect: (req, reason) =>
      buildZaloRedirect(
        req,
        "error",
        reason || "Chỉ Quản trị viên (ADMIN) mới có thể kết nối Zalo OA"
      ),
  }
);
