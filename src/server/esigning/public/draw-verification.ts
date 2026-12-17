import { ESIGN_COLORS } from "../brand-colors";
import { A4, CONTENT_WIDTH, MARGIN, type Cursor } from "./certificate-cursor";
import { drawQr } from "./draw-qr";
import { hexRgb } from "./hex-rgb";
import { drawRow } from "./draw-row";
import { startSection } from "./draw-section";
import { rowHeight, type RowCell } from "./row-height";

// The verification block: what this certificate is, the address to check it at (with a QR code when it fits).
export function drawVerification(c: Cursor, verifyUrl: string | null): void {
  const check = verifyUrl
    ? "Check this certificate at " + verifyUrl + " using the certificate ID above."
    : "Check this certificate at the verification page with the certificate ID above.";
  const note =
    "The file check accepts the latest version of the signed PDF of a document in this envelope, with or without this certificate at the end. This certificate on its own and earlier versions do not match.";
  const width = verifyUrl ? 415 : CONTENT_WIDTH;
  const rows: RowCell[][] = [
    [{ x: 0, width, text: "This certificate records the signing process.", size: 9 }],
    [{ x: 0, width, text: check, size: 9 }],
    [{ x: 0, width, text: note, size: 8.5, color: ESIGN_COLORS.muted }],
  ];
  const rowsHeight = rows.reduce((sum, row) => sum + rowHeight(c.fonts, row).height, 0);
  startSection(c, "Verification", Math.max(rowsHeight, verifyUrl ? 80 : 0));
  const top = c.y;
  rows.forEach((row) => drawRow(c, row));
  if (verifyUrl) {
    const x = A4[0] - MARGIN - 64;
    if (drawQr(c.page, verifyUrl, x, top - 64, 64)) {
      const label = "Scan to verify";
      c.fonts.draw(c.page, label, {
        x: x + 32 - c.fonts.measure(label, 6.5) / 2,
        y: top - 73,
        size: 6.5,
        color: hexRgb(ESIGN_COLORS.muted),
        baseDirection: "ltr",
      });
    }
    c.y = Math.min(c.y, top - 80);
  }
}
