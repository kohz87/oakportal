import { describe, expect, it } from "vitest";
import { contentDisposition } from "./content-disposition";
import { buildVaultFileHeaders } from "./build-vault-file-headers";

describe("contentDisposition", () => {
  it("keeps plain names and adds the UTF-8 form", () => {
    expect(contentDisposition("inline", "Receipt.png")).toBe(
      "inline; filename=\"Receipt.png\"; filename*=UTF-8''Receipt.png",
    );
  });

  it("replaces quotes and non-ASCII in the fallback and encodes the full name", () => {
    const header = contentDisposition("attachment", 'Kopi "Lane" 咖啡.docx');
    expect(header.startsWith('attachment; filename="Kopi _Lane_ __.docx"')).toBe(true);
    expect(header).toContain("filename*=UTF-8''Kopi%20%22Lane%22%20%E5%92%96%E5%95%A1.docx");
  });
});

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
