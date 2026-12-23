import { PDFDocument, degrees, rgb } from "pdf-lib";
import { fitTextBox } from "@/lib/esigning-fields/fit-text-box";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { createPdfFontSet, type FontReport } from "@/lib/pdf-fonts";
import { directionMark } from "./direction-mark";
import { drawSignatureId } from "./draw-signature-id";
import { mapViewToPage } from "./map-view-to-page";
import { readPageMarks } from "./read-page-marks";
import { sanitizePdfText } from "./sanitize-pdf-text";
import { stampCertificateId } from "./stamp-certificate-id";

interface PlacementBox {
  pageNumber: number;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
}

export type StampPlacement =
  | (PlacementBox & { kind: "text"; text: string })
  | (PlacementBox & { kind: "image"; png: Uint8Array; signatureId?: string | null });

// Writes every signed value onto the original PDF. Field fractions are measured on the page as the wizard shows it
// (top-left origin, after the page rotation and CropBox), so each box is mapped back into the page's own space and the
// drawing is turned with the page so it reads upright.
// Text outside Latin-1 uses the bundled Noto fonts; characters no font covers are added to report.unsupported.
// A signature with an ID gets it printed under it, inside the same box and clear of what the page prints there.
// With a certificateId, every page also gets the certificate ID line, before the file is saved (and so before it is hashed).
export async function stampSignedPdf(original: Uint8Array, placements: StampPlacement[], report?: FontReport, certificateId?: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(original);
  const fonts = await createPdfFontSet(pdf, report);
  await fonts.prepare(placements.flatMap((p) => (p.kind === "text" ? [sanitizePdfText(p.text)] : [])));
  const pages = pdf.getPages();
  // Each page's own content is enclosed in a save and restore before anything is drawn, so a transform it leaves changed
  // cannot move the stamps. pdf-lib adds one such pair itself; this second one also covers content with one save or
  // restore too many. A page that cannot be wrapped is logged and stamped as it is.
  const save = pdf.context.getPushGraphicsStateContentStream();
  const restore = pdf.context.getPopGraphicsStateContentStream();
  for (const page of pages) {
    try {
      page.node.normalize();
      page.node.wrapContentStreams(save, restore);
    } catch (error) {
      logUnexpectedError("esigning page content wrap", error);
    }
  }
  const marks = await readPageMarks(original, placements.flatMap((p) => (p.kind === "image" && p.signatureId ? [p.pageNumber] : [])));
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
      const box = { left, top, width: boxW, height: boxH };
      const onPage = (marks.get(p.pageNumber) ?? []).map((one) => ({ left: one.left * view.viewWidth, top: one.top * view.viewHeight, width: one.width * view.viewWidth, height: one.height * view.viewHeight }));
      const room = p.signatureId ? drawSignatureId(page, fonts, view, box, p.signatureId, onPage) : box;
      const scale = Math.min(room.width / img.width, room.height / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      const at = view.toPage(left + (boxW - w) / 2, top + (room.height + h) / 2);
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
  if (certificateId) stampCertificateId(pdf, fonts, certificateId);
  return pdf.save();
}
