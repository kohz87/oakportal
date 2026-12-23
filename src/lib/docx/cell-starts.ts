import type { Element } from "domhandler";
import { spanOf } from "./span-of";

// The column each cell of a table starts in, row by row. A cell that reaches down from a row above takes its columns in every row it reaches.
export function cellStarts(rows: readonly (readonly Element[])[]): number[][] {
  // For each column, up to which row a cell from above has it.
  const taken: number[] = [];
  return rows.map((cells, row) => {
    let at = 0;
    return cells.map((cell) => {
      while ((taken[at] ?? 0) > row) at++;
      const start = at;
      for (; at < start + spanOf(cell.attribs.colspan); at++) taken[at] = row + spanOf(cell.attribs.rowspan);
      return start;
    });
  });
}
