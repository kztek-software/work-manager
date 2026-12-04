import { describe, expect, it } from "vitest";
import React from "react";
import { renderRichInline, sanitizeMarkdownLinkHref } from "@/components/ui/rich-markdown";

describe("RichMarkdown Link Protocol Whitelist & XSS Prevention", () => {
  it("blocks dangerous protocols (javascript:, data:, vbscript:, file:, //evil.com) including obfuscations", () => {
    const maliciousPayloads = [
      "javascript:alert(1)",
      "JavaScript:fetch('/api/users')",
      "  \t\njavascript:alert(document.cookie)",
      "&#106;avascript:alert(1)",
      "&#x6a;avascript:alert(1)",
      "&#0000106avascript:alert(1)",
      "java&colon;script:alert(1)",
      "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
      "DATA:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "VBSCRIPT:Execute(\"MsgBox 1\")",
      "file:///etc/passwd",
      "blob:https://evil.example/uuid",
      "//evil.com/phishing",
      "/\\evil.com/phishing",
    ];

    for (const payload of maliciousPayloads) {
      expect(sanitizeMarkdownLinkHref(payload), `Should block: ${payload}`).toBeNull();
    }
  });

  it("allows safe protocols (https:, http:, mailto:, tel:) and internal relative paths", () => {
    expect(sanitizeMarkdownLinkHref("https://kztek.net/support")).toBe("https://kztek.net/support");
    expect(sanitizeMarkdownLinkHref("http://192.168.1.20:3000/board")).toBe(
      "http://192.168.1.20:3000/board"
    );
    expect(sanitizeMarkdownLinkHref("mailto:support@kztek.net")).toBe("mailto:support@kztek.net");
    expect(sanitizeMarkdownLinkHref("tel:+842437822288")).toBe("tel:+842437822288");
    expect(sanitizeMarkdownLinkHref("/board?project=KZ")).toBe("/board?project=KZ");
    expect(sanitizeMarkdownLinkHref("#acceptance-criteria")).toBe("#acceptance-criteria");
  });

  it("renders unsafe Markdown links as inert <span> without href while keeping safe links as <a>", () => {
    const xssNodes = renderRichInline("Xem chi tiết [Bấm vào đây](javascript:alert(1))");
    const linkLikeNode = xssNodes.find((n) => React.isValidElement(n) && n.key === "1") as
      | React.ReactElement<Record<string, unknown>>
      | undefined;

    expect(linkLikeNode).toBeDefined();
    expect(linkLikeNode?.type).toBe("span");
    expect(linkLikeNode?.props.href).toBeUndefined();

    const safeNodes = renderRichInline("Tài liệu [KZTEK Portal](https://kztek.net/portal)");
    const anchorNode = safeNodes.find((n) => React.isValidElement(n) && n.key === "1") as
      | React.ReactElement<Record<string, unknown>>
      | undefined;

    expect(anchorNode).toBeDefined();
    expect(anchorNode?.type).toBe("a");
    expect(anchorNode?.props.href).toBe("https://kztek.net/portal");
    expect(anchorNode?.props.rel).toBe("noopener noreferrer");
  });
});
