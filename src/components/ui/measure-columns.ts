import { SELECT_COLUMN_KEY } from "./fixed-column-widths";
import type { ColumnPercents } from "./resize-columns";

export interface MeasuredColumns {
  /** every drawn header cell with a data-col, as a percent of the table's width */
  widths: ColumnPercents;
  /** the resizable ones among them, left to right */
  order: string[];
  /** each resizable column's minimum, as a percent */
  mins: ColumnPercents;
  /** the table's width in px */
  totalPx: number;
}

// A column cannot go narrower than this many px, whatever its own CSS says.
const MIN_PX = 64;

// Reads the drawn header cells of a table. Hidden cells (ScrollBox or phone cards) are left out; the tick-box column,
// the actions columns (act, action, actions) and a column with no label cannot be resized.
export function measureColumns(table: HTMLTableElement): MeasuredColumns {
  const totalPx = table.getBoundingClientRect().width;
  if (totalPx <= 0) return { widths: {}, order: [], mins: {}, totalPx: 0 };
  const toPercent = (px: number) => Math.round((px / totalPx) * 100000) / 1000;
  const widths: Record<string, number> = {};
  const mins: Record<string, number> = {};
  const order: string[] = [];
  const cells = Array.from(table.tHead?.rows[0]?.cells ?? []) as HTMLTableCellElement[];
  for (const th of cells) {
    const key = th.dataset.col;
    if (!key || getComputedStyle(th).display === "none") continue;
    widths[key] = toPercent(th.getBoundingClientRect().width);
    const resizable = key !== SELECT_COLUMN_KEY && key !== "action" && key !== "actions" && !th.classList.contains("act") && (th.textContent ?? "").trim() !== "";
    if (!resizable) continue;
    mins[key] = toPercent(Math.max(MIN_PX, parseFloat(getComputedStyle(th).minWidth) || 0));
    order.push(key);
  }
  return { widths, order, mins, totalPx };
}
