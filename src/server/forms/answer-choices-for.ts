import type { AnswerChoices } from "./answer-choices";
import { readOptionsColumn } from "@/server/forms/read-options-column";

// The choices for reading one question's answer, taken from the form definition (the questions' own "options").
export function answerChoicesFor(field: { options?: unknown }, fields: readonly { key: string; options?: unknown }[]): AnswerChoices {
  const byKey: Record<string, AnswerChoices["choices"]> = {};
  for (const other of fields) {
    const choices = readOptionsColumn(other.options).entries;
    if (choices.length > 0) byKey[other.key] = choices;
  }
  return { choices: readOptionsColumn(field.options).entries, byKey };
}
