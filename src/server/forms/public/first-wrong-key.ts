import { entryFieldKey } from "@/server/forms/repeat/entry-field-key";
import { ENTRY_HARD_MAX } from "@/server/forms/repeat/entry-hard-max";
import type { PublicItem } from "./group-public-fields";

// The first question, in the order the page shows them, that has an error: a section's own line first, then its entries one
// by one (an entry's key is "key#n"). Null when nothing is wrong.
export function firstWrongKey(items: readonly PublicItem[], errors: Record<string, string>): string | null {
  for (const item of items) {
    if (item.kind === "field") {
      if (errors[item.field.key]) return item.field.key;
      continue;
    }
    const { section } = item;
    if (errors[section.start.key]) return section.start.key;
    for (let entry = 0; entry < ENTRY_HARD_MAX; entry++) {
      for (const member of section.fields) {
        const key = entryFieldKey(member.key, entry);
        if (errors[key]) return key;
      }
    }
  }
  return null;
}
