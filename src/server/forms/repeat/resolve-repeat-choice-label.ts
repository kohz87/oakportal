import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";

// Resolves a dynamic repeat-dropdown stored value back to the respondent-visible name from the submitted snapshot.
export function resolveRepeatChoiceLabel(
  validation: unknown,
  value: unknown,
  answers: Record<string, unknown>,
): string | null {
  const rules = readFieldValidation(validation);
  const labelKey = rules.optionsFromRepeatFieldKey;
  if (!labelKey || typeof value !== "string" || value === "") return null;

  const labels = answers[labelKey];
  if (!Array.isArray(labels)) return null;
  const idKey = rules.optionsFromRepeatFieldIdKey;
  const ids = idKey && Array.isArray(answers[idKey]) ? (answers[idKey] as unknown[]) : [];

  let index = ids.indexOf(value);
  // "new-person:<n>" names the person by place: a person with an ID is offered this way too when the ID is an ID number (never stored here).
  const newPerson = /^new-person:(\d+)$/.exec(value);
  if (index < 0 && newPerson) index = Number(newPerson[1]);

  if (index < 0 || index >= labels.length) return null;
  const label = labels[index];
  return typeof label === "string" && label.trim() !== "" ? label.trim() : null;
}
