// Prints the certificate ID and "Page x of y" at the top of every page, once the page count is known.
import { rgb, type PDFDocument } from "pdf-lib";
import type { PdfFontSet } from "@/lib/pdf-fonts";
import { A4, MARGIN } from "./certificate-cursor";

const GREY = rgb(0.4, 0.4, 0.4);

// Draws on every page of the document (call it last, after all the content is in place).
export function drawPageHeaders(doc: PDFDocument, fonts: PdfFontSet, certificateId: string): void {
  const pages = doc.getPages();
  const y = A4[1] - 30;
  pages.forEach((page, index) => {
    const right = "Page " + (index + 1) + " of " + pages.length;
    fonts.draw(page, "Certificate ID: " + certificateId, { x: MARGIN, y, size: 8, color: GREY });
    fonts.draw(page, right, { x: A4[0] - MARGIN - fonts.measure(right, 8), y, size: 8, color: GREY });
  });
}
