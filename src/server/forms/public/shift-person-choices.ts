import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";

// After an entry is removed: a dropdown fed by that section may hold "new-person:<n>", as one answer (outside the section) or one per entry
// (inside it). A person after the removed one moves up by one; the removed person's own choice is cleared. With removed = null (the
// page that removed it is out of date, so the place is not known) every such choice is cleared and asked again. Other answers are left
// as they are. Works on the page's questions or on every question of the form. Returns a copy.
export function shiftPersonChoices(
  answers: Record<string, unknown>,
  section: { fields: readonly { key: string }[] },
  removed: number | null,
  fields: readonly { key: string; type: string; validation?: unknown }[],
): Record<string, unknown> {
  const out = { ...answers };
  const members = new Set(section.fields.map((member) => member.key));
  const move = (value: unknown): unknown => {
    const match = typeof value === "string" ? /^new-person:(\d+)$/.exec(value) : null;
    if (!match) return value;
    const position = Number(match[1]);
    if (removed === null || position === removed) return "";
    return position > removed ? `new-person:${position - 1}` : value;
  };
  for (const field of fields) {
    if (field.type !== "DROPDOWN") continue;
    const source = readFieldValidation(field.validation).optionsFromRepeatFieldKey;
    if (!source || !members.has(source)) continue;
    const value = out[field.key];
    out[field.key] = members.has(field.key) && Array.isArray(value) ? value.map(move) : move(value);
  }
  return out;
}
