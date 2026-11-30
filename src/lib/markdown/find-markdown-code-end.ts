// Index of the backtick run of exactly "ticks" length at or after "from", or -1. Like the emphasis search, a miss is
// remembered per run length so repeated openers do not rescan the text.
export function findMarkdownCodeEnd(s: string, from: number, ticks: number, failedFrom: Record<number, number>): number {
  const known = failedFrom[ticks];
  if (known !== undefined && from >= known) return -1;
  let j = s.indexOf("`", from);
  while (j >= 0) {
    let run = 0;
    while (s[j + run] === "`") run++;
    if (run === ticks) return j;
    j = s.indexOf("`", j + run);
  }
  failedFrom[ticks] = Math.min(known ?? from, from);
  return -1;
}
