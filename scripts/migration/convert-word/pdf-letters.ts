import { fontFamilyOf } from "./font-family-of";
import type { PdfGlyph } from "./read-pdf-marks";

const MM = 25.4 / 72;
// The bullets the two programs draw, in fonts of their own: any of them is a bullet.
const BULLET = /[•●▪■◦○‣·\uf0b7\uf0a7]/;
export const BULLET_LETTER = "•";

// One letter of a line, in millimetres from the top left corner of the page. look: its font, thickness and slant, size and whether it is black, as one text to compare.
export type PdfLetter = { char: string; x: number; y: number; look: string };

// The letters one drawn shape stands for ("ﬁ" is two), none for a space or a hyphen nobody sees.
export function pdfLetters(glyph: PdfGlyph): PdfLetter[] {
  const at = { x: glyph.x * MM, y: glyph.y * MM };
  if (BULLET.test(glyph.char)) return [{ char: BULLET_LETTER, ...at, look: "" }];
  const look = [fontFamilyOf(glyph.font), /bold|black|heavy/i.test(glyph.font) ? "bold" : "", /italic|oblique/i.test(glyph.font) ? "italic" : "", glyph.size.toFixed(1), glyph.dark ? "" : "coloured"].join(" ");
  return [...glyph.char.normalize("NFKC").replace(/[\s\u00ad\u200b]/g, "")].map((char) => ({ char, ...at, look }));
}
