// Where a dragged row goes, from the top and bottom of every row and where the pointer is: the place it has in the list after the move, and the row whose edge shows it.
export function dropPlace(rows: readonly { top: number; bottom: number }[], from: number, y: number): { index: number; row: number; edge: "above" | "below" } {
  const under = rows.findIndex(({ top, bottom }) => y < (top + bottom) / 2);
  const gap = under === -1 ? rows.length : under;
  const index = gap > from ? gap - 1 : gap;
  return gap === rows.length ? { index, row: rows.length - 1, edge: "below" } : { index, row: gap, edge: "above" };
}
