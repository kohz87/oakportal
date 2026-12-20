import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import type { SectionField } from "@/server/forms/repeat/repeat-types";

// For each question inside a repeating section, how many entries the answers hold: the longest slot list among the section's
// questions. Null when none holds a list yet (a fresh page, where a plain value is the first entry's). Questions outside a section are not listed.
export function sectionEntryCounts(fields: readonly SectionField[], answers: Readonly<Record<string, unknown>>): Map<string, number | null> {
  const counts = new Map<string, number | null>();
  for (const section of readRepeatSections(fields)) {
    const lists = section.fields.map((member) => answers[member.key]).filter(Array.isArray);
    const count = lists.length === 0 ? null : Math.max(...lists.map((list) => list.length));
    for (const member of section.fields) counts.set(member.key, count);
  }
  return counts;
}
