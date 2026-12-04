import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * Health check endpoint phục vụ Docker Compose, Kubernetes, Load Balancer và giám sát hệ thống.
 * Không rò rỉ err.message nội bộ (IP/port/schema) ra công khai khi CSDL mất kết nối.
 */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        db: "connected",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err) {
    console.error("[HEALTHCHECK_DB_ERR]", err);

    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        db: "disconnected",
        timestamp: new Date().toISOString(),
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  }
}
