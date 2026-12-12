import { PDFDocument, degrees, PageSizes } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { appendCertificatePages } from "./append-certificate-pages";

async function pdfWith(pages: [number, number][], rotation = 0): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const [width, height] of pages) doc.addPage([width, height]).setRotation(degrees(rotation));
  return doc.save();
}

const sizeOf = (doc: PDFDocument) => doc.getPages().map((page) => [Math.round(page.getWidth()), Math.round(page.getHeight())]);

describe("appendCertificatePages", () => {
  it("adds the certificate pages after the signed pages, in order, without resizing either", async () => {
    const signed = await pdfWith([[842, 595], [300, 300]]);
    const certificate = await PDFDocument.create();
    certificate.addPage(PageSizes.A4);
    certificate.addPage(PageSizes.A4);
    const out = await PDFDocument.load(await appendCertificatePages(signed, certificate));
    expect(sizeOf(out)).toEqual([[842, 595], [300, 300], [595, 842], [595, 842]]);
  });

  it("keeps the rotation of a signed page", async () => {
    const signed = await pdfWith([[300, 300]], 90);
    const certificate = await PDFDocument.create();
    certificate.addPage(PageSizes.A4);
    const out = await PDFDocument.load(await appendCertificatePages(signed, certificate));
    expect(out.getPage(0).getRotation().angle).toBe(90);
  });

  it("rejects bytes that are not a PDF", async () => {
    const certificate = await PDFDocument.create();
    certificate.addPage(PageSizes.A4);
    await expect(appendCertificatePages(new TextEncoder().encode("not a pdf"), certificate)).rejects.toThrow();
  });
});
