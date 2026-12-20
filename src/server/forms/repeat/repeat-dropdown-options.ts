import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { hasRoleEntry } from "./has-role-entry";

// Builds dynamic dropdown choices from a repeating section's name, id, kind and role answers.
export function repeatDropdownOptions(
  validation: unknown,
  answers: Record<string, unknown>,
): { value: string; label: string }[] | null {
  const rules = readFieldValidation(validation);
  const fieldKey = rules.optionsFromRepeatFieldKey;
  if (!fieldKey) return null;

  const rawNames = answers[fieldKey];
  const names = Array.isArray(rawNames)
    ? rawNames.map((item) => (typeof item === "string" ? item.trim() : ""))
    : typeof rawNames === "string"
      ? [rawNames.trim()]
      : [];

  const idKey = rules.optionsFromRepeatFieldIdKey;
  const ids = idKey && Array.isArray(answers[idKey]) ? (answers[idKey] as unknown[]) : [];
  const kindKey = rules.optionsFromRepeatKindKey;
  const kinds = kindKey && Array.isArray(answers[kindKey]) ? (answers[kindKey] as unknown[]) : [];
  const roleRows = rules.optionsFromRepeatRoleKeys.flatMap((key) =>
    Array.isArray(answers[key]) ? [answers[key] as unknown[]] : [],
  );

  const options: { value: string; label: string }[] = [];
  for (let i = 0; i < names.length; i += 1) {
    const name = names[i]!;
    if (!name) continue;
    if (kindKey && kinds[i] === "Corporate") continue;
    if (roleRows.length > 0 && !roleRows.some((row) => hasRoleEntry(row[i]))) continue;

    const rawId = ids[i];
    const value = typeof rawId === "string" && rawId.trim() !== "" ? rawId.trim() : `new-person:${i}`;
    options.push({ value, label: name });
  }
  return options;
}
