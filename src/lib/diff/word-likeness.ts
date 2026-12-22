// How much two texts share, from 0 (nothing) to 1 (the same pieces): twice the pieces they have in common over all their pieces.
// Takes the pieces without the spaces. Two texts with no pieces are alike.
export function wordLikeness(a: readonly string[], b: readonly string[]): number {
  if (a.length + b.length === 0) return 1;
  const left = new Map<string, number>();
  for (const piece of a) left.set(piece, (left.get(piece) ?? 0) + 1);
  let shared = 0;
  for (const piece of b) {
    const count = left.get(piece) ?? 0;
    if (count === 0) continue;
    shared++;
    left.set(piece, count - 1);
  }
  return (2 * shared) / (a.length + b.length);
}
