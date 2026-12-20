import type { PublicFormField } from "./public-form-view";

// The answer a question starts with: the choice (or choices) the form marks as preselected, or null when nothing is.
export function defaultAnswerOf(field: PublicFormField): string | string[] | null {
  if (field.isReadOnly) return null;
  if (field.type === "SINGLE_CHOICE" || field.type === "DROPDOWN") {
    return field.options.find((option) => option.defaultSelected === true)?.value ?? null;
  }
  if (field.type === "MULTIPLE_CHOICE") {
    const picked = field.options.filter((option) => option.defaultSelected === true || option.requiredSelected === true).map((option) => option.value);
    return picked.length > 0 ? picked : null;
  }
  return null;
}
