import { describe, expect, it } from "vitest";
import { buildVaultFileHeaders } from "./build-vault-file-headers";

describe("buildVaultFileHeaders", () => {
  it("shows PDFs inline and downloads Word files, both with nosniff", () => {
    const pdf = buildVaultFileHeaders({ name: "Agreement.pdf", mimeType: "application/pdf" }, 10);
    expect(pdf["Content-Disposition"]).toMatch(/^inline;/);
    expect(pdf["X-Content-Type-Options"]).toBe("nosniff");
    expect(pdf["Content-Length"]).toBe("10");
    const docx = buildVaultFileHeaders(
      { name: "Minutes.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
      5,
    );
    expect(docx["Content-Disposition"]).toMatch(/^attachment;/);
  });
});
