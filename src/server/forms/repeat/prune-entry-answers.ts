import { pruneHiddenAnswers } from "@/server/forms/rules/prune-hidden-answers";
import { entryContext } from "./entry-context";
import { entryFieldKey } from "./entry-field-key";
import type { RepeatSection } from "./repeat-types";

// Evaluates member visibility rules per entry via pruneHiddenAnswers and returns hidden keys as "key#entry".
export function pruneEntryAnswers(
  section: RepeatSection,
  answers: Record<string, unknown>,
  entries: number,
): { hidden: Set<string> } {
  const hidden = new Set<string>();
  for (let entry = 0; entry < entries; entry += 1) {
    const pruned = pruneHiddenAnswers(section.fields, entryContext(section, answers, entry));
    for (const key of pruned.hidden) hidden.add(entryFieldKey(key, entry));
  }
  return { hidden };
}
