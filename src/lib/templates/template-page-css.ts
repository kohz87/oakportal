import { DOCUMENT_FONTS } from "./letter/document-fonts";
import { headingSizes } from "./letter/heading-sizes";
import { DEFAULT_LETTER, type PageLetter } from "./letter/page-letter";

// Print styles for a template page. Page size and margins are set by the PDF renderer.
export const DEFAULT_MARGINS = { top: 25, right: 20, bottom: 25, left: 20 } as const;

export type PageMargins = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

// The font a document is printed in. Gelasio is bundled (embed-page-font.ts) and has the widths of Georgia, which the Word file names. Its figures
// are set level (lining), so dates and postal codes do not go up and down.
// Documents made before it was bundled keep "georgia", whatever this computer puts in its place.
// A template with a font and spacing of its own has them here (PageLetter). page-font-of.ts reads all of it back from the page.
export type PageFont = "georgia" | "gelasio" | PageLetter;

// page-font-of.ts looks for exactly these.
export const KERNING_OFF = ";font-kerning:none";
export const JUSTIFY = ";--oak-justify:";
export const WORD_LINES = ";--oak-lines:word";
export const SPACES_KEPT = 'p,h1,h2,h3,h4{white-space:pre-wrap}:is([style*="--oak-look:tab"],[style*="--oak-look: tab"]){white-space:normal}';

// The stylesheet of a printed page in this font and spacing.
export function templatePageCss(font: PageFont): string {
  const isOld = font === "georgia";
  const { sizePt, lineHeight, afterPt, kerning, justify, spaces, lines } = typeof font === "string" ? DEFAULT_LETTER : font;
  const family = typeof font === "string" ? (isOld ? "" : "Gelasio,") + 'Georgia,"Times New Roman",serif' : DOCUMENT_FONTS[font.font].stack;
  const [h1, h2, h3] = headingSizes(sizePt);
  const after = "margin:0 0 " + afterPt + "pt";
  return [
    "body{margin:0;font:" + sizePt + "pt/" + lineHeight + " " + family + ";color:#1a1a1a" + (isOld ? "" : ";font-variant-numeric:lining-nums") + (kerning === false ? KERNING_OFF : "") + (justify ? JUSTIFY + justify : "") + (lines ? WORD_LINES : "") + "}",
    "h1{font-size:" + h1 + "pt;margin:0 0 8pt}h2{font-size:" + h2 + "pt;margin:12pt 0 6pt}h3{font-size:" + h3 + "pt;margin:10pt 0 4pt}",
    "p{" + after + "}",
    // The words that lead to a signature block ("I, …, agree to these resolutions.") go to the next page with it. Older documents keep their pages.
    ...(!isOld ? ['p:has(+div[style*="break-inside:avoid"]){break-after:avoid}'] : []),
    "ul,ol{" + after + ";padding-left:22pt}",
    "blockquote{" + after + " 16pt;color:#444}",
    "pre{white-space:pre-wrap;font-family:monospace}",
    "table.tpl-table{width:100%;border-collapse:collapse;" + after + "}",
    "table.tpl-table td,table.tpl-table th{border:1px solid #999;padding:4pt 6pt;vertical-align:top}",
    ...(spaces ? [SPACES_KEPT] : []),
    ".tpl-missing{background:#fde68a;color:#7c2d12;border-radius:3px;padding:0 2px}",
  ].join("");
}
