import { ESIGN_COLORS } from "../brand-colors";
import { A4, CONTENT_WIDTH, MARGIN, type Cursor } from "./certificate-cursor";
import { fitLine } from "./fit-line";
import { hexRgb } from "./hex-rgb";
import { wrapLine } from "./wrap-line";

// The first page's header band: the title, the company (or firm) name, and the certificate ID in a box on the right.
// Returns true when the company name was too long for the band and was cut.
export function drawCertificateBand(
  c: Cursor,
  input: { certificateId: string; companyName: string | null; firmName: string | null },
): boolean {
  const [width, height] = A4;
  const white = hexRgb(ESIGN_COLORS.white);
  // A user's own text is isolated so a right-to-left name does not reorder the English around it.
  const iso = (value: string) => "⁨" + value + "⁩";
  const text = (value: string, x: number, y: number, size: number, options: { bold?: boolean; right?: boolean } = {}) =>
    c.fonts.draw(c.page, value, {
      x: options.right ? x - c.fonts.measure(value, size, options.bold) : x,
      y,
      size,
      bold: options.bold,
      color: white,
      baseDirection: "ltr",
    });

  c.page.drawRectangle({ x: 0, y: height - 100, width, height: 100, color: hexRgb(ESIGN_COLORS.oaktree) });
  text("Certificate of completion", MARGIN, height - 36, 20, { bold: true });

  const main = input.companyName ?? input.firmName;
  const all = main ? wrapLine(c.fonts, iso(main), 12, false, 320) : [];
  const rows = all.slice(0, 2);
  // Two rows at most; the second then ends in "…".
  if (all.length > 2) rows[1] = iso(fitLine(c.fonts, rows[1]!.replace(/[\u2068\u2069\u200E\u200F]/g, ""), 12, 320, true));
  rows.forEach((row, index) => text(row, MARGIN, height - 56 - index * 14, 12));
  // The firm keeps to one line, shortened when it is very long.
  const suffix = " · electronic signing";
  const sub =
    input.companyName && input.firmName
      ? iso(fitLine(c.fonts, input.firmName, 9, CONTENT_WIDTH - c.fonts.measure(suffix, 9))) + suffix
      : "Electronic signing";
  // Right under the name, however many rows it took.
  text(sub, MARGIN, height - 58 - Math.max(1, rows.length) * 14, 9);

  const right = width - MARGIN;
  text("Certificate ID", right, height - 32, 8, { right: true });
  c.page.drawRectangle({ x: right - 130, y: height - 60, width: 130, height: 20, borderColor: white, borderWidth: 0.5 });
  const idWidth = c.fonts.measure(input.certificateId, 10);
  text(input.certificateId, right - 65 - idWidth / 2, height - 54, 10);
  c.y = height - 114;
  return all.length > 2 && input.companyName !== null;
}
