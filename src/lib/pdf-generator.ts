export interface PdfExportInput {
  title: string;
  subtitle?: string;
  metadataLines?: string[];
  bodyLines: string[];
  footer?: string;
}

function toPdfSafeAscii(input: string): string {
  const normalized = input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^\x20-\x7E]/g, " ");
  return normalized.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrapText(line: string, maxChars = 88): string[] {
  const clean = line.trim();
  if (!clean) return [""];
  if (clean.length <= maxChars) return [clean];
  const words = clean.split(/\s+/);
  const out: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      out.push(current);
      current = word;
    }
  }
  if (current) out.push(current);
  return out;
}

/**
 * Sinh tệp PDF 1.4 chuẩn thuần TypeScript (0 phụ thuộc nhị phân ngoài, không nhúng /JavaScript).
 * Dùng chung cho xuất ProjectDoc PDF (PLAN-06) và Biên bản Nghiệm thu PDF (PLAN-08).
 */
export function generateKztekPdfBuffer(input: PdfExportInput): Buffer {
  const renderedLines: Array<{ text: string; size: number; bold?: boolean }> = [
    { text: "CONG TY CO PHAN CONG NGHE KZTEK - WORK MANAGEMENT", size: 10, bold: true },
    { text: input.title, size: 16, bold: true },
  ];

  if (input.subtitle) {
    renderedLines.push({ text: input.subtitle, size: 11 });
  }
  for (const meta of input.metadataLines ?? []) {
    renderedLines.push({ text: meta, size: 9 });
  }
  renderedLines.push({ text: "--------------------------------------------------------------------------------", size: 9 });

  for (const raw of input.bodyLines) {
    for (const wrapped of wrapText(raw, 88)) {
      renderedLines.push({ text: wrapped, size: 10 });
    }
  }

  if (input.footer) {
    renderedLines.push({ text: "", size: 10 });
    renderedLines.push({ text: input.footer, size: 9 });
  }

  // Phân trang đơn giản (tối đa 48 dòng mỗi trang A4)
  const linesPerPage = 48;
  const pages: Array<typeof renderedLines> = [];
  for (let i = 0; i < renderedLines.length; i += linesPerPage) {
    pages.push(renderedLines.slice(i, i + linesPerPage));
  }
  if (pages.length === 0) pages.push([{ text: input.title, size: 14, bold: true }]);

  const objects: string[] = [];
  // 1: Catalog, 2: Pages, 3: Font Regular, 4: Font Bold
  const pageObjNums: number[] = [];
  const contentObjNums: number[] = [];

  for (let p = 0; p < pages.length; p += 1) {
    const pageObj = 5 + p * 2;
    const contentObj = 6 + p * 2;
    pageObjNums.push(pageObj);
    contentObjNums.push(contentObj);
  }

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${pages.length} >>\nendobj\n`
  );
  objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");

  for (let p = 0; p < pages.length; p += 1) {
    const pageObj = pageObjNums[p];
    const contentObj = contentObjNums[p];
    const streamLines: string[] = ["BT", "48 790 Td"];
    let first = true;
    for (const line of pages[p]) {
      const font = line.bold ? "/F2" : "/F1";
      const leading = line.size >= 15 ? 22 : 15;
      if (!first) {
        streamLines.push(`0 -${leading} Td`);
      }
      first = false;
      streamLines.push(`${font} ${line.size} Tf (${toPdfSafeAscii(line.text)}) Tj`);
    }
    streamLines.push("ET");
    const streamBody = streamLines.join("\n");

    objects.push(
      `${pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObj} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentObj} 0 obj\n<< /Length ${Buffer.byteLength(streamBody, "utf8")} >>\nstream\n${streamBody}\nendstream\nendobj\n`
    );
  }

  const chunks: string[] = ["%PDF-1.4\n"];
  const offsets: number[] = [0];
  let byteOffset = Buffer.byteLength(chunks[0], "utf8");

  for (const obj of objects) {
    offsets.push(byteOffset);
    chunks.push(obj);
    byteOffset += Buffer.byteLength(obj, "utf8");
  }

  const xrefOffset = byteOffset;
  const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
  for (let i = 1; i < offsets.length; i += 1) {
    xrefLines.push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  chunks.push(...xrefLines, trailer);
  return Buffer.from(chunks.join(""), "utf8");
}
