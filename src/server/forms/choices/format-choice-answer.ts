import { formatChoiceEntry } from "./format-choice-entry";
import { readChoiceAnswer } from "./read-choice-answer";
import type { ChoiceLabelNode } from "./choice-answer-types";

// The answer as people read it: "Label (detail; child, child)". Labels come from the options; a value with no option shows
// as stored. Top-level picks are joined with a semicolon, the way Oakcloud writes a multiple-choice answer.
export function formatChoiceAnswer(raw: unknown, options: readonly ChoiceLabelNode[] = []): string {
  return readChoiceAnswer(raw)
    .map((entry) => formatChoiceEntry(entry, options))
    .join("; ");
}
