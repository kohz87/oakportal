// One printed line of a PDF: its words, and where they stand from the top left corner of the page, in millimetres (y is the line the letters stand on).
export type PdfLine = { page: number; x: number; end: number; y: number; text: string };
export type PdfLines = { pages: number; lines: PdfLine[] };

const MM = 25.4 / 72;
// Pieces of text whose feet are this close, in points, stand on one line.
const SAME_LINE_PT = 1.5;

// The lines of text of a PDF in the order a reader meets them, from the top of the first page down. Two columns of a table that stand side by side are one line.
export async function readPdfLines(bytes: Uint8Array): Promise<PdfLines> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loading = pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, verbosity: 0 });
  const doc = await loading.promise;
  try {
    const lines: PdfLine[] = [];
    for (let page = 1; page <= doc.numPages; page++) {
      const sheet = await doc.getPage(page);
      const { height } = sheet.getViewport({ scale: 1 });
      const pieces = (await sheet.getTextContent()).items
        .flatMap((item) => ("str" in item && item.str.trim() !== "" ? [{ text: item.str, x: item.transform[4] as number, y: height - (item.transform[5] as number), width: item.width }] : []))
        .sort((a, b) => a.y - b.y);
      const rows: (typeof pieces)[] = [];
      for (const piece of pieces) {
        const row = rows.at(-1);
        if (row && piece.y - row[0]!.y <= SAME_LINE_PT) row.push(piece);
        else rows.push([piece]);
      }
      for (const row of rows) {
        row.sort((a, b) => a.x - b.x);
        lines.push({ page, x: row[0]!.x * MM, end: Math.max(...row.map((one) => one.x + one.width)) * MM, y: row[0]!.y * MM, text: row.map((one) => one.text).join("") });
      }
    }
    return { pages: doc.numPages, lines };
  } finally {
    await loading.destroy();
  }
}
