import type { OpenPoints } from "@/lib/live-doc/open-points";

// The short count beside Back: how much is still open in the documents (documentOpen: every orange field, every reference to a section that is off, and whatever else each needs), and how many nobody
// looked at. With nothing of that they are complete.
export function beforeGenerateText({ documents, open, unopened }: { documents: number; open: readonly OpenPoints[]; unopened: number }): string {
  const sum = (count: (one: OpenPoints) => number) => open.reduce((all, one) => all + count(one), 0);
  const blanks = sum((one) => one.blanks);
  const all = blanks + sum((one) => one.deadRefs + one.needs.length);
  const left = [...(all > 0 ? [all + (all === blanks ? " to fill in" : " to settle")] : []), ...(unopened > 0 ? [unopened + " not opened"] : [])];
  if (left.length > 0) return left.join(", ");
  return documents === 1 ? "The document is complete." : documents === 2 ? "Both documents are complete." : "All " + documents + " documents are complete.";
}
