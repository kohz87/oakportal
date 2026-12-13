import { describe, expect, it } from "vitest";
import { buildEml } from "./build-eml";
import type { LoadedMailAttachment } from "./types";

const DATE = new Date("2026-12-12T01:02:03Z");
const CRLF = "\r\n";

// The file part of a mail built with buildEml: base64 lines between its headers and the closing boundary.
function fileBase64(eml: string, boundary: string): string[] {
  const lines = eml.split(CRLF);
  const start = lines.indexOf("Content-Transfer-Encoding: base64") + 2;
  const end = lines.indexOf("--" + boundary + "--", start);
  return lines.slice(start, end);
}

const pdf: LoadedMailAttachment = { name: "Share transfer (signed).pdf", contentType: "application/pdf", bytes: Uint8Array.from({ length: 100 }, (_, i) => i) };

describe("buildEml", () => {
  it("writes a text-only mail exactly as before when there are no files", () => {
    const out = buildEml("abc123", { to: ["mei.ling@kopi.example"], cc: ["accounts@kopi.example"], subject: "Signed: share transfer", text: "Hello Mei,\nPlease find the file." }, DATE);
    expect(out).toBe(
      [
        "Message-ID: <abc123@oakportal.outbox>",
        "Date: Sat, 12 Dec 2026 01:02:03 GMT",
        "From: Oakportal Outbox <outbox@oakportal.local>",
        "To: mei.ling@kopi.example",
        "Cc: accounts@kopi.example",
        "Subject: Signed: share transfer",
        "MIME-Version: 1.0",
        "Content-Type: text/plain; charset=utf-8",
        "",
        "Hello Mei,\nPlease find the file.",
        "",
      ].join(CRLF),
    );
  });

  it("writes an html mail exactly as before when there are no files", () => {
    const out = buildEml("abc123", { to: ["mei.ling@kopi.example"], subject: "Signed: share transfer", text: "Hello Mei.", html: "<p>Hello Mei.</p>" }, DATE);
    expect(out).toBe(
      [
        "Message-ID: <abc123@oakportal.outbox>",
        "Date: Sat, 12 Dec 2026 01:02:03 GMT",
        "From: Oakportal Outbox <outbox@oakportal.local>",
        "To: mei.ling@kopi.example",
        "Subject: Signed: share transfer",
        "MIME-Version: 1.0",
        'Content-Type: multipart/alternative; boundary="oakportal-abc123"',
        "",
        "--oakportal-abc123",
        "Content-Type: text/plain; charset=utf-8",
        "",
        "Hello Mei.",
        "--oakportal-abc123",
        "Content-Type: text/html; charset=utf-8",
        "",
        "<p>Hello Mei.</p>",
        "--oakportal-abc123--",
        "",
      ].join(CRLF),
    );
  });

  it("puts an html body and one file in multipart/mixed, with the file base64-encoded in lines of at most 76 characters", () => {
    const out = buildEml("abc123", { to: ["mei.ling@kopi.example"], subject: "Signed", text: "Hello.", html: "<p>Hello.</p>" }, DATE, [pdf]);
    expect(out).toContain('Content-Type: multipart/mixed; boundary="oakportal-mixed-abc123"');
    expect(out).toContain('Content-Type: multipart/alternative; boundary="oakportal-abc123"');
    expect(out.indexOf("multipart/alternative")).toBeLessThan(out.indexOf("Content-Transfer-Encoding: base64"));
    const lines = fileBase64(out, "oakportal-mixed-abc123");
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every((line) => line.length <= 76)).toBe(true);
    expect(Buffer.from(lines.join(""), "base64").equals(Buffer.from(pdf.bytes))).toBe(true);
    expect(out).toContain('Content-Disposition: attachment; filename="Share transfer (signed).pdf";');
  });

  it("puts a text-only body and one file in multipart/mixed", () => {
    const out = buildEml("abc123", { to: ["mei.ling@kopi.example"], subject: "Signed", text: "Hello." }, DATE, [pdf]);
    const lines = out.split(CRLF);
    expect(lines).toContain('Content-Type: multipart/mixed; boundary="oakportal-mixed-abc123"');
    const textAt = lines.indexOf("Content-Type: text/plain; charset=utf-8");
    const fileAt = lines.indexOf("Content-Type: application/pdf; name=\"Share transfer (signed).pdf\"");
    expect(textAt).toBeGreaterThan(0);
    expect(fileAt).toBeGreaterThan(textAt);
    expect(Buffer.from(fileBase64(out, "oakportal-mixed-abc123").join(""), "base64").equals(Buffer.from(pdf.bytes))).toBe(true);
  });

  it("keeps a non-ASCII file name out of the headers, and a line break in it cannot start a header", () => {
    const name = "季度报告 Q1\r\nBcc: someone@kopi.example.pdf";
    const out = buildEml("abc123", { to: ["mei.ling@kopi.example"], subject: "Signed", text: "Hello." }, DATE, [{ name, contentType: "application/pdf", bytes: new Uint8Array([1]) }]);
    const lines = out.split(CRLF);
    expect(lines.some((line) => line.startsWith("Bcc:"))).toBe(false);
    const headerLines = lines.slice(0, lines.indexOf(""));
    expect(headerLines.every((line) => /^[\x20-\x7e]*$/.test(line))).toBe(true);
    const disposition = lines.find((line) => line.startsWith("Content-Disposition: attachment;"))!;
    expect(/^[\x20-\x7e]*$/.test(disposition)).toBe(true);
    const encoded = /filename\*=UTF-8''(\S+)$/.exec(disposition)?.[1];
    expect(encoded).toBeDefined();
    expect(decodeURIComponent(encoded!)).toContain("季度报告");
  });
});
