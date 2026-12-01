import { isFixedWidth, type ColumnWidthMap } from "./column-width-kind";

const REM = 16;
// Smallest width a text column is given before it is too clipped to read (about fourteen letters and an ellipsis).
const TEXT_MIN = 120;
const SELECT_PX = 56;
const ACTIONS_PX = 104;
// The page's content is its screen width less the side dock and margins, and stops growing at this width.
const CHROME = 194;
const CONTENT_MAX = 1526;
// Tables are laid out as tables from this screen width up; below it each row stacks as a card.
const TABLE_FROM = 901;

/**
 * The width a table needs on a desktop screen: its fixed columns (pills, dates, amounts, which never clip), the select and
 * actions columns, and a minimum for each text column. Returns that width in px when the table does not fit its card at the
 * narrowest desktop width (the table then sits in a ScrollBox, which shows it as cards whenever the box is narrower than this), or undefined when it
 * fits at every desktop width. reservePx is what sits beside the table (a side card).
 */
export function tableScrollWidth(columnKeys: readonly string[], widths: ColumnWidthMap, hasActions: boolean, reservePx = 0): number | undefined {
  let need = hasActions ? ACTIONS_PX : 0;
  for (const key of columnKeys) {
    if (key === "select") need += SELECT_PX;
    else if (isFixedWidth(key, widths)) need += Number.parseFloat(String(widths[key])) * REM;
    else need += TEXT_MIN;
  }
  return Math.min(TABLE_FROM - CHROME, CONTENT_MAX) - reservePx >= need ? undefined : Math.ceil(need);
}
