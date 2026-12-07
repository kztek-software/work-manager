import crypto from "node:crypto";
import { generateKztekPdfBuffer } from "@/lib/pdf-generator";
import { getStorageAdapter, type IStorageAdapter } from "@/lib/storage-adapter";
import {
  defaultMockZnsProvider,
  type MockZnsProvider,
  type ZaloZnsResponse,
} from "@/lib/zalo/mock-zns";
import { tryAcquireZaloZnsQuota } from "@/lib/durable-queue";

export interface AcceptancePhotoEvidence {
  fileName: string;
  gpsLat?: number | null;
  gpsLng?: number | null;
  capturedAtIso?: string | null;
  clockTampered?: boolean;
}

export interface AcceptancePdfInput {
  trackingCode: string;
  title: string;
  projectName?: string | null;
  customerName: string;
  customerPhone?: string | null;
  customerCompany?: string | null;
  resolutionNotes?: string | null;
  technicianName?: string | null;
  signedAt: Date;
  photos?: AcceptancePhotoEvidence[];
  signatureSha256?: string | null;
}

export interface MagicTokenPair {
  rawToken: string;
  tokenHash: string;
}

export function hashMagicToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken.trim(), "utf8").digest("hex");
}

export function generateMagicTrackingToken(): MagicTokenPair {
  const rawToken = crypto.randomBytes(24).toString("hex");
  return {
    rawToken,
    tokenHash: hashMagicToken(rawToken),
  };
}

