import { openPdf } from "./open-pdf";
import { pdfLetters, type PdfLetter } from "./pdf-letters";
import { readPdfMarks, type PdfBox, type PdfGlyph } from "./read-pdf-marks";

// One printed line of a PDF: its words, and where they stand from the top left corner of the page, in millimetres (y is the line the letters stand on). letters: each of them, without spaces.
export type PdfLine = { page: number; x: number; end: number; y: number; text: string; letters: PdfLetter[] };
// drawn: everything that is drawn, page by page: lines, and the boxes behind text.
export type PdfLines = { pages: number; lines: PdfLine[]; drawn: PdfBox[][] };

const MM = 25.4 / 72;
// Letters whose feet are this close, in points, stand on one line.
const SAME_LINE_PT = 1.5;

// The lines of text of a PDF in the order a reader meets them, from the top of the first page down. Two columns of a table that stand side by side are one line.
export async function readPdfLines(bytes: Uint8Array): Promise<PdfLines> {
  const { doc, OPS, close } = await openPdf(bytes);
  try {
    const lines: PdfLine[] = [];
    const drawn: PdfBox[][] = [];
    for (let page = 1; page <= doc.numPages; page++) {
      const { glyphs, boxes } = await readPdfMarks(await doc.getPage(page), OPS);
      drawn.push(boxes);
      const rows: PdfGlyph[][] = [];
      for (const glyph of glyphs.filter((one) => one.char.trim() !== "").sort((a, b) => a.y - b.y)) {
        const row = rows.at(-1);
        if (row && glyph.y - row[0]!.y <= SAME_LINE_PT) row.push(glyph);
        else rows.push([glyph]);
      }
      for (const row of rows) {
        row.sort((a, b) => a.x - b.x);
        lines.push({ page, x: row[0]!.x * MM, end: Math.max(...row.map((one) => one.end)) * MM, y: row[0]!.y * MM, text: row.map((one) => one.char).join(""), letters: row.flatMap(pdfLetters) });
      }
    }
    return { pages: doc.numPages, lines, drawn };
  } finally {
    await close();
  }
}
