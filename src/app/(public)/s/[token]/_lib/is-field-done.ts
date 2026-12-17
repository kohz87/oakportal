import { pictureKind } from "./picture-kind";
import type { SignField, SigningAnswers } from "./signing-model";

// Whether a field has its answer: the current picture applied to this box for signatures and initials, a tick for a checkbox, text that is not only spaces.
// A date is always done, because the server writes it.
export function isFieldDone(field: Pick<SignField, "id" | "type">, answers: SigningAnswers): boolean {
  const kind = pictureKind(field.type);
  if (kind) return answers[kind] !== "" && answers.fields[field.id] === "on";
  if (field.type === "CHECKBOX") return answers.fields[field.id] === "on";
  if (field.type === "DATE_SIGNED") return true;
  return (answers.fields[field.id] ?? "").trim() !== "";
}
