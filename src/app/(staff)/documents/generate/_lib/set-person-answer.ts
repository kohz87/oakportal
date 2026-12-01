import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";

// The answers with one person's answer to one question set (a blank answer removes it), leaving the rest as they were.
export function setPersonAnswer(
  all: Readonly<Record<string, OakDocPersonAnswers>>,
  at: { companyId: string; section: string; personKey: string; fieldKey: string },
  value: string,
): Record<string, OakDocPersonAnswers> {
  const company = all[at.companyId] ?? {};
  const section = company[at.section] ?? {};
  const person = { ...(section[at.personKey] ?? {}) };
  if (value === "") delete person[at.fieldKey];
  else person[at.fieldKey] = value;
  return { ...all, [at.companyId]: { ...company, [at.section]: { ...section, [at.personKey]: person } } };
}
