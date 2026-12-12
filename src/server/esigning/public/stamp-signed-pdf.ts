import { PDFDocument, degrees, rgb } from "pdf-lib";
import { fitTextBox } from "@/lib/esigning-fields/fit-text-box";
import { createPdfFontSet, type FontReport } from "@/lib/pdf-fonts";
import { directionMark } from "./direction-mark";
import { mapViewToPage } from "./map-view-to-page";
import { sanitizePdfText } from "./sanitize-pdf-text";

interface PlacementBox {
  pageNumber: number;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
}

export type StampPlacement =
  | (PlacementBox & { kind: "text"; text: string })
  | (PlacementBox & { kind: "image"; png: Uint8Array });

// Writes every signed value onto the original PDF. Field fractions are measured on the page as the wizard shows it
// (top-left origin, after the page rotation and CropBox), so each box is mapped back into the page's own space and the
// drawing is turned with the page so it reads upright.
// Text outside Latin-1 uses the bundled Noto fonts; characters no font covers are added to report.unsupported.
export async function stampSignedPdf(original: Uint8Array, placements: StampPlacement[], report?: FontReport): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(original);
  const fonts = await createPdfFontSet(pdf, report);
  await fonts.prepare(placements.flatMap((p) => (p.kind === "text" ? [sanitizePdfText(p.text)] : [])));
  const pages = pdf.getPages();
  for (const p of placements) {
    const page = pages[p.pageNumber - 1];
    if (!page) throw new Error("A field sits on a page that does not exist.");
    const view = mapViewToPage(page);
    const turn = degrees(view.rotation);
    const boxW = p.widthPercent * view.viewWidth;
    const boxH = p.heightPercent * view.viewHeight;
    const left = p.xPercent * view.viewWidth;
    const top = p.yPercent * view.viewHeight;
    if (p.kind === "image") {
      const img = await pdf.embedPng(p.png);
      const scale = Math.min(boxW / img.width, boxH / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      const at = view.toPage(left + (boxW - w) / 2, top + (boxH + h) / 2);
      page.drawImage(img, { x: at.x, y: at.y, width: w, height: h, rotate: turn });
      continue;
    }
    // Wrapped and shrunk to the box. Text that cannot fit (saved before the signing check) still prints in full.
    const answer = sanitizePdfText(p.text);
    const layout = fitTextBox({ text: answer, width: boxW, height: boxH, measure: (t, s) => fonts.measure(t, s) });
    for (const line of layout.lines) {
      const at = view.toPage(left + line.x, top + line.baseline);
      // A wrapped answer keeps its own direction on every row, as the certificate does: each row is isolated and opened
      // with the answer's mark, or a right-to-left answer is laid out as English from a row that starts with a Latin word.
      const wrapped = layout.lines.length > 1;
      const text = wrapped ? "\u2068" + directionMark(answer) + line.text + "\u2069" : line.text;
      fonts.draw(page, text, { x: at.x, y: at.y, size: layout.size, color: rgb(0.05, 0.05, 0.2), rotate: turn, baseDirection: wrapped ? "ltr" : "auto" });
    }
  }
  return pdf.save();
}
