import { entryFieldKey } from "@/server/forms/repeat/entry-field-key";
import { isRepeatUnsupported } from "@/server/forms/repeat/is-repeat-unsupported";
import type { RepeatSection } from "@/server/forms/repeat/repeat-types";
import { readPostedValue } from "./read-posted-value";
import { postedEntryCount } from "./posted-entry-count";
import type { PublicFormField } from "./public-form-view";
import { isStaticField } from "./static-field-types";

// The entries posted for each repeating section: one slot per entry, in order, for every question that can be answered

export function readRepeatAnswers(form: FormData, sections: readonly RepeatSection<PublicFormField>[]): Record<string, unknown[]> {
  const answers: Record<string, unknown[]> = {};
  for (const section of sections) {
    const count = postedEntryCount(form, section);
    if (count === null) continue;
    for (const member of section.fields) {
      if (isStaticField(member.type) || isRepeatUnsupported(member.type) || member.isReadOnly) continue;
      const slots: unknown[] = [];
      for (let entry = 0; entry < count; entry++) {
        slots.push(readPostedValue(form, { ...member, key: entryFieldKey(member.key, entry) }));
      }
      answers[member.key] = slots;
    }
  }
  return answers;
}
