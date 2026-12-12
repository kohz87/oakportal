import fontkit from "@pdf-lib/fontkit";
import {
  LineJoinStyle,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFOperator,
  PDFOperatorNames,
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
import { layoutRuns, type VisualRun } from "./layout-runs";
import { drawShapedRun } from "./draw-shaped-run";
import { splitRuns } from "./split-runs";
import { shapeRun, type ShapedGlyph } from "./shape-run";
import type { DrawOptions, FontReport, PdfFontSet } from "./types";

// Scripts whose glyphs need fontkit's positions (joining, marks, reordering), which pdf-lib's own text drawing drops.
const SHAPED = new Set<string>(["arabic", "devanagari", "tamil"]);
// Direction marks and isolates steer the layout and are not part of the text a reader copies.
const BIDI_CONTROLS = /[\u200E\u200F\u061C\u202A-\u202E\u2066-\u2069]/g;

// Fonts for one PDF document. Helvetica draws plain Latin-1 text exactly as before; Noto Sans (Latin, Vietnamese,
// curly quotes), Noto Sans Arabic, Devanagari, Tamil and SC (Chinese, Japanese) are embedded, subsetted, only when some text
// needs them. Lines are laid out right to left where the text calls for it; Arabic, Devanagari and Tamil runs are shaped.
export async function createPdfFontSet(doc: PDFDocument, report?: FontReport): Promise<PdfFontSet> {
  installRegeneratorShim();
  doc.registerFontkit(fontkit);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const helvetica = new Set(regular.getCharacterSet());
  const noto = new Map<NotoKey, PDFFont>();
  const prepared = new Set<NotoKey>();
  const failed = new Set<NotoKey>();

  const fontFor = (run: string, isBold: boolean): PDFFont => noto.get(run as NotoKey) ?? (isBold ? bold : regular);

  // The runs of a line, left to right, each with its font, width and (for shaped scripts) glyphs. Measuring and drawing
  // both use this, so they agree. A run that cannot be shaped is drawn the plain way rather than failing the PDF.
  const piecesOf = (text: string, size: number, isBold: boolean, base: "auto" | "ltr") => {
    let runs: VisualRun[];
    try {
      runs = layoutRuns(text, base, helvetica, prepared, report?.unsupported);
    } catch {
      // A line that cannot be reordered prints in its stored order rather than stopping the PDF.
      runs = splitRuns(text.replace(BIDI_CONTROLS, ""), helvetica, prepared, report?.unsupported).map((run) => ({ ...run, rtl: false }));
    }
    return runs.map((run) => {
      const font = fontFor(run.font, isBold);
      let glyphs: ShapedGlyph[] | null = null;
      if (SHAPED.has(run.font)) {
        try {
          glyphs = shapeRun(font, run.text, run.rtl);
        } catch {
          glyphs = null;
        }
      }
      const width = glyphs ? (glyphs.reduce((sum, g) => sum + g.xAdvance, 0) * size) / 1000 : font.widthOfTextAtSize(run.text, size);
      return { ...run, font, key: run.font, glyphs, width };
    });
  };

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
      return piecesOf(text, size, isBold, "auto").reduce((width, piece) => width + piece.width, 0);
    },
    draw(page: PDFPage, text: string, o: DrawOptions) {
      const angle = ((o.rotate?.angle ?? 0) * Math.PI) / 180;
      let x = o.x;
      let y = o.y;
      const pieces = piecesOf(text, o.size, o.bold ?? false, o.baseDirection ?? "auto");
      // Shaped or reordered glyphs do not read back as the text, so the line carries the text itself for copying and search.
      const marked = pieces.some((p) => p.glyphs || p.rtl);
      if (marked) {
        const actual = PDFHexString.fromText(text.normalize("NFC").replace(BIDI_CONTROLS, ""));
        // An operator argument cannot be a dictionary object, so the dictionary is written as text.
        const properties = "<< /ActualText " + actual.toString() + " >>";
        page.pushOperators(PDFOperator.of(PDFOperatorNames.BeginMarkedContentSequence, [PDFName.of("Span"), properties]));
      }
      for (const piece of pieces) {
        // The bundled Noto fonts are regular-weight only: fake bold by filling then stroking in the same colour.
        const faux = (o.bold ?? false) && noto.get(piece.key as NotoKey) === piece.font;
        if (faux) {
          page.pushOperators(
            pushGraphicsState(),
            setTextRenderingMode(TextRenderingMode.FillAndOutline),
            setLineWidth(o.size * 0.035),
            setStrokingColor(o.color),
            setLineJoin(LineJoinStyle.Round),
          );
        }
        const plain = () => page.drawText(piece.text, { x, y, size: o.size, font: piece.font, color: o.color, rotate: o.rotate });
        if (piece.glyphs) {
          try {
            drawShapedRun(page, piece.font, piece.glyphs, { x, y, size: o.size, color: o.color, rotate: o.rotate });
          } catch {
            plain();
          }
        } else plain();
        if (faux) page.pushOperators(popGraphicsState());
        x += piece.width * Math.cos(angle);
        y += piece.width * Math.sin(angle);
      }
      if (marked) page.pushOperators(PDFOperator.of(PDFOperatorNames.EndMarkedContent));
    },
  };
}
