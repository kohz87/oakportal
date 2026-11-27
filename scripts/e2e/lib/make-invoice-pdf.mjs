import { PDFDocument, StandardFonts } from "pdf-lib";

// A one-page made-up invoice as PDF bytes.
export async function makeInvoicePdf(number, lines) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  let y = 780;
  for (const line of ["Invoice " + number, ...lines]) {
    page.drawText(line, { x: 50, y, size: 12, font });
    y -= 22;
  }
  return Buffer.from(await doc.save());
}
