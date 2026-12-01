import type { AnswerChoices } from "./answer-choices";
import { readFieldOptions } from "./field-options";

// The choices for reading one question's answer, taken from the form definition (the questions' own "options").
export function answerChoicesFor(field: { options?: unknown }, fields: readonly { key: string; options?: unknown }[]): AnswerChoices {
  const byKey: Record<string, readonly string[]> = {};
  for (const other of fields) {
    const choices = readFieldOptions(other.options).choices;
    if (choices.length > 0) byKey[other.key] = choices;
  }
  return { choices: readFieldOptions(field.options).choices, byKey };
}
