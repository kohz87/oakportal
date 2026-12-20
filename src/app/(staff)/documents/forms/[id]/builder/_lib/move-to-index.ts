// Moves the item at from to position to and returns a new list; the input is not changed. The target is clamped to the list,
// and a from outside the list gives back a copy in the same order.
export function moveToIndex<T>(items: readonly T[], from: number, to: number): T[] {
  const copy = [...items];
  if (!Number.isInteger(from) || from < 0 || from >= copy.length) return copy;
  const target = Math.min(Math.max(Math.trunc(to) || 0, 0), copy.length - 1);
  const [moved] = copy.splice(from, 1);
  copy.splice(target, 0, moved);
  return copy;
}
