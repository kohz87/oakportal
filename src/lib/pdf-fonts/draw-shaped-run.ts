// Draws shaped glyphs with explicit positions. pdf-lib's own text drawing uses glyph advances only, which loses marks and
// reph; this writes TJ numbers and rises so each glyph lands where fontkit placed it.
import {
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFOperator,
  PDFOperatorNames,
  beginText,
  endText,
  popGraphicsState,
  pushGraphicsState,
  setFillingColor,
  setFontAndSize,
  setTextMatrix,
  type Color,
  type Degrees,
  type PDFFont,
  type PDFObject,
  type PDFPage,
} from "pdf-lib";
import type { ShapedGlyph } from "./shape-run";

interface SubsetEmbedder {
  subset: { includeGlyph(glyph: { id: number }): number };
  glyphs: ({ id: number; advanceWidth: number; codePoints: number[] } | undefined)[];
  glyphIdMap: Map<number, number>;
  glyphCache: { invalidate(): void };
  font: { unitsPerEm: number };
}

// The font key on each page, made once per page and font.
const fontKeys = new WeakMap<PDFPage, Map<PDFFont, PDFName>>();

// Draws the glyphs starting at (x, y), rotated by o.rotate. The fill colour is set inside the saved state, so the caller's faux bold still
// applies.
export function drawShapedRun(
  page: PDFPage,
  font: PDFFont,
  glyphs: ShapedGlyph[],
  o: { x: number; y: number; size: number; color: Color; rotate?: Degrees },
): void {
  if (glyphs.length === 0) return;

  const fontKey = (): PDFName => {
    let keys = fontKeys.get(page);
    if (!keys) {
      keys = new Map();
      fontKeys.set(page, keys);
    }
    let name = keys.get(font);
    if (!name) {
      name = page.node.newFontDictionary(font.name ?? "F", font.ref);
      keys.set(font, name);
    }
    return name;
  };

  // Registers a glyph in the subset the way CustomFontSubsetEmbedder.encodeText does, and returns its CID.
  const registerGlyph = (glyph: ShapedGlyph["glyph"]): number => {
    const embedder = (font as unknown as { embedder: SubsetEmbedder }).embedder;
    const cid = embedder.subset.includeGlyph(glyph);
    if (!embedder.glyphs[cid - 1]) {
      embedder.glyphs[cid - 1] = {
        id: glyph.id,
        advanceWidth: (glyph.advanceWidth * embedder.font.unitsPerEm) / 1000,
        codePoints: glyph.codePoints.length ? glyph.codePoints : [0x200b],
      };
    }
    embedder.glyphIdMap.set(glyph.id, cid);
    embedder.glyphCache.invalidate();
    (font as unknown as { modified: boolean }).modified = true;
    return cid;
  };

  const angle = ((o.rotate?.angle ?? 0) * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const ops: PDFOperator[] = [
    pushGraphicsState(),
    setFillingColor(o.color),
    beginText(),
    setFontAndSize(fontKey(), o.size),
    setTextMatrix(cos, sin, -sin, cos, o.x, o.y),
  ];
  let pending: PDFObject[] = [];
  const flush = () => {
    if (pending.length === 0) return;
    ops.push(PDFOperator.of(PDFOperatorNames.ShowTextAdjusted, [page.node.context.obj(pending)]));
    pending = [];
  };
  let rise = 0;
  for (const g of glyphs) {
    if (g.yOffset !== rise) {
      flush();
      ops.push(PDFOperator.of(PDFOperatorNames.SetTextRise, [PDFNumber.of((g.yOffset * o.size) / 1000)]));
      rise = g.yOffset;
    }
    if (g.xOffset) pending.push(PDFNumber.of(-g.xOffset));
    const cid = registerGlyph(g.glyph);
    pending.push(PDFHexString.of(cid.toString(16).padStart(4, "0").toUpperCase()));
    const after = g.xOffset + g.advanceWidth - g.xAdvance;
    if (after) pending.push(PDFNumber.of(after));
  }
  flush();
  if (rise !== 0) ops.push(PDFOperator.of(PDFOperatorNames.SetTextRise, [PDFNumber.of(0)]));
  ops.push(endText(), popGraphicsState());
  page.pushOperators(...ops);
}
