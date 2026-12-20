import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { sectionEntryCounts } from "./section-entry-counts";
import type { PublicFormField } from "./public-form-view";

// The default of a question inside a repeating section for every entry it has: one slot each, so entry 2 starts with the default as
// entry 1 does. The entries are counted from the saved answers (a fresh page, or a section with no list yet, shows its minimum, at least
// one). A default that is already a list is left alone. Returns a copy.
export function spreadSectionDefaults(fields: readonly PublicFormField[], defaults: Record<string, unknown>, saved: Record<string, unknown>): Record<string, unknown> {
  const out = { ...defaults };
  const counts = sectionEntryCounts(fields, saved);
  for (const section of readRepeatSections(fields)) {
    for (const member of section.fields) {
      const value = out[member.key];
      if (typeof value !== "string") continue;
      out[member.key] = Array.from({ length: counts.get(member.key) ?? Math.max(1, section.settings.minItems) }, () => value);
    }
  }
  return out;
}
