import { DOCUMENT_FONTS } from "./document-fonts";
import { DEFAULT_LETTER, type PageLetter } from "./page-letter";

// A page letter in words, for the history: "Arial, 10 pt, lines 1.15 high, 0 pt between paragraphs".
export function describePageLetter(letter: PageLetter | null): string {
  const { font, sizePt, lineHeight, afterPt, kerning, justify, spaces } = letter ?? DEFAULT_LETTER;
  return DOCUMENT_FONTS[font].label + ", " + sizePt + " pt, lines " + lineHeight + " high, " + afterPt + " pt between paragraphs" + (kerning === false ? ", letters set apart as in Word" : "") + (justify ? ", justified lines filled as in Word" : "") + (spaces ? ", every space printed" : "");
}
