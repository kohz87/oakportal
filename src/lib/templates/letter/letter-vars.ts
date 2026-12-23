import type { CSSProperties } from "react";
import { DOCUMENT_FONTS } from "./document-fonts";
import { headingSizes } from "./heading-sizes";
import type { PageLetter } from "./page-letter";

// The font and spacing of a page as the values the paper on screen reads (templates.css), so an editor shows what template-page-css.ts prints.
// Nothing for a page without its own: the stylesheet has the default.
export function letterVars(letter: PageLetter | null): CSSProperties | undefined {
  if (!letter) return undefined;
  const [h1, h2, h3] = headingSizes(letter.sizePt);
  return {
    "--doc-font": DOCUMENT_FONTS[letter.font].stack,
    "--doc-size": letter.sizePt + "pt",
    "--doc-line": String(letter.lineHeight),
    "--doc-after": letter.afterPt + "pt",
    "--doc-h1": h1 + "pt",
    "--doc-h2": h2 + "pt",
    "--doc-h3": h3 + "pt",
    ...(letter.kerning === false ? { fontKerning: "none" } : {}),
  } as CSSProperties;
}
