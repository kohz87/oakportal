// Index of the delimiter that closes an emphasis run opened just before "from", or -1. Search failures are remembered in
// failedFrom (delimiter -> first position that had no closer), so a long run of unmatched "*" or "_" is scanned once, not
// once per opener.
export function findMarkdownEmphasisEnd(s: string, from: number, delim: string, failedFrom: Record<string, number>): number {
  const known = failedFrom[delim];
  if (known !== undefined && from >= known) return -1;
  const ch = delim[0];
  for (let j = from; j < s.length; ) {
    if (s[j] === "\\") {
      j += 2;
      continue;
    }
    if (s[j] !== ch) {
      j++;
      continue;
    }
    let run = 0;
    while (s[j + run] === ch) run++;
    // A single "*" closes only a lone star (a pair is bold inside the italics); "**" closes a run of two or more.
    const fits = delim.length === 1 ? run === 1 : run >= 2;
    const flushLeft = j > from && !/\s/.test(s[j - 1]);
    // "_" inside a word (snake_case) never closes.
    const wordEdge = ch === "*" || !/[A-Za-z0-9]/.test(s[j + delim.length] ?? "");
    if (fits && flushLeft && wordEdge) return j;
    j += run;
  }
  failedFrom[delim] = Math.min(known ?? from, from);
  return -1;
}
