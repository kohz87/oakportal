import { PDFDocument, StandardFonts } from "pdf-lib";

// A small PDF with one page per text. Made-up sample content only.
export async function makePdfBytes(pageTexts: string[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const text of pageTexts) {
    const page = doc.addPage([595, 842]);
    page.drawText(text, { x: 50, y: 700, size: 14, font });
  }
  return doc.save();
}
