import { countEntries } from "@/server/forms/repeat/count-entries";
import { membersHiddenInAllEntries } from "@/server/forms/repeat/members-hidden-in-all-entries";
import { pruneEntryAnswers } from "@/server/forms/repeat/prune-entry-answers";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import type { RuleField } from "@/server/forms/rules/prune-hidden-answers";

// The hidden keys as the stop check must read them. pruneHiddenAnswers leaves the questions inside a repeating section alone (each
// person has their own answers), so a notice in a section would always count as showing. Here a section question that every person's
// answers hide is added; one that shows for any person stays out, so that person's notice stops the form.
export function hiddenForStops(fields: readonly RuleField[], answers: Record<string, unknown>, hidden: ReadonlySet<string>): Set<string> {
  const result = new Set(hidden);
  for (const section of readRepeatSections(fields)) {
    if (result.has(section.start.key)) continue;
    const entries = countEntries(section, answers);
    const { hidden: hiddenEntries } = pruneEntryAnswers(section, answers, entries);
    for (const key of membersHiddenInAllEntries(section.fields, hiddenEntries, entries)) result.add(key);
  }
  return result;
}
