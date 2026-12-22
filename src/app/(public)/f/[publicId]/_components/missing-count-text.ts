// The line above the buttons when Continue finds questions to put right.
export function missingCountText(count: number): string {
  return count === 1 ? "1 question needs your attention." : count + " questions need your attention.";
}
