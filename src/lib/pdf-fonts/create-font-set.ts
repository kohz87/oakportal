import fontkit from "@pdf-lib/fontkit";
import {
  LineJoinStyle,
  PDFDocument,
  StandardFonts,
  popGraphicsState,
  pushGraphicsState,
  setLineJoin,
  setLineWidth,
  setStrokingColor,
  setTextRenderingMode,
  TextRenderingMode,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";
import { installRegeneratorShim } from "./regenerator-shim";
import { NOTO_ORDER, loadNotoBytes, type NotoKey } from "./font-files";
import { notoCovers } from "./noto-covers";
import { installSubsetGlyphPadding } from "./pad-subset-glyphs";
import { splitRuns } from "./split-runs";
import type { DrawOptions, FontReport, PdfFontSet } from "./types";

// Fonts for one PDF document. Helvetica draws plain Latin-1 text exactly as before; Noto Sans (Latin, Vietnamese,
// curly quotes), Noto Sans Tamil and Noto Sans SC (Chinese) are embedded, subsetted, only when some text needs them.
export async function createPdfFontSet(doc: PDFDocument, report?: FontReport): Promise<PdfFontSet> {
  installRegeneratorShim();
  doc.registerFontkit(fontkit);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const helvetica = new Set(regular.getCharacterSet());
  const noto = new Map<NotoKey, PDFFont>();
  const prepared = new Set<NotoKey>();
  const failed = new Set<NotoKey>();

  const runsOf = (text: string) => splitRuns(text, helvetica, prepared, report?.unsupported);
  const fontFor = (run: string, isBold: boolean): PDFFont => noto.get(run as NotoKey) ?? (isBold ? bold : regular);

  return {
    async prepare(texts) {
      for (const text of texts) {
        for (const ch of text) {
          const cp = ch.codePointAt(0) ?? 0;
          if (helvetica.has(cp)) continue;
          const key = NOTO_ORDER.find((k) => notoCovers(k, cp));
          if (!key || prepared.has(key) || failed.has(key)) continue;
          try {
            const bytes = loadNotoBytes(key);
            installSubsetGlyphPadding(bytes);
            noto.set(key, await doc.embedFont(bytes, { subset: true }));
            prepared.add(key);
          } catch {
            // Font missing or unusable: leave it unprepared so its characters print as "?" and are reported.
            failed.add(key);
          }
        }
      }
    },
    measure(text, size, isBold = false) {
      let width = 0;
      for (const r of runsOf(text)) width += fontFor(r.font, isBold).widthOfTextAtSize(r.text, size);
      return width;
    },
    draw(page: PDFPage, text: string, o: DrawOptions) {
      const angle = ((o.rotate?.angle ?? 0) * Math.PI) / 180;
      let x = o.x;
      let y = o.y;
      for (const r of runsOf(text)) {
        const font = fontFor(r.font, o.bold ?? false);
        // The bundled Noto fonts are regular-weight only: fake bold by filling then stroking in the same colour.
        const faux = (o.bold ?? false) && noto.get(r.font as NotoKey) === font;
        if (faux) {
          page.pushOperators(
            pushGraphicsState(),
            setTextRenderingMode(TextRenderingMode.FillAndOutline),
            setLineWidth(o.size * 0.035),
            setStrokingColor(o.color),
            setLineJoin(LineJoinStyle.Round),
          );
        }
        page.drawText(r.text, { x, y, size: o.size, font, color: o.color, rotate: o.rotate });
        if (faux) page.pushOperators(popGraphicsState());
        const w = font.widthOfTextAtSize(r.text, o.size);
        x += w * Math.cos(angle);
        y += w * Math.sin(angle);
      }
    },
  };
}
