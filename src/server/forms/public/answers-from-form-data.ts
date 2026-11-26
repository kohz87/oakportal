import { answerInputName } from "./answer-input-name";
import { clipAnswer } from "./clip-answer";
import { isStaticField } from "./static-field-types";
import type { PublicFormField } from "./public-form-view";

// The answers in a posted form, keyed by field key. Only the form's own fields are read; anything else posted is ignored.
export function answersFromFormData(form: FormData, fields: readonly PublicFormField[]): Record<string, unknown> {
  const answers: Record<string, unknown> = {};
  for (const field of fields) {
    if (isStaticField(field.type) || field.isReadOnly || field.type === "FILE_UPLOAD") continue;
    const name = answerInputName(field.key);
    if (field.type === "MULTIPLE_CHOICE") {
      answers[field.key] = form
        .getAll(name)
        .flatMap((value) => (typeof value === "string" ? [clipAnswer(value)] : []))
        .filter((value) => value !== "");
      continue;
    }
    const raw = form.get(name);
    answers[field.key] = typeof raw === "string" ? clipAnswer(raw) : "";
  }
  return answers;
}
