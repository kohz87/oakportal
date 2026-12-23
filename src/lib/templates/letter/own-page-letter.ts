import { DEFAULT_LETTER, type PageLetter } from "./page-letter";

// A page letter as it is stored: null when it is what every template has anyway, so choosing the default leaves nothing behind.
export function ownPageLetter(letter: PageLetter): PageLetter | null {
  const { font, sizePt, lineHeight, afterPt } = DEFAULT_LETTER;
  return letter.font === font && letter.sizePt === sizePt && letter.lineHeight === lineHeight && letter.afterPt === afterPt && letter.kerning === undefined && letter.justify === undefined && letter.spaces === undefined && letter.lines === undefined ? null : letter;
}
