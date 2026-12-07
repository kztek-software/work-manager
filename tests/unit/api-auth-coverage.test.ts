import { describe, expect, it, vi, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";

// Mock Prisma & Notifications trước khi nạp các route handlers phục vụ kiểm thử hành vi RBAC/Mobile APIs
const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
  projectMember: {
    findUnique: vi.fn(),
  },
  customerTicket: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  task: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
  },
  notification: {
    updateMany: vi.fn(),
    count: vi.fn(),
  },
  attachment: {
    create: vi.fn(),
  },
  roleDefinition: {
    findUnique: vi.fn(),
  },
  systemSetting: {
    findUnique: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

import { createJwtToken } from "@/lib/auth";
import { handleSecurityMiddleware } from "@/middleware";
import { PATCH as patchTicketHandler } from "@/app/api/tickets/[ticketId]/route";
import { POST as postAttachmentHandler } from "@/app/api/attachments/route";
import { GET as getProjectTaskDetailHandler } from "@/app/api/projects/[projectId]/tasks/[taskId]/route";
import { PATCH as patchNotificationByIdHandler } from "@/app/api/notifications/[notificationId]/route";

const API_ROOT = path.resolve(process.cwd(), "src/app/api");

const PUBLIC_API_ALLOWLIST = new Set([
  "health/route.ts",
  "auth/login/route.ts",
  "auth/logout/route.ts",
  "auth/register/route.ts",
  "auth/sso/[providerId]/route.ts",
  "calendar/ical/route.ts",
  "tickets/public/route.ts",
  "tickets/public/[trackingCode]/route.ts",
  "tickets/public/[trackingCode]/comments/route.ts",
  "tickets/public/upload/route.ts",
  "tickets/track/[code]/route.ts",
  "tickets/track/[code]/csat/route.ts",
  "upload/public-token/route.ts",
  "upload/public/route.ts",
  "uploads/[name]/route.ts",
  "integrations/messtie/webhook/route.ts",
  "portal/ai-deflect/route.ts",
  "portal/b2b/tickets/route.ts",
  "portal/faq/route.ts",
  "webhooks/git/[provider]/route.ts",
]);

function collectAllRouteFiles(dir: string, baseDir = dir): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectAllRouteFiles(fullPath, baseDir));
    } else if (entry.isFile() && entry.name === "route.ts") {
      results.push(path.relative(baseDir, fullPath).replace(/\\/g, "/"));
    }
  }
  return results.sort();
}

