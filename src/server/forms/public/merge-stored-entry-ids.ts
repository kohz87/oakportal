import { countEntries } from "@/server/forms/repeat/count-entries";
import { isRepeatUnsupported } from "@/server/forms/repeat/is-repeat-unsupported";
import { readEntryValue } from "@/server/forms/repeat/read-entry-value";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import type { PublicFormField } from "./public-form-view";
import { isStaticField } from "./static-field-types";
import { decryptStoredSlot } from "./decrypt-stored-slot";

// Restores blank repeating ID-number slots from encrypted draft storage so submit can validate and re-encrypt them.
export function mergeStoredEntryIds(
  fields: readonly PublicFormField[],
  submitted: Record<string, unknown>,
  stored: Record<string, unknown> | null,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...submitted };
  if (stored === null) return merged;

  for (const section of readRepeatSections(fields)) {
    const answerable = section.fields.filter((member) => !isStaticField(member.type) && !isRepeatUnsupported(member.type));
    const idMembers = answerable.filter((member) => member.isIdNumber);
    if (idMembers.length === 0) continue;

    const hasSubmitted = answerable.some((member) => Object.hasOwn(submitted, member.key));
    const count = hasSubmitted ? countEntries(section, submitted) : countEntries(section, stored);
    if (count === 0) continue;

    for (const member of idMembers) {
      const slots: string[] = [];
      for (let entry = 0; entry < count; entry += 1) {
        const typed = readEntryValue(member.type, submitted[member.key], entry);
        if (typeof typed === "string" && typed.trim() !== "") {
          slots.push(typed);
          continue;
        }
        slots.push(decryptStoredSlot(readEntryValue(member.type, stored[member.key], entry)));
      }
      merged[member.key] = slots;
    }
  }

  return merged;
}
