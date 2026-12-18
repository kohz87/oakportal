export interface FitColumn {
  key: string;
  label: string;
  px: number;
  keep?: boolean;
  /** A text column's share of the width, in a table with set column widths. */
  weight?: number;
}

/**
 * The keys of the columns to hide so that the rest fit the available width in px. Columns named in hideFirst go first (in that
 * order), then the others from the last column to the first; keys in last (just ticked by the person) go after all the others.
 * A kept column is never hidden. Returns [] when nothing is
 * measured yet (available 0) or everything fits; when the candidates run out, returns all of them (the table then scrolls).
 */
export function columnsToHide(available: number, columns: readonly FitColumn[], extraPx: number, hideFirst: readonly string[] = [], last: readonly string[] = []): string[] {
  let need = extraPx + columns.reduce((sum, column) => sum + column.px, 0);
  if (available <= 0 || need <= available) return [];
  const byKey = new Map(columns.filter((column) => !column.keep).map((column) => [column.key, column]));
  const order: string[] = [];
  for (const key of hideFirst) if (byKey.has(key) && !order.includes(key)) order.push(key);
  for (let i = columns.length - 1; i >= 0; i--) {
    const key = columns[i].key;
    if (byKey.has(key) && !order.includes(key)) order.push(key);
  }
  const hidden: string[] = [];
  for (const key of [...order.filter((k) => !last.includes(k)), ...order.filter((k) => last.includes(k))]) {
    if (need <= available) break;
    need -= byKey.get(key)?.px ?? 0;
    hidden.push(key);
  }
  return hidden;
}
