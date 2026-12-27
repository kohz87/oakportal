import { breakLongWords } from "@/lib/pdf/break-long-words";
import { holdCellEnds } from "@/lib/pdf/hold-cell-ends";
import { keepHeadings } from "@/lib/pdf/keep-headings";
import { LOOK_PROPERTY } from "@/lib/templates/block-look/look-style";
import { layOutJustified } from "@/lib/templates/letter/lay-out-justified";
import { pageStyles } from "@/lib/templates/page-styles";
import type { SheetBox } from "@/lib/templates/sheets/sheet-box";
import type { PrintedCopy, SheetBreak, SheetCut } from "@/lib/templates/sheets/sheet-types";
import { layOutTabs } from "@/lib/templates/tabs/lay-out-tabs";
import type { PageMargins } from "@/lib/templates/template-page-css";
import { readBreaks } from "./read-breaks";
import { readCells } from "./read-cells";
import { readCuts } from "./read-cuts";

// Between two columns: wide enough that nothing that stands out of one reaches the next.
const APART = 1000;

export type SheetRuler = {
  measure: (copy: PrintedCopy, box: SheetBox, page: { own: PageMargins | null; textWidthMm: number; joined?: boolean }) => Promise<{ breaks: SheetBreak[]; cuts: SheetCut[]; pages: number }>;
  destroy: () => void;
};

// Finds where the pages of a printed document start with what the PDF is made with: its own HTML and styles, the same functions for its lines (html-to-pdf.ts), and the browser's own cutting, which is one for columns and
// pages. The text is laid out unseen, in columns as wide and high as the printed page. In Chrome the pages are those of the PDF. One place is known
// where they are not: a table row whose words end within a few pixels of the end of the page can have a line more or less on it than in print (3 of 90 made-up documents). Another browser cuts nearly the same.
export function makeSheetRuler(): SheetRuler {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = "all:initial;position:fixed;left:0;top:0;width:0;height:0;overflow:hidden;visibility:hidden;contain:strict;pointer-events:none;text-size-adjust:none";
  const root = host.attachShadow({ mode: "open" });
  document.body.append(host);
  return {
    destroy: () => host.remove(),
    measure: async ({ body, font, ownNumbers }, box, { own, textWidthMm, joined = false }) => {
      const style = document.createElement("style");
      style.textContent = pageStyles(body, font, own) + "body{text-rendering:geometricPrecision}";
      // Real elements of these names, which the printed styles speak of; a browser drops them from HTML in this place.
      const page = document.createElement("body");
      const main = document.createElement("main");
      main.innerHTML = body;
      // Margins of the page's own stand inside the text there, and a long word then breaks only when it would run off the paper.
      main.style.cssText = "display:block;width:" + textWidthMm + "mm" + (own ? ";padding:0 " + own.right + "mm 0 " + own.left + "mm" : "");
      page.append(main);
      root.replaceChildren(style, page);
      // Asks for the fonts the text uses.
      main.getBoundingClientRect();
      // A picture without a size has none until it is read.
      await Promise.all([document.fonts.ready, ...Array.from(main.querySelectorAll("img"), (image) => image.decode().catch(() => undefined))]);
      const cuts = readCuts(main, breakLongWords(main), ownNumbers);
      if (body.includes("--oak-over")) holdCellEnds(main);
      if (font !== "georgia") keepHeadings(main);
      if (body.includes(LOOK_PROPERTY + ":tab")) layOutTabs(main, true);
      const justify = typeof font === "string" ? undefined : font.justify;
      if (justify) layOutJustified(main, justify === "word2013");
      for (const block of main.querySelectorAll<HTMLElement>('[style*="break-before"]')) if (block.style.breakBefore === "page") block.style.breakBefore = "column";
      main.style.cssText = "display:block;width:" + box.textWidth + "px;height:" + box.textHeight + "px;column-width:" + box.textWidth + "px;column-gap:" + APART + "px;column-fill:auto";
      const { left, top } = main.getBoundingClientRect();
      if (joined) cuts.push(...readCells(main));
      const found = readBreaks(main, { left, top, step: box.textWidth + APART, ownNumbers });
      root.replaceChildren();
      return { ...found, cuts };
    },
  };
}
