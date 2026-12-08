import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { buildOpenApi31Document } from "@/contracts/openapi-generator";

/**
 * GET /api/openapi
 * Xuất tài liệu đặc tả hợp đồng chuẩn OpenAPI 3.1.0 (JSON Schema Draft 2020-12)
 * phục vụ sinh mã DTO đa bề mặt (Web / Desktop / C# Avalonia Mobile).
 * Bắt buộc bọc `withApiAuth` tuân thủ cổng Zero-Trust KS-02.
 */
export const GET = withApiAuth(async () => {
  const document = buildOpenApi31Document();
  return NextResponse.json(document, {
    headers: {
      "Cache-Control": "private, max-age=60",
    },
  });
});
