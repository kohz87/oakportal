// Moves one row from one position to another. A position out of range gives a copy unchanged. The input is not changed.
export function moveOptionRow<T>(rows: readonly T[], from: number, to: number): T[] {
  const copy = [...rows];
  if (from < 0 || from >= copy.length || to < 0 || to >= copy.length) return copy;
  const [moved] = copy.splice(from, 1);
  if (moved === undefined) return copy;
  copy.splice(to, 0, moved);
  return copy;
}
