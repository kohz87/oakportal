import type { SignField, SigningAnswers } from "./signing-model";

// Whether a field has its answer: a picture for signatures and initials, a tick for a checkbox, text that is not only spaces.
// A date is always done, because the server writes it.
export function isFieldDone(field: Pick<SignField, "id" | "type">, answers: SigningAnswers): boolean {
  if (field.type === "SIGNATURE") return answers.signature !== "";
  if (field.type === "INITIALS") return answers.initials !== "";
  if (field.type === "CHECKBOX") return answers.fields[field.id] === "on";
  if (field.type === "DATE_SIGNED") return true;
  return (answers.fields[field.id] ?? "").trim() !== "";
}
