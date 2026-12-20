import { blankEntryValue } from "./blank-entry-value";
import { countEntries } from "./count-entries";
import { pruneEntryAnswers } from "./prune-entry-answers";
import type { RepeatSection } from "./repeat-types";

// The answers with the slots a question's own rule hides in an entry emptied, for judging the rules of questions outside the section:
// a value left in a hidden slot must not make an outside question show. Returns a copy, never the input.
export function blankHiddenEntries(sections: readonly RepeatSection[], answers: Record<string, unknown>): Record<string, unknown> {
  const judged: Record<string, unknown> = { ...answers };
  for (const section of sections) {
    const entries = countEntries(section, answers);
    if (entries === 0) continue;
    const { hidden } = pruneEntryAnswers(section, answers, entries);
    for (const member of section.fields) {
      const column = judged[member.key];
      if (!Array.isArray(column)) continue;
      const next = [...column];
      for (let entry = 0; entry < next.length; entry += 1) {
        if (hidden.has(member.key + "#" + entry)) next[entry] = blankEntryValue(member.type);
      }
      judged[member.key] = next;
    }
  }
  return judged;
}
