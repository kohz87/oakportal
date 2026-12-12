import { describe, expect, it } from "vitest";
import { buildGraphMessage } from "./build-graph-message";
import { GRAPH_MAIL_REQUEST_BYTES, MAIL_ATTACHMENT_TOTAL_BYTES, mailAttachmentsFit } from "./mail-attachments-fit";
import type { MailMessage } from "./types";

const MiB = 1024 * 1024;
const short: MailMessage = { to: ["mei.ling@kopi.example"], subject: "Signed: share transfer", text: "Short." };
const withHtml: MailMessage = { ...short, html: "<p>" + "x".repeat(1_000_000) + "</p>" };

describe("mailAttachmentsFit", () => {
  it("allows exactly 20 MiB in total over SMTP and the outbox, and adds the files up", () => {
    for (const kind of ["smtp", "outbox"] as const) {
      expect(mailAttachmentsFit(kind, short, [MAIL_ATTACHMENT_TOTAL_BYTES])).toBe(true);
      expect(mailAttachmentsFit(kind, short, [MAIL_ATTACHMENT_TOTAL_BYTES + 1])).toBe(false);
      expect(mailAttachmentsFit(kind, short, [10 * MiB, 10 * MiB])).toBe(true);
      expect(mailAttachmentsFit(kind, short, [10 * MiB, 10 * MiB + 1])).toBe(false);
    }
  });

  it("counts the base64 encoding for Graph", () => {
    expect(mailAttachmentsFit("graph", short, [2_900_000])).toBe(true);
    expect(mailAttachmentsFit("graph", short, [3_000_000])).toBe(false);
  });

  it("counts the mail body too: a size that fits with a short body does not fit with a 1 MB html body", () => {
    expect(mailAttachmentsFit("graph", short, [2_900_000])).toBe(true);
    expect(mailAttachmentsFit("graph", withHtml, [2_900_000])).toBe(false);
  });

  it("agrees with the request that is really sent: the largest size that fits makes a request within 4,000,000 bytes", () => {
    let low = 0;
    let high = GRAPH_MAIL_REQUEST_BYTES;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (mailAttachmentsFit("graph", short, [mid])) low = mid;
      else high = mid - 1;
    }
    expect(low).toBeGreaterThan(0);
    expect(mailAttachmentsFit("graph", short, [low + 1])).toBe(false);
    const bytes = new Uint8Array(low);
    const request = JSON.stringify(buildGraphMessage("abc123", { ...short, attachments: [{ name: "A.pdf", storedFileId: "f1" }] }, [{ name: "A.pdf", contentType: "application/pdf", bytes }]));
    expect(Buffer.byteLength(request, "utf8")).toBeLessThanOrEqual(GRAPH_MAIL_REQUEST_BYTES);
  });

  it("is true when there are no files", () => {
    expect(mailAttachmentsFit("graph", short, [])).toBe(true);
    expect(mailAttachmentsFit("smtp", short, [])).toBe(true);
  });
});
