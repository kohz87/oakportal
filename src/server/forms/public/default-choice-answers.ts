// The answers a client starts with on a fresh page: the choices the form marks as preselected. A read-only question and a
// question with nothing preselected are left out.
import type { PublicFormField } from "@/server/forms/public/public-form-view";

export function defaultChoiceAnswers(fields: readonly PublicFormField[]): Record<string, string | string[]> {
  const answers: Record<string, string | string[]> = {};
  for (const field of fields) {
    if (field.isReadOnly) continue;
    if (field.type === "SINGLE_CHOICE" || field.type === "DROPDOWN") {
      const picked = field.options.find((option) => option.defaultSelected === true);
      if (picked) answers[field.key] = picked.value;
    } else if (field.type === "MULTIPLE_CHOICE") {
      const picked = field.options
        .filter((option) => option.defaultSelected === true || option.requiredSelected === true)
        .map((option) => option.value);
      if (picked.length > 0) answers[field.key] = picked;
    }
  }
  return answers;
}
