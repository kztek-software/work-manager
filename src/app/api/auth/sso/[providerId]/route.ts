import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  buildOidcAuthorizationUrl,
  createSsoStateNonce,
  validateSsoCallbackPayload,
} from "@/lib/security/sso-service";
import { SsoCallbackPayloadSchema } from "@/contracts/wave3-plan11-enterprise";
import { createSession, hashPassword, generateTempPassword } from "@/lib/auth";
import { appendAuditLog } from "@/lib/security/audit-log";
import {
  checkRateLimit,
  createRateLimitResponse,
  getClientIp,
} from "@/lib/rate-limit";

async function findEnabledProvider(providerIdOrSlug: string) {
  return prisma.ssoProviderConfig.findFirst({
    where: {
      isEnabled: true,
      OR: [{ id: providerIdOrSlug }, { slug: providerIdOrSlug }],
    },
  });
}

/**
 * GET /api/auth/sso/[providerId] — Khởi tạo luồng SSO (trả authorizationUrl kèm state/nonce chống CSRF).
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ providerId: string }> }
) {
  const { providerId } = await context.params;
  const provider = await findEnabledProvider(providerId);
  if (!provider) {
    return NextResponse.json(
      { error: "Nhà cung cấp SSO không tồn tại hoặc chưa được kích hoạt" },
      { status: 404 }
    );
  }

  const origin = new URL(req.url).origin;
  const callbackUrl = `${origin}/api/auth/sso/${provider.slug}`;

  if (provider.providerType === "OIDC") {
    try {
      const auth = buildOidcAuthorizationUrl(provider, callbackUrl);
      return NextResponse.json({
        provider: {
          id: provider.id,
          slug: provider.slug,
          name: provider.name,
          providerType: provider.providerType,
        },
        ...auth,
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Cấu hình OIDC chưa đầy đủ" },
        { status: 400 }
      );
    }
  }

  const { state, nonce } = createSsoStateNonce(provider.slug);
  return NextResponse.json({
    provider: {
      id: provider.id,
      slug: provider.slug,
      name: provider.name,
      providerType: provider.providerType,
      issuerUrl: provider.issuerUrl,
    },
    callbackUrl,
    state,
    nonce,
  });
}

/**
 * POST /api/auth/sso/[providerId] — Xác thực callback OIDC / SAML / LDAP & JIT Provisioning.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ providerId: string }> }
) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`sso-callback:${ip}`, {
    windowMs: 60_000,
    maxRequests: 10,
  });
  if (!rl.success) {
    return createRateLimitResponse(
      "Quá nhiều yêu cầu xác thực SSO từ địa chỉ IP này, vui lòng thử lại sau.",
      rl
    );
  }

  const { providerId } = await context.params;
  const provider = await findEnabledProvider(providerId);
  if (!provider) {
    return NextResponse.json(
      { error: "Nhà cung cấp SSO không tồn tại hoặc chưa được kích hoạt" },
      { status: 404 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = SsoCallbackPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Payload xác thực SSO không hợp lệ", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const verified = validateSsoCallbackPayload(provider, parsed.data);
  if (!verified.valid) {
    return NextResponse.json(
      { error: "Xác thực SSO thất bại (Fail-Closed)", code: verified.reason },
      { status: 401 }
    );
  }

  let user = await prisma.user.findUnique({
    where: { email: verified.email },
  });

  if (user && !user.isActive) {
    return NextResponse.json(
      {
        error: "Tài khoản đã bị vô hiệu hóa hoặc thu hồi thiết bị",
        code: "ACCOUNT_DEACTIVATED",
        remoteWipe: true,
      },
      { status: 403 }
    );
  }

  if (!user) {
    const tempHash = await hashPassword(generateTempPassword(20));
    user = await prisma.user.create({
      data: {
        email: verified.email,
        name: verified.name,
        passwordHash: tempHash,
        role: verified.role,
        isActive: true,
        mustChangePassword: false,
      },
    });
  }

  const token = await createSession(
    user.id,
    user.tokenVersion,
    user.role,
    user.mustChangePassword
  );

  await appendAuditLog({
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.role,
    action: "SECURITY_SSO_LOGIN_SUCCESS",
    resourceType: "SsoProviderConfig",
    resourceId: provider.id,
    payloadJson: { providerType: provider.providerType, slug: provider.slug },
  }).catch(() => undefined);

  return NextResponse.json({
    authenticated: true,
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  });
}
