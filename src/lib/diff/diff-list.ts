export type DiffStep = { kind: "same" | "added" | "removed"; before: number; after: number };

// The most differences looked for. Past it the middle is given as all removed, then all added: right, only less fine. It bounds the work
// and the memory (limit squared) for two long texts that have nothing in common.
const MAX_EDITS = 1000;

// The shortest way from one list to another (Myers), as steps in order: same (both indexes), removed (an index of a) or added (an
// index of b). The other index of a removed or added step is where the other list has got to. Items are compared with ===.
export function diffList(a: readonly string[], b: readonly string[], maxEdits: number = MAX_EDITS): DiffStep[] {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const n = endA - start;
  const m = endB - start;
  const limit = Math.min(n + m, maxEdits);
  // reach[k + limit + 1]: the furthest point in a on diagonal k (index in a minus index in b). One copy is kept per number of edits.
  const reach = new Int32Array(2 * limit + 3);
  const trail: Int32Array[] = [];
  let found = n + m === 0;
  for (let edits = 0; !found && edits <= limit; edits++) {
    trail.push(reach.slice(limit + 1 - edits, limit + 2 + edits));
    for (let k = -edits; k <= edits; k += 2) {
      const down = k === -edits || (k !== edits && reach[k + limit]! < reach[k + limit + 2]!);
      let x = down ? reach[k + limit + 2]! : reach[k + limit]! + 1;
      while (x < n && x - k < m && a[start + x] === b[start + x - k]) x++;
      reach[k + limit + 1] = x;
      if (x >= n && x - k >= m) {
        found = true;
        break;
      }
    }
  }
  const middle: DiffStep[] = [];
  let x = n;
  let y = m;
  if (found) {
    for (let edits = trail.length - 1; edits > 0; edits--) {
      // What the round before this one reached: trail[edits] holds diagonals -edits to edits as they were before the round.
      const before = trail[edits]!;
      const at = (k: number) => before[k + edits]!;
      const k = x - y;
      const down = k === -edits || (k !== edits && at(k - 1) < at(k + 1));
      const fromX = down ? at(k + 1) : at(k - 1);
      const fromY = fromX - (down ? k + 1 : k - 1);
      const landed = down ? fromX : fromX + 1;
      while (x > landed) middle.push({ kind: "same", before: start + --x, after: start + --y });
      middle.push({ kind: down ? "added" : "removed", before: start + fromX, after: start + fromY });
      x = fromX;
      y = fromY;
    }
    while (x > 0) middle.push({ kind: "same", before: start + --x, after: start + --y });
  } else {
    while (y > 0) middle.push({ kind: "added", before: start + n, after: start + --y });
    while (x > 0) middle.push({ kind: "removed", before: start + --x, after: start });
  }
  const same = (index: number, other: number): DiffStep => ({ kind: "same", before: index, after: other });
  return [
    ...Array.from({ length: start }, (_, index) => same(index, index)),
    ...middle.reverse(),
    ...Array.from({ length: a.length - endA }, (_, index) => same(endA + index, endB + index)),
  ];
}
