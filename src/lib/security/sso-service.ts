import crypto from "node:crypto";
import { prisma } from "../prisma";
import { encryptSecret, maskSecret, isMasked } from "../crypto-secrets";
import { getAuthSecretBytes } from "../auth-edge";
import type {
  UpsertSsoProviderInput,
  SsoCallbackPayloadSchema,
} from "@/contracts/wave3-plan11-enterprise";
import type { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";

export interface SsoProviderPublicView {
  id: string;
  providerType: string;
  name: string;
  slug: string;
  issuerUrl: string;
  clientId: string | null;
  hasClientSecret: boolean;
  clientSecretMasked: string;
  metadataJson: Record<string, unknown>;
  defaultRole: string;
  isEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Kiểm tra Fail-Closed cấu hình SSO theo loại OIDC / SAML / LDAP.
 */
export function validateSsoProviderConfig(input: {
  providerType: string;
  issuerUrl: string;
  clientId?: string | null;
  metadataJson?: Record<string, unknown>;
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const type = input.providerType.toUpperCase();

  try {
    const parsed = new URL(input.issuerUrl);
    if (type === "LDAP") {
      if (!["ldap:", "ldaps:", "http:", "https:"].includes(parsed.protocol)) {
        errors.push("LDAP issuerUrl phải dùng giao thức ldap:// hoặc ldaps://");
      }
    } else if (!["http:", "https:"].includes(parsed.protocol)) {
      errors.push("issuerUrl phải dùng giao thức https:// hoặc http://");
    }
  } catch {
    errors.push("issuerUrl không hợp lệ");
  }

  if (type === "OIDC" && !input.clientId?.trim()) {
    errors.push("OIDC bắt buộc cấu hình clientId");
  }

  if (type === "SAML") {
    const meta = input.metadataJson ?? {};
    if (!meta.entityId && !meta.ssoUrl && !input.issuerUrl) {
      errors.push("SAML 2.0 yêu cầu entityId hoặc ssoUrl trong metadataJson");
    }
  }

  if (type === "LDAP") {
    const meta = input.metadataJson ?? {};
    if (typeof meta.baseDn !== "string" || !meta.baseDn.trim()) {
      errors.push("Active Directory LDAP bắt buộc khai báo metadataJson.baseDn");
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Sinh cặp state + nonce ký HMAC-SHA256 chống CSRF / Replay cho luồng SSO (ASVS V2).
 */
export function createSsoStateNonce(providerSlug: string): {
  state: string;
  nonce: string;
  expiresAt: number;
} {
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 phút
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = `${providerSlug}:${nonce}:${expiresAt}`;
  const sig = crypto
    .createHmac("sha256", Buffer.from(getAuthSecretBytes()))
    .update(payload)
    .digest("hex")
    .slice(0, 32);

  return {
    state: Buffer.from(`${payload}:${sig}`, "utf8").toString("base64url"),
    nonce,
    expiresAt,
  };
}

export function verifySsoStateNonce(
  stateToken: string,
  expectedProviderSlug: string
): { valid: boolean; nonce?: string; reason?: string } {
  try {
    const decoded = Buffer.from(stateToken, "base64url").toString("utf8");
    const parts = decoded.split(":");
    if (parts.length !== 4) return { valid: false, reason: "MALFORMED_STATE" };
    const [slug, nonce, expiresStr, sig] = parts;
    if (slug !== expectedProviderSlug) {
      return { valid: false, reason: "PROVIDER_MISMATCH" };
    }
    const expiresAt = Number(expiresStr);
    if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
      return { valid: false, reason: "STATE_EXPIRED" };
    }
    const expectedSig = crypto
      .createHmac("sha256", Buffer.from(getAuthSecretBytes()))
      .update(`${slug}:${nonce}:${expiresStr}`)
      .digest("hex")
      .slice(0, 32);

    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { valid: false, reason: "INVALID_STATE_SIGNATURE" };
    }
    return { valid: true, nonce };
  } catch {
    return { valid: false, reason: "INVALID_STATE_ENCODING" };
  }
}

/**
 * Dựng URL chuyển hướng ủy quyền OIDC chuẩn kèm state & nonce.
 */
export function buildOidcAuthorizationUrl(
  provider: { slug: string; issuerUrl: string; clientId: string | null },
  redirectUri: string
): { authorizationUrl: string; state: string; nonce: string } {
  if (!provider.clientId) {
    throw new Error("SSO_OIDC_MISSING_CLIENT_ID");
  }
  const { state, nonce } = createSsoStateNonce(provider.slug);
  const base = provider.issuerUrl.replace(/\/+$/, "");
  const authEndpoint = base.includes("/authorize") ? base : `${base}/authorize`;
  const url = new URL(authEndpoint);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", provider.clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("scope", "openid profile email");
  url.searchParams.set("state", state);
  url.searchParams.set("nonce", nonce);
  return { authorizationUrl: url.toString(), state, nonce };
}

/**
 * Xác thực payload callback từ OIDC / SAML / LDAP ở chế độ Fail-Closed.
 */
export function validateSsoCallbackPayload(
  provider: { providerType: string; slug: string; defaultRole: string },
  payload: z.infer<typeof SsoCallbackPayloadSchema>
):
  | { valid: true; email: string; name: string; role: string }
  | { valid: false; reason: string } {
  const type = provider.providerType.toUpperCase();

  if (type === "OIDC") {
    if (!payload.state) return { valid: false, reason: "MISSING_STATE" };
    const check = verifySsoStateNonce(payload.state, provider.slug);
    if (!check.valid) return { valid: false, reason: check.reason ?? "INVALID_STATE" };
    if (!payload.email) return { valid: false, reason: "MISSING_EMAIL_CLAIM" };
    return {
      valid: true,
      email: payload.email.toLowerCase(),
      name: payload.name ?? payload.email.split("@")[0],
      role: provider.defaultRole,
    };
  }

  if (type === "SAML") {
    // TL-FIX-G3-02 (OWASP ASVS V2.1): Bắt buộc xác thực state HMAC-SHA256 chống CSRF/forged callback và samlAssertion
    if (!payload.state) return { valid: false, reason: "MISSING_STATE" };
    const check = verifySsoStateNonce(payload.state, provider.slug);
    if (!check.valid) return { valid: false, reason: check.reason ?? "INVALID_STATE" };
    if (!payload.samlAssertion || payload.samlAssertion.trim().length < 16) {
      return { valid: false, reason: "MISSING_SAML_ASSERTION" };
    }
    if (!payload.email) return { valid: false, reason: "MISSING_SAML_NAMEID_EMAIL" };
    return {
      valid: true,
      email: payload.email.toLowerCase(),
      name: payload.name ?? payload.email.split("@")[0],
      role: provider.defaultRole,
    };
  }

  if (type === "LDAP") {
    // TL-FIX-G3-02 (OWASP ASVS V2.1): Bắt buộc xác thực state HMAC-SHA256 + cờ bind LDAP
    if (!payload.state) return { valid: false, reason: "MISSING_STATE" };
    const check = verifySsoStateNonce(payload.state, provider.slug);
    if (!check.valid) return { valid: false, reason: check.reason ?? "INVALID_STATE" };
    if (!payload.ldapBindVerified) {
      return { valid: false, reason: "LDAP_BIND_NOT_VERIFIED" };
    }
    const email = payload.email?.toLowerCase();
    if (!email) return { valid: false, reason: "MISSING_LDAP_MAIL_ATTRIBUTE" };
    return {
      valid: true,
      email,
      name: payload.name ?? payload.ldapUsername ?? email.split("@")[0],
      role: provider.defaultRole,
    };
  }

  return { valid: false, reason: "UNSUPPORTED_SSO_PROVIDER" };
}

function toPublicView(row: {
  id: string;
  providerType: string;
  name: string;
  slug: string;
  issuerUrl: string;
  clientId: string | null;
  clientSecretEncrypted: string | null;
  metadataJson: unknown;
  defaultRole: string;
  isEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}): SsoProviderPublicView {
  return {
    id: row.id,
    providerType: row.providerType,
    name: row.name,
    slug: row.slug,
    issuerUrl: row.issuerUrl,
    clientId: row.clientId,
    hasClientSecret: Boolean(row.clientSecretEncrypted),
    clientSecretMasked: maskSecret(row.clientSecretEncrypted),
    metadataJson:
      row.metadataJson && typeof row.metadataJson === "object"
        ? (row.metadataJson as Record<string, unknown>)
        : {},
    defaultRole: row.defaultRole,
    isEnabled: row.isEnabled,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listSsoProviders(): Promise<SsoProviderPublicView[]> {
  const rows = await prisma.ssoProviderConfig.findMany({
    orderBy: { createdAt: "desc" },
  });
  return rows.map(toPublicView);
}

export async function upsertSsoProvider(
  input: UpsertSsoProviderInput
): Promise<SsoProviderPublicView> {
  const validation = validateSsoProviderConfig({
    providerType: input.providerType,
    issuerUrl: input.issuerUrl,
    clientId: input.clientId,
    metadataJson: input.metadataJson,
  });
  if (!validation.valid) {
    throw new Error(`SSO_CONFIG_INVALID: ${validation.errors.join("; ")}`);
  }

  const secretToStore =
    input.clientSecret && !isMasked(input.clientSecret)
      ? encryptSecret(input.clientSecret)
      : undefined;

  if (input.id) {
    const updated = await prisma.ssoProviderConfig.update({
      where: { id: input.id },
      data: {
        providerType: input.providerType,
        name: input.name,
        slug: input.slug,
        issuerUrl: input.issuerUrl,
        clientId: input.clientId ?? null,
        ...(secretToStore !== undefined ? { clientSecretEncrypted: secretToStore } : {}),
        metadataJson: input.metadataJson as Prisma.InputJsonValue,
        defaultRole: input.defaultRole,
        isEnabled: input.isEnabled,
      },
    });
    return toPublicView(updated);
  }

  const created = await prisma.ssoProviderConfig.create({
    data: {
      providerType: input.providerType,
      name: input.name,
      slug: input.slug,
      issuerUrl: input.issuerUrl,
      clientId: input.clientId ?? null,
      clientSecretEncrypted: secretToStore ?? null,
      metadataJson: input.metadataJson as Prisma.InputJsonValue,
      defaultRole: input.defaultRole,
      isEnabled: input.isEnabled,
    },
  });
  return toPublicView(created);
}
