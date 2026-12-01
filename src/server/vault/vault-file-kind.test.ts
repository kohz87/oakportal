import { describe, expect, it } from "vitest";
import { vaultFileKind } from "./vault-file-kind";

describe("vaultFileKind", () => {
  it("uses the stored file's type over a label such as a signed package", () => {
    expect(vaultFileKind("E_SIGNED_PACKAGE", "application/pdf")).toBe("PDF");
    expect(vaultFileKind("Other", "image/png")).toBe("PNG");
    expect(vaultFileKind("Other", "IMAGE/JPEG")).toBe("JPEG");
  });
  it("falls back to the document type when the file type is unknown or missing", () => {
    expect(vaultFileKind("DOCX", "application/vnd.openxmlformats-officedocument.wordprocessingml.document")).toBe("DOCX");
    expect(vaultFileKind("PDF", null)).toBe("PDF");
  });
});
