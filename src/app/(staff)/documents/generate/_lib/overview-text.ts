import { countNoun } from "@/lib/labels/count-noun";
import type { DocumentState } from "./document-state";
import { stateCounts } from "./state-counts";

// How all documents of the batch stand together, in one line: "4 documents: 1 cannot be made yet, 2 to fill in, 1 complete".
export function overviewText(states: readonly DocumentState[]): string {
  return countNoun(states.length, "document") + ": " + stateCounts(states).map(({ said }) => said).join(", ");
}