describe("KS-02 Zero-Trust API Auth Coverage (144/144 routes)", () => {
  it("ensures 100% of src/app/api/**/route.ts are either in the 20-route public allowlist or wrapped with withApiAuth", () => {
    const allRoutes = collectAllRouteFiles(API_ROOT);
    expect(allRoutes.length).toBe(144);

    const unguardedRoutes: string[] = [];
    const legacyGuardLeaks: string[] = [];
    let publicCount = 0;
    let protectedCount = 0;

    for (const relPath of allRoutes) {
      const source = fs.readFileSync(path.join(API_ROOT, relPath), "utf8");

      if (PUBLIC_API_ALLOWLIST.has(relPath)) {
        publicCount += 1;
        continue;
      }

      protectedCount += 1;

      if (!source.includes("withApiAuth")) {
        unguardedRoutes.push(relPath);
      }

      const exportedHandlers = [
        ...source.matchAll(/export\s+(?:async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE)\b/g),
      ];
      if (exportedHandlers.length > 0) {
        unguardedRoutes.push(
          `${relPath} (exports raw function ${exportedHandlers.map((m) => m[1]).join(",")})`
        );
      }

      if (/\b(?:requireUser|requireAuthUser|getSessionUser)\s*\(/.test(source)) {
        legacyGuardLeaks.push(relPath);
      }
    }

    expect(publicCount).toBe(20);
    expect(protectedCount).toBe(124);
    expect(unguardedRoutes).toEqual([]);
    expect(legacyGuardLeaks).toEqual([]);

    // Next.js 16 build guard: cấm tồn tại đồng thời src/middleware.ts và src/proxy.ts gây gãy next build
    const hasMiddleware = fs.existsSync(path.resolve(process.cwd(), "src/middleware.ts"));
    const hasProxy = fs.existsSync(path.resolve(process.cwd(), "src/proxy.ts"));
    expect(hasMiddleware && hasProxy).toBe(false);
  });
});

describe("Security Middleware & Critical RBAC / Mobile API Contracts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("attaches OWASP security headers, blocks unauthenticated private APIs with 401, and enforces mustChangePassword redirect on pages", async () => {
    const publicRes = await handleSecurityMiddleware(
      new NextRequest("http://localhost:3000/api/health")
    );
    expect(publicRes.status).toBe(200);
    expect(publicRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(publicRes.headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(publicRes.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");

    const unauthApiRes = await handleSecurityMiddleware(
      new NextRequest("http://localhost:3000/api/projects")
    );
    expect(unauthApiRes.status).toBe(401);
    const unauthBody = await unauthApiRes.json();
    expect(unauthBody.code).toBe("UNAUTHENTICATED");

    const mustChangeJwt = await createJwtToken("u-temp", {
      role: "MEMBER",
      tokenVersion: 1,
      mustChangePassword: true,
    });
    const pageReq = new NextRequest("http://localhost:3000/board", {
      headers: {
        cookie: `flowboard_session=${mustChangeJwt}`,
      },
    });
    const redirectRes = await handleSecurityMiddleware(pageReq);
    expect(redirectRes.status).toBe(307);
    expect(redirectRes.headers.get("location")).toContain("/change-password");

    const nonAdminJwt = await createJwtToken("u-member", {
      role: "MEMBER",
      tokenVersion: 1,
      mustChangePassword: false,
    });
    const adminApiRes = await handleSecurityMiddleware(
      new NextRequest("http://localhost:3000/api/admin/projects", {
        headers: { authorization: `Bearer ${nonAdminJwt}` },
      })
    );
    expect(adminApiRes.status).toBe(403);
    const adminApiBody = await adminApiRes.json();
    expect(adminApiBody.code).toBe("FORBIDDEN_ROLE");

    // Wave 3 public allowlist routes pass middleware (protected by their own rate-limit/HMAC/token)
    for (const pubUrl of [
      "http://localhost:3000/api/portal/ai-deflect",
      "http://localhost:3000/api/auth/sso/azure-ad",
      "http://localhost:3000/api/calendar/ical",
    ]) {
      const res = await handleSecurityMiddleware(new NextRequest(pubUrl));
      expect(res.status).toBe(200);
    }

    // Wave 3 private routes blocked with 401 UNAUTHENTICATED when no token
    for (const privUrl of [
      "http://localhost:3000/api/ai/status",
      "http://localhost:3000/api/portfolio/summary",
      "http://localhost:3000/api/automations",
      "http://localhost:3000/api/security/audit-logs",
    ]) {
      const res = await handleSecurityMiddleware(new NextRequest(privUrl));
      expect(res.status).toBe(401);
    }
  });

  it("blocks unauthenticated requests on POST /api/attachments with 401", async () => {
    const req = new NextRequest("http://localhost:3000/api/attachments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        projectId: "proj-1",
        fileName: "spec.pdf",
        fileUrl: "/uploads/spec.pdf",
      }),
    });

    const res = await postAttachmentHandler(req);
    expect(res.status).toBe(401);
  });

  it("blocks VIEWER role on PATCH /api/tickets/[ticketId] with 403 FORBIDDEN_VIEWER", async () => {
    const viewerToken = await createJwtToken("viewer-1", {
      role: "VIEWER",
      tokenVersion: 2,
      mustChangePassword: false,
    });

    prismaMock.user.findUnique.mockResolvedValue({
      id: "viewer-1",
      name: "Viewer User",
      email: "viewer@kztek.net",
      avatarColor: "#6366f1",
      title: "Observer",
      role: "VIEWER",
      mustChangePassword: false,
      isActive: true,
      tokenVersion: 2,
    });

    const req = new NextRequest("http://localhost:3000/api/tickets/tk-1", {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${viewerToken}`,
      },
      body: JSON.stringify({ status: "CLOSED", internalNotes: "Tamper attempt" }),
    });

    const res = await patchTicketHandler(req, {
      params: Promise.resolve({ ticketId: "tk-1" }),
    });

    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.code).toBe("FORBIDDEN_VIEWER");
    expect(prismaMock.customerTicket.update).not.toHaveBeenCalled();
  });

  it("serves Mobile GET /api/projects/[projectId]/tasks/[taskId] (200 OK with { task })", async () => {
    const memberToken = await createJwtToken("dev-1", {
      role: "MEMBER",
      tokenVersion: 1,
      mustChangePassword: false,
    });

    prismaMock.user.findUnique.mockResolvedValue({
      id: "dev-1",
      name: "Mobile Engineer",
      email: "dev@kztek.net",
      avatarColor: "#10b981",
      title: "Senior Dev",
      role: "MEMBER",
      mustChangePassword: false,
      isActive: true,
      tokenVersion: 1,
    });
    prismaMock.projectMember.findUnique.mockResolvedValue({
      id: "pm-1",
      projectId: "proj-mobile",
      userId: "dev-1",
      role: "MEMBER",
    });

    const fullTaskRecord = {
      id: "task-101",
      projectId: "proj-mobile",
      number: 101,
      title: "Đồng bộ Mobile API",
      status: "IN_PROGRESS",
      priority: "HIGH",
      subtasks: [{ id: "st-1", title: "Kiểm tra GET detail", done: true }],
      comments: [],
      attachments: [],
    };
    prismaMock.task.findFirst.mockResolvedValue(fullTaskRecord);

    const req = new NextRequest(
      "http://localhost:3000/api/projects/proj-mobile/tasks/task-101",
      {
        method: "GET",
        headers: { authorization: `Bearer ${memberToken}` },
      }
    );

    const res = await getProjectTaskDetailHandler(req, {
      params: Promise.resolve({ projectId: "proj-mobile", taskId: "task-101" }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.task).toBeDefined();
    expect(body.task.id).toBe("task-101");
    expect(body.task.subtasks).toHaveLength(1);
  });

  it("serves Mobile PATCH /api/notifications/[notificationId] (200 OK with { ok: true, unreadCount })", async () => {
    const memberToken = await createJwtToken("dev-1", {
      role: "MEMBER",
      tokenVersion: 1,
      mustChangePassword: false,
    });

    prismaMock.user.findUnique.mockResolvedValue({
      id: "dev-1",
      name: "Mobile Engineer",
      email: "dev@kztek.net",
      avatarColor: "#10b981",
      title: "Senior Dev",
      role: "MEMBER",
      mustChangePassword: false,
      isActive: true,
      tokenVersion: 1,
    });
    prismaMock.notification.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.notification.count.mockResolvedValue(3);

    const req = new NextRequest("http://localhost:3000/api/notifications/notif-99", {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${memberToken}`,
      },
      body: JSON.stringify({ read: true }),
    });

    const res = await patchNotificationByIdHandler(req, {
      params: Promise.resolve({ notificationId: "notif-99" }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ ok: true, unreadCount: 3 });
    expect(prismaMock.notification.updateMany).toHaveBeenCalledWith({
      where: { id: "notif-99", userId: "dev-1" },
      data: { read: true },
    });
  });
});
