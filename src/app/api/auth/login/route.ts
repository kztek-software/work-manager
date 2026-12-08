import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { randomBytes } from "crypto";
import { verifyPassword, createSession, hashPassword } from "@/lib/auth";
import { checkRateLimit, createRateLimitResponse, getClientIp } from "@/lib/rate-limit";

// Hash giả (sinh 1 lần / process) để vẫn chạy verifyPassword khi không tìm thấy user —
// thời gian xử lý tương đương trường hợp sai mật khẩu, không dò được tài khoản nào tồn tại.
let dummyHashPromise: Promise<string> | null = null;
function getDummyPasswordHash(): Promise<string> {
  dummyHashPromise ??= hashPassword(randomBytes(16).toString("hex"));
  return dummyHashPromise;
}
getDummyPasswordHash().catch(() => {
  dummyHashPromise = null;
});

export async function POST(req: NextRequest) {
  try {
    // Rate limit: 10 requests / phút / IP
    const clientIp = getClientIp(req);
    const rl = checkRateLimit(`login:${clientIp}`, { maxRequests: 10, windowMs: 60 * 1000 });
    if (!rl.success) {
      return createRateLimitResponse(
        "Quá nhiều lần đăng nhập không thành công, vui lòng thử lại sau 1 phút",
        rl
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

    // Hỗ trợ đăng nhập bằng username ("admin") hoặc email ("admin@kztek.net", v.v.)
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

    let isPasswordValid = false;
    if (user) {
      isPasswordValid = await verifyPassword(password, user.passwordHash);
    } else {
      await verifyPassword(password, await getDummyPasswordHash()); // chỉ để cân bằng thời gian, bỏ kết quả
    }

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
      return NextResponse.json({ error: "Tài khoản của bạn đã bị khóa hoặc vô hiệu hóa" }, { status: 403 });
    }

    const token = await createSession(user.id, user.tokenVersion, user.role);

    // Nếu gửi bằng form HTML thông thường (legacy fallback)
    if (!contentType.includes("application/json")) {
      const secureAttr = process.env.COOKIE_SECURE === "true" ? "; Secure" : "";
      return new Response(null, {
        status: 303,
        headers: {
          Location: user.mustChangePassword ? "/change-password" : "/",
          "Set-Cookie": `flowboard_session=${token}; Path=/; Max-Age=604800; SameSite=Lax; HttpOnly${secureAttr}`,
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

    res.cookies.set("flowboard_session", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.COOKIE_SECURE === "true",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return res;
  } catch (err: unknown) {
    console.error("POST /api/auth/login error:", err);
    const message = err instanceof Error ? err.message : "";
    return NextResponse.json({ error: message || "Internal server error" }, { status: 500 });
  }
}
