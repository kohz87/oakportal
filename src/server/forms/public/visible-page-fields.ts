import { isFieldVisible } from "@/server/forms/is-field-visible";
import type { AnswerValue } from "@/server/forms/answer-types";
import type { PublicFormField } from "./public-form-view";

// The questions the page shows for the answers so far. A question whose condition is not met is left out (the server
// decides, so the page needs no script). A question with a condition is never marked required in the browser, because
// the browser cannot know whether it applies; the server still requires it when it is shown and unanswered.
export function visiblePageFields(fields: readonly PublicFormField[], answers: Record<string, unknown>): PublicFormField[] {
  const values: Record<string, AnswerValue> = {};
  const shown: PublicFormField[] = [];
  for (const field of fields) {
    if (!isFieldVisible(field.condition, values)) continue;
    const answer = answers[field.key];
    if (typeof answer === "string") values[field.key] = answer;
    else if (Array.isArray(answer)) values[field.key] = answer.filter((item): item is string => typeof item === "string");
    shown.push(field.condition ? { ...field, isRequired: false } : field);
  }
  return shown;
}
