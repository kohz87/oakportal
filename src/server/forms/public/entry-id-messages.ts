import { countEntries } from "@/server/forms/repeat/count-entries";
import { entryFieldKey } from "@/server/forms/repeat/entry-field-key";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { clearedIdMessage } from "./cleared-id-message";
import type { PublicFormField } from "./public-form-view";

// The reason each refused ID number inside a repeating section was refused, filed under that person's own key ("ID#1"). A marker
// from before reasons were kept has none, so it is left out and the page says the general line. Never reads or returns an ID number.
export function entryIdMessages(fields: readonly PublicFormField[], answers: Record<string, unknown>): Record<string, string> {
  const messages: Record<string, string> = {};
  for (const section of readRepeatSections(fields)) {
    const entries = countEntries(section, answers);
    for (const member of section.fields) {
      if (!member.isIdNumber || !Array.isArray(answers[member.key])) continue;
      const slots = answers[member.key] as unknown[];
      for (let entry = 0; entry < entries; entry += 1) {
        const message = clearedIdMessage(slots[entry]);
        if (message) messages[entryFieldKey(member.key, entry)] = message;
      }
    }
  }
  return messages;
}
