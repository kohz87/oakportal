import type { PDFPage } from "pdf-lib";
import { generateQrMatrix } from "@/lib/qr/generate-qr-matrix";
import { ESIGN_COLORS } from "../brand-colors";
import { hexRgb } from "./hex-rgb";

// Draws a QR code on a PDF page, with its bottom-left corner at (x, y) and a white quiet zone. Returns false (and draws nothing)
// when the address does not fit in a QR code. Ported from Oakcloud's drawQr.
export function drawQr(page: PDFPage, url: string, x: number, y: number, size: number): boolean {
  let matrix;
  try {
    matrix = generateQrMatrix(url);
  } catch {
    return false;
  }
  const quiet = 4;
  const cell = size / (matrix.size + quiet * 2);
  page.drawRectangle({ x, y, width: size, height: size, color: hexRgb(ESIGN_COLORS.white) });
  matrix.modules.forEach((row, rowIndex) =>
    row.forEach((dark, colIndex) => {
      if (!dark) return;
      page.drawRectangle({
        x: x + (colIndex + quiet) * cell,
        y: y + (matrix.size - 1 - rowIndex + quiet) * cell,
        width: cell + 0.02,
        height: cell + 0.02,
        color: hexRgb(ESIGN_COLORS.ink),
      });
    }),
  );
  return true;
}
