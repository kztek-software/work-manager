"use client";

import { Download, ExternalLink, FileCheck2, MapPin, Camera } from "lucide-react";
import { format } from "date-fns";
import type { AttachmentDto } from "@/lib/types";
import { isSafePortalAssetUrl } from "./portal-sla-logic";

interface AcceptancePdfCardProps {
  trackingCode: string;
  acceptancePdfUrl?: string | null;
  acceptanceSignedAt?: string | null;
  attachments?: AttachmentDto[];
}

function isImageAttachment(att: AttachmentDto): boolean {
  if (att.fileType === "image") return true;
  if (att.mimeType?.startsWith("image/")) return true;
  return /\.(png|jpe?g|webp|gif)$/i.test(att.fileName || "");
}

function hasGpsMarker(att: AttachmentDto): boolean {
  return /gps|field|hien-truong|watermark|site/i.test(`${att.fileName} ${att.fileUrl}`);
}

export function AcceptancePdfCard({
  trackingCode,
  acceptancePdfUrl,
  acceptanceSignedAt,
  attachments = [],
}: AcceptancePdfCardProps) {
  const hasSafePdf = isSafePortalAssetUrl(acceptancePdfUrl);
  const imageAttachments = attachments.filter(
    (a) => isImageAttachment(a) && isSafePortalAssetUrl(a.fileUrl)
  );

  if (!hasSafePdf && imageAttachments.length === 0) {
    return null;
  }

  const signedFormatted = acceptanceSignedAt
    ? format(new Date(acceptanceSignedAt), "HH:mm dd/MM/yyyy")
    : null;

  return (
    <section
      aria-label="Biên bản nghiệm thu và ảnh hiện trường GPS"
      className="p-5 rounded-2xl border border-[#251C53]/25 dark:border-indigo-400/25 bg-surface shadow-sm space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#251C53] text-white inline-flex items-center justify-center shrink-0">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-foreground">
              Biên bản Nghiệm thu & Ảnh hiện trường GPS
            </h3>
            <p className="text-xs text-muted leading-snug mt-0.5">
              {signedFormatted
                ? `Đã ký nghiệm thu lúc ${signedFormatted} • Mã ${trackingCode}`
                : `Tài liệu bàn giao & hình ảnh xác thực hiện trường cho phiếu ${trackingCode}`}
            </p>
          </div>
        </div>

        {hasSafePdf && acceptancePdfUrl && (
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <a
              href={acceptancePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#251C53]/30 dark:border-indigo-400/40 bg-surface-2 hover:bg-surface-3 text-xs font-bold text-foreground inline-flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>Xem PDF</span>
            </a>
            <a
              href={acceptancePdfUrl}
              download={`bien-ban-${trackingCode}.pdf`}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#251C53] hover:bg-[#31266c] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Tải Biên bản PDF</span>
            </a>
          </div>
        )}
      </div>

      {imageAttachments.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-line/60">
          <div className="flex items-center justify-between text-xs text-muted">
            <span className="font-semibold inline-flex items-center gap-1.5 text-foreground">
              <Camera className="w-3.5 h-3.5 text-[#D94814]" />
              <span>Ảnh hiện trường đính kèm ({imageAttachments.length})</span>
            </span>
            <span className="text-[11px] inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
              <MapPin className="w-3 h-3" />
              <span>GPS Watermark</span>
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {imageAttachments.map((img) => (
              <a
                key={img.id}
                href={img.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative rounded-xl overflow-hidden border border-line bg-surface-2 block focus:outline-none focus:ring-2 focus:ring-[#D94814]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-surface-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.fileUrl}
                    alt={img.fileName}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
                <div className="p-2 space-y-0.5">
                  <p className="text-[11px] font-medium text-foreground truncate" title={img.fileName}>
                    {img.fileName}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-muted tabular-nums">
                    <span>{format(new Date(img.createdAt), "dd/MM HH:mm")}</span>
                    {hasGpsMarker(img) && (
                      <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400 font-bold">
                        <MapPin className="w-2.5 h-2.5" />
                        GPS
                      </span>
                    )}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
