// Puts rows whose own label contains the typed text before rows that matched only on a side field (address, officer, email),
// keeping the existing order inside each group. Without this, forty clients sharing "1 Kopi Lane" bury "Kopi Lane Holdings".
export function rankPaletteMatches<T>(rows: readonly T[], labelOf: (row: T) => string, query: string): T[] {
  const needle = query.trim().toLowerCase();
  const own = (row: T) => labelOf(row).toLowerCase().includes(needle);
  return [...rows.filter(own), ...rows.filter((row) => !own(row))];
}
