import { DOCUMENT_FONTS } from "@/lib/templates/letter/document-fonts";
import { headingSizes } from "@/lib/templates/letter/heading-sizes";
import { DEFAULT_LETTER } from "@/lib/templates/letter/page-letter";
import type { PageFont } from "@/lib/templates/template-page-css";

const INK = "1A1A1A";
// Single spacing in Word, whose lines are then as high as the font asks for.
const SINGLE = 240;

// The Word styles that match the printed page: Georgia 11 pt with 1.5 line spacing, or the font and spacing of the template, and the PDF's heading
// sizes. CSS counts the height of a line from the size of the text and Word from the font's own height, so the one is turned into the other.
export function docxStyles(pageFont: PageFont) {
  const { font: key, sizePt, lineHeight, afterPt } = typeof pageFont === "string" ? DEFAULT_LETTER : pageFont;
  const { label: font, line: own } = DOCUMENT_FONTS[key];
  const line = Math.round(typeof pageFont === "string" ? lineHeight * SINGLE : (lineHeight / own) * SINGLE);
  const [h1, h2, h3] = headingSizes(sizePt).map((pt) => pt * 2);
  const heading = (size: number | undefined, before: number, after: number) => ({ run: { font, size, bold: true, color: INK }, paragraph: { spacing: { before, after } } });
  return {
    default: {
      document: { run: { font, size: sizePt * 2, color: INK }, paragraph: { spacing: { after: afterPt * 20, line } } },
      heading1: heading(h1, 0, 160),
      heading2: heading(h2, 240, 120),
      heading3: heading(h3, 200, 80),
      heading4: heading(sizePt * 2, 160, 80),
    },
  };
}
