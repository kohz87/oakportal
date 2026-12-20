// The answers a client starts with on a fresh page: the choices the form marks as preselected. A read-only question and a
// question with nothing preselected are left out. Inside a repeating section each entry up to the minimum starts with them.
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { answerableSectionMembers } from "./answerable-section-members";
import { defaultAnswerOf } from "./default-answer-of";
import type { PublicFormField } from "@/server/forms/public/public-form-view";

export function defaultChoiceAnswers(fields: readonly PublicFormField[]): Record<string, string | string[] | (string | string[])[]> {
  const answers: Record<string, string | string[] | (string | string[])[]> = {};
  const sections = readRepeatSections(fields);
  const inSection = new Set(sections.flatMap((section) => section.fields.map((member) => member.key)));
  for (const field of fields) {
    if (inSection.has(field.key)) continue;
    const picked = defaultAnswerOf(field);
    if (picked !== null) answers[field.key] = picked;
  }
  for (const section of sections) {
    for (const member of answerableSectionMembers(section)) {
      const picked = defaultAnswerOf(member);
      if (picked === null) continue;
      answers[member.key] = Array.from({ length: Math.max(1, section.settings.minItems) }, () => (Array.isArray(picked) ? [...picked] : picked));
    }
  }
  return answers;
}
