// Prints the certificate ID and "Page x of y" at the foot of every page, once the page count is known, and an accent bar on
// the top of each page after the first (the first has the header band).
import type { PDFDocument } from "pdf-lib";
import type { PdfFontSet } from "@/lib/pdf-fonts";
import { ESIGN_COLORS } from "../brand-colors";
import { A4, MARGIN } from "./certificate-cursor";
import { hexRgb } from "./hex-rgb";

// Draws on every page of the document (call it last, after all the content is in place).
export function drawPageHeaders(doc: PDFDocument, fonts: PdfFontSet, certificateId: string): void {
  const pages = doc.getPages();
  const y = 24;
  const color = hexRgb(ESIGN_COLORS.muted);
  pages.forEach((page, index) => {
    const right = "Page " + (index + 1) + " of " + pages.length;
    fonts.draw(page, "Certificate ID: " + certificateId, { x: MARGIN, y, size: 8, color });
    fonts.draw(page, right, { x: A4[0] - MARGIN - fonts.measure(right, 8), y, size: 8, color });
    if (index > 0) page.drawRectangle({ x: 0, y: A4[1] - 3, width: A4[0], height: 3, color: hexRgb(ESIGN_COLORS.oaktree) });
  });
}
