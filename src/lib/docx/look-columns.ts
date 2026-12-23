import type { Element } from "domhandler";
import { cellStarts } from "./cell-starts";
import { readStyle } from "./read-style";
import { spanOf } from "./span-of";

// How wide each column of a table is, in twips, from the cells that have a width of their own. Columns nobody gives one share what is left of total.
export function lookColumns(rows: readonly (readonly Element[])[], columns: number, total: number): number[] {
  const widths: (number | null)[] = Array.from({ length: columns }, () => null);
  const starts = cellStarts(rows);
  const known = rows.flatMap((cells, row) =>
    cells.map((cell, place) => {
      const { look } = readStyle(cell);
      return { at: starts[row]![place]!, span: spanOf(cell.attribs.colspan), width: look?.kind === "cell" && look.look.width !== undefined ? Math.round(look.look.width * 20) : null };
    }),
  );
  // The narrowest reach first: a cell over two columns tells the second one once the first is known.
  for (const { at, span, width } of known.sort((a, b) => a.span - b.span)) {
    const open = Array.from({ length: span }, (_, i) => at + i).filter((column) => widths[column] === null);
    if (width === null || open.length === 0) continue;
    const taken = Array.from({ length: span }, (_, i) => widths[at + i] ?? 0).reduce((sum, one) => sum + one, 0);
    for (const column of open) widths[column] = Math.max(20, Math.floor((width - taken) / open.length));
  }
  const left = total - widths.reduce<number>((sum, one) => sum + (one ?? 0), 0);
  const blank = widths.filter((one) => one === null).length;
  return widths.map((one) => one ?? Math.max(400, Math.floor(left / blank)));
}
