import { describe, expect, it } from "vitest";
import { buildProofHeaders } from "./build-proof-headers";

describe("buildProofHeaders", () => {
  it("sends the stored media type as an attachment with nosniff", () => {
    const headers = buildProofHeaders({ name: "BizFile receipt.pdf", mimeType: "application/pdf" }, 1234);
    expect(headers["Content-Type"]).toBe("application/pdf");
    expect(headers["Content-Length"]).toBe("1234");
    expect(headers["Content-Disposition"]).toBe('attachment; filename="BizFile-receipt.pdf"');
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Cache-Control"]).toBe("private, no-store");
  });

  it("falls back to a generic type when the stored one is not a plain media type", () => {
    expect(buildProofHeaders({ name: "a.html", mimeType: "text/html\r\nX-Evil: 1" }, 1)["Content-Type"]).toBe(
      "application/octet-stream",
    );
    expect(buildProofHeaders({ name: "a", mimeType: "" }, 1)["Content-Type"]).toBe("application/octet-stream");
  });

  it("keeps quotes and path pieces out of the file name", () => {
    const headers = buildProofHeaders({ name: '../"evil";.pdf', mimeType: "application/pdf" }, 1);
    expect(headers["Content-Disposition"]).toBe('attachment; filename="evil-.pdf"');
  });

  it("uses a placeholder name when nothing usable is left", () => {
    expect(buildProofHeaders({ name: "@@@", mimeType: "application/pdf" }, 1)["Content-Disposition"]).toBe(
      'attachment; filename="file"',
    );
  });
});
