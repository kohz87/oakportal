// The total of a record of per-dataset counts (a stored Json, so anything that is not a number counts as 0).
export function sumAcraCounts(counts: Record<string, unknown>): number {
  return Object.values(counts).reduce<number>((sum, count) => sum + (typeof count === "number" ? count : 0), 0);
}
