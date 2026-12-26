// What stands in the text where a question had its place that is not asked any more and had no answer: "[Bank name: fill in]". A document with one is not complete (open-points.ts).
export function gapText(label: string): string {
  return "[" + label.replace(/[[\]\n]/g, " ").trim() + ": fill in]";
}
