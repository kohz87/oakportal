import { countNoun } from "@/lib/labels/count-noun";
import type { DocumentState } from "./document-state";

// How all documents of the batch stand together, in one line: "4 documents: 1 cannot be made yet, 2 with something to fill in, 1 complete".
export function overviewText(states: readonly DocumentState[]): string {
  const said = [
    ["stopped", "cannot be made yet"],
    ["lost", "with wording to look at"],
    ["failed", "could not be read"],
    ["todo", "to fill in"],
    ["new", "not opened yet"],
    ["reading", "being checked"],
    ["done", "complete"],
  ] as const;
  const parts = said.flatMap(([kind, words]) => {
    const count = states.filter((one) => one.kind === kind).length;
    return count > 0 ? [count + " " + words] : [];
  });
  return countNoun(states.length, "document") + ": " + parts.join(", ");
}
