import type { FormField } from "@/generated/prisma/client";
import { canNameRespondent, NEVER_NAMES } from "@/server/forms/can-name-respondent";
import { isIdNumberField } from "@/server/forms/is-id-number-field";
import { plainLabel } from "@/server/forms/plain-label";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";

// The questions the "Respondent name" card lists, in form order. One refused only because it counts as an ID number is listed as
// blocked, so staff can see why it cannot be chosen; files, signatures, repeated questions and the like are left out.
export function respondentNameQuestions(fields: readonly FormField[]): { key: string; label: string; blocked?: true }[] {
  const inSection = new Set(readRepeatSections(fields).flatMap((section) => section.fields.map((member) => member.key)));
  return fields.flatMap((field) => {
    const question = { key: field.key, label: plainLabel(field.label) };
    if (canNameRespondent(field, inSection.has(field.key))) return [question];
    return !inSection.has(field.key) && !NEVER_NAMES.has(field.type) && isIdNumberField(field) ? [{ ...question, blocked: true as const }] : [];
  });
}
