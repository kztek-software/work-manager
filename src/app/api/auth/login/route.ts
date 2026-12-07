import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { checkRateLimit, createRateLimitResponse, getClientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    // Khóa 1 — Rate limit: 10 requests / phút / IP
    const clientIp = getClientIp(req);
    const rlIp = checkRateLimit(`login:${clientIp}`, { maxRequests: 10, windowMs: 60 * 1000 });
    if (!rlIp.success) {
      return createRateLimitResponse(
        "Quá nhiều lần đăng nhập không thành công, vui lòng thử lại sau 1 phút",
        rlIp
      );
    }

    let email = "";
    let password = "";
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const body = await req.json().catch(() => null);
      if (body) {
        email = String(body.email || "").trim();
        password = String(body.password || "");
      }
    } else {
      const formData = await req.formData().catch(() => null);
      if (formData) {
        email = String(formData.get("email") || "").trim();
        password = String(formData.get("password") || "");
      }
    }

    if (!email || !password) {
      if (!contentType.includes("application/json")) {
        return new Response(null, {
          status: 303,
          headers: { Location: "/login?error=missing_fields" },
        });
      }
      return NextResponse.json({ error: "Tài khoản và mật khẩu là bắt buộc" }, { status: 400 });
    }

    const input = email.toLowerCase().trim();

    // Khóa 2 — Rate limit: 5 requests / phút / cặp (IP + email)
    const rlAccount = checkRateLimit(`login_acct:${clientIp}:${input}`, {
      maxRequests: 5,
      windowMs: 60 * 1000,
    });
    if (!rlAccount.success) {
      return createRateLimitResponse(
        "Tài khoản này tạm thời bị giới hạn thử đăng nhập, vui lòng đợi 1 phút",
        rlAccount
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: input },
          { email: input === "admin" ? "admin@kztek.net" : input },
          { email: `${input}@kztek.net` },
          // PostgreSQL so sánh chuỗi phân biệt hoa/thường (khác SQL Server) — `input` đã lowercase nên cần insensitive
          { name: { equals: input, mode: "insensitive" } },
        ],
      },
    });

    const isPasswordValid = user ? await verifyPassword(password, user.passwordHash) : false;

    if (!user || !isPasswordValid) {
      if (!contentType.includes("application/json")) {
        return new Response(null, {
          status: 303,
          headers: { Location: "/login?error=invalid_credentials" },
        });
      }
      return NextResponse.json({ error: "Tài khoản hoặc mật khẩu không đúng" }, { status: 401 });
    }

    if (user.isActive === false) {
      return NextResponse.json(
        { error: "Tài khoản của bạn đã bị khóa hoặc vô hiệu hóa", code: "ACCOUNT_INACTIVE" },
        { status: 403 }
      );
    }

    const token = await createSession(
      user.id,
      user.tokenVersion,
      user.role,
      user.mustChangePassword
    );

    if (!contentType.includes("application/json")) {
      const secureAttr = process.env.COOKIE_SECURE === "true" ? "; Secure" : "";
      return new Response(null, {
        status: 303,
        headers: {
          Location: user.mustChangePassword ? "/change-password" : "/",
          "Set-Cookie": `${SESSION_COOKIE_NAME}=${token}; Path=/; Max-Age=604800; SameSite=Lax; HttpOnly${secureAttr}`,
        },
      });
    }

    const res = NextResponse.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarColor: user.avatarColor,
        title: user.title,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.COOKIE_SECURE === "true",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return res;
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return NextResponse.json({ error: "Lỗi máy chủ khi xử lý đăng nhập" }, { status: 500 });
  }
}
