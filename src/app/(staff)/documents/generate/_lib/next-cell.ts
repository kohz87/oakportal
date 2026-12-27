// Where an arrow key, Home or End leads from one cell of the overview (at) to another; columns: 1 for a list. Null for any other key.
export function nextCell(key: string, { at, count, columns }: { at: number; count: number; columns: number }): number | null {
  const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[key];
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  if (step === undefined) return null;
  const next = at + step;
  return next < 0 || next >= count ? at : next;
}
