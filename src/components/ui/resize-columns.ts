// Widths in percent of the table's width, keyed by column key.
export type ColumnPercents = Readonly<Record<string, number>>;

// Moves the border between a column and its partner by delta percent. The partner is the next resizable column, or the
// previous one when the column is last. Both are clamped to their minimums, so the sum of all widths does not change.
// Returns the same object when nothing can move.
export function resizeColumns(
  widths: ColumnPercents,
  order: readonly string[],
  key: string,
  delta: number,
  mins: ColumnPercents,
): ColumnPercents {
  if (!Number.isFinite(delta) || delta === 0) return widths;
  const index = order.indexOf(key);
  if (index < 0) return widths;
  const partner = order[index + 1] ?? order[index - 1];
  if (partner === undefined) return widths;
  const round3 = (value: number) => Math.round(value * 1000) / 1000;
  const current = widths[key] ?? 0;
  const other = widths[partner] ?? 0;
  // A column already under its minimum (a saved width from a narrower screen) neither shrinks further nor is pushed up by a step.
  const room = Math.max(0, current - (mins[key] ?? 0));
  const spare = Math.max(0, other - (mins[partner] ?? 0));
  const grow = Math.max(-room, Math.min(spare, delta));
  if (grow === 0) return widths;
  return { ...widths, [key]: round3(current + grow), [partner]: round3(other - grow) };
}
