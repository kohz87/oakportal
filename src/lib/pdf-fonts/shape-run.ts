// Shapes one run with fontkit (joining, marks and reordering) using the embedded font's own tables. Values come back in
// 1/1000 em. No PDF is changed here.
import type { PDFFont } from "pdf-lib";

export interface ShapedGlyph {
  glyph: { id: number; codePoints: number[]; advanceWidth: number };
  advanceWidth: number;
  xAdvance: number;
  xOffset: number;
  yOffset: number;
}

interface FontkitGlyphRun {
  glyphs: { id: number; codePoints: number[]; advanceWidth: number }[];
  positions: { xAdvance: number; yAdvance: number; xOffset: number; yOffset: number }[];
}

interface Face {
  unitsPerEm: number;
  layout(text: string, features: undefined, script: undefined, language: undefined, direction: "rtl" | "ltr"): FontkitGlyphRun;
}

// Glyphs of the text in the order fontkit lays them out (visual order). rtl gives the right-to-left shaping direction.
export function shapeRun(font: PDFFont, text: string, rtl: boolean): ShapedGlyph[] {
  const face = (font as unknown as { embedder: { font: Face } }).embedder.font;
  const scale = 1000 / face.unitsPerEm;
  const run = face.layout(text, undefined, undefined, undefined, rtl ? "rtl" : "ltr");
  return run.glyphs.map((g, i) => {
    const p = run.positions[i];
    const advance = g.advanceWidth * scale;
    return {
      glyph: { id: g.id, codePoints: [...g.codePoints], advanceWidth: advance },
      advanceWidth: advance,
      xAdvance: p.xAdvance * scale,
      xOffset: p.xOffset * scale,
      yOffset: p.yOffset * scale,
    };
  });
}
