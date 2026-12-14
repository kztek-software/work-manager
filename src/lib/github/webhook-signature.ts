import crypto from "node:crypto";

/** Kiểm tra header X-Hub-Signature-256 = "sha256=" + HMAC-SHA256(body thô, webhook secret). So sánh thời gian hằng. */
export function verifyGithubSignature(rawBody: string, header: string | null, secret: string): boolean {
  if (!header || !header.startsWith("sha256=") || !secret) return false;
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex"), "utf8");
  const received = Buffer.from(header.slice(7), "utf8");
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}
