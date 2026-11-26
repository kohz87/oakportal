import { PDFDocument, StandardFonts } from "pdf-lib";

/** Makes a tiny PDF: one page per entry in pages, each entry a list of text lines. */
export async function makeSamplePdf(title: string, pages: string[][]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const lines of pages) {
    const page = pdf.addPage([595, 842]);
    page.drawText(title, { x: 50, y: 790, size: 16, font });
    lines.forEach((line, i) => page.drawText(line, { x: 50, y: 750 - i * 18, size: 11, font }));
  }
  return pdf.save();
}
