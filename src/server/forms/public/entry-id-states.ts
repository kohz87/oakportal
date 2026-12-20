import { countEntries } from "@/server/forms/repeat/count-entries";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { entryIdState, type EntryIdState } from "./entry-id-state";
import type { PublicFormField } from "./public-form-view";

// For each ID number question inside a repeating section: what the draft holds for each entry. The page needs only this, never the ID.
export function entryIdStates(fields: readonly PublicFormField[], answers: Record<string, unknown>): Record<string, EntryIdState[]> {
  const states: Record<string, EntryIdState[]> = {};
  for (const section of readRepeatSections(fields)) {
    const entries = countEntries(section, answers);
    for (const member of section.fields) if (member.isIdNumber) states[member.key] = entryIdState(answers[member.key], entries);
  }
  return states;
}
