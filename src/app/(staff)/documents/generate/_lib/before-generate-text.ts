import { countNoun } from "@/lib/labels/count-noun";
import type { OpenPoints } from "@/lib/live-doc/open-points";

// The line beside Generate: what somebody should know of the documents before they are made: what is still open in each (documentOpen), and how many nobody looked at. With nothing of that they are complete.
export function beforeGenerateText({ documents, open, unopened }: { documents: number; open: readonly OpenPoints[]; unopened: number }): string {
  const sum = (count: (one: OpenPoints) => number) => open.reduce((all, one) => all + count(one), 0);
  const [blanks, refs, needs] = [sum((one) => one.blanks), sum((one) => one.deadRefs), sum((one) => one.needs.length)];
  const left = [
    ...(blanks > 0 ? [countNoun(blanks, "orange field") + " still to fill in"] : []),
    ...(refs > 0 ? [countNoun(refs, "reference") + " to a section that is off"] : []),
    ...(needs > 0 ? [countNoun(needs, "thing") + " still to settle"] : []),
    ...(unopened > 0 ? [countNoun(unopened, "document") + " not opened yet"] : []),
  ];
  if (left.length > 0) return left.join(", ") + ".";
  return documents === 1 ? "The document is complete." : documents === 2 ? "Both documents are complete." : "All " + documents + " documents are complete.";
}
