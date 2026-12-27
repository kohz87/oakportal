import type { DocumentState } from "./document-state";
import { stateCounts } from "./state-counts";

// How many of these documents still need something, in the words and numbers of the overview (stateCounts), or of one document alone what its tab would say. Null when all are complete.
export function stillOpenText(states: readonly DocumentState[]): string | null {
  const left = stateCounts(states).filter(({ kind }) => kind !== "done");
  return left.length === 0 ? null : states.length === 1 ? states[0]!.word : left.map(({ said }) => said).join(", ");
}
