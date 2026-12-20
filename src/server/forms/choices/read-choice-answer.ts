import type { ChoiceAnswerEntry } from "./choice-answer-types";
import { readOneChoiceEntry } from "./read-one-choice-entry";

// Reads a stored or posted choice answer into entries. Never throws and never changes its input. Nested picks are read
// as deep as they were stored, the way Oakcloud reads them.
export function readChoiceAnswer(raw: unknown): ChoiceAnswerEntry[] {
  if (!Array.isArray(raw)) {
    const entry = readOneChoiceEntry(raw);
    return entry ? [entry] : [];
  }
  const entries: ChoiceAnswerEntry[] = [];
  for (const item of raw) {
    const entry = readOneChoiceEntry(item);
    if (entry) entries.push(entry);
  }
  return entries;
}
