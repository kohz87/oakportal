import type { PageFont, PageMargins } from "@/lib/templates/template-page-css";

// How wide the text of a printed page is, in millimetres. A hair less than there is: a line of words that only just fits goes on in Word, which counts in twentieths of a point. A page that asks for its lines has the hair measured since.
export function printedTextWidth(pageSize: string, margins: Pick<PageMargins, "left" | "right">, font: PageFont): number {
  const hair = typeof font !== "string" && font.lines ? 0.05 : 0.04;
  return Math.round(((pageSize === "LETTER" ? 215.9 : 210) - margins.left - margins.right - hair) * 100) / 100;
}
