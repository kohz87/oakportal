import type { AnswerField, ValidatedAnswers } from "./answer-types";

// Every stored file id named in the answers to file questions.
export function collectUploadFileIds(fields: readonly AnswerField[], values: ValidatedAnswers): string[] {
  const ids: string[] = [];
  for (const field of fields) {
    const value = values[field.key];
    if (field.type === "FILE_UPLOAD" && Array.isArray(value)) ids.push(...(value as unknown[]).filter((id): id is string => typeof id === "string"));
  }
  return [...new Set(ids)];
}
