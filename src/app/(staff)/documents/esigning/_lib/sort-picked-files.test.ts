import { describe, expect, it } from "vitest";
import { MAX_UPLOAD_BYTES } from "@/lib/uploads/max-upload-bytes";
import { sortPickedFiles } from "./sort-picked-files";

const pdf = (name: string, type = "application/pdf") => new File([new Uint8Array([37, 80, 68, 70])], name, { type });

function sized(name: string, size: number): File {
  const file = pdf(name);
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("sortPickedFiles", () => {
  it("keeps the PDFs and reports each bad file without stopping at the first", () => {
    const a = pdf("a.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    const b = pdf("b.pdf");
    const c = pdf("c.PDF", "");
    const result = sortPickedFiles([a, b, c]);
    expect(result.pdfs).toEqual([b, c]);
    expect(result.failures).toHaveLength(1);
    expect(result.failures[0]).toMatch(/^a\.docx: not a PDF/);
  });

  it("refuses a PDF over 25 MB and accepts one exactly at the limit", () => {
    const over = sized("big.pdf", MAX_UPLOAD_BYTES + 1);
    const exact = sized("exact.pdf", MAX_UPLOAD_BYTES);
    const result = sortPickedFiles([over, exact]);
    expect(result.pdfs).toEqual([exact]);
    expect(result.failures).toEqual(["big.pdf: over 25 MB. Choose a smaller PDF."]);
  });

  it("gives empty lists for null or undefined", () => {
    expect(sortPickedFiles(null)).toEqual({ pdfs: [], failures: [] });
    expect(sortPickedFiles(undefined)).toEqual({ pdfs: [], failures: [] });
  });
});
