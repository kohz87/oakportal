// Cuts a list read with one extra row (cap + 1) down to the cap, and says whether the cap cut anything off.
export function capTaskMatches<T>(rows: readonly T[], cap: number): { rows: T[]; capped: boolean } {
  return rows.length > cap ? { rows: rows.slice(0, cap), capped: true } : { rows: [...rows], capped: false };
}
