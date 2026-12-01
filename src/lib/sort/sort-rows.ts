import { compareValues } from "./compare-values";
import type { SortState } from "./sort-types";

// A new array of the rows in the sort's order. Empty values (nothing, "" ) go last in both directions, and rows that tie keep their
// order. Without a sort the rows come back as they are (still a copy). valueOf gives the value a row has under a sort key.
export function sortRows<T>(rows: readonly T[], sort: SortState | undefined, valueOf: (row: T, key: string) => unknown): T[] {
  if (!sort) return [...rows];
  const sign = sort.dir === "desc" ? -1 : 1;
  const keyed = rows.map((row, index) => ({ row, index, value: valueOf(row, sort.key) }));
  keyed.sort((p, q) => {
    const pEmpty = p.value === null || p.value === undefined || p.value === "";
    const qEmpty = q.value === null || q.value === undefined || q.value === "";
    if (pEmpty || qEmpty) return pEmpty === qEmpty ? p.index - q.index : pEmpty ? 1 : -1;
    return sign * compareValues(p.value, q.value) || p.index - q.index;
  });
  return keyed.map((entry) => entry.row);
}
