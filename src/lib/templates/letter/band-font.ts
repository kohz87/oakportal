import type { PageFont } from "../template-page-css";
import type { FontKey } from "./document-fonts";

// The font of the letterhead: that of the page when its template has one of its own, else Arial, on the screen as in the PDF. Null for a document whose letterhead keeps the look it had (oldBands, html-to-pdf.ts) and for a page from before the bundled
// fonts: those name none, and print in what the server has.
export function bandFont(font: PageFont, oldBands: boolean): FontKey | null {
  if (typeof font !== "string") return font.font;
  return font === "georgia" || oldBands ? null : "arial";
}
