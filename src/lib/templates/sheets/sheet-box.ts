import { DEFAULT_MARGINS, type PageMargins } from "@/lib/templates/template-page-css";

// One printed page in the pixels of a screen: how big the sheet is, where its text stands and how much of it fits.
export type SheetBox = { width: number; height: number; top: number; left: number; textWidth: number; textHeight: number };

const PX_PER_MM = 96 / 25.4;
const PX_PER_PT = 96 / 72;

// The page as Chrome lays it out for a PDF (html-to-pdf.ts), which works in whole points and then in whole pixels: the sheet goes up to the next point and each margin down. So the text is up to four pixels wider and higher than
// the millimetres say. Measured for A4 and Letter; sheet-breaks-browser.test.ts holds it against real PDFs. margins: where the text stands, a tall letterhead counted in (textMargins).
// own: the page has margins of its own, whose sides the printer keeps to the hundredth of a millimetre; textWidthMm is then how wide its text is.
export function sheetBox({ pageSize, margins = DEFAULT_MARGINS, own, textWidthMm }: { pageSize: string; margins?: PageMargins; own: boolean; textWidthMm: number }): SheetBox {
  const [widthMm, heightMm] = pageSize === "LETTER" ? [215.9, 279.4] : [210, 297];
  const points = (mm: number) => (mm * 72) / 25.4;
  const up = (mm: number) => Math.ceil(points(mm) - 0.01);
  const down = (mm: number) => Math.floor(points(mm) + 0.001);
  // One pixel more than the whole ones between two margins. Only where both edges stand on whole pixels there is none to spare: on Letter, whose own size is a whole number of them, never on A4.
  const between = (sheet: number, from: number, to: number) => {
    const isWhole = pageSize === "LETTER" && down(from) % 3 === 0 && down(to) % 3 === 0;
    return Math.max(1, Math.floor((up(sheet) - down(from) - down(to)) * PX_PER_PT + 0.001) + (isWhole ? 0 : 1));
  };
  return {
    width: widthMm * PX_PER_MM,
    height: heightMm * PX_PER_MM,
    top: down(margins.top) * PX_PER_PT,
    left: own ? margins.left * PX_PER_MM : down(margins.left) * PX_PER_PT,
    textWidth: own ? textWidthMm * PX_PER_MM : between(widthMm, margins.left, margins.right),
    textHeight: between(heightMm, margins.top, margins.bottom),
  };
}