export function verifyMagicTrackingToken(
  rawToken: string | null | undefined,
  storedHash: string | null | undefined
): boolean {
  if (!rawToken || !storedHash) return false;
  const computed = hashMagicToken(rawToken);
  const a = Buffer.from(computed, "hex");
  const b = Buffer.from(storedHash.trim(), "hex");
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Kết xuất Biên bản Nghiệm thu PDF chuẩn KZTEK (tái dùng `generateKztekPdfBuffer`).
 */
export function buildAcceptancePdfBuffer(input: AcceptancePdfInput): {
  pdfBuffer: Buffer;
  documentSha256: string;
} {
  const signedIso = input.signedAt.toISOString();
  const evidencePayload = JSON.stringify({
    trackingCode: input.trackingCode,
    customerName: input.customerName,
    signedIso,
    photos: (input.photos ?? []).map((p) => p.fileName),
    signatureSha256: input.signatureSha256 ?? null,
  });
  const documentSha256 = crypto.createHash("sha256").update(evidencePayload, "utf8").digest("hex");

  const bodyLines: string[] = [
    `Ma phieu ho tro: ${input.trackingCode}`,
    `Tieu de cong viec: ${input.title}`,
    `Du an / Tram trien khai: ${input.projectName || "He thong KZTEK"}`,
    `Khach hang: ${input.customerName}${input.customerCompany ? ` (${input.customerCompany})` : ""}`,
    `So dien thoai lien he: ${input.customerPhone || "Khong cung cap"}`,
    `Ky thuat vien thuc hien: ${input.technicianName || "Doi ky thuat KZTEK"}`,
    `Thoi diem nghiem thu (UTC): ${signedIso}`,
    "",
    "NOI DUNG XU LY & NGHIEM THU:",
    input.resolutionNotes?.trim() || "Da hoan tat khac phuc su co va kiem tra van hanh on dinh tai hien truong.",
    "",
    `CHUNG TU ANH HIEN TRUONG GPS (${input.photos?.length ?? 0} tep):`,
  ];

  if (input.photos && input.photos.length > 0) {
    for (const [idx, photo] of input.photos.entries()) {
      const gpsText =
        typeof photo.gpsLat === "number" && typeof photo.gpsLng === "number"
          ? `GPS(${photo.gpsLat.toFixed(6)}, ${photo.gpsLng.toFixed(6)})`
          : "GPS(N/A)";
      const clockFlag = photo.clockTampered ? " [CANH BAO LECH GIO]" : " [THOI GIAN TIN CAY]";
      bodyLines.push(
        `  ${idx + 1}. ${photo.fileName} - ${gpsText} - ${photo.capturedAtIso || signedIso}${clockFlag}`
      );
    }
  } else {
    bodyLines.push("  (Khong co anh GPS dinh kem them)");
  }

  bodyLines.push("");
  bodyLines.push(`Chu ky so khach hang (SHA-256): ${input.signatureSha256 || "Chua ky dien tu"}`);
  bodyLines.push(`Ma bam toan ven bien ban (SHA-256): ${documentSha256}`);

  const pdfBuffer = generateKztekPdfBuffer({
    title: `BIEN BAN NGHIEM THU - ${input.trackingCode}`,
    subtitle: "Xac nhan hoan tat xu ly su co & ban giao van hanh",
    metadataLines: [
      `Ma phieu: ${input.trackingCode} | Ngay lap: ${signedIso.slice(0, 10)}`,
      `SHA-256: ${documentSha256.slice(0, 32)}...`,
    ],
    bodyLines,
    footer: "Tai lieu duoc sinh tu dong boi KZTEK Work Management - Co gia tri doi chieu nghiem thu dien tu.",
  });

  return { pdfBuffer, documentSha256 };
}

export interface DispatchAcceptancePdfResult {
  pdfUrl: string;
  storageKey: string;
  documentSha256: string;
  magicTrackingUrl: string;
  magicTokenHash: string;
  znsDispatched: boolean;
  znsRateLimited: boolean;
  znsResponse?: ZaloZnsResponse;
}

/**
 * Lưu Biên bản Nghiệm thu PDF qua `IStorageAdapter` và gửi thông báo qua `Zalo ZNS / MockZnsProvider`
 * tuân thủ trần chống spam `<= 1 tin / 15 phút` (`BR-08`).
 */
export async function storeAcceptancePdfAndNotifyZns(params: {
  input: AcceptancePdfInput;
  baseUrl?: string;
  storageAdapter?: IStorageAdapter;
  znsProvider?: MockZnsProvider;
  nowMs?: number;
}): Promise<DispatchAcceptancePdfResult> {
  const { pdfBuffer, documentSha256 } = buildAcceptancePdfBuffer(params.input);
  const adapter = params.storageAdapter ?? getStorageAdapter();
  const safeCode = params.input.trackingCode.replace(/[^A-Za-z0-9_-]/g, "");
  const storageKey = `acceptance-pdfs/${safeCode}-${Date.now()}.pdf`;

  const stored = await adapter.putObject({
    key: storageKey,
    body: pdfBuffer,
    contentType: "application/pdf",
    metadata: {
      trackingCode: safeCode,
      sha256: documentSha256,
    },
  });

  const magic = generateMagicTrackingToken();
  const baseUrl = (params.baseUrl || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
  const magicTrackingUrl = `${baseUrl}/portal/tickets/${encodeURIComponent(params.input.trackingCode)}?token=${magic.rawToken}`;

  let znsDispatched = false;
  let znsRateLimited = false;
  let znsResponse: ZaloZnsResponse | undefined;

  if (params.input.customerPhone?.trim()) {
    const allowed = tryAcquireZaloZnsQuota(
      params.input.customerPhone.trim(),
      `acceptance:${safeCode}`,
      params.nowMs ?? Date.now()
    );

    if (!allowed) {
      znsRateLimited = true;
    } else {
      const provider = params.znsProvider ?? defaultMockZnsProvider;
      znsResponse = await provider.sendTemplateMessage({
        phone: params.input.customerPhone.trim(),
        template_id: "kztek_acceptance_csat_v1",
        tracking_id: safeCode,
        template_data: {
          tracking_code: params.input.trackingCode,
          customer_name: params.input.customerName,
          pdf_url: `${baseUrl}${stored.publicUrl}`,
          csat_link: magicTrackingUrl,
        },
      });
      znsDispatched = znsResponse.error === 0;
    }
  }

  return {
    pdfUrl: stored.publicUrl,
    storageKey: stored.key,
    documentSha256,
    magicTrackingUrl,
    magicTokenHash: magic.tokenHash,
    znsDispatched,
    znsRateLimited,
    znsResponse,
  };
}
