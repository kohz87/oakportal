import type { SheetSums } from "@/lib/templates/sheets/sum-sheets";
import { ROOM } from "./make-room";

// How far a mark round the words may stand out of the text above and below: the frame of a chosen block, the ground of a section.
const OUT = 10;

// The styles of one editor's sheets: the height of each room, the length of the text's box, and what of that box is seen. What is drawn behind a section would else run over the edges of the sheets and between them. names: of the
// rooms, in the order of the heights. page: the sheet as it prints, and tops: how far under the edge of its text each page after the first starts. from: where the box of the text starts on the paper.
export function sheetStyle(paper: string, names: readonly string[], { heights, sheets }: SheetSums, { from, top, width }: { from: number; top: number; width: number }, page: { width: number; height: number; top: number; textHeight: number; tops: readonly number[]; wides: readonly number[] }): string {
  const px = (value: number) => Math.round(value * 100) / 100;
  const last = sheets.at(-1)!;
  // Stronger than the page's own rules (sheets.css), which hold until the sheets are measured.
  const own = '.tpl-paper.oak-paper[data-sheets="' + paper + '"]';
  // At the sides up to the edge of the paper, which cuts by itself: a table may reach into a margin, as in the PDF.
  const side = Math.ceil(page.width);
  const seen = sheets.map((sheet, index) => {
    const [y, end] = [index === 0 ? -from : sheet.top + top - from - OUT, sheet.textEnd - from + OUT].map(px);
    return "M" + -side + " " + y + "H" + px(width + side) + "V" + end + "H" + -side + "Z";
  });
  const text = own + ' .ProseMirror{min-height:' + px(last.textEnd - from) + 'px;clip-path:path("' + seen.join("") + '")}' + own + "{min-height:" + px(last.top + last.height) + "px}";
  // On paper from the browser's own Print each sheet is a page: without room round it, and as high as Chrome makes one, in whole pixels. The room before a page is there its top margin.
  const high = Math.ceil(page.height - 0.01);
  const laid = sheets.map((_, index) => own + " .oak-sheet:nth-child(" + (index + 1) + "){top:" + index * high + "px!important;height:" + (high - 1) + "px!important}").join("");
  const starts = names.map((name, index) => "[" + ROOM + '="' + name + '"]{break-before:page;--oak-room:' + px(page.top + page.tops[index]!) + "px;--oak-wide:" + page.wides[index]! + "px}").join("");
  // The lines of a table that goes on run over the margins too: white lies on them there, under the letterhead. The closing line of a row may stand 2 px in the margin.
  const margins = own + " .oak-sheet::before{border-top-width:" + px(page.top - 2) + "px}" + own + " .oak-sheet::after{border-top-width:" + px(high - page.top - page.textHeight - 2) + "px}";
  const print = "@media print{@page{size:" + page.width + "px " + page.height + "px;margin:0}" + laid + margins + starts + own + "," + own + " .ProseMirror{min-height:0;clip-path:none}}";
  return text + names.map((name, index) => "[" + ROOM + '="' + name + '"]{--oak-room:' + px(heights[index]!) + "px}").join("") + print;
}
