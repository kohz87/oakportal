import fontkit from "@pdf-lib/fontkit";
import { loadNotoBytes, type NotoKey } from "./font-files";

interface Face {
  hasGlyphForCodePoint(codePoint: number): boolean;
}

// The Devanagari blocks, plus the joiners and the dotted circle that belong inside a Devanagari word.
const DEVANAGARI = /[\u0900-\u097F\uA8E0-\uA8FF\u1CD0-\u1CFF\u200C\u200D\u25CC]/u;

const faces = new Map<NotoKey, Face>();

// True when the Noto font has a glyph for the code point. The parsed face is kept for the life of the process.
// The Devanagari font is used for that script only: it also has some Latin letters and signs (ă, ₹) which stay in Noto Sans.
// A font file that is missing or unreadable covers nothing (false), so the character falls back to "?".
export function notoCovers(key: NotoKey, codePoint: number): boolean {
  if (key === "devanagari" && !DEVANAGARI.test(String.fromCodePoint(codePoint))) return false;
  let face = faces.get(key);
  if (!face) {
    try {
      face = fontkit.create(Buffer.from(loadNotoBytes(key))) as unknown as Face;
    } catch {
      return false;
    }
    faces.set(key, face);
  }
  return face.hasGlyphForCodePoint(codePoint);
}
