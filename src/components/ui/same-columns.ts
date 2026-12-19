import type { ColumnPercents } from "./resize-columns";

// True when the widths are for exactly the columns now drawn. A column that came or went since (the Columns chooser, "Show all
// columns", select mode, a wider window) means the widths no longer add up to the table, so they must not be applied.
export function sameColumns(widths: ColumnPercents, drawn: ColumnPercents): boolean {
  const saved = Object.keys(widths);
  return saved.length === Object.keys(drawn).length && saved.every((key) => key in drawn);
}
