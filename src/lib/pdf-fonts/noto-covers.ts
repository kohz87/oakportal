import fontkit from "@pdf-lib/fontkit";
import { loadNotoBytes, type NotoKey } from "./font-files";

interface Face {
  hasGlyphForCodePoint(codePoint: number): boolean;
}

const faces = new Map<NotoKey, Face>();

// True when the Noto font has a glyph for the code point. The parsed face is kept for the life of the process.
// A font file that is missing or unreadable covers nothing (false), so the character falls back to "?".
export function notoCovers(key: NotoKey, codePoint: number): boolean {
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
