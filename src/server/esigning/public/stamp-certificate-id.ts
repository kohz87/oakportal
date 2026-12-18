import { degrees, type PDFDocument } from "pdf-lib";
import type { PdfFontSet } from "@/lib/pdf-fonts";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { ESIGN_COLORS } from "../brand-colors";
import { hexRgb } from "./hex-rgb";
import { mapViewToPage } from "./map-view-to-page";

// The certificate ID goes on every signed page, bottom-left, placed as the viewer shows the page (rotation and CropBox).
// It must run before the file is saved and hashed. A page that cannot be drawn on is logged and left without the line.
export function stampCertificateId(pdf: PDFDocument, fonts: PdfFontSet, certificateId: string): void {
  for (const page of pdf.getPages()) {
    try {
      const view = mapViewToPage(page);
      const at = view.toPage(24, view.viewHeight - 12);
      fonts.draw(page, "Certificate ID: " + certificateId, {
        x: at.x,
        y: at.y,
        size: 7,
        color: hexRgb(ESIGN_COLORS.muted),
        rotate: degrees(view.rotation),
        baseDirection: "ltr",
      });
    } catch (error) {
      logUnexpectedError("esigning certificate id stamp", error);
    }
  }
}
