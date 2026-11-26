import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { mergeFilesToPdf } from "./merge-files-to-pdf";

async function pdfWithPages(pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let index = 0; index < pages; index += 1) doc.addPage([200, 200]);
  return doc.save();
}

// A PNG that is tiny on disk but claims a huge picture: the signature and a header chunk with the given size.
function pngClaiming(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(8 + 25 + 12);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  view.setUint32(16, width);
  view.setUint32(20, height);
  bytes.set([1, 0, 0, 0, 0], 24);
  view.setUint32(33, 0);
  bytes.set([0x49, 0x45, 0x4e, 0x44], 37);
  return bytes;
}

describe("mergeFilesToPdf", () => {
  it("merges PDFs in order", async () => {
    const merged = await mergeFilesToPdf([
      { name: "a.pdf", bytes: await pdfWithPages(2) },
      { name: "b.pdf", bytes: await pdfWithPages(3) },
    ]);
    expect((await PDFDocument.load(merged)).getPageCount()).toBe(5);
  });

  it("refuses a 20000 x 20000 picture before decoding it", async () => {
    const bomb = pngClaiming(20000, 20000);
    expect(bomb.byteLength).toBeLessThan(100);
    const attempt = mergeFilesToPdf([
      { name: "Scan from Kopi Lane.png", bytes: bomb },
      { name: "b.pdf", bytes: await pdfWithPages(1) },
    ]);
    await expect(attempt).rejects.toBeInstanceOf(ValidationError);
    await expect(attempt).rejects.toThrow(/too large to merge/);
  });

  it("refuses pictures that are each allowed but too large together", async () => {
    const big = pngClaiming(6000, 6000);
    const files = Array.from({ length: 6 }, (_, index) => ({ name: "page" + index + ".png", bytes: big }));
    await expect(mergeFilesToPdf(files)).rejects.toThrow(/too large to merge together/);
  });

  it("refuses a merge of more than 300 pages", async () => {
    const files = [
      { name: "a.pdf", bytes: await pdfWithPages(200) },
      { name: "b.pdf", bytes: await pdfWithPages(150) },
    ];
    await expect(mergeFilesToPdf(files)).rejects.toThrow(/at most 300 pages/);
  });

  it("names a PDF that cannot be read", async () => {
    const broken = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x00]);
    await expect(mergeFilesToPdf([{ name: "broken.pdf", bytes: broken }, { name: "b.pdf", bytes: await pdfWithPages(1) }])).rejects.toThrow(/broken.pdf/);
  });
});
