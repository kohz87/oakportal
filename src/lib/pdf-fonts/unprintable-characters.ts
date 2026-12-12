// Characters that no font can print, so they would show as "?". Used before sending; it is not shared with the browser.
import { StandardFontEmbedder, StandardFonts } from "pdf-lib";
import { NOTO_ORDER } from "./font-files";
import { notoCovers } from "./noto-covers";

// pdf-lib's StandardFonts and the embedder's FontNames are separate enums with the same values.
const HELVETICA = StandardFontEmbedder.for(StandardFonts.Helvetica as unknown as Parameters<typeof StandardFontEmbedder.for>[0]).encoding;
// Invisible formatting and control characters are not reported: they print as nothing.
const IGNORED = /[\p{Cc}\u200B-\u200F\u202A-\u202E\u2066-\u2069]/u;

// The distinct characters of the text (NFC) that no bundled font can print, in order of first appearance.
export function unprintableCharacters(text: string): string[] {
  const out: string[] = [];
  for (const ch of text.normalize("NFC")) {
    if (IGNORED.test(ch) || out.includes(ch)) continue;
    const cp = ch.codePointAt(0) ?? 0;
    if (HELVETICA.canEncodeUnicodeCodePoint(cp) || NOTO_ORDER.some((key) => notoCovers(key, cp))) continue;
    out.push(ch);
  }
  return out;
}
