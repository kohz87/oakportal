import type { DocumentState } from "./document-state";

const WORDS = [
  ["stopped", "cannot be made yet"],
  ["lost", "with wording to look at"],
  ["failed", "could not be read"],
  ["todo", "to fill in"],
  ["changed", "changed since you looked"],
  ["new", "not opened yet"],
  ["reading", "being checked"],
  ["done", "complete"],
] as const;

// How many documents of the batch stand how, in words: the one count behind the line of the overview and the bar beside Generate, so that both say the same words and numbers.
export function stateCounts(states: readonly DocumentState[]): { kind: DocumentState["kind"]; said: string }[] {
  return WORDS.flatMap(([kind, words]) => {
    const count = states.filter((one) => one.kind === kind).length;
    return count > 0 ? [{ kind, said: count + " " + words }] : [];
  });
}
