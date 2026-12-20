import type { FormField } from "@/generated/prisma/client";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";

// The title of the repeating section that holds a question (its start marker's label), or null outside any section.
// A blank label reads as "Repeating section". The markers themselves are not inside a section.
export function sectionTitleOf(field: { id: string }, all: readonly FormField[]): string | null {
  const section = readRepeatSections(all).find((candidate) => candidate.fields.some((member) => member.id === field.id));
  if (!section) return null;
  const label = section.start.label?.trim();
  return label ? label : "Repeating section";
}
