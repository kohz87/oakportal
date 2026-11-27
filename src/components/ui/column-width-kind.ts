import { SELECT_COLUMN_KEY } from "./fixed-column-widths";

/** Column widths by key: a number is a text column's weight, a string (such as "7.5rem") a fixed column's minimum width. */
export type ColumnWidthMap = Readonly<Record<string, number | string>>;

// Fixed columns (select, pills, dates, amounts) hold their width; the others are text and share what is left.
export function isFixedWidth(key: string, widths: ColumnWidthMap): boolean {
  return key === SELECT_COLUMN_KEY || typeof widths[key] === "string";
}
