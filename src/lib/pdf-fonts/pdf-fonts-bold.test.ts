import { PDFDocument, PDFRawStream, decodePDFRawStream, rgb } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { createPdfFontSet } from "./create-font-set";

async function contentOf(bytes: Uint8Array): Promise<string> {
  const doc = await PDFDocument.load(bytes);
  let out = "";
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream) out += Buffer.from(decodePDFRawStream(obj).decode()).toString("latin1");
  }
  return out;
}

async function render(text: string, bold: boolean): Promise<string> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([400, 200]);
  const fonts = await createPdfFontSet(doc);
  await fonts.prepare([text]);
  fonts.draw(page, text, { x: 20, y: 100, size: 20, bold, color: rgb(0.1, 0.2, 0.3) });
  return contentOf(await doc.save({ useObjectStreams: false }));
}

async function pageText(bytes: Uint8Array): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const d = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, verbosity: 0 }).promise;
  const content = await (await d.getPage(1)).getTextContent();
  return content.items.map((i) => ("str" in i ? i.str : "")).join("");
}

describe("bold in Noto runs", () => {
  it("strokes a bold Chinese run and keeps it extractable", async () => {
    const text = "陈伟明";
    const raw = await render(text, true);
    expect(raw).toMatch(/\b2 Tr\b/);
    expect(raw).toMatch(/0\.70*\d* w\b/);
    expect(raw).toMatch(/\b1 j\b/);
    const doc = await PDFDocument.create();
    const page = doc.addPage([400, 200]);
    const fonts = await createPdfFontSet(doc);
    await fonts.prepare([text]);
    fonts.draw(page, text, { x: 20, y: 100, size: 20, bold: true, color: rgb(0, 0, 0) });
    expect(await pageText(await doc.save())).toContain(text);
  }, 60000);

  it("does not stroke a regular Chinese run", async () => {
    expect(await render("陈伟明", false)).not.toMatch(/\b2 Tr\b/);
  }, 60000);

  it("keeps Helvetica-Bold for Latin-1 bold with no stroke", async () => {
    const raw = await render("Kopi Lane Holdings", true);
    expect(raw).toContain("Helvetica-Bold");
    expect(raw).not.toMatch(/\b2 Tr\b/);
  }, 60000);
});
