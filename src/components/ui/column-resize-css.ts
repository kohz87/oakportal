import type { ColumnPercents } from "./resize-columns";

// Keys are code identifiers; anything else never reaches a style element.
const KEY = /^[A-Za-z0-9_-]+$/;

// The same WIDE breakpoint text hidden-column-css.ts uses. Phone cards keep their own layout, so no resize rule is written there.
const WIDE = "@media (min-width:768px) and (min-height:561px),(min-width:901px)";

/**
 * The CSS that pins one table's columns to the given percent widths, from the WIDE width up. Once any column is resized the
 * table is laid out with fixed widths, so the others do not move. Only child combinators are used, so a table nested in a
 * cell is never touched. !important: it replaces the widths ColumnWidths set inline on the col.
 */
export function columnResizeCss(boxId: string, widths: ColumnPercents | null): string {
  if (!widths) return "";
  const keys = Object.keys(widths).filter((key) => KEY.test(key));
  if (keys.length === 0) return "";
  const box = `[data-box="${boxId.replace(/["\\]/g, "")}"]>table`;
  const rules = keys.map((key) => {
    const percent = `${widths[key]!.toFixed(3)}%`;
    return `${box}>colgroup>col[data-col="${key}"],${box}>thead>tr>[data-col="${key}"]{width:${percent}!important;--col-w:${percent}!important}`;
  });
  return `${WIDE}{${box}{table-layout:fixed!important}${rules.join("")}}`;
}
