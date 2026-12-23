const CELL = ':is(td,th)[style*="--oak-over"]';
const KEPT = '[style*="break-after:avoid"]';

// The rules of a page with tables that print to the point as in Word (look-css.ts), in this order. The room by which the lines of a row print thicker than in Word is taken off it, so that a long table is as high as there; the editors
// have this rule too (templates.css). A cell may be cut after any line, as Word cuts it. The space under the last line of a cell stays on the page of that line (hold-cell-ends.ts). And a row whose first cell begins with a line kept with
// what follows is not cut and stays with the next row, as Word decides by that line for the whole row. Nothing for a page without such a table, which stays as it always was.
export function cellPageCss(bodyHtml: string): string {
  if (!bodyHtml.includes("--oak-over")) return "";
  return (
    CELL + '::after{content:"";display:block;margin-top:calc(-1*var(--oak-over))}' +
    CELL + '>*{orphans:1;widows:1}' +
    CELL + '[style*="--oak-end"]::after{height:var(--oak-end);margin-bottom:-1pt;break-inside:avoid;break-before:avoid}' +
    CELL + '[style*="--oak-end"]>:last-child{margin-bottom:0!important;break-after:avoid}' +
    "tr:has(>" + CELL + ":first-child>:first-child" + KEPT + "),tr:has(>" + CELL + ":first-child>:is(ul,ol):first-child>li:first-child>:first-child" + KEPT + "){break-after:avoid;break-inside:avoid}"
  );
}
