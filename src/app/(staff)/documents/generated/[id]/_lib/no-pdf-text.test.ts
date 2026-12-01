import { describe, expect, it } from "vitest";
import { noPdfText } from "./no-pdf-text";

describe("noPdfText", () => {
  it("never tells staff to generate a document that is finalized or signed", () => {
    expect(noPdfText(false)).not.toMatch(/generate/i);
  });
  it("says LibreOffice is missing for a Word document, and that the Word file can be downloaded", () => {
    expect(noPdfText(true, true)).toBe("PDF not available yet: LibreOffice isn't installed on the server. Download the Word file to read or edit the document.");
    expect(noPdfText(false, true)).toMatch(/Download the Word file/);
  });
  it("tells staff how to make a draft's PDF", () => {
    expect(noPdfText(true)).toMatch(/Generate documents/);
  });
});
